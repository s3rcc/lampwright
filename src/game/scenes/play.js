// Plays the scenes of scenes/: chooses one, puts the stand-ins up, runs it frame by frame and clears it away. Attack, dash
// or interact skips it. It draws with a chance of its own (aside), so no scene changes what the rules roll next, and
// it moves nothing the rules read.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { input } from '../../core/input.js';
import { aside, clamp } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { ROOM_STATE } from '../../constants/rooms.js';
import { begin, ease } from '../bosses/stage.js';
import { Double, self } from './cast.js';
import { chooseScene, rollOf } from './choose.js';
import { gatherFacts } from './facts.js';
import { FOLEY } from './foley.js';
import { SCENES } from './registry.js';

const DEAF = 0.45; // seconds before a press skips, so that the blow that ended the fight does not
const BLEND = 0.7; // seconds the camera takes back to the game

const seen = {}; // moment -> ids of scenes shown in this sitting
let on = null; // the scene under way

/**
 * Shows a scene of this moment, or none if there is none or the player wants none. after() is called when it is over
 * or skipped, at once when nothing is shown.
 * o.facts: more than gatherFacts() can see. o.stay: the last picture stays, because a window or another place follows.
 * o.alone: this player's own scene, whoever else is there. Returns the id of the scene, or null
 */
export function playScene(moment, after, o = {}) {
  if (!G.settings.scenes || G.cine) {
    after?.();
    return null;
  }
  const facts = gatherFacts({ crew: o.alone ? [] : G.net.crew(), ...o.facts });
  const roll = facts.heads > 1 ? rollOf(G.arena.opt.seed, moment) : Math.random();
  const old = facts.heads > 1 ? [] : (seen[moment] ||= []);
  const id = o.id || chooseScene(SCENES, moment, facts, old, roll);
  if (!id) {
    after?.();
    return null;
  }
  old.push(id);
  aside(() => open(id, moment, facts, after, !!o.stay));
  return id;
}

function open(id, moment, facts, after, stay) {
  const p = G.player;
  const heroes = [self(), ...facts.crew];
  on = G.cine = begin({
    id,
    moment,
    facts,
    after,
    stay,
    dt: 0,
    t: 0,
    to: null,
    out: 0,
    whole: true,
    cast: [],
    props: [],
  });
  on.fighting = G.run?.state === ROOM_STATE.FIGHT;
  on.o = { x: p.x, z: p.z };
  G.cutscene = 99;
  G.camTarget = null;
  p.rig.show(false);
  G.ui.bars(true);
  G.ui.film(true);
  audio.hearOnly(FOLEY);
  on.gen = SCENES[id].play(facts, heroes.map(join));
  tick(0.0001);
}

/** a hero steps into the scene, where they stand in the game */
export function join(who) {
  const d = new Double(who);
  d.put(who.x, who.z, who.yaw ?? d.face);
  on.cast.push(d);
  return d;
}

/** all three are taken, so that none of them is still waiting when the game goes on */
const pressed = () => [input.take('attack'), input.take('dash'), input.take('interact')].some(Boolean);

function tick(dt) {
  on.dt = dt;
  if (on.out) {
    on.out += dt;
    if (G.shot) G.shot.w = Math.max(0, 1 - on.out / BLEND);
    if (on.out > BLEND) close();
    return;
  }
  on.t += dt;
  const skip = pressed() && on.t > DEAF;
  // in a shared run the host's fight does not wait for the pictures of the others
  const called = !on.fighting && G.run?.state === ROOM_STATE.FIGHT;
  if (!on.held && (skip || called || on.gen.next().done)) finish();
  if (!on || on.out) return;
  move(dt);
  on.each?.(dt);
  for (const d of on.cast) d.tick(dt);
  for (const q of on.props) q.tick(dt);
}

/** the camera: on its way from one shot to another, or behind somebody */
function move(dt) {
  const s = G.shot;
  if (!s) return;
  if (on.to) {
    const q = on.to;
    q.t += dt;
    const k = ease(clamp(q.t / q.T, 0, 1));
    for (const n in q.b) s[n] = q.a[n] + (q.b[n] - q.a[n]) * k;
  }
  if (on.eye) {
    const { d, up } = on.eye;
    s.x = d.x;
    s.z = d.z;
    s.y = fx.H(d.x, d.z) + d.h + up;
  }
}

function finish() {
  const { after, stay } = on;
  G.ui.film(false);
  audio.hearOnly(null);
  if (stay) {
    on.held = true; // the people of the picture go on breathing behind the window
    after?.();
    return;
  }
  G.ui.clearCaptions();
  G.ui.bars(false);
  strike();
  const p = G.player;
  const s = G.shot;
  if (s) Object.assign(s, { x: p.x, y: fx.H(p.x, p.z), z: p.z, yaw: Math.PI / 4, w: 1 });
  on.eye = on.to = null;
  on.out = 0.001;
  after?.();
}

/** the stand-ins go, the heroes are back */
function strike() {
  for (const d of on.cast) d.free();
  for (const q of on.props) q.free();
  on.cast.length = on.props.length = 0;
  on.whole = false;
  G.arena.shine();
  G.player.rig.show(true);
}

function close() {
  G.shot = G.cine = null;
  G.cutscene = 0;
  on = null;
}

/** once a frame while one is under way */
export const tickScene = (dt) => aside(() => tick(dt));

/** the place goes: whatever is still open goes with it */
export function clearScene() {
  if (!on) return;
  if (!on.out) {
    strike();
    G.ui.bars(false);
    G.ui.film(false);
    audio.hearOnly(null);
    G.ui.clearCaptions();
  }
  close();
}

/** is the scene that is under way one of these? */
export const isScene = () => !!on && G.cine === on;
