// How the Aspects draw their moves: pixel art set into the world (render/art.js), each with shadows of its own.
import { fx } from '../../../render/fx.js';
import { rand, TAU } from '../../../core/utils.js';
import { front } from '../../kit.js';

const S = Math.sin;
const K = Math.cos;

/** the colour of the shadows, which stays when a blessing changes the light */
export const DEEP = {
  moon: [0.055, 0.035, 0.26],
  storm: [0.05, 0.07, 0.42],
  venom: [0.015, 0.12, 0.05],
  mist: [0.05, 0.06, 0.2],
  gate: [0.2, 0.07, 0.015],
  blood: [0.2, 0.008, 0.03],
  wood: [0.07, 0.045, 0.015],
  ice: [0.02, 0.1, 0.34],
  plum: [0.17, 0.02, 0.16],
  sea: [0.005, 0.07, 0.26],
  rust: [0.24, 0.045, 0.012],
  soul: [0.02, 0.1, 0.03],
  earth: [0.11, 0.055, 0.03],
  lagoon: [0.01, 0.09, 0.16],
};

/** what a shot looks like on its way. o: deep, spin (turns by itself), at (one moment of the art only), also(q, dt) */
export const shot =
  (name, size, o = {}) =>
  (q, dt) => {
    o.also?.(q, dt);
    fx.show(name, q.x, q.y, q.z, q.c, size, o.spin ? q.t * o.spin : q.ang, o.at ?? q.t, 1, o.deep);
  };

/** light that goes with a blow */
export const flash = (x, z, c, r = 3, d = 0.3) => fx.light(x, 1.4, z, c, r * 2, d, 2);

/** a rope or a chain from one thing to another */
export const cord = (name, a, b, c, deep, y = 1.1) => {
  const x = b.x - a.x;
  const z = b.z - a.z;
  fx.show(name, a.x, y, a.z, c, 3.6, Math.atan2(x, z), 0, 1, deep, 0, Math.hypot(x, z));
};

/** something long from one spot to another, thrown at once */
export const fling = (name, x0, y0, z0, x1, y1, z1, c, deep) => {
  const d = Math.hypot(x1 - x0, z1 - z0);
  fx.art(
    name,
    x0,
    y0,
    z0,
    c,
    Math.hypot(d, y1 - y0),
    Math.atan2(x1 - x0, z1 - z0),
    deep,
    0,
    0,
    null,
    Math.atan2(y1 - y0, d),
  );
};

/** n breaths of smoke inside a circle */
export const puffs = (x, z, r, n, c, deep, size = 1.2) => {
  for (let i = 0; i < n; i++) {
    const a = ((i + rand()) / n) * TAU;
    const d = r * (n > 1 ? 0.35 + rand() * 0.45 : 0);
    fx.art('puff', x + S(a) * d, 0.1, z + K(a) * d, c, size * rand(0.8, 1.2), 0, deep, rand() < 0.5, rand(0.8, 1.15));
  }
};

/** three hands out of the ground, none of them the size of the next */
export const hands = (x, z, r, c, deep) => {
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + Math.random() * 1.2;
    fx.art(
      'hand',
      x + S(a) * r * 0.55,
      0,
      z + K(a) * r * 0.55,
      c,
      0.62 + i * 0.16,
      0,
      deep,
      i & 1,
      0.75,
      null,
      0,
      i * 0.05,
    );
  }
};

/** a wave with a face and a crown of foam. o: as front() takes it, and c */
export const surf = (x, z, o) =>
  front(x, z, {
    ...o,

    draw: (q, t, a) => {
      const n = Math.max(1, Math.round(o.half / 1.4));
      const w = o.half / n;
      for (let i = 0; i < n; i++) {
        const l = (i * 2 - n + 1) * w;
        fx.show('crest', q.x + K(o.a) * l, 0, q.z - S(o.a) * l, o.c, w * 1.2, o.a, q.t + i * 0.17, a, DEEP.sea, i & 1);
      }
      fx.lamp(q.x, 1.4, q.z, o.c, 5, a);
    },
  });
