// A lost line is not the end. A friend holds their run and knocks at the same room until the host answers. A host who
// loads the page again opens the same room, waits for the others, and the run goes on from the last gate.
// Leaving on purpose says so first; only then does nobody wait.
import { G } from '../../core/state.js';
import { link, create, join, leave, named } from '../link.js';
import { session, hosting, on } from './session.js';
import { hear, tell, tellAll } from './messages.js';
import * as journey from './journey.js';
import { tr } from '../../lang/index.js';

const ROOM = 'lampwright.room'; // this tab's room: { code, host, closed: when the page was closed }
const PATIENCE = 120e3; // ms a friend goes on knocking
const FRESH = 300e3; // ms after which a closed page is not brought back to its room
const PAUSE = 1500; // ms between two tries
const SETTLE = 1; // seconds between the last friend coming back and going on

/**
 * null, or { kind, held, until, n }. held: a run stands still behind this.
 * seek: looking for the host. queue: back in the room, the others are in a fight. gather: the host waits for more.
 * wait: this player is the host and waits for n friends.
 */
let now = null;
let closing = false;
let settle = 0;

/** what the interface shows */
export const comeback = () => now;

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------ which room this tab belongs to
const memory = () => {
  try {
    return JSON.parse(sessionStorage.getItem(ROOM));
  } catch {
    return null;
  }
};

const remember = (v) => {
  try {
    if (v) sessionStorage.setItem(ROOM, JSON.stringify(v));
    else sessionStorage.removeItem(ROOM);
  } catch {
    /* no storage: a lost line then means typing the code again */
  }
};

export async function openRoom() {
  now = null;
  const code = await create(named());
  remember({ code, host: true });
}

export async function enterRoom(code) {
  now = null;
  await join(code, named());
  remember({ code, host: false });
}

/** leaving on purpose: the others are told, so they do not wait */
export async function goodbye() {
  remember(null);
  tellAll('bye');
  await pause(200);
  leave();
}

hear('bye', { when: 'always' }, (m, f) => {
  f.bye = true;
  if (f.id !== link.host) return;
  remember(null);
  leave('bye');
});

// ------------------------------------------------------------ friend
async function seek(code, held, until = Date.now() + PATIENCE) {
  const me = (now = { kind: 'seek', held, until });
  while (now === me && Date.now() < until) {
    try {
      await join(code, named());
      if (now !== me) return false;
      remember({ code, host: false });
      return true; // the host says next what is going on
    } catch {
      if (now === me) await pause(PAUSE);
    }
  }
  if (now === me) {
    giveUp();
    G.ui.toast(tr('coop.seek.nobodyAnswered'), tr('coop.seek.theHostHasNot'));
  }
  return false;
}

/** the room is gone for this player. true: they are trying to come back */
export function ended(reason) {
  if (closing) return true;
  const code = memory()?.code;
  if (code && (reason === 'host' || (reason === 'far' && now))) {
    const held = journey.hold() || !!now?.held;
    seek(code, held, now?.kind === 'seek' ? now.until : undefined);
    return true;
  }
  remember(null);
  if (now?.held) journey.conclude();
  now = null;
  journey.finish();
  return false;
}

/** what the host tells everybody who comes in, and everybody when it changes */
hear('where', { from: 'host', when: 'always' }, (m) => {
  if (m.v === 'below') {
    if (now) now.kind = 'queue';
    else G.ui.toast(tr('coop.where.theyAreAlreadyBelow'), tr('coop.where.youJoinThemAt'));
  } else if (m.v === 'gather') {
    now = { kind: 'gather', held: !!now?.held };
  } else {
    const held = now?.held;
    now = null;
    if (held) journey.conclude();
  }
});

// ------------------------------------------------------------ host
const where = () => (hosting() ? 'below' : now?.kind === 'wait' ? 'gather' : 'home');

const wait = (held) => {
  const run = journey.led();
  if (!run) return false;
  settle = 0;
  now = { kind: 'wait', held, n: run.n };
  tellAll('where', { v: 'gather' });
  return true;
};

on('came', (f) => {
  if (link.isHost) tell(f, 'where', { v: where() });
});

/** the host has fallen while everybody else had lost the line: that is no fair end */
on('lone', () => {
  journey.hold();
  if (!wait(true)) journey.conclude();
});

export function tick(raw) {
  if (now?.kind !== 'wait') return;
  settle = session.friends.size >= now.n ? settle + raw : 0;
  if (settle > SETTLE) goOn();
}

/** on from the last gate, with whoever is here */
export function goOn() {
  if (now?.kind !== 'wait' || G.swap?.f) return;
  now = null;
  journey.again();
}

// ------------------------------------------------------------ either side
/** no more waiting. A host keeps the room; a friend leaves it */
export function giveUp() {
  const was = now;
  now = null;
  if (link.isHost) {
    journey.drop();
    tellAll('where', { v: 'home' });
  } else if (link.on) {
    goodbye();
  } else {
    remember(null);
    leave();
  }
  if (was?.held) journey.conclude();
}

on('run', () => {
  now = null;
});

/**
 * after the page has loaded: back into the room this tab was in. A copy of a tab carries the same memory, so only a
 * page that was closed or loaded again counts. Returns true once the player stands in the room
 */
export async function comeBack() {
  const m = memory();
  remember(null);
  const again = performance.getEntriesByType('navigation')[0]?.type === 'reload';
  if (!m?.code || link.on || !(again || Date.now() - m.closed < FRESH)) return false;
  if (!m.host) return seek(m.code, false);
  for (let tries = 0; !link.on; tries++) {
    try {
      await create(named(), m.code);
    } catch (e) {
      if (tries > 3) throw e;
      await pause(PAUSE);
    }
  }
  remember({ code: m.code, host: true });
  wait(false);
  return true;
}

export function watchClosing() {
  addEventListener('pagehide', () => {
    closing = true;
    const m = memory();
    if (m) remember({ ...m, closed: Date.now() });
    if (link.on) leave();
  });
  addEventListener('pageshow', () => {
    closing = false;
  });
}
