// Small pieces every screen is made of. Rule of the house: picture first, number second, sentence last.
import { G } from '../core/state.js';
import { input } from '../core/input.js';
import { icon } from './icons.js';

const byName = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k.slice(k.lastIndexOf('/') + 1, -5), v]));

export const ICONS = byName(
  import.meta.glob('../assets/icons/*.webp', { eager: true, query: '?url', import: 'default' }),
);

const SCENES = byName(import.meta.glob('../assets/ui/scene-*.webp', { eager: true, query: '?url', import: 'default' }));

const ARCANA = byName(import.meta.glob('../assets/arcana/*.webp', { eager: true, query: '?url', import: 'default' }));

const PICS = byName(
  import.meta.glob('../assets/portraits/*/*.webp', { eager: true, query: '?url', import: 'default' }),
);

export const $ = (s, r = document) => r.querySelector(s);

const tidy = new WeakMap();

/** page markup laid out over several lines. Line breaks and indents in the source never reach the page */
export const markup = (parts, ...values) => {
  let p = tidy.get(parts);
  if (!p) {
    p = parts.map((t) => t.replace(/\n\s*/g, ''));
    tidy.set(parts, p);
  }
  return p.reduce((out, t, i) => `${out}${values[i - 1]}${t}`);
};

export const el = (h) => {
  const t = document.createElement('template');
  t.innerHTML = h.trim();
  return t.content.firstElementChild;
};

/** a forged icon; names without one fall back to the flat drawing in the given colour */
export const img = (n, c = '#ffe9c4', k = '') =>
  `<img class="ic ${k}" alt="" draggable="false" decoding="async" src="${ICONS[n] || icon(n, c)}">`;

/** a photograph of a real model: h_hero (bust), f_hero (figure), weapon_aspect, foe or boss id */
export const pic = (id, k = '') =>
  `<img class="pic ${k}" alt="" draggable="false" decoding="async" loading="lazy" src="${PICS[id] || ''}">`;

/** fetch icons while nothing is happening, so no menu ever opens with holes in it */
export const warm = () => {
  const l = [
    ...Object.values(ICONS),
    ...Object.keys(PICS)
      .filter((k) => k[1] === '_')
      .map((k) => PICS[k]),
    ...Object.values(SCENES),
  ];
  const next = () => {
    for (const u of l.splice(0, 12)) new Image().src = u;
    if (l.length) setTimeout(next, 120);
  };
  setTimeout(next, 400);
};

/** a star is near: fetch the cards of that suit */
export const warmStar = (id) => {
  for (const k in ARCANA) if (k.startsWith(id + '-')) new Image().src = ARCANA[k];
};

export const time = (s) => `${(s / 60) | 0}:${String((s % 60) | 0).padStart(2, '0')}`;

export const purse = () =>
  markup`
    <div class="purses">
      <span>${img('ash')}<b>${G.save.ash}</b>Ash</span>
      <span>${img('shard')}<b>${G.save.shards}</b>Starshards</span>
    </div>
  `;

// ------------------------------------------------------------ keys: the glyph follows the device in hand
export const KEY = {
  attack: ['lmb', 'X'],
  special: ['rmb', 'Y'],
  cast: ['Q', 'B'],
  dash: ['Space', 'A'],
  nova: ['F', 'RT'],
  interact: ['E', 'RB'],
};

export const key = (a) => {
  const [k, p] = KEY[a];
  return input.touch
    ? img(a, '', 'glyph')
    : input.pad
      ? `<kbd class="pad">${p}</kbd>`
      : ICONS[k]
        ? img(k, '', 'glyph')
        : `<kbd>${k}</kbd>`;
};

key.has = (a) => a in KEY;

// ------------------------------------------------------------ what an upgrade does, read from the upgrade itself
const pc = 1;

const STAT = {
  maxHp: ['heart', 'Life'],
  maxLumen: ['lumen', 'Lumen'],
  lumRegen: ['vial', 'Lumen a second'],
  speed: ['speed', 'Speed', pc],
  dashes: ['dash', 'Dash'],
  all: ['might', 'All damage', pc],
  attack: ['attack', 'Attack', pc],
  special: ['special', 'Special', pc],
  cast: ['cast', 'Cast', pc],
  castR: ['area', 'Cast size', pc],
  omega: ['omega', 'Ω damage', pc],
  omCost: ['lumen', 'Ω cost', pc, -1],
  nova: ['nova', 'Nova', pc],
  novaGain: ['nova', 'Nova charge', pc],
  crit: ['eye', 'Critical', pc],
  backstab: ['thief', 'Backstab', pc],
  armor: ['shield', 'Defense', pc],
  dodge: ['cloak', 'Dodge', pc],
  roomBarrier: ['bell', 'Hit blocked'],
  roomHeal: ['well', 'Life a chamber'],
  killHeal: ['drop', 'Life a kill'],
  lumHit: ['lumen', 'Lumen a hit'],
  luck: ['star', 'Rare gifts', pc],
  rerolls: ['dice', 'Rerolls'],
  gold: ['gold', 'Glints', pc],
  reach: ['reach', 'Reach', pc],
  atkSpeed: ['bolt', 'Attack speed', pc],
  kb: ['temper', 'Knockback', pc],
  far: ['reach', 'Far damage', pc],
  near: ['might', 'Close damage', pc],
  f_knives: ['attack', 'Knives'],
  f_cold: ['frost', 'The wave chills', 9],
  f_hail: ['frost', 'Chill arrows'],
  f_coil: ['storm', 'Bolt every hit', 9],
  f_omcrit: ['eye', 'Ω always crits', 9],
  f_stun: ['dizzy', 'Stuns', 9],
  critDmg: ['eye', 'Crit damage', pc],
  trMax: ['dawn', 'Trait limit', 0],
  castDur: ['clock', 'Cast lasts', pc],
  castHaste: ['clock', 'Cast cooldown', pc, -1],
  castRate: ['cast', 'Cast rate', pc],
  wallSlam: ['weight', 'Wall slam'],
  markCrit: ['mark', 'Marked: critical', pc],
  vsArmor: ['shield', 'To armour', pc],
  vsLow: ['skull', 'To the wounded', pc],
  // the rest are things a number would not explain
  ...Object.fromEntries(
    [
      'f_ring',
      'f_flame',
      'f_start',
      'f_last',
      'f_veil',
      'f_burst',
      'f_begin',
      'f_spite',
      'f_mend',
      'f_riposte',
      'f_calm',
      'f_heart',
      'f_more',
      'f_nave',
      'f_hymn',
      'f_hay',
      'f_long',
      'lowGuard',
    ].map((k) => [k, 0]),
  ),
};

export const chip = (ic, v, t, k = '') => `<span class="chip ${k}">${img(ic)}${v ? `<b>${v}</b>` : ''}${t}</span>`;

export function chips(o) {
  if (!o.st) return '';
  const s = new Proxy({}, { get: (t, k) => t[k] || 0 });
  o.st(s);
  return Object.keys(s)
    .map((k) => {
      if (STAT[k] === 0) return '';
      const [ic, t, f, d = 1] = STAT[k] || ['passive', k];
      const v = s[k];
      const a = Math.abs(v);
      return f === 9
        ? chip(ic, '', t, 'good')
        : k === 'trMax' && v < 0
          ? chip(ic, 'Full ' + a, 'sooner', 'good')
          : chip(
              ic,
              (v > 0 ? '+' : '−') + (f ? Math.round(a * 100) + '%' : +a.toFixed(1)),
              t,
              v * d > 0 ? 'good' : 'bad',
            );
    })
    .join('');
}

/** five studs, some lit */
export const studs = (n, max = 5, k = '') =>
  markup`
    <span class="studs ${k}">
      ${Array.from({ length: max }, (_, i) => `<i${i < n ? ' class="y"' : ''}></i>`).join('')}
    </span>
  `;

export const price = (ic, n, have) => `<span class="price ${have >= n ? '' : 'poor'}">${img(ic)}<b>${n}</b></span>`;

/** numbers in a sentence stand out */
export const bold = (t) => t.replace(/(\d) s\b/g, '$1\u00a0s').replace(/([+−-]?\d[\d.]*%?)/g, '<b>$1</b>');

// ------------------------------------------------------------ tarot: every choice in the game is a card on the table
const ROMAN = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII',
  'XIII',
  'XIV',
  'XV',
  'XVI',
  'XVII',
  'XVIII',
  'XIX',
  'XX',
  'XXI',
  'XXII',
];

/**
 * o: { i place in the hand, art ['star-pose', …] a painted beast, or scene + icon, badge, no, name, c colour
 * of its rank, rank, r 0-5, d, foot, v value, cls }
 */
const face = (o) =>
  o.art
    ? o.art
        .map(
          (a, i) =>
            `<img class="sc${o.art.length > 1 ? ' half' + i : ''}" alt="" draggable="false" src="${ARCANA[a]}">`,
        )
        .join('')
    : `<img class="sc" alt="" draggable="false" src="${SCENES['scene-' + o.scene]}">${img(o.icon, o.c, 'em')}`;

export const tarot = (o) =>
  markup`
    <button class="tarot r${o.r || 0} ${o.art ? 'fig' : ''} ${o.cls || ''}" data-a="t" data-v="${o.v ?? o.i}" data-key="${o.i + 1}" style="--c:${o.c};--i:${o.i}">
      <span class="face">
        ${face(o)}
        <i class="fr"></i>
        <i class="no">${ROMAN[o.no % 22]}</i>
        ${o.badge ? `<i class="bdg">${img(o.badge)}</i>` : ''}
      </span>
      <b class="nm">${o.name}</b>
      ${o.rank ? `<em class="rk1">${o.rank}</em>` : ''}
      <span class="d">${o.d}</span>
      ${o.foot ? `<span class="ft">${o.foot}</span>` : ''}${o.seal ? '<i class="seal"></i>' : ''}
    </button>
  `;

export const hand = (l) =>
  `<div class="hand" style="--n:${l.length}">${l.map((o, i) => tarot({ i, ...o })).join('')}</div>`;
