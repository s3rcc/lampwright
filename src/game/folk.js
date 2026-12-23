// Who lives down here, what they say, and where they go once you have met them.
// Rules: one voice at a time, one line per meeting, a story that moves on each time, never the same small
// talk twice running.
import { G } from '../core/state.js';
import { store } from '../core/save.js';
import { audio } from '../core/audio.js';
import { fx } from '../render/fx.js';
import { R } from '../render/renderer.js';
import { Rig } from '../render/rig.js';
import { FOLK } from '../models/folk.js';
import '../models/folk2.js';
import { HOME, PLACE, nearSpire } from '../world/isle.js';
import { current, thanked, doneCount } from './quests.js';
import { emblem } from '../ui/icons.js';
import { rgb, pick, hypot, damp } from '../core/utils.js';

const warm = rgb(0xffc87a);
const hurt = () => G.player.hp < G.player.maxHp * 0.35;

/** h height of the head, r how much room they take in the Lamphouse, by which station */
export const CAST = {
  wherry: {
    name: 'Old Wherry',
    title: 'Ferryman',
    s: 1.22,
    h: 3.6,
    r: 1,
    p: 0.55,
    here: true,
    at: 'harbour',
    story: [
      'Coin first. Then the river.',
      'Sit, if you like. The dark is not going anywhere.',
      'Two hundred went down on the Mercy. I was late that night. I have been on time since.',
      'The King paid me once, in salt water. I kept the bucket.',
      'When the Sun comes back I shall need a hat.',
      'I have a hat.',
    ],
    idle: ['Mm.', 'Mind the edge.', 'You again. Good.', 'The river asked after you.', 'Still burning, then.'],
    when: [
      [() => hurt(), ['You are leaking light. The well is free. I am not.', 'Broth. Before you go out.']],
      [() => G.run?.gold > 320, ['That purse is loud. Let us quieten it.']],
      [() => G.run?.gold < 60, ['Look all you like. Looking is free.']],
    ],
    buy: ['Done.', 'Good coin.', 'Mm. Yours.', 'Carry it well.'],
    poor: ['Short.', 'Count again.', 'No.'],
    bye: ['Go on, then.', 'Mind the edge.'],
  },
  hobb: {
    name: 'Hobb',
    title: 'Smith',
    s: 1.3,
    h: 2.7,
    r: 1.1,
    p: 0.8,
    at: 'smithy',
    does: 'armoury',
    story: [
      'Hah? I was not asleep. I was listening to the metal.',
      'Nice and dry here. I shall have you sharp in no time.',
      'My anvil hums when you fight. Drives me mad. Keep at it.',
      'I made the King a crown once. Too heavy, he said. For him!',
      'Bring that edge back chipped. A clean blade tells me nothing.',
    ],
    idle: [
      'Swing from the hip.',
      'Mind the sparks.',
      'That will hold. Probably.',
      'Dash, then hit. Not the other way about.',
    ],
    bye: ['Do not tell anyone I was asleep.'],
  },
  selka: {
    name: 'Selka',
    title: 'Astronomer',
    s: 1.36,
    h: 2.75,
    r: 0.7,
    p: 1.35,
    at: 'observatory',
    does: 'cards',
    story: [
      'Shh. If I stand very still I can see last summer.',
      'You have a roof! With a hole in it! Perfect.',
      'I counted the stars that fell. Seven. Then I counted who came looking. One.',
      'The helmet? I drowned once. I did not care for it.',
      'Orrhal was in my charts, you know. He used to be a tide like any other.',
    ],
    idle: ['The sky is that way. Under us.', 'Set the cards, not the odds.', 'You twinkle less when you are tired.'],
    bye: ['Write to me if you see a sunrise.'],
  },
  pip: {
    name: 'Pip',
    title: 'A moth. In a jar.',
    s: 1.25,
    h: 2.6,
    r: 0.95,
    p: 1.8,
    at: 'yard',
    does: 'novas',
    story: [
      'You! Lamp person! You took your TIME.',
      'You put me next to the FIRE. I love it. I hate you.',
      'I was a prince. No I was not. Shut up.',
      'Everyone says do not fly at the light. Nobody asks the light.',
      'You are my least worst visitor.',
    ],
    idle: ['What are YOU looking at?', 'Your lamp is crooked.', 'Die less. It is embarrassing.', 'Ugh. Heroes.'],
    bye: ['Finally. Go away. Come back.'],
  },
  elder: {
    name: 'The Other Lampwright',
    title: 'You, if you had stopped',
    s: 1.35,
    h: 2.1,
    r: 0.85,
    p: 0.9,
    at: 'garden',
    does: 'vows',
    story: [
      'I got this far. I sat down to rest. Do not do that.',
      'I know this floor. I know this draught. Hello, house.',
      'You hold your lamp too high. So did I.',
      'I forget the word for morning. You will tell me when you see it.',
      'Swear small vows. The big ones notice.',
    ],
    idle: ['Up you get.', 'It hurts less if you hum.', 'I remember that scar.'],
    bye: ['Do not sit down. Not even here.'],
  },
  quill: {
    name: 'Quill',
    title: 'Archivist',
    s: 1.36,
    h: 2.35,
    r: 0.7,
    p: 1.15,
    here: true,
    at: 'library',
    does: 'ledger',
    story: [
      'Welcome back. I had just written “the end”. I shall cross it out.',
      'I write down all of it. Even the falling over.',
      'Know a foe and it is half beaten. The other half is hitting it.',
      'There is a blank page at the back. It is for the Sun.',
    ],
    idle: [
      'Spell your last words for me?',
      'Page four hundred. You, again.',
      'New monsters? Go on, describe the teeth.',
      'Ink is low. Try to be brief.',
    ],
    when: [[() => G.save.wins > 0 && Math.random() < 0.3, ['I wrote “Dawn” yesterday. My hand shook.']]],
  },
  tamsin: {
    name: 'Tamsin',
    title: 'Knight of one door',
    s: 1.32,
    h: 2.85,
    r: 1,
    p: 0.95,
    here: true,
    at: 'yard',
    story: [
      'Feet apart. Wider. There. Now you look like somebody who intends to stay.',
      'This was the gate of a city. The city is gone. The gate is very good, though.',
      'I held it for nine days. Nobody told me they had left by the other side.',
      'I am not sad about it. It was an excellent nine days.',
      'Bring the Sun back and I will hang this door on something.',
    ],
    idle: [
      'Elbow in.',
      'Again.',
      'The straw is winning.',
      'Hit from behind. It is not rude, it is arithmetic.',
      'You drop your guard when you are pleased.',
    ],
    bye: ['Dismissed. Eat something.'],
  },
  fen: {
    name: 'Fen',
    title: 'Gardener, mostly garden',
    s: 1.3,
    h: 2.5,
    r: 0.85,
    p: 0.7,
    here: true,
    at: 'garden',
    story: [
      'Mind the — no, you are all right. That one likes being stepped on.',
      'I came here to be buried. Then I noticed the soil.',
      'Nothing has flowered since the Sun went. I water them anyway. It is polite.',
      'I am not wearing a hat. I used to be wearing a hat.',
      'Lamps grow from seed, you know. How did you think you started?',
    ],
    idle: [
      'Lovely bit of damp.',
      'Shh. Roots.',
      'You have got a leaf. No, leave it.',
      'It will come up when it is ready. So will you.',
    ],
    when: [[() => doneCount() > 5 && Math.random() < 0.3, ['The whole isle smells of green. That is you, that is.']]],
    bye: ['Wipe your feet on the way out. On the grass. It likes it.'],
  },
  cresset: {
    name: 'Cresset',
    title: 'Doorward of the Spire',
    s: 1.32,
    h: 3.75,
    r: 0.95,
    p: 0.5,
    here: true,
    at: 'spire',
    does: 'spire',
    story: [
      'Nine floors. Nine tyrants. No stairs down.',
      'You felled them below. Below is not the only place they live.',
      'It grew here the night the Sun went out. Out of the hole it left.',
      'I do not guard the door from you. I guard the isle from the door.',
      'Somebody built it from the inside. I have never met them. I knock sometimes.',
    ],
    idle: [
      'It is awake.',
      'The door is not locked. It has never needed to be.',
      'You smell of lamp oil. They will like that.',
      'Mind the horns.',
    ],
    when: [
      [() => (G.save.rush?.best?.full || 0) >= 9, ['Nine. And you walked back out. I have nothing prepared for this.']],
    ],
    bye: ['Up, then.'],
  },
};

for (const id in CAST) CAST[id].home = [...HOME[id], PLACE[CAST[id].at].name.replace('The ', 'the ')];
G.castName = (id) => CAST[id]?.name;
const said = (id) => ((G.save.folk ||= {})[id] ||= { n: 0, met: 0 });
const last = {};

const other = (id, l) => {
  const o = l.filter((t) => t !== last[id]);
  return (last[id] = pick(o.length ? o : l));
};

/** the next thing this person has to say: what they notice about you, then their story, then small talk */
export function lineOf(id) {
  const c = CAST[id];
  const m = said(id);
  if (m.n) for (const [f, l] of c.when || []) if (f() && !l.includes(last[id])) return other(id, l);
  if (m.n < c.story.length && !(G.mode === 'hub' && m.told === G.save.runs)) {
    if (G.mode === 'hub') m.told = G.save.runs;
    const t = c.story[m.n++];
    store();
    return t;
  }
  return other(id, c.idle);
}

export const known = (id) => CAST[id].here || said(id).met > 0;

export const meet = (id) => {
  const m = said(id);
  const first = !m.met;
  m.met++;
  store();
  return first;
};

/** say it out loud, above their head */
export function speak(n, t) {
  if (!n || !t) return;
  n.talk = Math.min(2.2, 0.5 + t.length * 0.032);
  G.ui.say(n, t);
  const p = n.c.p;
  for (let i = 0; i < Math.min(5, 1 + ((t.length / 16) | 0)); i++) {
    setTimeout(() => audio.play('ui', { v: 0.16, p: p * (0.9 + Math.random() * 0.25), x: n.x, z: n.z }), i * 85);
  }
}

export const react = (n, k) => {
  if (!n) return;
  if (k === 'poor') {
    n.shake = 0.5;
  } else {
    n.nod = 0.7;
  }
  if (n.c[k]) speak(n, other(n.id, n.c[k]));
};

G.folk = [];

export function addFolk(id, x, z, yaw, o = {}) {
  const c = CAST[id];
  const a = G.arena;
  const rig = Rig.get('folk_' + id, FOLK[id]);
  const n = {
    id,
    c,
    x,
    z,
    yaw,
    h: c.h,
    rig,
    t: Math.random() * 6,
    near: 0,
    look: 0,
    nod: 0,
    shake: 0,
    talk: 0,
    ...o,
  };
  a.obs.push({ x, z, r: c.r, y: a.hAt(x, z), h: 3 });
  if (!o.batch) a.nav();
  rig.scale = c.s;
  rig.u.uGlow.value = 0.45;
  rig.x = x;
  rig.z = z;
  rig.yaw = yaw;
  rig.base = a.hAt(x, z) + (o.lift || 0);
  rig.zero();
  FOLK[id].pose(rig, n);
  for (const b of rig.names) rig.snap(b);
  rig.update(0.001);
  G.folk.push(n);
  return n;
}

export function clearFolk() {
  if (G.folk.length) R.zoomT = 1;
  for (const n of G.folk) n.rig.free();
  G.folk.length = 0;
  G.ui?.hush?.();
}

export function tickFolk(dt) {
  const p = G.player;
  const still = G.swap || G.cutscene || G.mode === 'title';
  // lean the camera toward whoever is waiting, and a little closer once you stand together
  if (G.folk.length && !still) {
    const n = G.folk[0];
    const d = hypot(p.x - n.x, p.z - n.z);
    if (G.mode === 'run') {
      G.camTarget ||= { x: n.x, z: n.z, w: 0 };
      G.camTarget.w = damp(G.camTarget.w, d < 11 ? 0.45 : 0.2, 3, dt);
      R.zoomT = d < 4.2 ? 0.8 : 0.96;
    }
  }
  const far = G.mode === 'title' ? 1e9 : 25 + (G.mode === 'hub' ? nearSpire(p.x, p.z) * 12 : 0);
  for (const n of G.folk) {
    if (G.mode !== 'run') {
      const v = hypot(p.x - n.x, p.z - n.z) < far;
      if (v !== n.rig.visible) n.rig.show(v);
      if (!v) continue;
    }
    const dx = p.x - n.x;
    const dz = p.z - n.z;
    const d = hypot(dx, dz);
    n.t += dt;
    n.nod = Math.max(0, n.nod - dt);
    n.shake = Math.max(0, n.shake - dt);
    n.talk = Math.max(0, n.talk - dt);
    if (G.ui.sp?.n === n && d > 9) G.ui.hush();
    n.near = damp(n.near, d < (n.see || 5.5) ? 1 : 0, 5, dt);
    let a = Math.atan2(dx, dz) - n.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    n.look = damp(n.look, a, 6, dt);
    if (!still && !n.hi && d < (n.see || 5.5) * 0.8) {
      n.hi = 1;
      speak(n, n.hail || lineOf(n.id));
    }
    n.rig.rate = 14;
    n.rig.zero();
    FOLK[n.id].pose(n.rig, n);
    n.rig.update(dt);
    fx.pool(n.x, n.z, 2.6, warm, 0.14);
    if (n.home && G.mode === 'hub') errandMark(n, d);
  }
}

/** a gold mark over whoever has something to ask, a brighter one when they owe you thanks */
function errandMark(n, d) {
  const q = current(n.id);
  if (!q || q.state === 'on' || G.ui.sp?.n === n || G.interact?.n === n) return;
  const ok = q.state === 'ready';
  const y = n.h + 0.75 + Math.sin(G.time * 2.4 + n.x) * 0.09;
  fx.glow(n.x, y, n.z, ok ? 1.5 : 1.1, ok ? rgb(0x9be36a) : warm, 0.5);
  emblem(n.x, y, n.z, ok ? 0.72 : 0.6, ok ? 'ready' : 'quest', warm);
}

/** everyone you have met keeps their own corner of the isle, and can be talked to */
export function settleFolk() {
  for (const id in CAST) {
    const c = CAST[id];
    const h = c.home;
    if (!known(id)) continue;
    const n = addFolk(id, h[0], h[1], h[2], {
      see: 4.6,
      batch: 1,
      home: 1,
      work: id === 'hobb',
      hail:
        id === 'quill' && !G.save.runs ? 'Ah. You lit. The Descent is down in the court. The rest of us can wait.' : '',
    });
    G.interactables.push({
      x: h[0] + Math.sin(h[2]) * 0.9,
      z: h[1] + Math.cos(h[2]) * 0.9,
      r: 2.5,
      n,
      label: c.name,

      get sub() {
        const q = current(id);
        return q?.state === 'ready' ? 'Hand in the errand' : q?.state === 'new' ? 'Has an errand for you' : 'Talk';
      },

      own: 1,

      act: () => {
        meet(id);
        said(id).home = 1;
        G.ui.folk(n);
      },
    });
  }
  G.arena.nav();
}

/** the first night somebody new is home, say so once */
export function newcomer() {
  for (const id in CAST) {
    const m = said(id);
    const c = CAST[id];
    if (!c.here && m.met && !m.home) {
      m.home = 1;
      store();
      return c;
    }
  }
  return null;
}
