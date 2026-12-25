// What all engines of war have in common, whoever built them: a hero's skeleton stretched to their size, how the hero
// gets in, and what becomes of the empty body afterwards. The engines themselves: pilgrim.js, stylite.js.
import { Geo } from '../render/geo.js';

const S = Math.sin;

/** both sides of a body: the end of a bone's name, and which way that is */
export const SIDES = [
  ['L', 1],
  ['R', -1],
];

/**
 * a hero's skeleton with the joints of an engine, and ankles at the end of the list. The names and their order stay
 * those of a hero, so every pose, every emote and every message to a friend's game fits.
 * joints: where they are, measured from the joint before    ankle: how far below the knee
 */
export const skeleton = (body, joints, ankle) => ({
  ...Object.fromEntries(
    Object.entries(body.bones).map(([name, [parent, ...at]]) => [name, [parent, ...(joints[name] || at)]]),
  ),
  footL: ['shinL', 0, -ankle, 0],
  footR: ['shinR', 0, -ankle, 0],
});

/** the hero's own shape, and the colour of what streams behind them. body: their entry in BODY, I: bones by name */
export function wearer(body, I) {
  const hero = new Geo();
  body.geo(hero, I);
  let cloth = [0.6, 0.1, 0.1];
  for (let v = 0; v < hero.count; v++) {
    if (hero.a[v * 2 + 1] !== I.sc1) continue;
    cloth = hero.c.slice(v * 3, v * 3 + 3);
    break;
  }
  return { hero, cloth };
}

/** sums up how far a leg has turned and turns the foot back, so that the sole lies on the floor. k: how much of it */
export function soles(r, k = 1) {
  const at = (n) => r.bones[r.ix[n]].t[0];
  for (const [n] of SIDES) r.set('foot' + n, -(at('hips') + at('leg' + n) + at('shin' + n)) * k);
}

// ------------------------------------------------------------ getting in, getting out, and the end of it
/** how far one part has come while the whole is at k, from a to b. It overshoots a little and snaps in */
const part = (k, a, b) => {
  const q = Math.min(1, Math.max(0, (k - a) / (b - a))) - 1;
  return 1 + q * q * (2.4 * q + 1.4);
};
const plain = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a)));
/** too small to be seen: a part that has not come yet, or is gone */
const NOTHING = 0.001;

/** when each part of it locks, while it is put on. Somebody has to make the noise */
export const LOCKS = [0.24, 0.44, 0.6, 0.68, 0.8];

/** the legs out of the floor, the trunk round the hero, an arm, the other arm, the head from above, and up it stands.
 *  low(r, k): how this engine bends its legs. k: 0 to 1 */
export function assemble(r, k, low) {
  r.zero();
  const legs = part(k, 0, LOCKS[0]);
  const trunk = part(k, 0.18, LOCKS[1]);
  const head = part(k, 0.62, LOCKS[4]);
  const up = plain(k, 0.8, 0.94);
  low(r, 1.05 * (1 - up));
  const hips = r.bones[r.ix.hips].pt;
  r.pos('hips', hips[0], hips[1] - 1.2 * (1 - legs), hips[2]);
  for (const [i, [n, s]] of SIDES.entries()) {
    const arm = part(k, 0.36 + i * 0.08, LOCKS[2 + i]);
    const away = 1 - arm;
    r.sc('leg' + n, Math.max(NOTHING, legs));
    r.sc('arm' + n, k > 0.36 + i * 0.08 ? 1 : NOTHING);
    r.pos('arm' + n, s * 2.2 * away, 1.1 * away, -0.5 * away);
    // both fists thrown up once it stands
    const cheer = S(plain(k, 0.8, 1) * Math.PI);
    r.set('arm' + n, -0.5 - 0.5 * cheer - 2 * away, 0, s * (0.45 + 0.75 * cheer + away));
    r.set('fore' + n, -0.9 - 0.7 * cheer);
  }
  r.sc('torso', k > 0.18 ? Math.max(0.3, trunk) : NOTHING);
  r.set('torso', 0.55 * (1 - up) - 0.25 * S(up * Math.PI), 0.9 * (1 - trunk), 0);
  r.sc('head', k > 0.62 ? 1 : NOTHING);
  r.pos('head', 0, 2.6 * (1 - head), 0);
  r.set('head', -0.3 * (1 - up), 5 * (1 - head), 0);
}

/** nobody is in it any more: it kneels, takes its arms and its head in, and packs itself flat. k: 0 to 1 */
export function fold(r, k, low) {
  r.zero();
  const kneel = plain(k, 0, 0.25);
  const arms = plain(k, 0.22, 0.52);
  const head = plain(k, 0.4, 0.62);
  const flat = plain(k, 0.58, 0.92);
  low(r, 1.1 * kneel);
  const hips = r.bones[r.ix.hips].pt;
  r.pos('hips', hips[0], hips[1] - 0.9 * flat, hips[2]);
  r.set('torso', 0.35 * kneel, 0, 0);
  r.pos('torso', 0, -0.35 * flat, 0);
  r.sc('torso', 1 - 0.72 * flat);
  r.set('head', 0.55 * kneel);
  r.pos('head', 0, -0.95 * head, 0);
  r.sc('head', 1 - 0.7 * head);
  for (const [n, s] of SIDES) {
    r.set('arm' + n, 0.2 - 1.2 * arms, 0, s * (0.5 * kneel * (1 - arms) - 0.5 * arms));
    r.set('fore' + n, -0.4 - 1.7 * arms);
    r.pos('arm' + n, -s * 0.45 * arms, -0.25 * arms, 0);
    r.sc('arm' + n, 1 - 0.5 * arms);
    r.sc('leg' + n, 1 - 0.55 * flat);
  }
}

/** where a part lands that was blown off: out by x and z, over a height, and on the floor */
const flung = (r, n, k, [x, y, z], down, turn) => {
  const q = Math.min(1, k * 1.35);
  r.pos(n, x * q, y * 4 * q * (1 - q) - down * q * q, z * q);
  r.set(n, turn[0] * q, turn[1] * q, turn[2] * q);
};

/** the boiler has gone up: arms, head and legs go their own ways. tall: height of the shoulders. k: 0 to 1 */
export function fallApart(r, k, tall) {
  r.zero();
  flung(r, 'hips', k, [0, 0.2, -0.3], tall * 0.38, [-0.5, 0.4, 0.2]);
  flung(r, 'torso', k, [-0.2, 0.7, -1.3], 0.2, [-1.2, 0.5, 0.4]);
  flung(r, 'head', k, [0.7, 1.5, -0.6], tall * 0.45, [-7, 2, 1]);
  for (const [n, s] of SIDES) {
    flung(r, 'arm' + n, k, [s * 2.1, 1.1, 0.7 * s], tall * 0.35, [s * -5, 0.5, s * 3]);
    r.set('fore' + n, -0.7);
    flung(r, 'leg' + n, k, [s * 1.0, 0.5, 0.9 * s], 0.1, [s * 1.5, 0, s * 1.2]);
  }
}

/** waiting for somebody, on its knees, both hands on the floor. t: seconds */
export function wait(r, t, low) {
  r.zero();
  low(r, 1.1);
  r.set('torso', 0.42 + S(t * 1.5) * 0.02);
  r.set('head', 0.3, S(t * 0.6) * 0.15, 0);
  for (const [n, s] of SIDES) {
    r.set('arm' + n, -0.35, 0, s * 0.3);
    r.set('fore' + n, -0.55);
  }
}

/** laid over any stance: a blow goes through the hull, and when little is left it shivers. p: who wears it */
export function suffer(r, p) {
  const { jolt = 0, left = 1, hull = 1, def } = p.spare || {};
  if (jolt > 0) {
    const k = Math.min(1, jolt * 5);
    r.add('torso', -0.32 * k, 0.25 * k, 0.1 * k);
    r.add('head', 0.35 * k, -0.2 * k, 0);
    for (const [n, s] of SIDES) r.add('arm' + n, 0.3 * k, 0, s * 0.4 * k);
  }
  if (def && Math.min(left / def.most, hull / def.hull) < 0.25) {
    const q = S(p.animT * 41) * 0.022;
    r.add('torso', q, 0, q * 1.4);
    r.add('head', q * 2, 0, -q * 2);
  }
}
