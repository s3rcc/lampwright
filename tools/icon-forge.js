// Every menu and HUD icon, forged from the same metals, glass and cloth as the frames.  npm run bake:icons
// (dev server on 5199)
// Drawn in a -50..50 box, lit from the upper left, inked, 80 units wide and saved at twice that.
// Rule for a new one: a single object, recognisable as a black shape at 24 pixels, two or three materials,
// one bright accent.
import { Piece, dot, poly, vine, curl, leaf, at, TAU } from './ui-forge.js';

const W = 80;
const q = Math.PI / 2;
const S = Math.sin;
const C = Math.cos;
const D = (d) => (x) => x.fill(new Path2D(d), 'evenodd');

const L = (d, w) => (x) => {
  x.lineWidth = w;
  x.stroke(new Path2D(d));
};

const all =
  (...f) =>
  (x) =>
    f.forEach((g) => (typeof g === 'string' ? D(g) : g)(x));

const O =
  (a, b, r, r0 = 0) =>
  (x) => {
    x.beginPath();
    x.arc(a, b, r, 0, TAU);
    if (r0) x.arc(a, b, r0, 0, TAU, true);
    x.fill();
  };

const T =
  (f, { x: X = 0, y: Y = 0, r = 0, s = 1, sx = 1, sy = 1 }) =>
  (x) =>
    at(x, X, Y, r, (q2) => (typeof f === 'string' ? D(f) : f)(q2), s * sx, s * sy);

const spin =
  (n, f, a0 = 0) =>
  (x) => {
    for (let i = 0; i < n; i++) {
      at(x, 0, 0, a0 + (i / n) * TAU, (c) => (typeof f === 'function' ? f : D(f))(c, i));
    }
  };

const two = (f) => all(f, T(f, { sx: -1 }));

const box =
  (a, b, w, h, r = 0) =>
  (x) => {
    x.beginPath();
    x.roundRect(a, b, w, h, r);
    x.fill();
  };

class Ic {
  constructor() {
    this.p = new Piece(W, W);
  }

  a(m, f, o = {}) {
    const g = typeof f === 'string' ? D(f) : f;
    const w = (h) => (x) => {
      x.save();
      x.translate(W / 2, W / 2);
      x.scale(0.8, 0.8);
      h(x);
      x.restore();
    };
    this.p.part(m, w(g), {
      bevel: 4,
      dent: 0.03,
      ink: 1.5,
      ...o,
      gain: (o.gain || 0) + (LIFT[m] || 0),
      carve: o.carve && w(typeof o.carve === 'string' ? D(o.carve) : o.carve),
    });
    return this;
  }

  /** flat paint: eyes, holes, shine */
  f(col, f) {
    const g = typeof f === 'string' ? D(f) : f;
    this.p.paint((x) => {
      x.translate(W / 2, W / 2);
      x.scale(0.8, 0.8);
      x.fillStyle = x.strokeStyle = col;
      x.lineCap = x.lineJoin = 'round';
      g(x);
    });
    return this;
  }

  shine(a, b, r = 5, k = 0.8) {
    return this.f(`rgba(255,255,255,${k})`, (x) => {
      x.beginPath();
      x.ellipse(a, b, r, r * 0.6, -0.7, 0, TAU);
      x.fill();
    });
  }
}

const LIFT = {
  gold: 0.15,
  sun: 0.06,
  steel: 0.05,
  iron: 0.05,
  amber: 0.05,
  violet: 0.05,
  crimson: 0.05,
  leather: 0.04,
};

const N = () => new Ic();
const GEM = { bevel: 6, spec: 0.9, dent: 0 };
const INK = '#12060a';
const HOLE = '#1a0b10';

// ---------------------------------------------------------------- shared shapes
const FL =
  'M2 -44C8 -26 30 -16 28 12C27 32 14 42 0 42C-15 42 -28 32 -28 13C-28 -2 -18 -8 -17 -22C-10 -17 -7 -12 -7 -5C2 -14 5 -28 2 -44Z';

const DR = 'M0 -44C8 -20 29 -2 29 17A29 27 0 0 1 -29 17C-29 -2 -8 -20 0 -44Z';
const S4 = 'M0 -46L10 -10L46 0L10 10L0 46L-10 10L-46 0L-10 -10Z';
const HEART = 'M0 42C-54 4 -44 -38 -20 -38C-8 -38 -2 -30 0 -22C2 -30 8 -38 20 -38C44 -38 54 4 0 42Z';
const BOLT = 'M14 -47L-28 5L-6 5L-16 47L30 -12L6 -12Z';

const fire = (i, o = {}) =>
  i
    .a('ruby', T(FL, o), { bevel: 7 })
    .a('amber', T(FL, { ...o, y: (o.y || 0) + 9 * (o.s || 1), s: 0.7 * (o.s || 1) }), {
      bevel: 6,
      ink: 0,
      shade: 0,
    })
    .a('cream', T(FL, { ...o, y: (o.y || 0) + 17 * (o.s || 1), s: 0.38 * (o.s || 1) }), {
      bevel: 5,
      ink: 0,
      shade: 0,
      gain: 0.2,
    });

const sword = (i, o = {}, steel = 'steel') =>
  i
    .a(steel, T('M0 -52L9 -40L8 12L-8 12L-9 -40Z', o), { bevel: 7, carve: T(L('M0 -36L0 8', 1.6), o) })
    .a('leather', T(box(-4.5, 16, 9, 22), o), { bevel: 4 })
    .a('gold', T(all('M-24 10C-18 14 18 14 24 10L26 20C14 20 -14 20 -26 20Z', O(0, 42, 7)), o), {
      bevel: 3.4,
    });

const skull = (i, o = {}, m = 'bone') =>
  i
    .a(
      m,
      T(
        'M0 -42C28 -42 38 -20 34 2C33 12 26 14 22 18L21 38C10 44 -10 44 -21 38L-22 18C-26 14 -33 12 -34 2C-38 -20 -28 -42 0 -42Z',
        o,
      ),
      { bevel: 9, amp: 0.8, carve: T(L('M-7 30L-7 40M0 31L0 41M7 30L7 40', 2), o) },
    )
    .f(
      INK,
      T(
        all(
          'M-26 -4C-24 -14 -8 -12 -6 -2C-6 10 -22 12 -26 -4Z',
          'M26 -4C24 -14 8 -12 6 -2C6 10 22 12 26 -4Z',
          'M0 8L6 21L-6 21Z',
        ),
        o,
      ),
    );

const crown = (i, m, jewel, o = {}) =>
  i
    .a(m, T('M-42 -22L-24 4L-14 -34L0 0L14 -34L24 4L42 -22L34 32L-34 32Z', o), { bevel: 5 })
    .a(m, T(all(box(-38, 24, 76, 14, 4), O(-42, -24, 6), O(-14, -36, 6), O(14, -36, 6), O(42, -24, 6)), o), {
      bevel: 3.4,
    })
    .a(jewel, T(all(O(0, 12, 6.5), O(-20, 14, 4.5), O(20, 14, 4.5)), o), GEM);

const lantern = (i, o = {}) =>
  i
    .a('gold', T(all(O(0, -36, 11, 6), 'M-20 -18L-10 -32L10 -32L20 -18Z', box(-24, 30, 48, 10, 3)), o), {
      bevel: 3,
    })
    .a('amber', T(box(-19, -16, 38, 46, 3), o), { bevel: 10, gain: 0.08, dent: 0 })
    .a('cream', T(FL, { ...o, y: (o.y || 0) + 9 * (o.s || 1), s: 0.4 * (o.s || 1) }), {
      bevel: 5,
      ink: 0,
      shade: 0,
      gain: 0.25,
    })
    .a('gold', T(all(box(-24, -19, 48, 6, 2), box(-22, -16, 5, 48), box(17, -16, 5, 48)), o), { bevel: 2.4 });

const boot = (i, o = {}, m = 'leather') =>
  i
    .a(m, T('M-12 -40L16 -40L14 2C22 8 40 10 42 26L42 34L-16 34L-16 6Z', o), { bevel: 6 })
    .a('iron', T(box(-19, 31, 64, 9, 3), o), { bevel: 2.6 })
    .a('gold', T(box(-16, -44, 36, 10, 4), o), { bevel: 3 });

const wing = (i, o = {}, m = 'cream') =>
  i.a(
    m,
    T(
      all(
        'M0 0C-14 -4 -40 -10 -46 -30C-34 -24 -18 -24 -4 -18Z',
        'M2 10C-12 10 -32 8 -40 -8C-28 -6 -14 -8 0 -4Z',
        'M4 20C-6 22 -22 22 -30 12C-20 10 -10 8 2 8Z',
      ),
      o,
    ),
    { bevel: 3.4 },
  );

const purse = (i, o = {}) =>
  i
    .a('leather', T('M-14 -18C-42 4 -42 42 0 42C42 42 42 4 14 -18Z', o), { bevel: 12, amp: 0.7 })
    .a('leather', T('M-22 -42C-8 -34 8 -34 22 -42L14 -20L-14 -20Z', o), { bevel: 4 })
    .a('gold', T(box(-17, -24, 34, 8, 4), o), { bevel: 3 });

const flask = (i, m, o = {}) =>
  i
    .a('ice', T('M-9 -34L9 -34L9 -14C30 -4 34 8 32 22C29 38 16 43 0 43C-16 43 -29 38 -32 22C-34 8 -30 -4 -9 -14Z', o), {
      bevel: 5,
      gain: -0.12,
    })
    .a(m, T('M-26 10C-14 4 -4 16 10 10C18 7 22 8 27 10C31 28 18 37 0 37C-18 37 -31 28 -26 10Z', o), {
      bevel: 8,
      ink: 0,
      shade: 0,
      dent: 0,
    })
    .a('wood', T(box(-10, -47, 20, 14, 3), o), { bevel: 3 })
    .a('gold', T(box(-13, -34, 26, 6, 2), o), { bevel: 2 })
    .shine(-17, 4, 6);

const sun = (i, ray, disc, core, n = 12) =>
  i
    .a(
      ray,
      spin(n, (x, k) =>
        poly(x, [
          [-6.5, -20],
          [6.5, -20],
          [0, k % 2 ? -38 : -49],
        ]),
      ),
      { bevel: 3 },
    )
    .a(disc, O(0, 0, 25), { bevel: 11 })
    .a(core, O(0, 0, 13), { bevel: 8, ink: 0, shade: 0, gain: 0.15 });

const flake = (i, m, o = {}, w = 7) =>
  i.a(
    m,
    T(spin(6, all(L('M0 0L0 -42', w), L('M-13 -38L0 -25L13 -38', w * 0.8), L('M-9 -22L0 -13L9 -22', w * 0.7))), o),
    { bevel: 3 },
  );

const moon =
  (r = 40, dx = 14, dy = -6, rr = 31) =>
  (x) => {
    const d = Math.hypot(dx, dy);
    const a = Math.acos((r * r + d * d - rr * rr) / (2 * r * d));
    const b = Math.acos((rr * rr + d * d - r * r) / (2 * rr * d));
    const t = Math.atan2(dy, dx);
    x.beginPath();
    x.arc(0, 0, r, t + a, t - a);
    x.arc(dx, dy, rr, t + Math.PI + b, t + Math.PI - b, true);
    x.closePath();
    x.fill();
  };

// ---------------------------------------------------------------- the set
export const I = {
  // the seven stars
  ember: (i) => fire(i, { s: 1.06 }),

  tide: (i) =>
    i
      .a(
        'azure',
        'M-46 30C-48 -18 -20 -46 14 -42C40 -38 50 -14 36 2C34 -14 20 -20 10 -10C0 2 8 16 24 16C34 16 42 12 47 6L43 34C20 44 -24 44 -46 30Z',
        { bevel: 7 },
      )
      .a('ice', all(L('M-36 24C-34 -10 -14 -32 12 -32', 5), L('M-22 30C-24 10 -16 -8 -4 -18', 4)), {
        bevel: 2.4,
        ink: 0,
        shade: 0,
      })
      .a('cream', all(O(27, -40, 5), O(40, -30, 4), O(43, -14, 3)), { bevel: 3 }),

  storm: (i) =>
    i.a('sun', BOLT, { bevel: 6 }).a('cream', T(BOLT, { s: 0.45, y: 1 }), { bevel: 4, ink: 0, shade: 0, gain: 0.2 }),

  frost: (i) =>
    flake(i, 'ice', { s: 1.05 }, 9).a('ice', spin(6, 'M-9 0L0 -16L9 0Z', TAU / 12), {
      bevel: 5,
      ink: 0,
      gain: 0.1,
    }),

  moth: (i) =>
    i
      .a('violet', two('M3 -6C14 -42 48 -42 46 -14C45 4 26 4 24 8C36 12 36 40 20 38C8 36 4 20 3 8Z'), {
        bevel: 5,
        carve: two(L('M6 -4L36 -26M7 -1L38 -10M6 8L24 28', 1.5)),
      })
      .a('sun', two(O(28, -20, 7)), { ...GEM, bevel: 5 })
      .a('rose', two(O(20, 24, 5)), { ...GEM, bevel: 4 })
      .a('cream', 'M0 -22C8 -20 7 0 5 26C4 34 -4 34 -5 26C-7 0 -8 -20 0 -22Z', { bevel: 5 })
      .a('night', two(L('M2 -22C5 -34 12 -38 16 -44', 2.6)), { bevel: 1, ink: 0.8 }),

  thorn: (i) =>
    i
      .a(
        'emerald',
        all(
          O(0, 0, 37, 25),
          spin(9, (x) =>
            poly(x, [
              [-6, -33],
              [7, -33],
              [12, -49],
            ]),
          ),
        ),
        { bevel: 4.4 },
      )
      .a(
        'emerald',
        all(
          T((x) => leaf(x, 0, 0, 0, -26, 0.36), { x: -22, y: 26, r: -2.2 }),
          T((x) => leaf(x, 0, 0, 0, -26, 0.36), { x: 24, y: 24, r: 2.2 }),
        ),
        { bevel: 3, gain: 0.08 },
      )
      .a('ruby', all(O(0, 0, 17)), { bevel: 8, carve: all((x) => curl(x, 0, 1, 14, 0, 1.6, 1, 2, 1.6)) }),

  dawn: (i) =>
    i
      .a(
        'sun',
        (x) => {
          for (let k = -4; k <= 4; k++) {
            at(x, 0, 14, k * 0.37, (c) =>
              poly(c, [
                [-6, -28],
                [6, -28],
                [0, k % 2 ? -46 : -60],
              ]),
            );
          }
        },
        { bevel: 3 },
      )
      .a('rose', 'M-29 16A29 29 0 0 1 29 16Z', { bevel: 9, gain: 0.05 })
      .a('gold', all(box(-46, 16, 92, 8, 4), box(-32, 29, 64, 6, 3), box(-18, 40, 36, 5, 2)), { bevel: 3 }),

  // what the buttons do
  attack: (i) =>
    sword(i, { r: 0.72, x: 2, y: 0, s: 1.02 }).a('amber', 'M-40 -20C-30 -38 -14 -44 4 -44C-10 -36 -24 -28 -30 -8Z', {
      bevel: 3,
      gain: 0.1,
    }),

  special: (i) =>
    i
      .a('amber', moon(42, 17, -13, 36), { bevel: 5 })
      .a('steel', T(S4, { s: 0.72, x: 11, y: -8, r: 0.3 }), { bevel: 7 })
      .a('ruby', O(11, -8, 6.5), GEM),

  cast: (i) => lantern(i, { s: 1.08 }),

  dash: (i) => {
    boot(i, { x: 6, y: 4, s: 0.95 });
    return wing(i, { x: 2, y: -8, s: 1.0 });
  },

  nova: (i) => sun(i, 'gold', 'amber', 'cream'),

  lumen: (i) =>
    i
      .a('azure', DR, { ...GEM, bevel: 14 })
      .f('rgba(190,235,255,.55)', 'M-16 22C-14 34 0 38 12 34C2 34 -8 30 -10 20Z')
      .shine(-11, 6, 8, 0.9),

  passive: (i) =>
    i
      .a('gold', all(S4, spin(4, 'M-5 -8L0 -26L5 -8Z', TAU / 8)), { bevel: 6 })
      .a('azure', O(0, 0, 10), { ...GEM, bevel: 9 }),

  omega: (i) =>
    i
      .a('gold', O(0, 0, 45, 37), { bevel: 3 })
      .a('azure', O(0, 0, 37), { bevel: 5, gain: -0.18 })
      .a(
        'cream',
        'M-26 24L-9 24L-9 17C-19 12 -24 4 -24 -5C-24 -19 -14 -28 0 -28C14 -28 24 -19 24 -5C24 4 19 12 9 17L9 24L26 24L26 15L19 15C27 8 31 1 31 -6C31 -24 17 -35 0 -35C-17 -35 -31 -24 -31 -6C-31 1 -27 8 -19 15L-26 15Z',
        { bevel: 3, gain: 0.1 },
      ),

  // purse and rewards
  gold: (i) =>
    i
      .a('gold', O(0, 0, 43), {
        bevel: 5,

        carve: (x) => {
          x.lineWidth = 3;
          x.beginPath();
          x.arc(0, 0, 33, 0, TAU);
          x.stroke();
        },

        deep: 2,
      })
      .a('sun', T(S4, { s: 0.56 }), { bevel: 5 }),

  ash: (i) =>
    i
      .a('ash', 'M-46 34C-40 14 -30 8 -22 -2C-14 -14 -4 -20 4 -20C14 -18 20 -6 28 4C36 12 42 20 46 34Z', {
        bevel: 11,
        dent: 0.16,
      })
      .a('amber', all('M-16 16L-6 4L4 14L-4 24Z', 'M14 22L22 14L28 24L20 28Z'), { bevel: 5, gain: 0.1 })
      .a('ash', all(O(-14, -30, 5), O(10, -38, 6), O(26, -22, 4)), { bevel: 4 }),

  shard: (i) =>
    i
      .a('mint', 'M4 -48L24 -16L12 44L-10 38L-20 -12Z', { bevel: 9, dent: 0, spec: 0.9 })
      .a('mint', 'M-24 0L-14 38L-32 36L-42 14Z', { bevel: 6, dent: 0 })
      .a('mint', 'M28 4L42 20L34 40L18 42Z', { bevel: 6, dent: 0 })
      .f('rgba(255,255,255,.75)', 'M2 -40L-12 -11L-6 26L-1 -10Z'),

  dust: (i) =>
    i
      .a('sun', T(S4, { s: 0.84, x: -8, y: 6 }), { bevel: 7 })
      .a('ice', all(T(S4, { s: 0.4, x: 28, y: -28 })), { bevel: 4 })
      .a('rose', T(S4, { s: 0.3, x: 30, y: 30 }), { bevel: 4 })
      .a('cream', O(-8, 6, 6), { bevel: 5, ink: 0, gain: 0.2 }),

  temper: (i) =>
    i
      .a('wood', T(box(-6, -20, 12, 66, 3), { r: 0.66, x: -6 }), { bevel: 5 })
      .a('steel', T('M-34 -44L20 -44C30 -42 34 -34 37 -28L20 -18L-34 -18Z', { r: 0.66, x: -6 }), { bevel: 6 })
      .a('gold', T(box(-10, -46, 20, 30, 2), { r: 0.66, x: -6 }), { bevel: 3 })
      .a('amber', all(T(S4, { s: 0.3, x: -32, y: 24 }), T(S4, { s: 0.2, x: -14, y: 40 })), { bevel: 3 }),

  heart: (i) => i.a('ruby', HEART, { ...GEM, bevel: 14 }).shine(-21, -20, 9, 0.85),
  vial: (i) => flask(i, 'azure'),
  elite: (i) => crown(i, 'gold', 'ruby', { s: 1.02, y: 2 }),
  skull: (i) => skull(i, { s: 1.04 }),

  shop: (i) =>
    purse(i)
      .a('gold', O(0, 13, 13), { bevel: 4 })
      .a('sun', T(S4, { s: 0.2, y: 13 }), { bevel: 2, ink: 0.6 }),

  event: (i) =>
    i
      .a('violet', 'M0 -47C24 -44 32 -18 30 0C36 14 40 30 42 44L-42 44C-40 30 -36 14 -30 0C-32 -18 -24 -44 0 -47Z', {
        bevel: 9,
        carve: L('M-14 42C-16 28 -14 20 -10 14M14 42C16 28 14 20 10 14', 2),
      })
      .f('#0c0414', 'M0 -32C14 -30 20 -14 17 0C13 10 6 14 0 15C-6 14 -13 10 -17 0C-20 -14 -14 -30 0 -32Z')
      .a('sun', all(O(-7, -8, 4), O(7, -8, 4)), { bevel: 3, ink: 0, gain: 0.2 }),

  spring: (i) =>
    i
      .a('azure', DR, { ...GEM, bevel: 13 })
      .a('cream', 'M-6 -2L6 -2L6 10L18 10L18 22L6 22L6 34L-6 34L-6 22L-18 22L-18 10L-6 10Z', {
        bevel: 3,
        gain: 0.1,
      }),

  quest: (i) =>
    i
      .a('gold', 'M-15 -47C-8 -51 8 -51 15 -47L8 14C5 18 -5 18 -8 14Z', { bevel: 7 })
      .a('gold', O(0, 33, 12), { bevel: 7 })
      .shine(-5, -34, 5, 0.7),

  ready: (i) =>
    i
      .a('emerald', 'M-46 4L-30 -12L-12 8L30 -38L46 -22L-10 38Z', { ...GEM, bevel: 8 })
      .a('gold', T(S4, { s: 0.34, x: 32, y: 24 }), { bevel: 3 }),

  crate: (i) =>
    i
      .a('leather', box(-38, -34, 76, 74, 3), { bevel: 5, carve: L('M-38 -10L38 -10M-38 14L38 14', 2.4) })
      .a('gold', all('M-38 -34L-24 -34L38 28L38 40L24 40L-38 -22Z'), { bevel: 3 })
      .a(
        'iron',
        all(box(-42, -38, 16, 16, 2), box(26, -38, 16, 16, 2), box(-42, 28, 16, 16, 2), box(26, 28, 16, 16, 2)),
        { bevel: 3 },
      ),

  spire: (i) =>
    i
      .a('crimson', all('M-34 46L-24 8L-20 -8L-14 -30L14 -30L20 -8L24 8L34 46Z'), { bevel: 7, amp: 0.8 })
      .a('iron', two('M14 -28C30 -30 36 -40 32 -50C44 -36 38 -18 18 -16Z'), { bevel: 3 })
      .a('iron', two('M22 6C38 4 46 -8 42 -20C54 -4 46 18 26 20Z'), { bevel: 3 })
      .a('iron', 'M-17 -28L0 -52L17 -28Z', { bevel: 5 })
      .f('#160408', 'M-11 47L-11 30L0 16L11 30L11 47Z')
      .a('amber', all('M-8 46L-8 32L0 21L8 32L8 46Z', 'M-4 6L-4 -6L0 -13L4 -6L4 6Z'), { bevel: 3, ink: 0.8 }),

  map: (i) =>
    i
      .a('cream', 'M-46 -28L-16 -40L14 -28L46 -40L46 28L14 40L-16 28L-46 40Z', {
        bevel: 4,
        carve: L('M-16 -38L-16 28M14 -28L14 38', 2),
      })
      .f('rgba(120,60,30,.9)', L('M-36 18C-20 -4 -6 22 8 0', 3))
      .a('ruby', T('M-9 -9L-3 -9L0 -4L3 -9L9 -9L3 0L9 9L3 9L0 4L-3 9L-9 9L-3 0Z', { x: 28, y: -10, s: 1.1 }), {
        bevel: 2,
      }),

  gate: (i) =>
    i
      .a(
        'stone',
        'M-42 44L-42 -4C-42 -30 -24 -46 0 -46C24 -46 42 -30 42 -4L42 44L22 44L22 -2C22 -16 12 -26 0 -26C-12 -26 -22 -16 -22 -2L-22 44Z',
        {
          bevel: 5,
          carve: L('M-42 18L-22 18M22 18L42 18M-40 -10L-22 -4M40 -10L22 -4M-24 -38L-13 -24M24 -38L13 -24', 2),
        },
      )
      .f('#120509', 'M-21 44L-21 -2C-21 -15 -11 -25 0 -25C11 -25 21 -15 21 -2L21 44Z')
      .a('amber', all('M-19 44L-19 30L0 18L19 30L19 44Z'), { bevel: 4, ink: 0, shade: 0, gain: -0.05 })
      .a('gold', all(box(-14, 34, 28, 4), box(-9, 26, 18, 4)), { bevel: 1.6, ink: 0.6 }),

  lock: (i) =>
    i
      .a(
        'steel',
        'M-24 0L-24 -14C-24 -34 -14 -46 0 -46C14 -46 24 -34 24 -14L24 0L13 0L13 -14C13 -26 8 -34 0 -34C-8 -34 -13 -26 -13 -14L-13 0Z',
        { bevel: 5 },
      )
      .a('gold', box(-34, -8, 68, 52, 8), { bevel: 6 })
      .f(INK, all(O(0, 12, 8), 'M-4 14L4 14L7 32L-7 32Z')),

  // afflictions
  gloom: (i) =>
    i
      .a('violet', moon(43, 16, -8, 33), { bevel: 6 })
      .a('night', O(14, -7, 20), { bevel: 9 })
      .a('sun', T('M-13 0C-6 -9 6 -9 13 0C6 9 -6 9 -13 0Z', { x: 14, y: -7 }), { bevel: 4, ink: 1 })
      .f(INK, 'M14 -14L17 -7L14 0L11 -7Z'),

  haze: (i) =>
    i
      .a('rose', all(O(-20, 6, 20), O(8, -12, 25), O(28, 10, 17), box(-38, 4, 80, 24, 12)), { bevel: 11 })
      .a('rose', all(box(-30, 34, 46, 7, 3), box(-6, 44, 34, 5, 2)), { bevel: 3 }),

  mire: (i) =>
    i
      .a('leather', 'M-47 20C-42 4 -20 4 -14 8C-4 0 22 0 28 8C42 8 50 20 44 30C34 44 -36 44 -47 20Z', {
        bevel: 9,
        gain: -0.04,
      })
      .a('leather', T(all('M-10 -44L14 -44L12 -4C18 0 28 2 30 14L-14 14L-14 -10Z'), { y: 2, x: -2 }), {
        bevel: 5,
        gain: 0.12,
      })
      .a('leather', 'M-30 16C-16 8 20 8 32 16C24 26 -20 28 -30 16Z', { bevel: 5, gain: -0.02 })
      .a('leather', all(O(-30, -8, 6), O(36, -6, 5)), { bevel: 5 }),

  hush: (i) =>
    i
      .a('gold', 'M0 -44C22 -42 26 -20 28 2C29 14 36 18 40 28L-40 28C-36 18 -29 14 -28 2C-26 -20 -22 -42 0 -44Z', {
        bevel: 9,
      })
      .a('gold', O(0, 34, 8), { bevel: 6 })
      .a('ruby', all(T(box(-54, -6, 108, 12, 3), { r: 0.72 }), T(box(-54, -6, 108, 12, 3), { r: -0.72 })), {
        bevel: 4,
      }),

  dizzy: (i) =>
    i
      .a('rose', (x) => curl(x, 0, 0, 42, 0, 2.3, 1, 11, 8), { bevel: 5 })
      .a('sun', all(T(S4, { s: 0.24, x: 36, y: -34 }), T(S4, { s: 0.18, x: -38, y: 34 })), { bevel: 3 }),

  root: (i) =>
    i
      .a(
        'wood',
        all((x) => {
          vine(
            x,
            [
              [0, -46],
              [6, -20],
              [-8, -4],
              [0, 12],
            ],
            20,
            17,
          );
          vine(
            x,
            [
              [0, 8],
              [-10, 22],
              [-34, 14],
              [-44, 36],
            ],
            15,
            3,
          );
          vine(
            x,
            [
              [0, 8],
              [10, 22],
              [34, 14],
              [44, 36],
            ],
            15,
            3,
          );
          vine(
            x,
            [
              [0, 8],
              [-4, 24],
              [-16, 30],
              [-14, 47],
            ],
            13,
            3,
          );
          vine(
            x,
            [
              [0, 8],
              [4, 24],
              [16, 30],
              [14, 47],
            ],
            13,
            3,
          );
        }),
        { bevel: 5 },
      )
      .a(
        'emerald',
        all((x) => {
          leaf(x, 4, -24, 38, -38, 0.3);
          leaf(x, -4, -16, -36, -28, 0.3);
        }),
        { bevel: 3 },
      ),

  drop: (i) =>
    i
      .a('ruby', T(DR, { x: -8, y: 2, s: 0.94 }), { ...GEM, bevel: 13 })
      .a('ruby', T(DR, { x: 30, y: 22, s: 0.4 }), { ...GEM, bevel: 6 })
      .shine(-18, 10, 8, 0.85),

  mark: (i) =>
    i
      .a('ruby', all(O(0, 0, 36, 26), spin(4, box(-5, -49, 10, 28, 2))), { bevel: 4 })
      .a('sun', O(0, 0, 9), { ...GEM, bevel: 7 }),

  // constellations of the Orrery
  hearth: (i) => {
    i.a(
      'stone',
      'M-46 44L-46 -20L-34 -20L-34 -40L34 -40L34 -20L46 -20L46 44L28 44L28 8C28 -10 14 -18 0 -18C-14 -18 -28 -10 -28 8L-28 44Z',
      {
        bevel: 5,
        carve: L('M-46 2L-28 2M28 2L46 2M-46 24L-28 24M28 24L46 24M-12 -40L-12 -20M14 -40L14 -20', 2),
      },
    )
      .f(HOLE, 'M-27 44L-27 8C-27 -9 -13 -17 0 -17C13 -17 27 -9 27 8L27 44Z')
      .a('gold', box(-40, -47, 80, 9, 3), { bevel: 3 });
    return fire(i, { s: 0.58, y: 18 });
  },

  wick: (i) => {
    const cd = (X, h) => {
      i.a('cream', box(X - 11, 40 - h, 22, h, 4), { bevel: 8 });
      fire(i, { x: X, y: 40 - h - 17, s: 0.4 });
    };
    cd(-19, 46);
    cd(17, 32);
    return i.a('gold', 'M-44 36L44 36L34 47L-34 47Z', { bevel: 4 });
  },

  runner: (i) => {
    for (const [y, w] of [
      [-20, 22],
      [0, 30],
      [20, 20],
    ]) {
      i.a('sun', box(-48, y, w, 6, 3), { bevel: 2.4 });
    }
    boot(i, { x: 6, y: 4, s: 0.9 });
    return wing(i, { x: 4, y: -9, s: 0.78 });
  },

  twins: (i) => {
    const mask = (m, X, r) =>
      i
        .a(m, T('M-18 -26C-8 -32 8 -32 18 -26C22 0 12 26 0 34C-12 26 -22 0 -18 -26Z', { x: X, y: 0, r, s: 1.05 }), {
          bevel: 7,
        })
        .f(
          INK,
          T(
            all(
              'M-13 -8C-10 -13 -4 -12 -2 -7C-6 -4 -10 -4 -13 -8Z',
              'M13 -8C10 -13 4 -12 2 -7C6 -4 10 -4 13 -8Z',
              'M-7 14C-3 18 3 18 7 14C3 21 -3 21 -7 14Z',
            ),
            { x: X, r, s: 1.05 },
          ),
        );
    mask('ice', 20, 0.2);
    return mask('gold', -18, -0.2);
  },

  blade: (i) =>
    sword(i, { s: 0.92, y: 3 }).a(
      'sun',
      two((x) => {
        for (const [a, b, r, l] of [
          [24, -26, 0.9, 13],
          [32, -8, 1.35, 11],
        ]) {
          at(x, a, b, r, (c) =>
            poly(c, [
              [-4, 0],
              [4, 0],
              [0, -l],
            ]),
          );
        }
      }),
      { bevel: 2 },
    ),

  lantern: (i) => lantern(i.a('sun', spin(12, 'M-4 -34L4 -34L0 -49Z'), { bevel: 2 }), { s: 0.8, y: 0 }),

  door: (i) =>
    i
      .a('stone', 'M-40 46L-40 -6C-40 -30 -22 -47 0 -47C22 -47 40 -30 40 -6L40 46Z', { bevel: 5 })
      .a('wood', 'M-29 46L-29 -5C-29 -23 -16 -36 0 -36C16 -36 29 -23 29 -5L29 46Z', {
        bevel: 4,
        carve: L('M0 -36L0 46M-15 -30L-15 46M15 -30L15 46', 1.8),
      })
      .a(
        'gold',
        T(
          'M-26 24L-9 24L-9 17C-19 12 -24 4 -24 -5C-24 -19 -14 -28 0 -28C14 -28 24 -19 24 -5C24 4 19 12 9 17L9 24L26 24L26 15L19 15C27 8 31 1 31 -6C31 -24 17 -35 0 -35C-17 -35 -31 -24 -31 -6C-31 1 -27 8 -19 15L-26 15Z',
          { s: 0.62, y: 8 },
        ),
        { bevel: 3 },
      ),

  purse: (i) =>
    purse(i, { x: -4, y: -2, s: 0.96 }).a('gold', all(O(22, 32, 12), O(38, 38, 9), O(-30, 38, 10)), {
      bevel: 4,
      carve: all(L('M22 27L22 37M38 35L38 41M-30 34L-30 42', 2)),
    }),

  thief: (i) =>
    sword(i, { r: 0.78, s: 0.94 })
      .a(
        'night',
        'M-46 -14C-30 -24 -10 -22 0 -14C10 -22 30 -24 46 -14C46 6 34 18 20 16C10 14 6 6 0 6C-6 6 -10 14 -20 16C-34 18 -46 6 -46 -14Z',
        { bevel: 5, gain: 0.1 },
      )
      .f('#fff3c8', two('M10 -5C18 -12 28 -12 34 -6C28 4 16 4 10 -5Z')),

  well: (i) =>
    i
      .a('wood', all(box(-34, -26, 7, 42), box(27, -26, 7, 42)), { bevel: 3 })
      .a('crimson', 'M0 -48L46 -22L38 -16L-38 -16L-46 -22Z', { bevel: 5 })
      .a('stone', 'M-42 10L42 10L36 45L-36 45Z', {
        bevel: 5,
        carve: L('M-39 26L39 26M-14 11L-14 26M14 11L14 26M0 27L0 45M-26 27L-26 45M26 27L26 45', 2),
      })
      .a(
        'azure',
        (x) => {
          x.beginPath();
          x.ellipse(0, 11, 38, 9, 0, 0, TAU);
          x.fill();
        },
        { bevel: 4 },
      )
      .a('gold', all(L('M0 -16L0 -4', 2.4), box(-7, -5, 14, 12, 2)), { bevel: 2 }),

  crown: (i) =>
    i
      .a('crimson', 'M-32 10C-34 -14 -14 -34 0 -36C14 -34 34 -14 32 10Z', { bevel: 9 })
      .a(
        'gold',
        all(
          'M-5 -36L5 -36L6 14L-6 14Z',
          'M-40 -4C-36 -20 -20 -34 -4 -38L-2 -30C-16 -26 -28 -14 -31 4Z',
          'M40 -4C36 -20 20 -34 4 -38L2 -30C16 -26 28 -14 31 4Z',
          box(-40, 8, 80, 22, 4),
          O(0, -42, 7),
        ),
        { bevel: 4 },
      )
      .a('azure', all(O(0, 19, 6), O(-25, 19, 5), O(25, 19, 5)), GEM)
      .a('cream', box(-42, 30, 84, 12, 6), { bevel: 5 }),

  dice: (i) => {
    const die = (X, Y, r, s, p) =>
      i
        .a('cream', T(box(-21, -21, 42, 42, 7), { x: X, y: Y, r, s }), { bevel: 5 })
        .f('#8a1424', T(all(...p.map(([a, b]) => O(a * 11, b * 11, 4.6))), { x: X, y: Y, r, s }));
    die(18, -16, 0.35, 0.96, [
      [-1, -1],
      [0, 0],
      [1, 1],
    ]);
    return die(-15, 14, -0.22, 1.12, [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
      [0, 0],
    ]);
  },

  eclipse: (i) =>
    i
      .a(
        'sun',
        spin(16, (x, k) =>
          poly(x, [
            [-6, -30],
            [6, -30],
            [k % 2 ? 0 : 4, k % 2 ? -40 : -49],
          ]),
        ),
        { bevel: 3 },
      )
      .a('amber', O(0, 0, 34), { bevel: 4 })
      .a('night', O(2, 1, 28), { bevel: 10, gain: -0.05 }),

  // relics
  cinder: (i) => {
    fire(i, { s: 0.7, y: -14 });
    return i
      .a('iron', 'M-38 20L-26 -4L-4 4L10 -10L32 2L40 24L24 42L-20 44Z', { bevel: 8, dent: 0.1 })
      .a('amber', all(L('M-26 16L-8 22L2 12L16 24L28 18M2 12L-2 0M-8 22L-12 36M16 24L14 36', 3.4)), {
        bevel: 1.6,
        ink: 0,
        shade: 0,
        gain: 0.12,
      });
  },

  shell: (i) =>
    i
      .a(
        'azure',
        'M0 40C-12 40 -16 32 -18 26C-40 16 -50 -6 -40 -24C-30 -42 -12 -44 0 -44C12 -44 30 -42 40 -24C50 -6 40 16 18 26C16 32 12 40 0 40Z',
        {
          bevel: 8,
          carve: L('M0 32L0 -42M-5 30L-22 -38M5 30L22 -38M-10 28L-38 -22M10 28L38 -22', 2.6),
          deep: 2,
        },
      )
      .a('cream', O(0, 28, 9), { ...GEM, bevel: 8 }),

  spark: (i) =>
    i
      .a(
        'ice',
        'M-22 -28L22 -28L22 -20C32 -14 34 -8 34 2L34 34C34 42 28 45 20 45L-20 45C-28 45 -34 42 -34 34L-34 2C-34 -8 -32 -14 -22 -20Z',
        { bevel: 5, gain: -0.2 },
      )
      .a('sun', T(BOLT, { s: 0.62, y: 13 }), { bevel: 4, gain: 0.08 })
      .a('gold', all(box(-25, -42, 50, 13, 4)), { bevel: 4 })
      .shine(-24, 0, 6, 0.6),

  flake: (i) => {
    i.a('gold', all(O(0, -38, 9, 5), O(0, 8, 37, 30)), { bevel: 3 }).a('night', O(0, 8, 30), { bevel: 3 });
    return flake(i, 'ice', { s: 0.6, y: 8 }, 9);
  },

  wing: (i) =>
    i
      .a('violet', 'M-30 40C-34 4 -14 -40 40 -44C48 -24 36 -8 22 -2C32 8 18 26 4 22C2 34 -16 40 -30 40Z', {
        bevel: 6,
        carve: L('M-28 36C-18 6 0 -20 34 -36M-24 26C-8 10 8 2 20 -2M-24 34C-14 26 -6 22 2 22', 2),
      })
      .a('sun', O(16, -20, 8), { ...GEM, bevel: 6 })
      .a('gold', T(box(-10, -5, 20, 10, 3), { x: -31, y: 41, r: -0.9 }), { bevel: 3 }),

  barb: (i) =>
    i
      .a(
        'emerald',
        (x) => {
          vine(
            x,
            [
              [-30, 44],
              [-40, 0],
              [20, 10],
              [18, -24],
            ],
            10,
            7,
          );
          for (const [a, b, r] of [
            [-28, 20, -1.2],
            [-10, 6, 0.3],
            [8, -2, 2.0],
          ]) {
            at(x, a, b, r, (c) =>
              poly(c, [
                [-6, 0],
                [6, 0],
                [0, -20],
              ]),
            );
          }
          leaf(x, -14, 10, -44, -10, 0.3);
          leaf(x, 4, 4, 38, 22, 0.3);
        },
        { bevel: 4 },
      )
      .a('ruby', all(O(18, -26, 19)), {
        bevel: 9,
        carve: (x) => curl(x, 18, -25, 16, 0.4, 1.7, 1, 2.2, 1.8),
      }),

  ribbon: (i) =>
    i
      .a('rose', all('M-6 4L-30 46L-14 40L-4 48L6 8Z', 'M6 4L30 46L14 40L4 48L-6 8Z'), { bevel: 4 })
      .a('rose', two('M4 0C14 -26 42 -32 46 -14C48 6 20 16 4 6Z'), {
        bevel: 7,
        carve: two(L('M8 2C18 -6 28 -10 36 -10', 2)),
      })
      .a('gold', O(0, 1, 11), { bevel: 5 })
      .a('sun', O(0, 1, 5), { ...GEM, bevel: 4 }),

  tooth: (i) =>
    i
      .a('leather', L('M-34 -46C-26 -28 -14 -24 0 -24C14 -24 26 -28 34 -46', 5), { bevel: 2.4 })
      .a('bone', 'M-18 -16L18 -16C22 10 12 34 -8 47C2 26 -16 8 -18 -16Z', { bevel: 9 })
      .a('gold', all(box(-22, -26, 44, 14, 4)), { bevel: 4 })
      .a('emerald', O(0, -19, 4.5), GEM),

  glass: (i) =>
    i
      .a('ice', 'M-26 -36L26 -36C26 -16 10 -8 6 0C10 8 26 16 26 36L-26 36C-26 16 -10 8 -6 0C-10 -8 -26 -16 -26 -36Z', {
        bevel: 5,
        gain: -0.16,
      })
      .a(
        'sun',
        all(
          'M-17 -20C-8 -16 8 -16 17 -20C13 -12 5 -8 0 -1C-5 -8 -13 -12 -17 -20Z',
          'M0 10C8 20 20 24 21 35L-21 35C-20 24 -8 20 0 10Z',
          box(-1.4, -4, 2.8, 20),
        ),
        { bevel: 5, ink: 0, shade: 0 },
      )
      .a('gold', all(box(-36, -47, 72, 11, 4), box(-36, 36, 72, 11, 4), box(-33, -38, 6, 76), box(27, -38, 6, 76)), {
        bevel: 3.4,
      }),

  bell: (i) =>
    i
      .a('gold', all(O(0, -40, 9, 4.5)), { bevel: 3 })
      .a('gold', O(0, 34, 10), { bevel: 7, gain: -0.06 })
      .a('gold', 'M0 -36C22 -34 24 -12 27 6C28 16 36 20 42 32L-42 32C-36 20 -28 16 -27 6C-24 -12 -22 -34 0 -36Z', {
        bevel: 9,
        carve: all(L('M-28 8L28 8M-33 20L33 20', 2)),
      }),

  // two horns of coral, five strings between them, and one pearl that is always humming
  lyre: (i) =>
    i
      .a('gold', 'M-31 -38L31 -38L31 -29L-31 -29Z', { bevel: 4 })
      .a('steel', all(...[-14, -7, 0, 7, 14].map((x) => L(`M${x} -32L${x} 24`, 2.4))), { bevel: 1, gain: 0.2 })
      .a(
        'crimson',
        all(
          'M-24 22C-44 6 -44 -16 -33 -27C-40 -36 -38 -46 -28 -47C-32 -38 -22 -34 -23 -24C-32 -12 -29 4 -13 14Z',
          'M24 22C44 6 44 -16 33 -27C40 -36 38 -46 28 -47C32 -38 22 -34 23 -24C32 -12 29 4 13 14Z',
        ),
        { bevel: 6, gain: 0.1 },
      )
      .a('gold', 'M-31 16C-20 24 20 24 31 16C32 40 16 48 0 48C-16 48 -32 40 -31 16Z', { bevel: 8 })
      .a('cream', O(0, 32, 7.5), { bevel: 5, gain: 0.2 }),

  // vows
  weight: (i) =>
    i
      .a('iron', O(0, -30, 15, 8), { bevel: 4, gain: 0.1 })
      .a('iron', 'M-20 -20L20 -20L42 44L-42 44Z', { bevel: 8, gain: 0.1 })
      .a('gold', T(HEART, { s: 0.42, y: 18 }), { bevel: 5 }),

  teeth: (i) =>
    i
      .a('crimson', 'M-46 -8C-40 -40 40 -40 46 -8C40 -14 -40 -14 -46 -8Z', { bevel: 6, gain: 0.08 })
      .a('crimson', 'M-42 14C-36 44 36 44 42 14C34 22 -34 22 -42 14Z', { bevel: 6, gain: 0.08 })
      .a(
        'bone',
        (x) => {
          for (let k = -3; k <= 3; k++) {
            const l = k % 2 ? 17 : 24;
            poly(x, [
              [k * 12 - 6, -15],
              [k * 12 + 6, -15],
              [k * 12, -15 + l],
            ]);
          }
          for (let k = -2.5; k <= 2.5; k++) {
            poly(x, [
              [k * 12 - 6, 21],
              [k * 12 + 6, 21],
              [k * 12, 3],
            ]);
          }
        },
        { bevel: 4 },
      ),

  haste: (i) => {
    wing(i, { x: -14, y: 0, s: 0.74 });
    wing(i, { x: 14, y: 0, s: 0.74, sx: -1 });
    return i
      .a(
        'ice',
        T('M-22 -32L22 -32C22 -14 8 -8 5 0C8 8 22 14 22 32L-22 32C-22 14 -8 8 -5 0C-8 -8 -22 -14 -22 -32Z', {}),
        { bevel: 5, gain: -0.16 },
      )
      .a('ruby', all('M0 8C6 18 16 20 17 31L-17 31C-16 20 -6 18 0 8Z', 'M-12 -16L12 -16L0 -1Z'), {
        bevel: 4,
        ink: 0,
        shade: 0,
      })
      .a('gold', all(box(-28, -42, 56, 10, 4), box(-28, 32, 56, 10, 4)), { bevel: 3.4 });
  },

  crowd: (i) => {
    skull(i, { s: 0.56, x: -26, y: -12 }, 'stone');
    skull(i, { s: 0.56, x: 26, y: -12 }, 'stone');
    return skull(i, { s: 0.74, x: 0, y: 12 });
  },

  crowns: (i) =>
    crown(i, 'iron', 'ruby', { s: 1.0, y: 3 }).a(
      'ruby',
      all(O(-42, -22, 4), O(-14, -33, 4), O(14, -33, 4), O(42, -22, 4)),
      GEM,
    ),

  thirst: (i) =>
    i
      .a(
        'gold',
        T('M-30 -30L30 -30C30 -4 18 8 6 12L6 30L22 40L-22 40L-6 30L-6 12C-18 8 -30 -4 -30 -30Z', {
          r: 0.5,
          x: -4,
        }),
        { bevel: 8 },
      )
      .f(
        HOLE,
        T(
          (x) => {
            x.beginPath();
            x.ellipse(0, -30, 26, 6, 0, 0, TAU);
            x.fill();
          },
          { r: 0.5, x: -4 },
        ),
      )
      .a('ruby', T(DR, { x: 34, y: 14, s: 0.36 }), { ...GEM, bevel: 5 }),

  silence: (i) =>
    i
      .a('cream', 'M-34 -36C-16 -46 16 -46 34 -36C40 0 22 34 0 46C-22 34 -40 0 -34 -36Z', { bevel: 9 })
      .f(
        INK,
        all(
          'M-26 -12C-20 -20 -10 -18 -6 -10C-12 -6 -20 -6 -26 -12Z',
          'M26 -12C20 -20 10 -18 6 -10C12 -6 20 -6 26 -12Z',
        ),
      )
      .f('#7a1020', all(L('M-17 18L17 18', 3.4), L('M-12 11L-12 25M-4 10L-4 26M4 10L4 26M12 11L12 25', 2.8))),

  throne: (i) =>
    i
      .a('gold', 'M-30 46L-30 -24L-36 -46L-14 -34L0 -49L14 -34L36 -46L30 -24L30 46Z', { bevel: 5 })
      .a('crimson', box(-19, -22, 38, 40, 5), { bevel: 5, gain: 0.08 })
      .a('gold', all(box(-42, 6, 16, 40, 4), box(26, 6, 16, 40, 4)), { bevel: 4 })
      .a('crimson', box(-25, 18, 50, 12, 4), { bevel: 5, gain: 0.12 })
      .a('ruby', O(0, -32, 5), GEM),

  // novas
  flare: (i) =>
    i
      .a('ruby', spin(8, 'M-10 -20L10 -20L0 -49Z'), { bevel: 5 })
      .a('sun', spin(8, 'M-9 -18L9 -18L0 -42Z', TAU / 16), { bevel: 4 })
      .a('amber', O(0, 0, 25), { bevel: 10 })
      .a('cream', O(0, 0, 14), { bevel: 8, ink: 0, shade: 0, gain: 0.2 }),

  meteors: (i) => {
    const m = (X, Y, s, c, t) =>
      i
        .a(t, T('M-14 6C-6 -16 24 -36 44 -46C34 -24 16 4 6 14Z', { x: X, y: Y, s }), { bevel: 5 })
        .a(c, T(S4, { x: X - 4 * s, y: Y + 8 * s, s: 0.52 * s }), { bevel: 5 });
    m(16, -14, 0.72, 'ice', 'azure');
    m(26, 26, 0.6, 'rose', 'violet');
    return m(-14, 10, 1.05, 'sun', 'ruby');
  },

  still: (i) =>
    i
      .a('gold', O(0, 0, 45, 35), { bevel: 5 })
      .a('ice', O(0, 0, 36), { bevel: 5 })
      .f('#0f2c46', all(spin(12, box(-1.6, -32, 3.2, 6)), L('M0 0L0 -22', 5), L('M0 0L14 8', 5), O(0, 0, 5)))
      .a('ice', all('M-40 20L-30 48L-22 24Z', 'M-22 30L-12 49L-4 32Z', 'M38 24L30 46L20 28Z'), {
        bevel: 4,
        gain: 0.08,
      }),

  lance: (i) =>
    i
      .a('amber', T('M-13 46L-6 -30L0 -50L6 -30L13 46Z', { r: 0.75 }), { bevel: 7 })
      .a('cream', T('M-5 44L-2 -26L0 -40L2 -26L5 44Z', { r: 0.75 }), {
        bevel: 4,
        ink: 0,
        shade: 0,
        gain: 0.2,
      })
      .a('gold', T(all('M-30 26C-14 18 14 18 30 26L24 34C10 28 -10 28 -24 34Z'), { r: 0.75, x: 2, y: -2 }), {
        bevel: 4,
      })
      .a('sun', all(T(S4, { s: 0.24, x: -20, y: -26 }), T(S4, { s: 0.2, x: 30, y: 20 })), { bevel: 3 }),

  // places and headings
  armoury: (i) => {
    sword(i, { r: 0.72, s: 0.96 });
    sword(i, { r: -0.72, s: 0.96 });
    return i
      .a('gold', 'M0 -26C10 -20 20 -20 26 -21C28 4 20 22 0 32C-20 22 -28 4 -26 -21C-20 -20 -10 -20 0 -26Z', {
        bevel: 4,
      })
      .a(
        'crimson',
        T('M0 -26C10 -20 20 -20 26 -21C28 4 20 22 0 32C-20 22 -28 4 -26 -21C-20 -20 -10 -20 0 -26Z', {
          s: 0.74,
          y: 0.6,
        }),
        { bevel: 5, ink: 0.8, gain: 0.08 },
      )
      .a('sun', T(S4, { s: 0.24, y: 2 }), { bevel: 2.4, ink: 0.8 });
  },

  orrery: (i) =>
    i
      .a('gold', all(O(0, 0, 47, 36), spin(8, 'M-4 -45L4 -45L0 -50Z')), { bevel: 5 })
      .a('night', O(0, 0, 37), { bevel: 5, gain: 0.04 })
      .f('rgba(170,200,255,.9)', L('M-20 16L-8 -8L12 -20L22 4L4 20', 2.6))
      .a(
        'sun',
        all(
          T(S4, { s: 0.3, x: -8, y: -8 }),
          T(S4, { s: 0.2, x: 12, y: -21 }),
          T(S4, { s: 0.2, x: -21, y: 17 }),
          T(S4, { s: 0.22, x: 23, y: 5 }),
          T(S4, { s: 0.2, x: 3, y: 21 }),
        ),
        { bevel: 3, ink: 1, gain: 0.1 },
      ),

  vow: (i) =>
    i
      .a('cream', 'M-30 -40L34 -40L34 34L-30 34Z', { bevel: 3 })
      .a('cream', all(box(-38, -47, 78, 14, 7), box(-38, 28, 78, 14, 7)), { bevel: 6, gain: -0.05 })
      .f('#6a3a20', all(box(-20, -24, 42, 4), box(-20, -14, 34, 4), box(-20, -4, 42, 4), box(-20, 6, 20, 4)))
      .a('ruby', all(O(20, 22, 17), 'M10 34L6 50L18 42L30 50L28 34Z'), {
        bevel: 6,

        carve: (x) => {
          x.lineWidth = 2;
          x.beginPath();
          x.arc(20, 22, 10, 0, TAU);
          x.stroke();
        },
      }),

  relic: (i) =>
    i
      .a('gold', all(L('M-30 -47C-26 -20 -14 -12 0 -10C14 -12 26 -20 30 -47', 4), O(0, 16, 30, 20)), {
        bevel: 3,
      })
      .a('ruby', 'M0 -4L18 16L0 36L-18 16Z', { ...GEM, bevel: 10 })
      .a('gold', T(spin(4, 'M-5 -27L5 -27L0 -38Z', TAU / 8), { y: 16 }), { bevel: 3 }),

  brazier: (i) => {
    fire(i, { s: 0.74, y: -16 });
    return i
      .a('iron', all('M-8 28L8 28L12 44L-12 44Z', box(-26, 40, 52, 8, 3)), { bevel: 3, gain: 0.08 })
      .a('gold', 'M-42 4L42 4C38 24 22 32 0 32C-22 32 -38 24 -42 4Z', {
        bevel: 8,
        carve: L('M-34 14L34 14', 2),
      })
      .a('gold', box(-46, -2, 92, 9, 4), { bevel: 3.4 });
  },

  ledger: (i) =>
    i
      .a('cream', box(-30, -40, 66, 82, 3), { bevel: 3, carve: L('M34 -38L34 40', 1) })
      .a('crimson', 'M-38 -46L30 -46L30 38L-38 38Z', { bevel: 5, gain: 0.08 })
      .a('crimson', 'M-38 -46L-26 -46L-26 46L-34 46C-38 44 -38 40 -38 38Z', { bevel: 4 })
      .a(
        'gold',
        all('M30 -46L30 -30L14 -46Z', 'M30 38L30 22L14 38Z', 'M-26 -46L-12 -46L-26 -32Z', 'M-26 38L-12 38L-26 24Z'),
        { bevel: 3 },
      )
      .a('gold', T(S4, { s: 0.42, x: 3, y: -4 }), { bevel: 4 })
      .a('ruby', O(3, -4, 4.5), GEM),

  boss: (i) =>
    skull(i.a('gold', two('M22 -22C34 -24 38 -36 34 -49C50 -34 50 -10 30 -4Z'), { bevel: 5 }), {
      s: 0.86,
      y: 7,
    }).a('ruby', all(O(-14, 4, 4), O(14, 4, 4)), { bevel: 3, ink: 0, gain: 0.15 }),

  foe: (i) =>
    i
      .a('iron', two('M20 -14C36 -14 44 -28 42 -46C54 -28 50 0 24 4Z'), { bevel: 4, gain: 0.12 })
      .a('steel', 'M0 -40C22 -38 32 -20 30 4L26 34L8 46L6 6L-6 6L-8 46L-26 34L-30 4C-32 -20 -22 -38 0 -40Z', {
        bevel: 7,
      })
      .f('#12060a', 'M-24 -4L-5 2L-6 40L6 40L5 2L24 -4L23 8L8 11L8 44L-8 44L-8 11L-23 8Z')
      .a('ruby', two(O(14, 4, 3.4)), { bevel: 3, ink: 0, gain: 0.2 })
      .a('gold', box(-4, -44, 8, 40, 3), { bevel: 3 }),

  deed: (i) =>
    i
      .a(
        'gold',
        all(
          'M-24 -44L24 -44L22 -18C20 0 10 8 5 10L5 24L18 32L18 40L-18 40L-18 32L-5 24L-5 10C-10 8 -20 0 -22 -18Z',
          'M-22 -36L-42 -36C-42 -12 -30 0 -14 2L-16 -8C-28 -12 -33 -20 -33 -28L-22 -28Z',
          'M22 -36L42 -36C42 -12 30 0 14 2L16 -8C28 -12 33 -20 33 -28L22 -28Z',
        ),
        { bevel: 5 },
      )
      .a('ruby', T(S4, { s: 0.28, y: -20 }), GEM)
      .a('wood', box(-24, 38, 48, 9, 3), { bevel: 3 }),

  // numbers on cards
  might: (i) => {
    fire(i, { s: 0.86, y: -8 });
    return i
      .a(
        'leather',
        all(
          'M-26 -8C-26 -18 -14 -20 -11 -12C-9 -20 2 -20 4 -12C7 -19 17 -18 18 -10C26 -14 32 -6 30 2L28 22C26 32 18 38 14 40L-16 40C-26 34 -34 20 -34 10C-34 2 -28 0 -26 -8Z',
        ),
        { bevel: 7, carve: L('M-11 -8L-11 6M4 -8L4 6M18 -6L18 6M-26 12C-14 6 -2 8 2 16', 2) },
      )
      .a('gold', box(-20, 36, 38, 11, 3), { bevel: 3 });
  },

  claw: (i) =>
    i.a(
      'ruby',
      (x) => {
        for (const k of [-1, 0, 1]) {
          x.beginPath();
          x.moveTo(k * 24 + 18, -46);
          x.bezierCurveTo(k * 24 + 10, -10, k * 24 - 2, 20, k * 24 - 20, 46);
          x.bezierCurveTo(k * 24 - 14, 10, k * 24 - 4, -20, k * 24 + 18, -46);
          x.fill();
        }
      },
      { bevel: 6, gain: 0.05 },
    ),

  toughness: (i) =>
    i
      .a('ruby', T(HEART, { s: 1.02 }), { bevel: 12 })
      .a('iron', all('M-6 -26L8 -10L-6 4L6 20L-2 40', L('M-4 -24L8 -8L-6 6L6 20L0 38', 5)), {
        bevel: 2,
        gain: -0.1,
      })
      .a('steel', all(box(-46, -8, 92, 11, 3)), { bevel: 3 })
      .a('gold', all(O(-34, -2, 3.4), O(34, -2, 3.4)), { bevel: 3, ink: 0.8 }),

  shield: (i) =>
    i
      .a('gold', 'M0 -47C14 -38 30 -36 40 -38C44 0 32 30 0 47C-32 30 -44 0 -40 -38C-30 -36 -14 -38 0 -47Z', {
        bevel: 5,
      })
      .a(
        'azure',
        T('M0 -47C14 -38 30 -36 40 -38C44 0 32 30 0 47C-32 30 -44 0 -40 -38C-30 -36 -14 -38 0 -47Z', {
          s: 0.76,
          y: 0.6,
        }),
        { bevel: 7, ink: 1 },
      )
      .a('gold', all(box(-4, -32, 8, 64), box(-26, -12, 52, 8)), { bevel: 3 }),

  clock: (i) =>
    i
      .a('gold', all(O(0, 4, 42, 33), box(-6, -49, 12, 10, 3)), { bevel: 4 })
      .a('cream', O(0, 4, 34), { bevel: 4 })
      .f(
        '#3a1a0c',
        all(T(spin(12, box(-1.7, -30, 3.4, 6)), { y: 4 }), L('M0 4L0 -18', 5), L('M0 4L13 11', 5), O(0, 4, 4.5)),
      ),

  speed: (i) => {
    wing(i, { x: 32, y: 4, s: 1.5 });
    return i;
  },

  reach: (i) =>
    i
      .a('wood', T(box(-4, -20, 8, 66, 2), { r: 0.78 }), { bevel: 4 })
      .a('steel', T('M0 -54L12 -30L6 -18L-6 -18L-12 -30Z', { r: 0.78 }), { bevel: 6 })
      .a('gold', T(box(-9, -22, 18, 8, 3), { r: 0.78 }), { bevel: 3 })
      .a('sun', all(L('M-40 -6C-34 -26 -22 -36 -4 -42', 4)), { bevel: 2 }),

  area: (i) =>
    i
      .a('amber', all(O(0, 0, 45, 37), O(0, 0, 28, 20)), { bevel: 4 })
      .a('sun', O(0, 0, 10), { bevel: 7 })
      .a('amber', spin(4, 'M-6 -30L6 -30L0 -38Z', TAU / 8), { bevel: 2 }),

  eye: (i) =>
    i
      .a('gold', 'M-48 0C-28 -34 28 -34 48 0C28 34 -28 34 -48 0Z', { bevel: 5 })
      .a('cream', 'M-37 0C-22 -23 22 -23 37 0C22 23 -22 23 -37 0Z', { bevel: 5, ink: 1 })
      .a('emerald', O(0, 0, 17), { ...GEM, bevel: 8 })
      .f(INK, 'M0 -13L5 0L0 13L-5 0Z')
      .shine(-7, -7, 4, 0.9),

  slash: (i) =>
    i
      .a('steel', T('M-46 30C-30 -10 0 -36 46 -44C16 -22 -8 4 -28 40Z', {}), { bevel: 6 })
      .a('ruby', all(T(DR, { x: 14, y: 24, s: 0.4 }), T(DR, { x: 34, y: 4, s: 0.28 })), { ...GEM, bevel: 5 }),

  bolt: (i) =>
    i
      .a('sun', T(BOLT, { s: 0.86, x: 10 }), { bevel: 5 })
      .a('gold', all(box(-48, -22, 26, 6, 3), box(-48, -3, 32, 6, 3), box(-48, 16, 24, 6, 3)), {
        bevel: 2.4,
      }),

  cloak: (i) =>
    i
      .a(
        'violet',
        'M-10 -44L10 -44C14 -36 24 -34 30 -26C40 -2 44 20 46 40C36 34 32 46 22 40C14 46 8 40 0 46C-8 40 -14 46 -22 40C-32 46 -36 34 -46 40C-44 20 -40 -2 -30 -26C-24 -34 -14 -36 -10 -44Z',
        { bevel: 6, carve: L('M-16 -20C-22 4 -24 20 -22 38M16 -20C22 4 24 20 22 38M0 -14L0 42', 2) },
      )
      .a('gold', all(O(-11, -32, 6), O(11, -32, 6), box(-10, -35, 20, 5)), { bevel: 3 }),

  calm: (i) =>
    i
      .a('ice', 'M-32 -4L32 -4C32 24 20 40 0 40C-20 40 -32 24 -32 -4Z', { bevel: 8, gain: -0.05 })
      .a(
        'emerald',
        all((x) => {
          leaf(x, 0, 2, -2, -46, 0.34);
          leaf(x, -2, 2, -36, -28, 0.3);
          leaf(x, 2, 2, 36, -30, 0.3);
        }),
        { bevel: 5, gain: 0.04 },
      )
      .a('gold', all(box(-38, -8, 76, 9, 4), box(-18, 38, 36, 8, 3)), { bevel: 3.4 }),

  magpie: (i) =>
    i
      .a('gold', O(-10, 20, 23), {
        bevel: 5,

        carve: (x) => {
          x.lineWidth = 2.4;
          x.beginPath();
          x.arc(-10, 20, 15, 0, TAU);
          x.stroke();
        },
      })
      .a('gold', O(20, 28, 17), { bevel: 5 })
      .a('night', 'M-44 -20C-30 -46 -4 -44 6 -30C20 -26 40 -26 48 -12C32 -10 20 0 4 0C-10 0 -18 -8 -26 -14Z', {
        bevel: 6,
        gain: 0.08,
      })
      .f('#fff', O(-20, -28, 3.4)),

  // system
  settings: (i) =>
    i
      .a('steel', all(O(0, 0, 34, 15), spin(8, box(-8, -48, 16, 18, 3))), { bevel: 5 })
      .a('gold', O(0, 0, 18, 11), { bevel: 3 }),

  controls: (i) =>
    i
      .a(
        'iron',
        'M-28 -22C-14 -28 14 -28 28 -22C44 -14 50 18 46 34C36 42 26 28 18 14L-18 14C-26 28 -36 42 -46 34C-50 18 -44 -14 -28 -22Z',
        { bevel: 8, gain: 0.14 },
      )
      .a('gold', all(box(-33, -9, 22, 7, 2), box(-25.5, -16.5, 7, 22, 2)), { bevel: 2.6 })
      .a('ruby', O(30, -8, 5), GEM)
      .a('sun', O(20, -16, 4.4), GEM)
      .a('emerald', O(20, 1, 4.4), GEM),

  play: (i) => i.a('gold', 'M-28 -42L40 0L-28 42Z', { bevel: 9 }),

  quit: (i) =>
    i
      .a('stone', 'M-40 46L-40 -40L16 -40L16 -24L-24 -24L-24 30L16 30L16 46Z', { bevel: 5 })
      .a('ruby', 'M-10 -8L16 -8L16 -26L48 3L16 32L16 14L-10 14Z', { bevel: 6 }),

  check: (i) => i.a('emerald', 'M-42 4L-28 -10L-10 10L30 -36L44 -22L-10 38Z', { bevel: 6, gain: 0.06 }),

  star: (i) =>
    i.a(
      'sun',
      (x) => {
        x.beginPath();
        for (let k = 0; k < 10; k++) {
          const r = k % 2 ? 20 : 47;
          const a = (k / 10) * TAU - q;
          x.lineTo(C(a) * r, S(a) * r + 3);
        }
        x.closePath();
        x.fill();
      },
      { bevel: 8 },
    ),

  chamber: (i) =>
    i
      .a('stone', 'M-40 45L-40 -8C-40 -32 -22 -47 0 -47C22 -47 40 -32 40 -8L40 45Z', { bevel: 5 })
      .a('wood', 'M-28 46L-28 -7C-28 -23 -15 -34 0 -34C15 -34 28 -23 28 -7L28 46Z', {
        bevel: 4,
        carve: L('M0 -34L0 46M-14 -28L-14 46M14 -28L14 46', 1.8),
      })
      .a('iron', all(box(-28, -8, 56, 7), box(-28, 24, 56, 7)), { bevel: 2, gain: 0.1 })
      .a('gold', O(13, 12, 5), { bevel: 4 }),

  // the One-Armed Saint, and what hangs on it
  saint: (i) =>
    i
      .a('sun', T(spin(9, 'M-4 -28L4 -28L0 -41Z', TAU / 18), { x: -6, y: -10 }), { bevel: 2.4 })
      .a('gold', O(-6, -10, 30, 24), { bevel: 4 })
      .a('stone', 'M-40 46C-38 20 -32 4 -22 0C-26 -20 -18 -32 -6 -36C6 -32 14 -20 10 0C20 4 26 20 28 46Z', { bevel: 7 })
      .f(HOLE, 'M-17 -4C-19 -18 -14 -24 -6 -26C2 -24 7 -18 5 -4C0 2 -12 2 -17 -4Z')
      .f('#ffd070', all(O(-11, -11, 2.6), O(-1, -11, 2.6)))
      .a('gold', box(-31, 12, 50, 24, 3), { bevel: 3 })
      .f(HOLE, all(box(-27, 16, 12, 16), box(-12, 16, 12, 16), box(3, 16, 12, 16)))
      .f('#ffc65a', all(O(-21, 24, 4), O(-6, 24, 4), O(9, 24, 4)))
      .a('iron', L('M20 14L36 6L36 -22', 8), { bevel: 3.4, gain: 0.1 })
      .a('ruby', O(36, -31, 11.5), GEM)
      .shine(32, -35, 4),

  noon: (i) =>
    i
      .a('wood', T('M-4 0L4 0L5 52L-5 52Z', { r: 0.78, x: 2, y: 0 }), { bevel: 3 })
      .a('sun', T('M-9 0L0 -58L9 0Z', { r: 0.78, x: 2, y: 0 }), { bevel: 5 })
      .a('gold', T(spin(10, 'M-5 -17L5 -17L0 -30Z'), { x: 2, y: 0 }), { bevel: 3 })
      .a('amber', O(2, 0, 18), { ...GEM, bevel: 9 })
      .shine(-4, -7, 6),

  passing: (i) =>
    i
      .a('wood', T('M-5 -8L5 -8L5 58L-5 58Z', { r: 0.62, x: 6, y: -6 }), { bevel: 3 })
      .a('gold', T(O(0, 24, 9), { r: -0.95, x: -2, y: -14 }), { bevel: 6, gain: -0.06 })
      .a(
        'gold',
        T('M0 -36C22 -34 24 -12 27 6C28 12 34 16 38 24L-38 24C-34 16 -28 12 -27 6C-24 -12 -22 -34 0 -36Z', {
          r: -0.95,
          x: -2,
          y: -14,
          s: 0.92,
        }),
        { bevel: 9, carve: T(L('M-28 6L28 6M-22 -14L22 -14', 2.4), { r: -0.95, x: -2, y: -14, s: 0.92 }) },
      )
      .a('iron', all(L('M22 -44C32 -40 40 -32 43 -22M30 -52', 4.5), L('M30 -30C33 -27 35 -24 36 -20', 4)), {
        bevel: 2,
        gain: 0.1,
      }),

  distaff: (i) =>
    i
      .a('wood', T(box(-4, -50, 8, 100, 4), { r: 0.6 }), { bevel: 3 })
      .a('azure', T('M0 -36C22 -28 26 -4 0 18C-26 -4 -22 -28 0 -36Z', { r: 0.6 }), {
        bevel: 9,
        carve: T(L('M-20 -20L20 -12M-22 -10L20 -2M-17 1L14 7M-14 -28L16 -22', 2.4), { r: 0.6 }),
      })
      .a('sun', T(BOLT, { s: 0.52, x: 24, y: 22 }), { bevel: 4 }),

  anchor: (i) =>
    i
      .a('iron', all(O(0, -36, 11, 5.5), box(-5, -28, 10, 66, 3)), { bevel: 4, gain: 0.12 })
      .a('wood', box(-24, -21, 48, 9, 4), { bevel: 3 })
      .a(
        'iron',
        'M-45 6L-26 8L-33 16C-28 27 -16 32 0 33C16 32 28 27 33 16L26 8L45 6L46 26L40 21C32 37 18 46 0 47C-18 46 -32 37 -40 21L-46 26Z',
        { bevel: 6, gain: 0.12 },
      )
      .a('emerald', O(0, 38, 6), GEM),

  winter: (i) =>
    i
      .a('wood', T(box(-4, -42, 8, 92, 4), { r: 0.5 }), { bevel: 3 })
      .a('ice', 'M24 -44C-2 -50 -34 -36 -46 0C-30 -18 -8 -27 18 -28L30 -34Z', { bevel: 6, gain: 0.08 })
      .a('gold', T(box(-8, -6, 16, 12, 3), { r: 0.5, x: 18, y: -33 }), { bevel: 3 })
      .a('ice', T(spin(6, 'M-3 0L3 0L3 -19L0 -24L-3 -19Z'), { x: 24, y: 22, s: 0.86 }), { bevel: 3 }),

  mortar: (i) =>
    i
      .a('wood', 'M-40 18L-16 6L-2 28L-22 44L-44 40Z', { bevel: 5 })
      .a('iron', T(box(-15, -34, 30, 56, 5), { r: 0.85, x: -2, y: 2 }), { bevel: 8, gain: 0.1 })
      .a('gold', T(all(box(-18, -6, 36, 7, 3), box(-18, 14, 36, 7, 3)), { r: 0.85, x: -2, y: 2 }), { bevel: 3 })
      .a('gold', T('M-16 -28L16 -28L22 -44L-22 -44Z', { r: 0.85, x: -2, y: 2 }), { bevel: 5 })
      .f(
        HOLE,
        T((x) => (x.beginPath(), x.ellipse(0, -44, 17, 5.5, 0, 0, TAU), x.fill()), { r: 0.85, x: -2, y: 2 }),
      )
      .a('bone', O(26, 30, 11), { bevel: 6 })
      .f(HOLE, all(O(22, 29, 2.6), O(30, 29, 2.6), box(23, 34, 6, 3))),

  pilgrim: (i) =>
    i
      .a('iron', two('M8 22L26 22L30 47L8 47Z'), { bevel: 4, gain: 0.08 })
      .a('gold', two('M22 -24C40 -30 50 -16 46 0L48 22L30 24L30 2L20 -4Z'), { bevel: 6 })
      .a('iron', two(box(28, 20, 20, 17, 4)), { bevel: 5, gain: 0.1 })
      .a('gold', 'M-26 -22C-14 -30 14 -30 26 -22L24 18C14 28 -14 28 -24 18Z', { bevel: 8 })
      .a('iron', two(box(17, -44, 9, 20, 3)), { bevel: 3, gain: 0.08 })
      .a('leather', 'M-13 -26C-16 -44 -8 -49 0 -49C8 -49 16 -44 13 -26Z', { bevel: 6 })
      .f('#ffd070', all(O(-5, -36, 2.8), O(5, -36, 2.8)))
      .a('amber', O(0, 0, 11), { ...GEM, gain: 0.1 })
      .shine(-4, -4, 4),

  wheel: (i) =>
    i
      .a('wood', T(box(-4, 20, 8, 40, 3), { r: 0.7, x: -4, y: -4 }), { bevel: 3 })
      .a('steel', T(spin(8, 'M-5.5 -30L5.5 -30L0 -46Z', TAU / 16), { x: 2, y: -2 }), { bevel: 3 })
      .a('wood', T(all(O(0, 0, 32, 21), box(-3.5, -24, 7, 48), box(-24, -3.5, 48, 7)), { x: 2, y: -2, r: 0.4 }), {
        bevel: 4,
      })
      .a('gold', O(2, -2, 9), { bevel: 5 })
      .a('ruby', T(FL, { x: -22, y: -20, s: 0.46 }), { bevel: 4 })
      .f('#ffd070', T(FL, { x: -22, y: -16, s: 0.24 }))
      .a('ruby', T(FL, { x: 28, y: 14, s: 0.42 }), { bevel: 4 })
      .f('#ffd070', T(FL, { x: 28, y: 18, s: 0.22 })),

  organ: (i) => {
    for (const [k, l] of [28, 40, 50, 40, 28].entries())
      i.a('steel', box(-37 + k * 15, 12 - l, 13, l + 6, 3), { bevel: 4, gain: 0.06 }).f(
        '#5a2a9a',
        box(-33 + k * 15, 0, 5, 9, 2),
      );
    return i
      .a('gold', box(-41, -14, 80, 7, 3), { bevel: 3 })
      .a('wood', 'M-44 14L42 14L36 42L-38 42Z', { bevel: 6 })
      .a('bone', box(-30, 21, 60, 10, 2), {
        bevel: 2,
        carve: L('M-18 21L-18 31M-6 21L-6 31M6 21L6 31M18 21L18 31', 2.4),
      });
  },

  censer: (i) =>
    i
      .a('wood', T(box(-4, -34, 8, 84, 4), { r: 0.35, x: -18, y: 6 }), { bevel: 3 })
      .a('gold', L('M-6 -30C2 -52 34 -50 30 -30', 7), { bevel: 3 })
      .f('#ffd9a0', L('M29 -30L14 -4M30 -30L30 -8M31 -30L44 -4', 2.4))
      .a('emerald', O(29, 14, 17), { ...GEM, gain: 0.12 })
      .a('gold', 'M10 6C12 -10 46 -10 48 6Z', { bevel: 5 })
      .a('gold', 'M11 20L47 20C44 36 36 40 29 48C22 40 14 36 11 20Z', { bevel: 5 })
      .shine(23, 11, 4),

  gospel: (i) =>
    i
      .a('leather', 'M-46 -22L-2 -14L2 -14L46 -22L46 30L2 40L-2 40L-46 30Z', { bevel: 5, gain: -0.06 })
      .a('bone', two('M2 -14C14 -26 30 -28 41 -26L41 24C30 22 14 24 2 34Z'), { bevel: 6 })
      .f('#7a2a1a', two(L('M10 -10C18 -15 26 -17 34 -17M10 0C18 -5 26 -7 34 -7M10 10C18 5 24 4 30 3', 3)))
      .a('gold', two(all('M34 -30L48 -27L48 -14Z', 'M34 33L48 31L48 18Z')), { bevel: 3 })
      .a('ruby', 'M-4 20L4 20L4 48L0 43L-4 48Z', { bevel: 2 })
      .a('bone', T('M-10 -8L8 -12L12 8L-7 11Z', { x: 8, y: -36, r: 0.3 }), { bevel: 3 }),

  stylite: (i) =>
    i
      .a('iron', all(L('M-12 12L-24 26L-14 46', 7), L('M4 12L14 28L4 46', 7)), { bevel: 3, gain: 0.1 })
      .a('iron', all(box(-24, 43, 18, 6, 2), box(-3, 43, 18, 6, 2)), { bevel: 2, gain: 0.08 })
      .a('bone', 'M-20 -14L10 -14L16 16L-26 16Z', { bevel: 6 })
      .a('ruby', 'M-22 -3L13 -3L15 7L-24 7Z', { bevel: 3 })
      .a('iron', T(all(box(-6, -7, 26, 14, 3), box(18, -4, 30, 8, 2)), { x: 0, y: 2, r: -0.18 }), {
        bevel: 4,
        gain: 0.12,
      })
      .a('gold', T(box(45, -6, 6, 12, 2), { x: 0, y: 2, r: -0.18 }), { bevel: 2 })
      .a('azure', box(-15, -32, 20, 18, 3), { ...GEM, gain: 0.2 })
      .a('iron', 'M-22 -31L12 -31L-5 -49Z', { bevel: 4, gain: 0.08 })
      .shine(-9, -26, 3.4),

  mouse: (i) => mouse(i),
  lmb: (i) => mouse(i, -1),
  rmb: (i) => mouse(i, 1),
};

function mouse(i, side = 0) {
  const b = 'M0 -46C20 -46 30 -32 30 -12L30 14C30 34 18 47 0 47C-18 47 -30 34 -30 14L-30 -12C-30 -32 -20 -46 0 -46Z';
  i.a('cream', b, { bevel: 8 });
  if (side) {
    i.a(
      'ruby',
      side < 0 ? 'M-3 -46C-20 -45 -30 -32 -30 -12L-30 -6L-3 -6Z' : 'M3 -46C20 -45 30 -32 30 -12L30 -6L3 -6Z',
      { bevel: 5 },
    );
  }
  return i.f('#3a1a0c', all(L('M-29 -5L29 -5M0 -45L0 -5', 2.4))).a('gold', box(-4.5, -30, 9, 18, 4), { bevel: 3 });
}

export function bake(only) {
  const o = {};
  for (const [k, f] of Object.entries(I)) {
    if (!only || only.includes(k)) {
      const i = N();
      f(i);
      o[k] = i.p.url(0.88);
    }
  }
  return o;
}

window.bakeIcons = bake;
