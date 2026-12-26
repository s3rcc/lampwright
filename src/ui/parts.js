// Small pieces every screen is made of. Rule of the house: picture first, number second, sentence last.
import { G } from '../core/state.js';
import { input } from '../core/input.js';
import { fetchAhead, SOON, SOMEDAY } from '../core/ahead.js';
import { icon, dressAtlas } from './icons.js';
import { tr } from '../lang/index.js';

const byName = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k.slice(k.lastIndexOf('/') + 1, -5), v]));

// Two packs of the same pictures. "forged" is baked by the forges in tools/; "print" is every one of those pulled again as a
// hand-cut block print by tools/print/pack.py. Only the pack in use is ever fetched.
const PACKS = {
  forged: {
    icons: byName(import.meta.glob('../assets/icons/*.webp', { eager: true, query: '?url', import: 'default' })),
    scenes: byName(import.meta.glob('../assets/ui/scene-*.webp', { eager: true, query: '?url', import: 'default' })),
    arcana: byName(import.meta.glob('../assets/arcana/*.webp', { eager: true, query: '?url', import: 'default' })),
    pics: byName(import.meta.glob('../assets/portraits/*/*.webp', { eager: true, query: '?url', import: 'default' })),
  },
  print: {
    icons: byName(import.meta.glob('../assets/print/icons/*.webp', { eager: true, query: '?url', import: 'default' })),
    scenes: byName(
      import.meta.glob('../assets/print/ui/scene-*.webp', { eager: true, query: '?url', import: 'default' }),
    ),
    arcana: byName(
      import.meta.glob('../assets/print/arcana/*.webp', { eager: true, query: '?url', import: 'default' }),
    ),
    pics: byName(
      import.meta.glob('../assets/print/portraits/*/*.webp', { eager: true, query: '?url', import: 'default' }),
    ),
  },
};
export const ART = Object.keys(PACKS).reverse();

/** the pictures in use. A name the pack does not have stays forged */
export const ICONS = { ...PACKS.forged.icons };
const SCENES = { ...PACKS.forged.scenes };
const ARCANA = { ...PACKS.forged.arcana };
const PICS = { ...PACKS.forged.pics };
let pack = 'forged';

/** change every picture of the interface, those on the screen too. Frames follow by the class (print.css) */
export const usePack = (k) => {
  if (!PACKS[k]) k = 'print';
  if (k === pack) return;
  pack = k;
  const now = new Map();
  for (const [use, kind] of [
    [ICONS, 'icons'],
    [SCENES, 'scenes'],
    [ARCANA, 'arcana'],
    [PICS, 'pics'],
  ]) {
    for (const [n, u] of Object.entries(PACKS[k][kind])) {
      now.set(use[n], u);
      use[n] = u;
    }
  }
  document.documentElement.classList.toggle('print', k === 'print');
  for (const m of document.images) {
    const u = now.get(m.getAttribute('src'));
    if (u) m.src = u;
  }
  dressAtlas(ICONS);
};

export const $ = (s, r = document) => r.querySelector(s);

/**
 * f when b is pressed, by mouse, key or finger. A phone sends no click for a finger that comes down while another holds
 * the stick, nor for the first one after a drag, so a button used in a fight listens to the finger itself
 */
export const press = (b, f) => {
  b.onclick = f;
  b.addEventListener('touchend', (e) => {
    e.preventDefault(); // no click on top of it
    const t = e.changedTouches[0];
    if (b.contains(document.elementFromPoint(t.clientX, t.clientY))) f(e);
  });
};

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

/** a photograph of a real model: h_hero (bust), f_hero_aspect (the figure with that weapon), weapon_aspect, foe or boss id */
export const pic = (id, k = '') =>
  `<img class="pic ${k}" alt="" draggable="false" decoding="async" loading="lazy" src="${PICS[id] || ''}">`;

/** the country behind a figure: ember, tide, storm, frost, moth, thorn, dawn, night, wick or forge */
export const scene = (id, k = 'sc') =>
  `<img class="${k}" alt="" draggable="false" decoding="async" src="${SCENES['scene-' + id]}">`;

/** pictures fetched before they are shown. Held on to, or a browser lets go of them and asks the server again */
let held = new Map();
const hold = (url, fetchPriority = 'low') => {
  if (!held.has(url)) {
    const m = Object.assign(new Image(), { fetchPriority });
    const done = new Promise((r) => {
      m.onload = r;
      m.onerror = () => {
        held.delete(url);
        r();
      };
    });
    m.src = url;
    held.set(url, { m, done });
  }
  return held.get(url).done;
};

/** fetch the pictures of the pack in use, so no menu ever opens with holes in it: first what menus are made of, then the rest */
export const warm = () => {
  const mine = (held = new Map()); // another pack: what still waits of the old one is not fetched any more
  const face = (k) => k[1] === '_'; // heroes and the people of the isle
  const all = Object.keys(PICS);
  const soon = [...Object.values(ICONS), ...all.filter(face).map((k) => PICS[k]), ...Object.values(SCENES)];
  const rest = [...Object.values(ARCANA), ...all.filter((k) => !face(k)).map((k) => PICS[k])];
  for (const u of soon) fetchAhead(SOON, () => mine === held && hold(u));
  for (const u of rest) fetchAhead(SOMEDAY, () => mine === held && hold(u));
};

/** a star is near: fetch the cards of that suit now */
export const warmStar = (id) => {
  for (const k in ARCANA) if (k.startsWith(id + '-')) hold(ARCANA[k], 'auto');
};

export const time = (s) => `${(s / 60) | 0}:${String((s % 60) | 0).padStart(2, '0')}`;

export const purse = () =>
  markup`
    <div class="purses">
      <span>${img('ash')}${tr('parts.purse.ash', { ash: G.save.ash })}</span>
      <span>${img('shard')}${tr('parts.purse.starshards', { shards: G.save.shards })}</span>
    </div>
  `;

// ------------------------------------------------------------ keys: the glyph follows the device in hand
export const KEY = {
  attack: ['lmb', 'X'],
  special: ['rmb', 'Y'],
  cast: ['Q', 'B'],
  dash: [tr('parts.key.dash.0'), 'A'],
  nova: ['F', 'RT'],
  interact: ['E', 'RB'],
  swap: ['R', 'LB'],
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
  maxHp: ['heart', tr('parts.stat.maxHp.1')],
  maxLumen: ['lumen', tr('parts.stat.maxLumen.1')],
  lumRegen: ['vial', tr('parts.stat.lumRegen.1')],
  speed: ['speed', tr('parts.stat.speed.1'), pc],
  dashes: ['dash', tr('parts.stat.dashes.1')],
  all: ['might', tr('parts.stat.all.1'), pc],
  attack: ['attack', tr('parts.stat.attack.1'), pc],
  special: ['special', tr('parts.stat.special.1'), pc],
  cast: ['cast', tr('parts.stat.cast.1'), pc],
  castR: ['area', tr('parts.stat.castR.1'), pc],
  omega: ['omega', 'Ω damage', pc],
  omCost: ['lumen', 'Ω cost', pc, -1],
  nova: ['nova', tr('parts.stat.nova.1'), pc],
  novaGain: ['nova', tr('parts.stat.novaGain.1'), pc],
  crit: ['eye', tr('parts.stat.crit.1'), pc],
  backstab: ['thief', tr('parts.stat.backstab.1'), pc],
  armor: ['shield', tr('parts.stat.armor.1'), pc],
  dodge: ['cloak', tr('parts.stat.dodge.1'), pc],
  roomBarrier: ['bell', tr('parts.stat.roomBarrier.1')],
  roomHeal: ['well', tr('parts.stat.roomHeal.1')],
  killHeal: ['drop', tr('parts.stat.killHeal.1')],
  lumHit: ['lumen', tr('parts.stat.lumHit.1')],
  luck: ['star', tr('parts.stat.luck.1'), pc],
  rerolls: ['dice', tr('parts.stat.rerolls.1')],
  gold: ['gold', tr('parts.stat.gold.1'), pc],
  reach: ['reach', tr('parts.stat.reach.1'), pc],
  atkSpeed: ['bolt', tr('parts.stat.atkSpeed.1'), pc],
  kb: ['temper', tr('parts.stat.kb.1'), pc],
  far: ['reach', tr('parts.stat.far.1'), pc],
  near: ['might', tr('parts.stat.near.1'), pc],
  f_knives: ['attack', tr('parts.stat.f_knives.1')],
  f_cold: ['frost', tr('parts.stat.f_cold.1'), 9],
  f_wax: ['wick', tr('parts.stat.f_wax.1'), pc],
  f_spade: ['clock', tr('parts.stat.f_spade.1'), pc],
  f_brisk: ['haste', tr('parts.stat.f_brisk.1'), pc],
  thrall: ['skull', tr('parts.stat.thrall.1'), pc],
  critDmg: ['eye', tr('parts.stat.critDmg.1'), pc],
  trMax: ['dawn', tr('parts.stat.trMax.1'), 0],
  castDur: ['clock', tr('parts.stat.castDur.1'), pc],
  castHaste: ['clock', tr('parts.stat.castHaste.1'), pc, -1],
  castRate: ['cast', tr('parts.stat.castRate.1'), pc],
  wallSlam: ['weight', tr('parts.stat.wallSlam.1')],
  markCrit: ['mark', 'Marked: critical', pc],
  vsArmor: ['shield', tr('parts.stat.vsArmor.1'), pc],
  vsLow: ['skull', tr('parts.stat.vsLow.1'), pc],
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
      'f_lure',
      'f_encore',
      'f_balm',
      'f_well',
      'f_hay',
      'f_long',
      'f_tithe',
      'f_dirge',
      'f_parish',
      'f_all',
      'f_stead',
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
          ? chip(ic, `${tr('parts.chips.full')} ` + a, tr('parts.chips.sooner'), 'good')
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
 * of its rank, rank, r 0-5 its rarity: it shines in its colour, d, foot, v value, cls }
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
    <button class="tarot r${o.r || 0} ${o.r === undefined ? '' : 'lit'} ${o.art ? 'fig' : ''} ${o.cls || ''}" data-a="t" data-snd="${o.snd || 'take'}" data-v="${o.v ?? o.i}" data-key="${o.i + 1}" style="--c:${o.c};--i:${o.i}">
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
