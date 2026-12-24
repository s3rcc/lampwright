// What is painted over a player's card: fire while they burn, frost while they are cold, blood, sparks of a combo,
// ash when they are down and the gold that rises while they are raised. Hard pixels and few steps of light, after
// PixelFX like every effect of the game (render/tone.js does the same for the graphics card).
import { AFF } from '../../game/afflict.js';
import { clamp, css } from '../../core/utils.js';

const PIXEL = 2; // size of one of ours, in pixels of the page
const RATE = 1000 / 14; // ms between two pictures
const GOLD = '#ffc65a';
const ASH = '#b5a6c0';

const fract = (v) => v - Math.floor(v);
const hash = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const mix = (a, b, k) => a + (b - a) * k;

function noise(x, y) {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const u = x - i;
  const v = y - j;
  const a = u * u * (3 - 2 * u);
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), v * v * (3 - 2 * v));
}

/** 4 by 4 pattern that breaks up the border between two steps of light */
const WEAVE = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

/** [from this much light, share of the colour, share of white, how solid] */
const STEPS = [
  [0.2, 0.38, 0, 0.7],
  [0.38, 0.72, 0, 0.88],
  [0.58, 1, 0, 1],
  [0.78, 1, 0.45, 1],
  [0.93, 1, 0.9, 1],
];

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** light 0 to 1 at a pixel -> [red, green, blue, solid 0 to 255], or null where there is nothing */
export function toneOf(light, colour, x = 0, y = 0) {
  const v = light + WEAVE[(y & 3) * 4 + (x & 3)] * 0.14;
  const step = STEPS.findLast(([from]) => v >= from);
  if (!step) return null;
  const [, dark, white, solid] = step;
  return [...colour.map((c) => Math.round(mix(c * dark, 255, white))), Math.round(solid * 255)];
}

/** specks of size by size pixels that each go their own way: the light of one at x, y */
function specks(n, size, at) {
  return (x, y, t, s) => {
    for (let i = 0; i < n; i++) {
      const [px, py, light] = at(i, t, s);
      const dx = x - Math.floor(px);
      const dy = y - Math.floor(py);
      if (dx >= 0 && dy >= 0 && dx < size && dy < size) return light;
    }
    return 0;
  };
}

// ------------------------------------------------------------ what can be painted
// Each gives the light at pixel x, y at t seconds. s: { w, h, face, body, k: how much of it, 0 to 1 }
// face: where the picture ends, 0 on a phone, which has none. body: how far what befalls the hero reaches, which is the
// picture, or the whole card without one. Over the face fire may be tall; over the words it stays low, to keep them readable.

const tongues = (x, y, t, height) => {
  const up = height > 0 ? y / height : 9;
  return up > 1.4
    ? 0
    : noise(x * 0.32, y * 0.24 - t * 5) * 0.75 + noise(x * 0.7 + 9, y * 0.5 - t * 8) * 0.35 + 0.3 - up;
};

const PAINT = {
  /** burning: tall over the face, licking along the lower edge */
  fire(x, y, t, s) {
    const over = clamp((s.face + 4 - x) / 6, 0, 1);
    return tongues(x, s.h - 1 - y, t, mix(5 - (x / s.w) * 3, s.h * 0.72, over));
  },

  /** a combo: a low fire that grows with every step, and sparks flying off it */
  combo(x, y, t, s) {
    const spark = SPARKS(x, y, t, s);
    const fade = 1 - (x / s.w) * 0.6;
    return Math.max(spark, tongues(x, s.h - 1 - y, t, (2.5 + s.k * 6) * fade));
  },

  /** cold: crystals grown in from the edges, with a glint wandering over them. The name at the top stays free */
  frost(x, y, t, s) {
    const by = x < s.face;
    const low = s.h - 1 - y;
    const edge = by ? Math.min(x, low, y, s.face - x + 2) : Math.min(low, s.w - 1 - x);
    const over = by ? 1 : 0.45;
    const grown = noise(x * 0.55, y * 0.55) * 7 * over + 1 - edge;
    if (grown <= 0) return 0;
    const glint = fract((x + y) / 60 - t * 0.35) > 0.94 ? 0.35 : 0;
    return 0.3 + Math.min(0.4, grown * 0.11) + hash(x, y) * 0.16 + glint;
  },

  /** bleeding: running drops, about as many on a wide card as on a face */
  blood(x, y, t, s) {
    if (x > s.body || hash(x, 3) < clamp(1 - 9 / s.body, 0.4, 0.88)) return 0;
    const run = fract(t * (0.25 + hash(x, 1) * 0.3) + hash(x, 2)) * s.h * 1.4;
    if (y > run) return 0;
    const drop = run - y < 2;
    return drop ? 0.7 : clamp(0.55 - (run - y) / s.h, 0, 1);
  },

  /** any other affliction: motes of its colour circling the hero */
  haze: specks(12, 2, (i, t, s) => {
    const a = i * 2.4 + t * (0.8 + hash(i, 5));
    const r = 0.25 + hash(i, 6) * 0.25;
    return [s.body / 2 + Math.cos(a) * r * s.body, s.h / 2 + Math.sin(a) * r * s.h, 0.55 + 0.35 * Math.sin(t * 3 + i)];
  }),

  /** down: ash sinking past a face without colour */
  ash: specks(16, 1, (i, t, s) => {
    const f = fract(t * (0.1 + hash(i, 7) * 0.12) + hash(i, 8));
    const x = hash(i, 9) * s.w * 0.7 + Math.sin(t + i) * 1.5;
    return [x, f * s.h, 0.62 * (1 - f * 0.5)];
  }),

  /** being raised: gold filling the hero from below, as far as it has come */
  dawn(x, y, t, s) {
    if (x > s.body) return 0;
    const top = s.h * (1 - s.k) + noise(x * 0.4, t * 2) * 2;
    if (y < top) return 0;
    return y < top + 1.5 ? (s.face ? 0.95 : 0.5) : noise(x * 0.5, y * 0.35 + t * 2.5) * 0.42;
  },
};

const SPARKS = specks(14, 1, (i, t, s) => {
  if (i >= 3 + s.k * 11) return [-1, -1, 0];
  const f = fract(t * (0.5 + hash(i, 11) * 0.5) + hash(i, 12));
  const x = hash(i, 13) * s.w + Math.sin(t * 4 + i) * 1.5;
  return [x, s.h * (1 - f), 0.95 * (1 - f * 0.7)];
});

/** afflictions with a picture of their own; every other one is a haze */
const OWN = { scald: 'fire', chill: 'frost', bleed: 'blood' };

/**
 * what a card shows now, the last on top
 * @param {{dead: boolean, raised: number, ails: string[], heat: number}} now heat: step of the combo, 0 to 4
 * @returns {{paint: string, c?: string, k: number}[]} c: colour; without one the card's own for the combo
 */
export function layersOf({ dead, raised, ails, heat }) {
  if (dead) {
    const rising = raised > 0.01 ? [{ paint: 'dawn', c: GOLD, k: Math.round(raised * 20) / 20 }] : [];
    return [{ paint: 'ash', c: ASH, k: 1 }, ...rising];
  }
  const combo = heat > 0 ? [{ paint: 'combo', k: heat / 4 }] : [];
  return [...combo, ...ails.map((id) => ({ paint: OWN[id] || 'haze', c: css(AFF[id].c), k: 1 }))];
}

function paint(ctx, layers, t, face) {
  const { width: w, height: h } = ctx.canvas;
  const image = ctx.createImageData(w, h);
  for (const { paint: name, colour, k } of layers) {
    const s = { w, h, face, body: face || w, k };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const tone = toneOf(PAINT[name](x, y, t, s), colour, x, y);
        if (tone) image.data.set(tone, (y * w + x) * 4);
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}

/** the painter of one card. draw() may be called every frame: it works only when something is to be seen */
export function createCardFx(canvas, face) {
  const ctx = canvas.getContext('2d');
  let shown = '';
  let layers = [];
  let edge = 0;
  let next = 0;
  // the display may still be hidden when something begins, and a panel grows and shrinks
  new ResizeObserver(() => (shown = null)).observe(canvas);

  /** sizes and colours are read from the page, so only when something begins or ends */
  function begin(now) {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth / PIXEL));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight / PIXEL));
    edge = face.offsetWidth && Math.round((face.offsetLeft + face.offsetWidth - canvas.offsetLeft) / PIXEL);
    const own = getComputedStyle(canvas).getPropertyValue('--k').trim() || GOLD;
    layers = now.map((l) => ({ ...l, colour: channels(l.c || own) }));
  }

  return {
    draw({ still, hidden, ...state }) {
      const now = hidden ? [] : layersOf(state);
      const key = now.map((l) => l.paint + l.c + l.k).join();
      const time = performance.now();
      if (key !== shown) {
        shown = key;
        canvas.hidden = !now.length;
        if (now.length) begin(now);
        next = 0;
      }
      if (!now.length || time < next) return;
      next = still ? Infinity : time + RATE;
      paint(ctx, layers, still ? 1 : time / 1000, edge);
    },
  };
}
