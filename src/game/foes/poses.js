// How ordinary foes stand and move their limbs.

/** takes up a pose. rate: how fast the limbs get there */
export const go = (e, pn, rate = 14) => {
  e.pn = pn;
  e.rig.rate = rate;
};

// ------------------------------------------------------------ shared poses
const POSE = {
  wind: (r) => {
    r.set('torso', -0.12, -0.75, 0);
    r.set('head', 0, 0.6, 0);
    r.set('armR', -1.7, 0, -0.75);
    r.set('foreR', -1.1);
    r.set('armL', -0.7, 0, 0.3);
    r.set('foreL', -0.8);
    r.set('legL', -0.35);
    r.set('legR', 0.3);
  },

  hit: (r) => {
    r.set('torso', 0.4, 0.75, 0);
    r.set('head', 0, -0.6, 0);
    r.set('armR', -1.45, 0.5, 0.3);
    r.set('foreR', -0.12);
    r.set('armL', 0.5, 0, 0.5);
    r.set('legL', 0.35);
    r.set('legR', -0.75);
    r.set('shinR', 0.5);
  },

  wind2: (r) => {
    r.set('torso', -0.05, 0.85, 0);
    r.set('head', 0, -0.6, 0);
    r.set('armL', -1.6, 0, 0.8);
    r.set('foreL', -1.1);
    r.set('armR', -0.6, 0, -0.3);
    r.set('foreR', -0.9);
    r.set('legR', -0.35);
    r.set('legL', 0.3);
  },

  hit2: (r) => {
    r.set('torso', 0.4, -0.85, 0);
    r.set('head', 0, 0.6, 0);
    r.set('armL', -1.45, -0.5, -0.3);
    r.set('foreL', -0.12);
    r.set('armR', 0.5, 0, -0.5);
    r.set('legR', 0.35);
    r.set('legL', -0.75);
    r.set('shinL', 0.5);
  },

  up: (r) => {
    r.set('torso', -0.4);
    r.set('head', -0.15);
    r.set('armL', -2.9, 0, 0.2);
    r.set('armR', -2.9, 0, -0.2);
    r.set('foreL', -0.5);
    r.set('foreR', -0.5);
    r.set('legL', -0.2);
    r.set('legR', 0.25);
  },

  slam: (r) => {
    r.set('hips', 0.3);
    r.pos('hips', 0, -0.18, 0);
    r.set('torso', 0.75);
    r.set('head', -0.5);
    r.set('armL', -1.15);
    r.set('armR', -1.15);
    r.set('foreL', -0.05);
    r.set('foreR', -0.05);
    r.set('legL', -0.9);
    r.set('shinL', 0.8);
    r.set('legR', 0.3);
  },

  point: (r) => {
    r.set('torso', 0.05, 0.35, 0);
    r.set('armR', -1.55, 0, 0.1);
    r.set('foreR', -0.05);
    r.set('armL', 0.3, 0, 0.35);
  },

  aimback: (r) => {
    r.set('torso', -0.1, -0.95, 0);
    r.set('head', 0, 0.85, 0);
    r.set('armR', -1.35, -0.4, -0.5);
    r.set('foreR', -1.35);
    r.set('armL', -1.5, 0.4, 0);
    r.set('foreL', -0.1);
    r.set('legL', -0.4);
    r.set('legR', 0.35);
  },

  roar: (r) => {
    r.set('torso', -0.45);
    r.set('head', -0.45);
    r.set('armL', -0.5, 0, 1.3);
    r.set('armR', -0.5, 0, -1.3);
    r.set('foreL', -0.7);
    r.set('foreR', -0.7);
    r.set('legL', -0.25, 0, 0.15);
    r.set('legR', -0.25, 0, -0.15);
  },

  spin: (r) => {
    r.set('torso', 0.15);
    r.set('armL', -0.3, 0, 1.45);
    r.set('armR', -1.4, 0, -0.5);
    r.set('foreR', 0);
    r.set('legL', -0.25, 0, 0.2);
    r.set('legR', 0.25, 0, -0.2);
  },

  kneel: (r) => {
    r.pos('hips', 0, -0.32, 0);
    r.set('torso', 0.5);
    r.set('head', 0.4);
    r.set('legL', -1.3);
    r.set('shinL', 1.5);
    r.set('legR', 0.5);
    r.set('shinR', 1.1);
    r.set('armL', -0.3, 0, 0.1);
    r.set('armR', -0.4);
  },

  hurt: (r) => {
    r.set('torso', -0.45, 0.2, 0);
    r.set('head', -0.35);
    r.set('armL', 0.3, 0, 0.7);
    r.set('armR', 0.3, 0, -0.7);
    r.set('foreL', -0.5);
    r.set('foreR', -0.5);
    r.set('legL', -0.3);
    r.set('legR', 0.2);
  },
};

/** humanoid pose. o{lean, arms(r) idle arm pose, stride} */
export function hum(e, r, o = {}) {
  const t = e.t;
  const m = e.moveAmt;
  const w = e.walk;
  const s = Math.sin(w) * m * (o.stride || 0.75);
  const c = Math.cos(w) * m;
  r.zero();
  r.set('torso', (o.lean || 0.08) + m * 0.14 + Math.sin(t * 2.1) * 0.025, s * 0.18, 0);
  r.set('head', -m * 0.1, -s * 0.15 + Math.sin(t * 0.9) * 0.07, 0);
  r.pos('hips', 0, Math.abs(Math.sin(w)) * 0.06 * m, 0);
  r.set('legL', s);
  r.set('legR', -s);
  r.set('shinL', Math.max(0, -c) * 0.9 + 0.08);
  r.set('shinR', Math.max(0, c) * 0.9 + 0.08);
  r.set('armL', -s * 0.7 - 0.15, 0, 0.16);
  r.set('armR', s * 0.7 - 0.15, 0, -0.16);
  r.set('foreL', -0.4);
  r.set('foreR', -0.4);
  o.arms?.(r, e);
  if (e.stagger > 0 || e.stun > 0) {
    POSE.hurt(r);
    r.rate = 24;
  } else if (e.pn) {
    (typeof e.pn === 'function' ? e.pn : POSE[e.pn])?.(r, e);
  }
  if (o.cape) {
    r.set('cape', 0.25 + m * 0.7 + Math.sin(t * 5) * 0.06);
  }
}

export const wob = (r, names, t, amp = 0.35, f = 3) => {
  names.forEach((n, i) => r.set(n, Math.sin(t * f + i * 1.3) * amp, 0, Math.cos(t * f * 0.8 + i) * amp));
};
