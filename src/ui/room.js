// Who may stand where on the game screen. What points at the world (arrows at the edge, friends' names) moves about;
// what is fixed (panels, purses, life, buttons) does not. The moving things ask here and go round the fixed ones, so
// no place on the screen needs numbers of its own.
import { whenMoved } from './panel.js';

const FIXED =
  '.depth, .where.on, .pn, #hud .tr, .boss, .vitals, .vitals .life span, .vitals .wicks, .abil, .affs, .gauge, .blaze, .prompt, #net .ready, .acts button, .saved.on';
const FRESH = 400; // ms between two looks at the page
const GAP = 6;

let boxes = [];
let seen = -1e9;
let root = null;
whenMoved(() => {
  seen = -1e9;
});

const there = (e) =>
  !e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true, checkOpacity: true });

/** the fixed blocks, in the pixels the interface is laid out in (it is drawn larger on big screens) */
export function taken(zoom = 1) {
  const now = performance.now();
  if (now - seen < FRESH) return boxes;
  seen = now;
  root ||= document.querySelector('#ui');
  const wide = root.getBoundingClientRect().width || innerWidth;
  const s = innerWidth / zoom / wide; // some browsers report a zoomed page in its own pixels, some in the screen's
  boxes = [];
  for (const e of root.querySelectorAll(FIXED)) {
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || !there(e)) continue;
    boxes.push([r.left * s, r.top * s, r.right * s, r.bottom * s]);
  }
  return boxes;
}

const over = (x, y, w, h, b) => x + w > b[0] && x - w < b[2] && y + h > b[1] && y - h < b[3];

/** the box of something w and h to each side of its middle */
export const box = (x, y, w, h) => [x - w, y - h, x + w, y + h];

/**
 * The nearest free place to x, y for something w and h to each side of its middle, at least edge from the border.
 * others: boxes [left, top, right, bottom] of what has been placed already
 */
export function free(x, y, w, h, edge, zoom, others = []) {
  const W = innerWidth / zoom - w - edge;
  const H = innerHeight / zoom - h - edge;
  const L = w + edge;
  const T = h + edge;
  x = Math.min(W, Math.max(L, x));
  y = Math.min(H, Math.max(T, y));
  const all = [...taken(zoom), ...others];
  const first = all.find((b) => over(x, y, w, h, b));
  if (!first) return [x, y];
  // the way out is along the side of something: try the sides of everything, take the shortest walk
  let best = null;
  let far = Infinity;
  const xs = [x];
  const ys = [y];
  for (const b of all) {
    xs.push(b[0] - w - GAP, b[2] + w + GAP);
    ys.push(b[1] - h - GAP, b[3] + h + GAP);
  }
  for (const u of xs) {
    if (u < L || u > W) continue;
    for (const v of ys) {
      const d = Math.abs(u - x) + Math.abs(v - y);
      if (v < T || v > H || d >= far || all.some((b) => over(u, v, w, h, b))) continue;
      far = d;
      best = [u, v];
    }
  }
  return best || [x, y];
}
