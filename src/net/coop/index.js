// Up to four Lampwrights in one run. Everybody plays their own hero on their own machine, so nothing you do waits
// for the network. The host also plays the foes: it sends how they stand, and is told who hit them.
//
// link.js      who is connected            session.js   who is here, how far the run has come
// messages.js  what may be said by whom    friend.js    another player's hero
// foes.js      foes on both sides          journey.js   starting, places, winning, losing
// gates.js     choosing a door together    rescue.js    falling and being raised
// ping.js      pointing at something       comeback.js  after a lost line
// thralls.js   the dead who follow a friend  captive.js   being held by a foe until a friend frees you
// lamps.js     the lamps of Two Roads    emoji.js     a picture over a player's head
// prizes.js    what stands before the One-Armed Saint
// vigil.js     the lamp of a Vigil       knows.js     which ways to play a friend's version has
// ferry.js     the Last Ferry: where it is, its hull, its casks
// account.js   what everybody did, once the run is over
//
// This file answers what the game asks (SOLO in src/game/party.js) and keeps the beat.
import { G } from '../../core/state.js';
import { SOLO } from '../../game/party.js';
import { link, all, fast } from '../link.js';
import { encode, decode } from '../codec.js';
import { tape, wire, rewind } from '../stage.js';
import { session, hosting, guesting, here, crew, emit } from './session.js';
import { hear, receive } from './messages.js';
import { Friend, packHero, readHero } from './friend.js';
import * as foes from './foes.js';
import * as gates from './gates.js';
import * as rescue from './rescue.js';
import * as captive from './captive.js';
import * as lamps from './lamps.js';
import * as prizes from './prizes.js';
import * as vigil from './vigil.js';
import * as ferry from './ferry.js';
import { tellWays } from './knows.js';
import * as journey from './journey.js';
import * as pings from './ping.js';
import { emoji } from './emoji.js';
import { accounts } from './account.js';
import * as comeback from './comeback.js';
import { packThralls, readThralls, showThralls, forgetThralls } from './thralls.js';

const BEAT = 0.06; // seconds between messages about where everybody is
const HERO = 1; // kinds of quick message
const FOES = 2;
const THRALLS = 3; // a version that does not know them simply does not show them

let since = 0;
let due = false;
let beats = 0;

export const net = {
  // ---------------------------------------------------------- what the game asks
  heroes: null,
  start: journey.start,
  room: journey.room,
  ready: journey.ready,
  quit: journey.quit,
  smashed: journey.smashed,
  vote: gates.vote,
  down: rescue.down,
  spawned: foes.spawned,
  fell: foes.fell,
  falls: foes.falls,
  rises: foes.rises,
  target: foes.target,
  near: foes.near,
  crew,
  accounts,
  foes: foes.puppets,
  hurt: foes.hurt,
  afflict: foes.afflictFriend,
  seized: captive.seized,
  released: captive.released,
  freeing: captive.freeing,
  lamp: lamps.lamp,
  light: lamps.light,
  oil: vigil.oil,
  guardian: vigil.guardian,
  ferry: ferry.ferry,
  deck: ferry.deck,
  mends: ferry.mends,
  over: ferry.over,
  laid: prizes.laid,
  took: prizes.took,
  wants: prizes.wants,
  emoji,
  get on() {
    return link.on;
  },
  get live() {
    return session.live;
  },
  get guest() {
    return guesting();
  },
  get heads() {
    return session.heads;
  },

  // ---------------------------------------------------------- what the interface asks
  friends: session.friends,
  gate: gates.gate,
  plea: () => rescue.plea() || captive.plea(),
  ping: pings.ping,
  get comeback() {
    return comeback.comeback();
  },
  goOn: comeback.goOn,
  giveUp: comeback.giveUp,
  /** time belongs to everybody: no pause, no slow motion. Alone in an open room it is still this player's own */
  get shared() {
    return session.live && G.mode === 'run' && session.friends.size > 0;
  },
  get serial() {
    return session.serial;
  },
  get here() {
    return here();
  },
  onChat: null, // (friend, text)
  onKick: null,
  onRoster: null, // ('join' | 'leave' | 'far' | 'end', player, reason)

  // ---------------------------------------------------------- once a frame, in this order (see sim in main.js)
  /** before anything moves */
  begin(raw) {
    if (!link.on) return;
    since += raw;
    due = since >= BEAT;
    net.heroes = null;
    if (hosting()) {
      const l = [...session.friends.values()].filter((f) => f.place === session.serial && session.party.has(f.id));
      if (l.length) net.heroes = [G.player, ...l];
      foes.mark();
    } else if (guesting()) {
      foes.weigh();
    }
  },

  /** what is drawn from here on is what friends will see */
  roll() {
    if (!link.on || !link.peers.size) return;
    tape.on = true;
    tape.shapes = due;
    tape.now.length = 0;
  },

  end() {
    tape.on = false;
    if (hosting()) foes.measure();
    else if (guesting()) foes.reckon();
  },

  /** always, even while a menu is open */
  frame(raw) {
    if (!link.on) return;
    for (const f of session.friends.values()) {
      f.show(raw, BEAT);
      showThralls(f, raw);
    }
    comeback.tick(raw);
    if (session.live && G.mode === 'run' && !session.waiting) {
      if (hosting()) {
        gates.count(raw);
        journey.lead(raw);
      }
      rescue.mend(raw);
      captive.show();
      gates.drawVotes();
      pings.draw(raw);
    } else if (session.live && session.serial && !session.waiting) {
      journey.quit(); // back in the house by some other way
    }
    if (!due) return;
    since = 0;
    due = false;
    if (link.peers.size && G.player?.rig) tell();
    rewind();
  },
};

function tell() {
  beats = (beats + 1) % 30000;
  fast(encode([HERO, ...packHero(beats)]));
  if (here() >= 0) for (const m of packThralls(beats)) fast(encode([THRALLS, ...m]));
  if (hosting() && here() > 0) {
    for (const m of foes.packFoes(beats)) fast(encode([FOES, ...m]));
    foes.sendPushes();
  } else if (guesting()) {
    foes.sendHits();
  }
}

// ------------------------------------------------------------ hearing
link.onMsg = receive;

link.onFast = (p, bytes) => {
  const f = session.friends.get(p.id);
  const m = f && decode(bytes);
  if (!Array.isArray(m)) return;
  const kind = m.shift();
  if (kind === HERO) readHero(f, m, (uid) => (uid === 0 ? f : foes.foeBy(uid)));
  else if (kind === FOES && p.id === link.host) foes.readFoes(m);
  else if (kind === THRALLS) readThralls(f, m);
};

const CHAT = 160; // letters in one line
const TALK = 6; // lines somebody may say in five seconds

export const say = (v) => all({ t: 'chat', v: v.slice(0, CHAT) });

hear('chat', { when: 'always' }, (m, f) => {
  if (typeof m.v !== 'string') return;
  f.said = (f.said || []).filter((t) => G.real - t < 5);
  if (f.said.length >= TALK) return;
  f.said.push(G.real);
  net.onChat?.(f, m.v.slice(0, CHAT));
});

hear('kick', { from: 'host', when: 'always' }, () => net.onKick?.());

// ------------------------------------------------------------ coming and going
link.onJoin = (p, named) => {
  if (!session.friends.has(p.id)) {
    const f = new Friend(p);
    session.friends.set(p.id, f);
    tellWays(f);
    emit('came', f);
  }
  if (named) net.onRoster?.('join', p);
};

link.onLeave = (p, reason) => {
  const f = session.friends.get(p.id);
  if (f) {
    f.free();
    session.friends.delete(p.id);
    emit('gone', f);
  }
  if (f || reason === 'far') net.onRoster?.(f ? 'leave' : 'far', p);
};

link.onEnd = (reason) => {
  for (const f of session.friends.values()) f.free();
  session.friends.clear();
  forgetThralls();
  tape.on = false;
  rewind();
  const back = comeback.ended(reason);
  net.onRoster?.('end', null, back ? 'back' : reason);
};

// ------------------------------------------------------------ start
/** returns a function to call when the page is hidden or shown: beat() then keeps a shared run going undrawn */
export function init() {
  for (const k in SOLO) if (!(k in net)) throw new Error(`co-op does not answer ${k}`);
  G.net = net;
  wire();
  comeback.watchClosing();
  const clock = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33)'], { type: 'text/javascript' }));
  let w = null;
  return (beat) => {
    w?.terminate();
    w = null;
    if (!document.hidden || !session.live) return;
    w = new Worker(clock);
    w.onmessage = beat;
  };
}
