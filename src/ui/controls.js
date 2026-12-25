// Where the stick and the touch buttons stand, how large and how solid they are. Their first places are in touch.css;
// only what a player changed is kept in the settings and written over them.
import { G } from '../core/state.js';
import { clamp } from '../core/utils.js';

/** every control that can be moved */
export const CONTROLS = ['stick', 'attack', 'special', 'cast', 'dash', 'nova', 'interact', 'swap'];

/** how much smaller and larger one may become. The smallest is still wide enough for a thumb */
export const SIZE = { least: 0.7, most: 1.8 };

/** how solid all of them are in a new save (settings.pads), 0 to 1 */
export const SOLID = 0.5;

const upright = matchMedia('(orientation: portrait)');

/** a phone held upright has a layout of its own */
export const way = () => (upright.matches ? 'tall' : 'wide');
export const onTurn = (f) => upright.addEventListener('change', f);

const within = (v, least, most) => (Number.isFinite(v) ? clamp(v, least, most) : null);

/** a place along one side, counted from the nearer end: below 0 from the far one. So it fits a phone of another size */
export const anchored = (v, length) => Math.round(v > length / 2 ? Math.min(v - length, -1) : v);

/** what a save says about one control; what is missing or makes no sense is null, and the first look stays */
export function chosen(layout, side, id) {
  const { x, y, size, show } = Object(layout?.[side]?.[id]);
  return {
    x: within(x, -4000, 4000),
    y: within(y, -4000, 4000),
    size: within(size, SIZE.least, SIZE.most),
    show: within(show, 0, 1),
  };
}

/** changes one control in the layout and leaves the rest of it as it was */
export function changed(layout, side, id, more) {
  return { ...layout, [side]: { ...layout?.[side], [id]: { ...layout?.[side]?.[id], ...more } } };
}

const place = (v) => (v < 0 ? `calc(100% - ${-v}px)` : `${v}px`);
/** even at 0 a trace of them stays */
const solid = (v) => 0.15 + v * 0.85;

/** writes the chosen look on the page. parts: the element of each control, root: the whole interface */
export function dressControls(parts, root) {
  const { layout, pads } = G.settings;
  root.style.setProperty('--pads', solid(pads ?? SOLID));
  for (const id of CONTROLS) {
    const { x, y, size, show } = chosen(layout, way(), id);
    const put = (name, v, text = v) =>
      v === null ? parts[id].style.removeProperty(name) : parts[id].style.setProperty(name, text);
    put('--x', x, place(x));
    put('--y', y, place(y));
    put('--k', size);
    put('--pads', show, solid(show));
  }
}
