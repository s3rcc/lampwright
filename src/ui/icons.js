import * as THREE from 'three';
import { fx } from '../render/fx.js';
import { G } from '../core/state.js';
import { TAU } from '../core/utils.js';

// Every icon is drawn in a -50..50 box, so one drawing serves the HUD, the menus and the in-world signs.
const poly = (x, p) => {
  x.beginPath();
  p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
};

const fill = (x, p) => {
  poly(x, p);
  x.fill();
  x.stroke();
};

const circ = (x, a, b, r, f = 1) => {
  x.beginPath();
  x.arc(a, b, r, 0, TAU);
  if (f) x.fill();
  x.stroke();
};

const rays = (x, n, r0, r1, w) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU - Math.PI / 2;
    const b = w / r0;
    x.beginPath();
    x.moveTo(Math.cos(a - b) * r0, Math.sin(a - b) * r0);
    x.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    x.lineTo(Math.cos(a + b) * r0, Math.sin(a + b) * r0);
    x.closePath();
    x.fill();
    x.stroke();
  }
};

const flame = (x, s = 1, dy = 0) => {
  x.beginPath();
  x.moveTo(0, -42 * s + dy);
  x.bezierCurveTo(26 * s, -14 * s + dy, 30 * s, 6 * s + dy, 18 * s, 24 * s + dy);
  x.bezierCurveTo(10 * s, 36 * s + dy, -10 * s, 36 * s + dy, -18 * s, 24 * s + dy);
  x.bezierCurveTo(-30 * s, 6 * s + dy, -12 * s, -6 * s + dy, 0, -42 * s + dy);
  x.closePath();
  x.fill();
  x.stroke();
};

const lite = (x, a = 0.55) => {
  x.fillStyle = `rgba(255,255,255,${a})`;
};

const I = {
  // stars
  ember: (x) => {
    flame(x, 1.05);
    lite(x, 0.75);
    flame(x, 0.5, 12);
  },

  tide: (x) => {
    x.beginPath();
    x.moveTo(-42, 22);
    x.bezierCurveTo(-34, -30, 20, -52, 40, -14);
    x.bezierCurveTo(26, -26, 4, -22, 4, -2);
    x.bezierCurveTo(4, 14, 26, 16, 42, 8);
    x.lineTo(42, 34);
    x.lineTo(-42, 34);
    x.closePath();
    x.fill();
    x.stroke();
    lite(x);
    circ(x, 20, -6, 6);
  },

  storm: (x) => {
    fill(x, [
      [10, -46],
      [-26, 6],
      [-4, 6],
      [-12, 46],
      [28, -10],
      [6, -10],
    ]);
  },

  frost: (x) => {
    x.lineCap = 'round';
    for (const [w, s] of [
      [13, x.strokeStyle],
      [7, x.fillStyle],
    ]) {
      x.lineWidth = w;
      x.strokeStyle = s;
      for (let i = 0; i < 6; i++) {
        x.save();
        x.rotate((i * TAU) / 6);
        x.beginPath();
        x.moveTo(0, 0);
        x.lineTo(0, -42);
        x.moveTo(-12, -36);
        x.lineTo(0, -24);
        x.lineTo(12, -36);
        x.stroke();
        x.restore();
      }
    }
  },

  moth: (x) => {
    for (const s of [-1, 1]) {
      x.beginPath();
      x.moveTo(s * 3, -8);
      x.bezierCurveTo(s * 20, -44, s * 50, -34, s * 42, -8);
      x.bezierCurveTo(s * 38, 6, s * 20, 6, s * 26, 12);
      x.bezierCurveTo(s * 34, 34, s * 12, 42, s * 3, 12);
      x.closePath();
      x.fill();
      x.stroke();
    }
    lite(x, 0.8);
    circ(x, -26, -14, 6);
    circ(x, 26, -14, 6);
    x.fillStyle = '#fff';
    x.beginPath();
    x.ellipse(0, 4, 5, 22, 0, 0, TAU);
    x.fill();
    x.stroke();
  },

  thorn: (x) => {
    fill(x, [
      [0, -46],
      [11, -8],
      [40, -26],
      [18, 4],
      [36, 34],
      [4, 16],
      [-4, 46],
      [-9, 14],
      [-40, 24],
      [-16, -2],
      [-34, -32],
      [-8, -12],
    ]);
    lite(x);
    circ(x, 0, 2, 7);
  },

  dawn: (x) => {
    rays(x, 9, 24, 47, 6);
    circ(x, 0, 0, 22);
    lite(x);
    circ(x, 0, 0, 10);
  },

  // slots
  attack: (x) => {
    fill(x, [
      [34, -42],
      [40, -34],
      [-8, 18],
      [-18, 8],
    ]);
    fill(x, [
      [-26, 6],
      [-6, 26],
      [-13, 33],
      [-20, 26],
      [-34, 40],
      [-41, 33],
      [-27, 19],
      [-33, 13],
    ]);
  },

  special: (x) => {
    x.beginPath();
    x.arc(-4, 0, 40, -1.05, 1.05, true);
    x.bezierCurveTo(-8, 24, -8, -24, 16, -34.7);
    x.closePath();
    x.fill();
    x.stroke();
    fill(x, [
      [22, -20],
      [27, -5],
      [42, 0],
      [27, 5],
      [22, 20],
      [17, 5],
      [2, 0],
      [17, -5],
    ]);
  },

  cast: (x) => {
    fill(x, [
      [-15, -26],
      [15, -26],
      [23, 22],
      [-23, 22],
    ]);
    fill(x, [
      [-28, 22],
      [28, 22],
      [28, 32],
      [-28, 32],
    ]);
    fill(x, [
      [-20, -34],
      [20, -34],
      [15, -26],
      [-15, -26],
    ]);
    x.beginPath();
    x.arc(0, -36, 9, Math.PI, 0);
    x.stroke();
    lite(x, 0.9);
    flame(x, 0.38, 1);
  },

  dash: (x) => {
    for (const o of [-16, 12]) {
      fill(x, [
        [o - 20, -32],
        [o - 4, -32],
        [o + 22, 0],
        [o - 4, 32],
        [o - 20, 32],
        [o + 4, 0],
      ]);
    }
  },

  nova: (x) => {
    rays(x, 12, 20, 47, 5);
    circ(x, 0, 0, 19);
    lite(x, 0.85);
    circ(x, 0, 0, 9);
  },

  lumen: (x) => {
    x.beginPath();
    x.moveTo(0, -44);
    x.bezierCurveTo(22, -12, 28, 2, 28, 14);
    x.arc(0, 14, 28, 0, Math.PI);
    x.bezierCurveTo(-28, 2, -22, -12, 0, -44);
    x.fill();
    x.stroke();
    lite(x);
    circ(x, -9, 16, 7);
  },

  passive: (x) => {
    fill(x, [
      [0, -40],
      [12, -12],
      [40, 0],
      [12, 12],
      [0, 40],
      [-12, 12],
      [-40, 0],
      [-12, -12],
    ]);
  },

  // rewards and doors
  temper: (x) => {
    x.save();
    x.rotate(0.7);
    fill(x, [
      [-6, -14],
      [6, -14],
      [7, 44],
      [-7, 44],
    ]);
    fill(x, [
      [-28, -40],
      [22, -40],
      [34, -27],
      [22, -14],
      [-28, -14],
    ]);
    x.restore();
  },

  dust: (x) => {
    for (const [a, b, s] of [
      [-12, 6, 1],
      [20, -20, 0.62],
      [20, 26, 0.45],
    ]) {
      x.save();
      x.translate(a, b);
      x.scale(s, s);
      fill(x, [
        [0, -34],
        [9, -9],
        [34, 0],
        [9, 9],
        [0, 34],
        [-9, 9],
        [-34, 0],
        [-9, -9],
      ]);
      x.restore();
    }
  },

  heart: (x) => {
    x.beginPath();
    x.moveTo(0, 40);
    x.bezierCurveTo(-52, 4, -40, -40, -14, -34);
    x.bezierCurveTo(-4, -32, 0, -22, 0, -18);
    x.bezierCurveTo(0, -22, 4, -32, 14, -34);
    x.bezierCurveTo(40, -40, 52, 4, 0, 40);
    x.fill();
    x.stroke();
    lite(x, 0.85);
    flame(x, 0.42, -2);
  },

  vial: (x) => {
    fill(x, [
      [-9, -42],
      [9, -42],
      [9, -18],
      [26, 14],
      [20, 38],
      [-20, 38],
      [-26, 14],
      [-9, -18],
    ]);
    lite(x, 0.6);
    poly(x, [
      [-19, 12],
      [19, 12],
      [15, 32],
      [-15, 32],
    ]);
    x.fill();
  },

  gold: (x) => {
    circ(x, 0, 0, 34);
    lite(x, 0.45);
    circ(x, 0, 0, 23);
    x.fillStyle = 'rgba(0,0,0,.45)';
    poly(x, [
      [0, -16],
      [5, -5],
      [16, 0],
      [5, 5],
      [0, 16],
      [-5, 5],
      [-16, 0],
      [-5, -5],
    ]);
    x.fill();
  },

  ash: (x) => {
    fill(x, [
      [-38, 30],
      [-22, 2],
      [-6, 14],
      [6, -10],
      [20, 8],
      [38, 30],
    ]);
    for (const [a, b, r] of [
      [-10, -20, 5],
      [12, -32, 4],
      [24, -14, 3],
    ]) {
      circ(x, a, b, r);
    }
  },

  shard: (x) => {
    fill(x, [
      [4, -46],
      [24, -8],
      [8, 44],
      [-20, 10],
    ]);
    lite(x);
    poly(x, [
      [4, -40],
      [6, 34],
      [-14, 8],
    ]);
    x.fill();
  },

  elite: (x) => {
    fill(x, [
      [-38, 26],
      [-42, -24],
      [-18, -2],
      [0, -38],
      [18, -2],
      [42, -24],
      [38, 26],
    ]);
    lite(x, 0.8);
    circ(x, 0, 12, 7);
  },

  skull: (x) => {
    x.beginPath();
    x.arc(0, -8, 32, Math.PI * 0.8, Math.PI * 2.2);
    x.lineTo(18, 36);
    x.lineTo(-18, 36);
    x.closePath();
    x.fill();
    x.stroke();
    x.fillStyle = '#0c0814';
    circ(x, -13, -4, 9);
    circ(x, 13, -4, 9);
    fill(x, [
      [0, 6],
      [5, 16],
      [-5, 16],
    ]);
  },

  shop: (x) => {
    x.beginPath();
    x.moveTo(-14, -20);
    x.bezierCurveTo(-46, 10, -38, 40, 0, 40);
    x.bezierCurveTo(38, 40, 46, 10, 14, -20);
    x.closePath();
    x.fill();
    x.stroke();
    fill(x, [
      [-18, -40],
      [18, -40],
      [13, -20],
      [-13, -20],
    ]);
    lite(x, 0.8);
    circ(x, 0, 12, 10);
  },

  event: (x) => {
    circ(x, 0, -10, 12);
    fill(x, [
      [-24, 40],
      [-14, 4],
      [14, 4],
      [24, 40],
    ]);
    fill(x, [
      [-28, -14],
      [0, -46],
      [28, -14],
    ]);
  },

  spring: (x) => {
    I.lumen(x);
    lite(x, 0.9);
    fill(x, [
      [-5, 0],
      [5, 0],
      [5, 9],
      [14, 9],
      [14, 19],
      [5, 19],
      [5, 28],
      [-5, 28],
      [-5, 19],
      [-14, 19],
      [-14, 9],
      [-5, 9],
    ]);
  },

  gate: (x) => {
    x.beginPath();
    x.moveTo(-32, 42);
    x.lineTo(-32, -8);
    x.arc(0, -8, 32, Math.PI, 0);
    x.lineTo(32, 42);
    x.closePath();
    x.fill();
    x.stroke();
    x.fillStyle = 'rgba(0,0,0,.6)';
    x.beginPath();
    x.moveTo(-18, 42);
    x.lineTo(-18, -6);
    x.arc(0, -6, 18, Math.PI, 0);
    x.lineTo(18, 42);
    x.closePath();
    x.fill();
  },

  lock: (x) => {
    x.beginPath();
    x.arc(0, -10, 17, Math.PI, 0);
    x.lineWidth += 5;
    x.stroke();
    x.lineWidth -= 5;
    fill(x, [
      [-26, -8],
      [26, -8],
      [26, 36],
      [-26, 36],
    ]);
  },

  quest: (x) => {
    fill(x, [
      [-13, -44],
      [13, -44],
      [8, 14],
      [-8, 14],
    ]);
    circ(x, 0, 32, 11);
  },

  ready: (x) => {
    fill(x, [
      [-42, 2],
      [-28, -12],
      [-10, 8],
      [28, -34],
      [42, -20],
      [-10, 36],
    ]);
  },

  crate: (x) => {
    fill(x, [
      [-36, -30],
      [36, -30],
      [36, 36],
      [-36, 36],
    ]);
    x.beginPath();
    x.moveTo(-36, -8);
    x.lineTo(36, -8);
    x.moveTo(-36, 14);
    x.lineTo(36, 14);
    x.moveTo(-28, 34);
    x.lineTo(28, -28);
    x.stroke();
  },

  spire: (x) => {
    fill(x, [
      [-30, 46],
      [-20, 4],
      [-28, -2],
      [-16, -8],
      [-10, -26],
      [-18, -32],
      [0, -50],
      [18, -32],
      [10, -26],
      [16, -8],
      [28, -2],
      [20, 4],
      [30, 46],
    ]);
    x.fillStyle = 'rgba(12,4,8,.92)';
    fill(x, [
      [-8, 46],
      [-8, 28],
      [0, 18],
      [8, 28],
      [8, 46],
    ]);
    fill(x, [
      [-4, 6],
      [-4, -8],
      [0, -14],
      [4, -8],
      [4, 6],
    ]);
  },

  map: (x) => {
    fill(x, [
      [-42, -28],
      [-14, -38],
      [14, -28],
      [42, -38],
      [42, 28],
      [14, 38],
      [-14, 28],
      [-42, 38],
    ]);
    x.beginPath();
    x.moveTo(-14, -38);
    x.lineTo(-14, 28);
    x.moveTo(14, -28);
    x.lineTo(14, 38);
    x.stroke();
  },

  // afflictions and omens
  gloom: (x) => {
    circ(x, 0, 0, 36);
    x.save();
    x.fillStyle = 'rgba(8,4,16,.92)';
    x.beginPath();
    x.arc(9, -5, 28, 0, TAU);
    x.fill();
    x.restore();
    circ(x, 12, -4, 7);
  },

  haze: (x) => {
    for (const [y, w] of [
      [-26, 24],
      [-8, 40],
      [10, 32],
      [28, 20],
    ]) {
      fill(x, [
        [-w, y - 5],
        [w, y - 5],
        [w + 5, y],
        [w, y + 5],
        [-w, y + 5],
        [-w - 5, y],
      ]);
    }
  },

  mire: (x) => {
    x.beginPath();
    x.moveTo(-42, 8);
    x.bezierCurveTo(-20, -12, 20, -12, 42, 8);
    x.lineTo(34, 34);
    x.bezierCurveTo(10, 44, -10, 44, -34, 34);
    x.closePath();
    x.fill();
    x.stroke();
    circ(x, -12, -24, 9);
    circ(x, 14, -34, 6);
  },

  hush: (x) => {
    fill(x, [
      [-38, -14],
      [-18, -14],
      [4, -36],
      [4, 36],
      [-18, 14],
      [-38, 14],
    ]);
    fill(x, [
      [14, -16],
      [20, -22],
      [42, 16],
      [36, 22],
    ]);
    fill(x, [
      [36, -22],
      [42, -16],
      [20, 22],
      [14, 16],
    ]);
  },

  dizzy: (x) => {
    x.save();
    x.lineCap = 'round';
    for (const [w, s] of [
      [17, x.strokeStyle],
      [9, x.fillStyle],
    ]) {
      x.lineWidth = w;
      x.strokeStyle = s;
      x.beginPath();
      for (let i = 0; i < 60; i++) {
        const a = i * 0.24;
        const r = 3 + i * 0.6;
        x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      x.stroke();
    }
    x.restore();
  },

  root: (x) => {
    fill(x, [
      [-7, -44],
      [7, -44],
      [8, -6],
      [40, 12],
      [34, 22],
      [8, 12],
      [18, 44],
      [4, 44],
      [0, 20],
      [-4, 44],
      [-18, 44],
      [-8, 12],
      [-34, 22],
      [-40, 12],
      [-8, -6],
    ]);
  },

  drop: (x) => {
    x.beginPath();
    x.moveTo(0, -44);
    x.bezierCurveTo(10, -14, 30, 4, 30, 18);
    x.arc(0, 18, 30, 0, Math.PI);
    x.bezierCurveTo(-30, 4, -10, -14, 0, -44);
    x.fill();
    x.stroke();
    lite(x, 0.6);
    x.beginPath();
    x.arc(-10, 18, 8, 0, TAU);
    x.fill();
  },

  mark: (x) => {
    x.save();
    x.lineWidth += 8;
    x.strokeStyle = 'rgba(8,4,16,.92)';
    x.beginPath();
    x.arc(0, 0, 28, 0, TAU);
    x.stroke();
    x.lineWidth -= 5;
    x.strokeStyle = x.fillStyle;
    x.stroke();
    x.restore();
    for (let i = 0; i < 4; i++) {
      x.save();
      x.rotate((i * Math.PI) / 2);
      fill(x, [
        [-5, -46],
        [5, -46],
        [3, -16],
        [-3, -16],
      ]);
      x.restore();
    }
  },

  // weapons
  staff: (x) => {
    x.save();
    x.rotate(0.6);
    fill(x, [
      [-4, -14],
      [4, -14],
      [4, 48],
      [-4, 48],
    ]);
    circ(x, 0, -28, 15);
    lite(x, 0.9);
    circ(x, 0, -28, 7);
    x.restore();
  },

  daggers: (x) => {
    for (const s of [-1, 1]) {
      x.save();
      x.rotate(s * 0.7);
      fill(x, [
        [0, -46],
        [8, -14],
        [6, 8],
        [-6, 8],
        [-8, -14],
      ]);
      fill(x, [
        [-14, 8],
        [14, 8],
        [14, 14],
        [-14, 14],
      ]);
      fill(x, [
        [-4, 14],
        [4, 14],
        [4, 36],
        [-4, 36],
      ]);
      x.restore();
    }
  },

  cleaver: (x) => {
    x.save();
    x.rotate(0.6);
    fill(x, [
      [-10, -48],
      [24, -38],
      [26, 6],
      [-10, 10],
    ]);
    fill(x, [
      [-10, 10],
      [2, 9],
      [2, 48],
      [-9, 48],
    ]);
    x.restore();
  },

  bow: (x) => {
    x.lineWidth += 7;
    x.beginPath();
    x.arc(-16, 0, 40, -1.15, 1.15);
    x.stroke();
    x.save();
    x.lineWidth -= 9;
    x.strokeStyle = x.fillStyle;
    x.lineWidth = 7;
    x.beginPath();
    x.arc(-16, 0, 40, -1.15, 1.15);
    x.stroke();
    x.lineWidth = 2.5;
    x.beginPath();
    x.moveTo(0, -37);
    x.lineTo(-14, 0);
    x.lineTo(0, 37);
    x.stroke();
    x.restore();
    x.lineWidth = 4;
    fill(x, [
      [-26, -3],
      [30, -3],
      [30, -11],
      [46, 0],
      [30, 11],
      [30, 3],
      [-26, 3],
    ]);
  },

  censers: (x) => {
    for (const [a, b] of [
      [-20, 16],
      [22, -4],
    ]) {
      x.beginPath();
      x.moveTo(a, b - 14);
      x.lineTo(a * 0.3, -44);
      x.stroke();
      circ(x, a, b, 17);
      lite(x, 0.7);
      circ(x, a, b, 6);
      x.fillStyle = x.__c;
    }
  },

  pike: (x) => {
    x.save();
    x.rotate(0.6);
    fill(x, [
      [-4, -16],
      [4, -16],
      [4, 50],
      [-4, 50],
    ]);
    fill(x, [
      [0, -52],
      [10, -26],
      [4, -14],
      [-4, -14],
      [-10, -26],
    ]);
    x.restore();
  },

  fists: (x) => {
    fill(x, [
      [-30, -8],
      [-26, -28],
      [-12, -30],
      [-10, -34],
      [4, -34],
      [6, -30],
      [18, -28],
      [20, -22],
      [32, -18],
      [30, 10],
      [18, 24],
      [18, 42],
      [-18, 42],
      [-20, 20],
    ]);
    x.beginPath();
    for (const a of [-11, 5, 19]) {
      x.moveTo(a, -28);
      x.lineTo(a, -4);
    }
    x.stroke();
  },
};

I.boon = I.passive;
I.boss = I.skull;
I.mini = I.skull;
I.combat = I.attack;

export function drawIcon(x, name, color = '#fff', s = 1) {
  x.save();
  x.scale(s, s);
  x.fillStyle = x.__c = color;
  x.strokeStyle = 'rgba(8,4,16,.92)';
  x.lineWidth = 5;
  x.lineJoin = 'round';
  (I[name] || I.passive)(x);
  x.restore();
}

const urls = new Map();

/** data URL for DOM use */
export function icon(name, color = '#ffe9c4', size = 72) {
  const k = name + color + size;
  if (urls.has(k)) return urls.get(k);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  x.translate(size / 2, size / 2);
  drawIcon(x, name, color, size / 108);
  const u = c.toDataURL();
  urls.set(k, u);
  return u;
}

// ------------------------------------------------------------ in-world atlas: digits, letters and signs
const N = 11; // cells along one side
const S = N * 102;
const cell = S / N;
const uv = new Map();

/** emblems that also exist as forged icons: drawn in the world in their own colours */
const FORGED = [
  'ember',
  'tide',
  'storm',
  'frost',
  'moth',
  'thorn',
  'dawn',
  'temper',
  'dust',
  'heart',
  'vial',
  'gold',
  'ash',
  'shard',
  'elite',
  'skull',
  'shop',
  'event',
  'spring',
  'gate',
  'passive',
  'gloom',
  'nova',
  'cast',
  'cinder',
  'dice',
  'dizzy',
  'quest',
  'ready',
  'spire',
  'saint',
  'noon',
  'passing',
  'distaff',
  'anchor',
  'winter',
  'mortar',
  'pilgrim',
  'wheel',
  'organ',
  'censer',
  'gospel',
  'stylite',
];

/** the canvas and texture of the atlas, once it is built */
let atlas = null;

export function buildAtlas(url) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  let i = 0;
  const put = (k, f) => {
    const a = i % N;
    const b = (i / N) | 0;
    i++;
    x.save();
    x.beginPath();
    x.rect(a * cell, b * cell, cell, cell);
    x.clip();
    x.translate((a + 0.5) * cell, (b + 0.5) * cell);
    f();
    x.restore();
    uv.set(k, [a / N, 1 - (b + 1) / N, 1 / N]);
  };
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (const ch of '0123456789+!ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    put(ch, () => {
      x.font = `800 ${/\d/.test(ch) ? 92 : 82}px "Alegreya Sans", sans-serif`;
      x.lineWidth = 15;
      x.lineJoin = 'round';
      x.strokeStyle = 'rgba(6,3,14,.95)';
      x.strokeText(ch, 0, 4);
      x.fillStyle = '#fff';
      x.fillText(ch, 0, 4);
    });
  }
  for (const k of [
    'ember',
    'tide',
    'storm',
    'frost',
    'moth',
    'thorn',
    'dawn',
    'temper',
    'dust',
    'heart',
    'vial',
    'gold',
    'ash',
    'shard',
    'elite',
    'skull',
    'shop',
    'event',
    'spring',
    'gate',
    'cast',
    'passive',
    'nova',
    'attack',
    'gloom',
    'haze',
    'mark',
  ]) {
    put('#' + k, () => drawIcon(x, k, '#fff', 0.92));
  }
  for (const k of FORGED) if (url[k]) put('@' + k, () => drawIcon(x, k, '#ffe9c4', 0.86));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  fx.setAtlas(t);
  fx.glyph = (ch) => uv.get(ch);
  fx.sign = sign;
  atlas = { x, t };
  dressAtlas(url);
}

/** paint the icons that stand in the world from the pack in use */
export function dressAtlas(url) {
  if (!atlas) return;
  const { x, t } = atlas;
  Promise.all(
    FORGED.filter((k) => url[k] && uv.has('@' + k)).map(async (k) => {
      const m = new Image();
      const [u, v] = uv.get('@' + k);
      m.src = url[k];
      await m.decode();
      const a = u * S;
      const b = (1 - v - 1 / N) * S;
      x.clearRect(a, b, cell, cell);
      x.drawImage(m, a + 3, b + 3, cell - 6, cell - 6);
    }),
  ).then(
    () => {
      t.needsUpdate = true;
    },
    () => {},
  );
}

export const sign = (name) => uv.get('#' + name) || uv.get('#passive');
const WHITE = [1, 1, 1];

/** an emblem standing in the world: the forged icon in its own colours, or the flat sign in colour c */
export const emblem = (X, y, z, s, name, c, a = 1) => {
  if (G.cine?.whole) return; // no signs in a picture
  const f = uv.get('@' + name);
  fx.icon(X, y, z, s, f || sign(name), f ? WHITE : c, a);
};
