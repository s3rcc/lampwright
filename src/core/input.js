import { hypot } from './utils.js';

// Actions: attack special cast dash nova interact swap emote build pause
const KEYS = {
  KeyQ: 'cast',
  Space: 'dash',
  ShiftLeft: 'dash',
  KeyF: 'nova',
  KeyE: 'interact',
  KeyB: 'emote',
  KeyR: 'swap',
  Tab: 'build',
  Escape: 'pause',
};

const PAD = {
  2: 'attack',
  3: 'special',
  1: 'cast',
  0: 'dash',
  7: 'nova',
  5: 'interact',
  8: 'build',
  9: 'pause',
  13: 'emote', // down on the cross
  4: 'swap',
};

export const input = {
  mx: 0,
  my: 0,
  sx: 0,
  sy: 0,
  held: {},
  since: {},
  pressed: {},
  pad: false,
  aimX: 0,
  aimY: 0,
  keys: {},
  touch: false,
  tx: 0,
  ty: 0,

  down(a) {
    if (!this.held[a]) {
      this.pressed[a] = 0.16;
      this.since[a] = 0;
    }
    this.held[a] = true;
  },

  up(a) {
    this.held[a] = false;
  },

  /** for how long a button has been down without a break, in s */
  heldFor(a) {
    return this.held[a] ? this.since[a] : 0;
  },

  /** consume a buffered press */
  take(a) {
    if (this.pressed[a] > 0) {
      this.pressed[a] = 0;
      return true;
    }
    return false;
  },

  /** gamepad rumble; silently ignored where unsupported */
  rumble(ms, strong = 0.6, weak = 0.3) {
    if (!this.pad) return;
    for (const p of navigator.getGamepads?.() ?? []) {
      p?.vibrationActuator
        ?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })
        ?.catch?.(() => {});
    }
  },

  clear() {
    this.held = {};
    this.pressed = {};
    this.keys = {};
  },

  update(dt) {
    for (const a in this.held) if (this.held[a]) this.since[a] += dt;
    for (const a in this.pressed) if (this.pressed[a] > 0) this.pressed[a] -= dt;
    const k = this.keys;
    let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    let y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    const gp = navigator.getGamepads
      ? [...navigator.getGamepads()].find((g) => g && g.connected && g.mapping === 'standard')
      : null;
    if (gp) {
      const [lx, ly, rx, ry] = gp.axes;
      if (hypot(lx, ly) > 0.22) {
        x = lx;
        y = -ly;
        this.pad = true;
      }
      if (hypot(rx, ry) > 0.35) {
        this.aimX = rx;
        this.aimY = -ry;
        this.pad = true;
      } else {
        this.aimX = this.aimY = 0;
      }
      for (const b in PAD) {
        const on = gp.buttons[b].pressed;
        const a = PAD[b];
        const was = (this._pb ||= {})[b];
        if (on && !was) {
          this.down(a);
          this.pad = true;
          if (a === 'pause' || a === 'build') this.onMenu?.(a);
          if (b === '0') this.onConfirm?.();
        }
        if (!on && was) this.up(a);
        this._pb[b] = on;
      }
      for (const [b, d] of [
        [4, -1],
        [5, 1],
      ]) {
        const on = gp.buttons[b].pressed;
        if (on && !(this._bp ||= {})[b]) {
          this.pad = true;
          this.onPage?.(d);
        }
        (this._bp ||= {})[b] = on;
      }
      const dp = [12, 13, 14, 15].findIndex((i) => gp.buttons[i].pressed);
      if (dp >= 0 && this._dp !== dp) this.onNav?.(dp);
      this._dp = dp;
    }
    if (this.touch) {
      this.pad = true;
      if (hypot(this.tx, this.ty) > 0.12) {
        x = this.tx;
        y = this.ty;
      }
    }
    const l = hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    this.mx = x;
    this.my = y;
  },
};

/** ms after a finger has left in which a mouse is only the browser repeating it */
const ECHO = 900;

export function initInput(el) {
  let touched = -ECHO;
  for (const k of ['touchstart', 'touchend', 'touchcancel']) {
    addEventListener(k, () => (touched = performance.now()), { capture: true, passive: true });
  }
  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
    if (e.target.tagName === 'SELECT' && e.code !== 'Escape') return; // a list is steered by the browser
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    input.pad = false;
    input.keys[e.code] = true;
    const a = KEYS[e.code];
    if (a) {
      input.down(a);
      if (a === 'pause' || a === 'build') input.onMenu?.(a);
    }
    input.onKey?.(e.code);
  });
  addEventListener('keyup', (e) => {
    input.keys[e.code] = false;
    const a = KEYS[e.code];
    if (a) input.up(a);
  });
  addEventListener('mousemove', (e) => {
    input.sx = e.clientX;
    input.sy = e.clientY;
    if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2) input.pad = false;
  });
  el.addEventListener('mousedown', (e) => {
    if (performance.now() - touched < ECHO) return;
    input.pad = false;
    input.sx = e.clientX;
    input.sy = e.clientY;
    if (e.button === 0) input.down('attack');
    if (e.button === 2) input.down('special');
  });
  addEventListener('mouseup', (e) => {
    if (e.button === 0) input.up('attack');
    if (e.button === 2) input.up('special');
  });
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('blur', () => {
    input.clear();
    input.onBlur?.();
  });
}
