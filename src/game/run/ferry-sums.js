// The Last Ferry in plain sums: how long a stretch is for so many heroes, how fast the ferry goes, how its hull breaks
// and is mended, how a cask fills, and what the chart of a voyage looks like. Nothing is drawn here and nobody is hurt.
import { clamp } from '../../core/utils.js';

/**
 * What one hero more changes about the place itself, by heroes in the run. How fights grow is in PARTY (party.js).
 * long: metres of a stretch. bank: width of the road. coves: hoards off the water. casks: at every landing.
 * hull: strength of each part of the ferry
 */
export const CREW = [
  { long: 74, bank: 1, coves: 2, casks: 2, hull: 1 },
  { long: 86, bank: 1.12, coves: 3, casks: 3, hull: 1.3 },
  { long: 98, bank: 1.24, coves: 4, casks: 4, hull: 1.6 },
  { long: 110, bank: 1.36, coves: 5, casks: 5, hull: 1.9 },
];
export const crewFor = (heads) => CREW[clamp(heads, 1, CREW.length) - 1];

export const LEGS = 3; // stretches before the star
const FAR = 1.25; // the last of them is this much longer
const MANY = 3; // so many heroes stop twice on it

/** what makes a course different: life of the foes stays as it is, the way does not */
export const SIGNS = {
  still: { icon: 'calm', c: 0x8affc0 },
  hoards: { icon: 'crowd', c: 0xffd060, count: 1.25, coves: 2 },
  crowned: { icon: 'crown', c: 0xffb84a, crown: true, shards: 1 },
  shoals: { icon: 'anchor', c: 0x7fe8ff, pace: 0.75, seeps: 2, heart: true },
  gloom: { icon: 'gloom', c: 0x9a7ad8, dark: true, ash: 25 },
};
export const signOf = (course) => SIGNS[course?.sign] || SIGNS.still;

/** the size of a stretch, as the map wants it (world/river.js). leg: from 1 */
export function sizeOf(leg, heads, sign = SIGNS.still) {
  const c = crewFor(heads);
  const last = leg >= LEGS;
  return {
    long: Math.round(c.long * (last ? FAR : 1)),
    bank: c.bank,
    stops: last && heads >= MANY ? 2 : 1,
    coves: c.coves + (sign.coves || 0),
    seeps: c.casks + 1 + (sign.seeps || 0),
    dim: !!sign.dark, // few torches
  };
}

/** the three answers of the star. One comes in its second turn, another in its fourth */
export const ANSWERS = ['stones', 'spires', 'chains'];
/** turns of the ram: how long each lasts if nobody is in its way, and whether waves come in it */
export const TURNS = [
  { last: 35, waves: true },
  { last: 40, answer: 0 },
  { last: 45, waves: true },
  { last: 50, answer: 1 },
];

/**
 * the chart of a voyage: a kind of place for the first stretch, the two others for the second, and all three for the
 * last, where only those are offered that are not the one just left. And the answers of the star
 * @param {{ kinds: string[], pit: string, haunts: Object<string, [string, string][]> }} o haunts: whose foes live there
 * @param {(list: any[]) => any[]} shuffle
 * @param {() => number} seed a new one each time
 */
export function drawChart({ kinds, pit, haunts }, shuffle, seed) {
  const [a, b, c] = shuffle([...kinds]);
  const signs = shuffle(Object.keys(SIGNS).filter((k) => k !== 'still'));
  const live = Object.fromEntries(Object.entries(haunts).map(([k, l]) => [k, shuffle([...l])]));
  // foes: the realm and the theme they come from; the same kind of place has others the second time
  const course = (theme, sign, time = 0) => ({
    theme,
    sign,
    foes: live[theme][time % live[theme].length],
    seed: seed(),
  });
  return {
    legs: [
      [course(a, 'still')],
      [course(b, 'still'), course(c, signs[0])],
      [course(a, signs[1], 1), course(b, signs[2], 1), course(c, signs[3], 1)],
    ],
    star: { ...course(pit, 'still'), answers: shuffle([...ANSWERS]).slice(0, 2) },
  };
}

/** the courses that can be chosen for the next stretch: [course, its number]. Nobody goes through the same kind twice running */
export const choices = (courses, left) => courses.map((c, i) => [c, i]).filter(([c]) => c.theme !== left);

// ------------------------------------------------------------ how fast
export const SPEED = 1.5; // metres a second with a hero beside it
export const NEAR = 6; // metres within which a foe slows it down
export const WITH = 10; // and within which a hero keeps it company
const DRAG = 0.1;
const LEAST = 0.35;
const ALONE = 0.6;

/** what so many foes close by leave of its strength */
export const strengthAmid = (foes) => Math.max(LEAST, 1 - foes * DRAG);

/** metres a second */
export const paceOf = ({ foes, company, sign = SIGNS.still }) =>
  SPEED * strengthAmid(foes) * (company ? 1 : ALONE) * (sign.pace || 1);

// ------------------------------------------------------------ the hull: port, starboard, keel, each from 1 down to 0
export const PARTS = ['port', 'starboard', 'keel'];
export const SOUND = [1, 1, 1];
/** points of life in a part, for one hero */
export const HULL = 260;
const MEND = 0.075; // of a part, by one hero in a second

/** the part that takes the blows now; -1 when the ferry is lost */
export const partAt = (hull) => hull.findIndex((v) => v > 0);
export const isLost = (hull) => partAt(hull) < 0;

/** one blow. It never goes through into the next part */
export function struck(hull, damage, heads) {
  const i = partAt(hull);
  return hull.map((v, k) => (k === i ? Math.max(0, v - damage / (HULL * crewFor(heads).hull)) : v));
}

/** so many heroes at work for so long. What is broken stays broken */
export function mended(hull, hands, dt) {
  const i = partAt(hull);
  return hull.map((v, k) => (k === i ? Math.min(1, v + MEND * hands * dt) : v));
}

/** in the yard at a lock: one broken part is given back, the last that broke, and all others are made whole */
export function refitted(hull) {
  const broken = hull.lastIndexOf(0);
  return hull.map((v, k) => (v > 0 || k === broken ? 1 : 0));
}

// ------------------------------------------------------------ oil
export const FILL = 7; // seconds a cask needs with one hero beside it
export const HOLD = 5; // metres that count as beside it
const HELP = 0.35;

/** how much of a cask runs in, in this time */
export const poured = (heroes, dt) => (heroes ? ((1 + HELP * (heroes - 1)) * dt) / FILL : 0);

// ------------------------------------------------------------ waves
const FEW = 2; // so many foes are left when the next group comes
const LATE = 18; // seconds after which it comes anyway
const BREATH = 4; // but never sooner than this
export const PATIENCE = 60; // seconds at a landing before full waves come

/**
 * does the next group come now? left: foes that stand or are about to; more: those who would come; waited: seconds
 * since the last; crowd: the most there may be; slow: how much longer they take while the ferry lies still
 */
export const comesNow = ({ left, more, waited, crowd, slow = 1 }) =>
  waited > BREATH * slow && (left <= FEW || (waited > LATE * slow && left + more <= crowd));

/** half of a group, for a ferry that lies still. At least one */
export const halfOf = (wave) => wave.filter((_, i) => i % 2 === 0);

// ------------------------------------------------------------ the star
/** where the ram stands after so much more work: { turn, done } with done from 0 to 1. turn is TURNS.length when free */
export function rammed(turn, done, foes, dt) {
  if (turn >= TURNS.length) return { turn, done: 1 };
  const now = done + (strengthAmid(foes) * dt) / TURNS[turn].last;
  return now < 1 ? { turn, done: now } : { turn: turn + 1, done: 0 };
}
