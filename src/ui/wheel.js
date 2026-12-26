// The emote wheel. Hold its key, point, let go; or tap the key and take one with a click. The game goes on under it.
// What lies on it is chosen in screens/emotes.js.
import { G } from '../core/state.js';
import { input } from '../core/input.js';
import { audio } from '../core/audio.js';
import { clamp, hypot, sector } from '../core/utils.js';
import { express, signOf, wheelOf } from '../game/emotes.js';
import { $, el, img, markup, press } from './parts.js';
import { page, stack } from './page.js';
import { tr } from '../lang/index.js';

const TAP = 250; // ms: a key let go sooner leaves the wheel open
const HUB = 0.17; // the middle, where nothing is chosen, as a share of the width
const BEYOND = 0.72; // a finger farther out than this closes it
const SLIP = 8; // px the mouse has to move before it points at anything
const LEAN = 0.4; // how far the right stick has to lean

/** the round of pictures, here and on the screen where it is filled. place(id, i) writes what stands in one place */
export const dial = (wheel, place, hub) => markup`
  <div class="dial">
    ${wheel
      .map((id, i) => {
        const a = (i / wheel.length) * Math.PI * 2;
        const at = `left:${(50 + Math.sin(a) * 36).toFixed(2)}%;top:${(50 - Math.cos(a) * 36).toFixed(2)}%`;
        return place(id, i, at);
      })
      .join('')}
    ${hub}
  </div>
`;

let box = null;
let wheel = [];
let pick = null; // the place pointed at
let since = 0;
let from = null; // where the mouse was when it opened
let pushed = false; // the key, one frame ago
let leaned = false; // the stick has chosen something

const isOpen = () => !!box && !box.hidden;

const allowed = () =>
  (G.mode === 'run' || G.mode === 'hub') &&
  !stack.length &&
  !G.paused &&
  !G.swap &&
  !G.cine &&
  !G.cutscene &&
  (!G.player.dead || G.net.live); // who is down can still call for help

const width = () => $('.dial', box).getBoundingClientRect();

function point(i) {
  if (i !== null && !wheel[i]) i = null; // an empty place
  if (i === pick) return;
  pick = i;
  box.querySelectorAll('.sign').forEach((e, k) => e.classList.toggle('on', k === i));
  const sign = i === null ? null : signOf(wheel[i]);
  $('.hub b', box).textContent = sign ? sign.name : '';
  $('.hub', box).classList.toggle('named', !!sign);
  if (sign) audio.play('ui', { v: 0.25 });
}

/** the place under a point of the screen; far: how many widths from the middle */
function under(x, y) {
  const r = width();
  const dx = x - r.x - r.width / 2;
  const dy = y - r.y - r.height / 2;
  const far = hypot(dx, dy) / r.width;
  return { far, i: far < HUB ? null : sector(dx, dy, wheel.length) };
}

function listen(ui) {
  const move = (e) => {
    if (from && hypot(e.clientX - from.x, e.clientY - from.y) < SLIP) return;
    from = null;
    point(under(e.clientX, e.clientY).i);
  };
  box.addEventListener('pointermove', move);
  box.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    from = null;
    move(e);
  });
  // Safari sends mouse events after a touch, whatever became of the pointer event. The wheel is closed by then, so they
  // would strike the ground under it, and the hero with them
  box.addEventListener('touchend', (e) => e.cancelable && e.preventDefault());
  box.addEventListener('pointerup', (e) => {
    const { far } = under(e.clientX, e.clientY);
    if (e.button === 2 || (e.pointerType === 'touch' && far > BEYOND)) {
      ui.closeWheel();
    } else if (far < HUB) {
      ui.closeWheel();
      ui.emotes();
    } else {
      ui.takeSign();
    }
  });
}

export const EMOTE_WHEEL = {
  buildWheel() {
    box = el('<div id="wheel" hidden></div>');
    page.root.insertBefore(box, $('#modals'));
    listen(this);
    press($('#hud .emo0'), (e) => {
      e.currentTarget?.blur?.();
      if (isOpen()) this.closeWheel();
      else if (allowed()) this.openWheel();
    });
  },

  get wheelOpen() {
    return isOpen();
  },

  openWheel() {
    wheel = wheelOf(G.settings.wheel);
    pick = null;
    leaned = false;
    since = performance.now();
    box.innerHTML = dial(
      wheel,
      (id, i, at) => `<span class="sign ${id ? '' : 'none'}" style="${at}">${id ? img(signOf(id).icon) : ''}</span>`,
      `<span class="hub"><small>${tr('ui.emotes.change')}</small><b></b></span>`,
    );
    box.hidden = false;
    // under the mouse, so that every place is equally near. A finger or a stick gets it in the middle
    const mouse = !input.pad && !input.touch;
    const z = this.zoom || 1;
    const half = width().width / 2 + 8;
    const x = mouse ? clamp(input.sx, half, Math.max(half, innerWidth - half)) : innerWidth / 2;
    const y = mouse ? clamp(input.sy, half, Math.max(half, innerHeight - half)) : innerHeight / 2;
    from = mouse ? { x: input.sx, y: input.sy } : null;
    box.firstChild.style.left = `${x / z}px`;
    box.firstChild.style.top = `${y / z}px`;
    audio.play('cardUp', { v: 0.5 });
  },

  closeWheel() {
    if (box) box.hidden = true;
  },

  /** what is pointed at is done */
  takeSign() {
    const id = pick === null ? null : wheel[pick];
    this.closeWheel();
    if (id && !express(G.player, id)) audio.play('uiNo', { v: 0.4 });
  },

  /** once a frame: the key, and the right stick */
  tickWheel() {
    const held = !!input.held.emote && !stack.length;
    const now = held && !pushed;
    const up = !held && pushed;
    pushed = held;
    if (!isOpen()) {
      if (now && allowed()) this.openWheel();
      return;
    }
    if (!allowed() || now) {
      this.closeWheel();
      return;
    }
    if (input.pad && !input.touch) {
      const on = hypot(input.aimX, input.aimY) > LEAN;
      if (on) point(sector(input.aimX, -input.aimY, wheel.length));
      // opened with a tap: letting the stick go takes what it pointed at
      else if (leaned && !held) {
        this.takeSign();
        return;
      }
      leaned = on;
    }
    if (up && pick !== null) this.takeSign();
    else if (up && performance.now() - since > TAP) this.closeWheel();
  },
};
