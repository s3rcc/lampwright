// What a player can say without words: emotes, which the hero acts out, and emoji, a picture over their head.
// Neither decides anything. An emote ends as soon as the hero does something else, and guards nobody.
import { G } from '../core/state.js';
import { on } from '../core/events.js';
import { audio } from '../core/audio.js';
import { angDiff } from '../core/utils.js';
import { tr } from '../lang/index.js';

const list = (kind, prefix, entries) =>
  Object.fromEntries(
    Object.entries(entries).map(([id, more]) => [id, { name: tr(`emotes.${kind}.${id}`), icon: prefix + id, ...more }]),
  );

/**
 * time: seconds it takes; without one it goes on until the hero does something else.
 * turn: radians a second. beat: seconds between two sounds of hands or feet, and their pitch.
 * How each one looks is EMOTE_CLIPS in src/models/emotes.js. Saves and friends know them by id.
 */
export const EMOTES = list('act', 'act-', {
  wave: { time: 2.4 },
  bow: { time: 2.2 },
  cheer: { time: 2.5, beat: [0.42, 1.1] },
  clap: { time: 2.8, beat: [0.28, 1.9] },
  laugh: { time: 3 },
  sit: {},
  jig: { beat: [0.36, 1.25] },
  whirl: { turn: 6.5 },
  sway: {},
});

export const EMOJI = list('emoji', 'emo-', {
  grin: {},
  tears: {},
  weep: {},
  rage: {},
  gasp: {},
  sleep: {},
  love: {},
  cool: {},
  thumb: {},
});

/** either kind. No id may be in both */
export const signOf = (id) => own(EMOTES, id) || own(EMOJI, id) || null;
const own = (o, id) => (typeof id === 'string' && Object.hasOwn(o, id) ? o[id] : null);

// ------------------------------------------------------------ the wheel
/** what lies on it until the player chooses, clockwise from the top. Its length is how many places there are */
export const WHEEL = ['wave', 'grin', 'cheer', 'love', 'jig', 'tears', 'sit', 'thumb'];

/** the wheel as a save has it: one id or null for each place. An empty list is a player who never changed it */
export function wheelOf(saved) {
  if (!Array.isArray(saved) || !saved.length) return [...WHEEL];
  return WHEEL.map((_, i) => (signOf(saved[i]) && saved.indexOf(saved[i]) === i ? saved[i] : null));
}

/** the wheel with this id in this place. If it lay somewhere else, the two change places. null empties the place */
export function placed(wheel, place, id) {
  const next = [...wheel];
  const from = id === null ? -1 : wheel.indexOf(id);
  if (from >= 0) next[from] = wheel[place];
  next[place] = id;
  return next;
}

// ------------------------------------------------------------ acting it out
const CAMERA = Math.PI / 4; // the camera always looks from +x+z, and an emote is played to it

const SWING = 0.5; // seconds until a turn is at full speed

const free = (p) => !p.act && p.dashT <= 0 && !p.dead && !p.captor && p.locked <= 0 && !G.cutscene;

/** false: the hero has no hands for it now */
export function startEmote(p, id) {
  if (!own(EMOTES, id) || !free(p)) return false;
  p.emote = { id, t: 0, beat: 0 };
  return true;
}

export function stopEmote(p) {
  p.emote = null;
}

/** once a frame while one is under way. walking: the player moves the hero */
export function updateEmote(p, dt, walking) {
  const m = p.emote;
  const { time, turn, beat } = EMOTES[m.id];
  m.t += dt;
  if (walking || !free(p) || m.t > time) {
    stopEmote(p);
    return;
  }
  p.yaw += turn ? turn * Math.min(1, m.t / SWING) * dt : angDiff(p.yaw, CAMERA) * (1 - Math.exp(-10 * dt));
  if (beat && m.t >= m.beat) {
    m.beat += beat[0];
    audio.play('step', { v: 0.45, p: beat[1] });
  }
}

on('playerHurt', stopEmote);

// ------------------------------------------------------------ a picture over the head
const REST = 0.5; // seconds between two of one player

/** false: too soon after the last one */
export function showEmoji(hero, id) {
  if (!own(EMOJI, id) || G.real - (hero.emoji?.at ?? -REST) < REST) return false;
  hero.emoji = { id, at: G.real };
  audio.play('bell', { x: hero.x, z: hero.z, v: 0.3, p: 2 });
  return true;
}

/** something was chosen on the wheel */
export function express(p, id) {
  if (own(EMOTES, id)) return startEmote(p, id);
  if (!showEmoji(p, id)) return false;
  G.net.emoji(id);
  return true;
}
