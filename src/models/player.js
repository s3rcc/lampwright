import { Geo } from '../render/geo.js';
import { TAU } from '../core/utils.js';

export const PB = {
  hips: [null, 0, 0.92, 0], torso: ['hips', 0, 0.1, 0], head: ['torso', 0, 0.62, 0.01], hair: ['head', 0, 0.2, -0.16],
  armL: ['torso', 0.25, 0.5, 0], foreL: ['armL', 0.02, -0.3, 0], armR: ['torso', -0.25, 0.5, 0], foreR: ['armR', -0.02, -0.3, 0], wR: ['foreR', 0, -0.32, 0], wL: ['foreL', 0, -0.32, 0],
  legL: ['hips', 0.12, 0, 0], shinL: ['legL', 0, -0.43, 0], legR: ['hips', -0.12, 0, 0], shinR: ['legR', 0, -0.43, 0],
  sc1: ['torso', 0.06, 0.52, -0.16], sc2: ['sc1', 0, -0.05, -0.36], sc3: ['sc2', 0, -0.05, -0.36], skF: ['hips', 0, 0, 0.1], skB: ['hips', 0, 0, -0.1], lamp: ['hips', 0.27, 0.0, 0.02],
};
const SKIN = 0xf0c0a0, COAT = 0x3a4a9a, COAT2 = 0x1c2050, GOLD = 0xffc65a, LEA = 0x5a3428, SCARF = 0xe0343e, HAIR = 0xe8823a, HOT = 0xffa030;

const WEAPONS = {
  staff(g, I, c) { g.b(I.wR); g.cyl(0.032, 0.026, 2.1, { c: 0x6a4630, p: [0, 0, 0.35], r: [1.57, 0, 0] }, 6); for (const z of [-0.6, 0.1, 1.15]) g.cyl(0.05, 0.05, 0.09, { c: GOLD, p: [0, 0, z], r: [1.57, 0, 0] }, 8); g.tor(0.2, 0.035, { c: GOLD, p: [0, 0, 1.55], r: [0, 1.57, 0] }, 5, 14); g.oct(0.13, { c, glow: 1.6, p: [0, 0, 1.55], s: [0.8, 0.8, 1.4] }); g.cone(0.06, 0.25, { c: GOLD, p: [0, 0, 1.87], r: [1.57, 0, 0] }, 6); },
  daggers(g, I, c) { for (const b of [I.wR, I.wL]) { g.b(b); g.cyl(0.03, 0.03, 0.2, { c: LEA, p: [0, 0, 0], r: [1.57, 0, 0] }, 6); g.box(0.2, 0.05, 0.05, { c: GOLD, p: [0, 0, 0.12] }); g.ext([[-0.05, 0], [0.05, 0], [0.09, 0.28], [0.0, 0.68], [-0.03, 0.3]], 0.03, { c: 0xe8f0ff, c2: c, glow: 0.35, p: [0, 0, 0.12], r: [1.57, 0, 0] }); } },
  cleaver(g, I, c) { g.b(I.wR); g.cyl(0.04, 0.04, 0.95, { c: LEA, p: [0, 0, -0.05], r: [1.57, 0, 0] }, 7); g.sph(0.08, { c: GOLD, p: [0, 0, -0.55] }, 8); g.box(0.12, 0.5, 0.14, { c: GOLD, p: [0, 0, 0.42] }); g.ext([[-0.16, 0], [0.24, 0], [0.42, 0.75], [0.38, 1.25], [0.05, 1.62], [-0.12, 1.2], [-0.14, 0.6]], 0.07, { c: 0x9aa6c8, c2: 0x4a5078, p: [0, 0, 0.46], r: [1.57, 0, 1.57] }, 0.015); g.ext([[0.27, 0.1], [0.34, 0.1], [0.5, 0.75], [0.45, 1.3], [0.36, 1.2], [0.41, 0.75]], 0.05, { c, glow: 1.2, p: [0, 0, 0.46], r: [1.57, 0, 1.57] }); g.cyl(0.09, 0.09, 0.1, { c, glow: 1.6, p: [0, 0.02, 0.85], r: [0, 0, 1.57] }, 8); },
  bow(g, I, c) { g.b(I.wL); g.tube([[0, -0.95, 0.0], [0, -0.7, 0.24], [0, -0.3, 0.3], [0, 0, 0.18], [0, 0.3, 0.3], [0, 0.7, 0.24], [0, 0.95, 0.0]], 0.04, { c: 0xd89a50 }, 18, 0.03); g.box(0.07, 0.28, 0.08, { c: LEA, p: [0, 0, 0.18] }); for (const s of [-1, 1]) { g.oct(0.06, { c, glow: 1.6, p: [0, s * 0.95, 0] }); g.cone(0.05, 0.2, { c: GOLD, p: [0, s * 0.5, 0.33], r: [1.57, 0, 0] }, 5); } g.cyl(0.008, 0.008, 1.9, { c, glow: 1.8, p: [0, 0, 0] }, 4); },
  censers(g, I, c) { for (const b of [I.wR, I.wL]) { g.b(b); g.cyl(0.035, 0.035, 0.24, { c: LEA, r: [1.57, 0, 0] }, 6); for (let i = 0; i < 5; i++) g.tor(0.055, 0.016, { c: 0xb0b0c0, p: [0, 0, 0.18 + i * 0.09], r: [0, i % 2 ? 1.57 : 0, 0], s: [1, 1, 1] }, TAU, 7); g.lathe([[0.02, -0.18], [0.16, -0.12], [0.2, 0.02], [0.13, 0.14], [0.03, 0.2]], { c: GOLD, c2: 0x8a5a20, p: [0, 0, 0.78], r: [1.57, 0, 0] }, 8); g.sph(0.15, { c, glow: 2, p: [0, 0, 0.78] }, 8); for (let i = 0; i < 4; i++) g.cone(0.035, 0.16, { c: GOLD, p: [Math.sin(i * 1.57) * 0.22, Math.cos(i * 1.57) * 0.22, 0.78], r: [0, 0, -i * 1.57] }, 4); } },
  fists(g, I, c) { for (const b of [I.wR, I.wL]) { g.b(b); g.box(0.27, 0.27, 0.3, { c: 0x8a6a4a, c2: 0x4a3028, p: [0, 0.04, 0.03], t: [0.9] }); g.cyl(0.15, 0.17, 0.26, { c: GOLD, c2: 0x8a5a20, p: [0, 0.24, 0] }, 8); for (let i = 0; i < 3; i++) g.box(0.07, 0.09, 0.1, { c: GOLD, p: [-0.09 + i * 0.09, -0.07, 0.17] }); g.box(0.2, 0.05, 0.03, { c, glow: 2, p: [0, 0.08, 0.19] }); g.cyl(0.05, 0.05, 0.1, { c, glow: 2, p: [0, 0.14, -0.14], r: [1.57, 0, 0] }, 6); } },
};
export function playerDef(weapon, col) {
  return {
    bones: PB, outline: 0.03, geo: (I) => {
      const g = new Geo();
      // hips, belt, skirt panels
      g.b(I.hips); g.cyl(0.17, 0.21, 0.2, { c: COAT2, p: [0, 0.02, 0] }); g.cyl(0.215, 0.215, 0.07, { c: LEA, p: [0, 0.08, 0] }, 12); g.box(0.09, 0.09, 0.03, { c: GOLD, glow: 0.2, p: [0, 0.08, 0.21] });
      for (const s of [-1, 1]) g.box(0.12, 0.5, 0.3, { c: COAT, c2: COAT2, p: [s * 0.21, -0.2, 0], r: [0, 0, s * 0.14], t: [0.6, 0.8] });
      g.b(I.skF); for (const s of [-1, 1]) { g.box(0.17, 0.5, 0.04, { c: COAT, c2: COAT2, p: [s * 0.11, -0.22, 0.08], r: [-0.12, 0, s * 0.1], t: [0.8, 1] }); g.box(0.03, 0.5, 0.05, { c: GOLD, p: [s * 0.03, -0.22, 0.09], r: [-0.12, 0, s * 0.06] }); }
      g.b(I.skB); g.ext([[-0.2, 0], [0.2, 0], [0.3, -0.72], [0.12, -0.62], [0, -0.78], [-0.12, -0.62], [-0.3, -0.72]], 0.05, { c: COAT, c2: COAT2, p: [0, 0.03, -0.09], r: [0.16, 0, 0] }); g.ext([[-0.025, 0], [0.025, 0], [0.02, -0.7], [-0.02, -0.7]], 0.06, { c: GOLD, p: [0, 0.03, -0.1], r: [0.16, 0, 0] });
      // torso
      g.b(I.torso); g.lathe([[0.17, 0], [0.155, 0.14], [0.2, 0.34], [0.21, 0.46], [0.1, 0.58], [0.06, 0.62]], { c: COAT, c2: COAT2, s: [1, 1, 0.78] }, 12); g.box(0.05, 0.44, 0.03, { c: GOLD, p: [0, 0.28, 0.15], r: [-0.05, 0, 0] }); g.tor(0.13, 0.055, { c: SCARF, p: [0, 0.56, 0], r: [1.4, 0, 0] }, TAU, 14); g.tor(0.11, 0.05, { c: 0xb8202c, p: [0, 0.5, 0.03], r: [1.2, 0, 0] }, TAU, 12); g.box(0.07, 0.6, 0.38, { c: LEA, p: [0, 0.26, 0], r: [0, 0, 0.62], s: [0.9, 1, 1] });
      for (const s of [-1, 1]) g.dome(0.13, { c: s > 0 ? GOLD : COAT, p: [s * 0.25, 0.47, 0], s: [1, 0.8, 1] });
      // head: face, hood of hair, eyes, lamp-circlet
      g.b(I.head); g.sph(0.17, { c: SKIN, p: [0, 0.14, 0.01], s: [0.95, 1.08, 0.98] }, 14); g.cone(0.025, 0.05, { c: SKIN, p: [0, 0.12, 0.185], r: [1.57, 0, 0] }, 4); for (const s of [-1, 1]) { g.box(0.045, 0.03, 0.02, { c: 0xffe0a0, glow: 1.2, p: [s * 0.065, 0.155, 0.165] }); g.box(0.06, 0.012, 0.02, { c: 0x7a3a1a, p: [s * 0.068, 0.195, 0.165], r: [0, 0, s * 0.12] }); }
      g.sph(0.2, { c: HAIR, c2: 0xa84420, p: [0, 0.19, -0.035], s: [1.04, 1, 1] }, 14); g.ext([[-0.17, 0.1], [0.17, 0.1], [0.14, -0.05], [0.07, 0.02], [0.02, -0.04], [-0.05, 0.03], [-0.15, -0.07]], 0.06, { c: HAIR, p: [0, 0.27, 0.13], r: [-0.25, 0, 0] }); for (const s of [-1, 1]) g.box(0.06, 0.3, 0.09, { c: HAIR, c2: 0xa84420, p: [s * 0.165, 0.09, 0.05], t: [1.3] }); g.tor(0.19, 0.016, { c: GOLD, p: [0, 0.25, 0], r: [1.45, 0, 0] }, TAU, 16); g.oct(0.035, { c: HOT, glow: 2, p: [0, 0.27, 0.19] });
      g.b(I.hair); g.tube([[0, 0.04, 0], [0, -0.05, -0.12], [0.02, -0.3, -0.16], [0, -0.55, -0.1]], 0.085, { c: HAIR, c2: 0x9a3a1c }, 8, 0.035); g.tor(0.05, 0.02, { c: GOLD, p: [0.01, -0.42, -0.14], r: [1.4, 0, 0] }, TAU, 8);
      // arms (left arm is the burning lamp arm)
      for (const [a, f, s] of [[I.armL, I.foreL, 1], [I.armR, I.foreR, -1]]) { g.b(a); g.cap(0.065, 0.22, { c: s > 0 ? COAT2 : COAT, p: [0, -0.14, 0] }); g.b(f); g.cyl(0.075, 0.06, 0.2, { c: LEA, c2: 0x3a1f1a, p: [0, -0.12, 0] }, 8); g.sph(0.062, { c: s > 0 ? HOT : SKIN, glow: s > 0 ? 0.7 : 0, p: [0, -0.3, 0] }, 8); g.cyl(0.08, 0.08, 0.03, { c: GOLD, p: [0, -0.03, 0] }, 8); if (s > 0) for (let i = 0; i < 3; i++) g.box(0.02, 0.07, 0.16, { c: HOT, glow: 1.8, p: [0, -0.07 - i * 0.07, 0], r: [0.4, 0, 0] }); }
      // legs
      for (const [a, f] of [[I.legL, I.shinL], [I.legR, I.shinR]]) { g.b(a); g.cap(0.085, 0.28, { c: 0x2a2440, p: [0, -0.2, 0] }); g.b(f); g.cyl(0.085, 0.065, 0.38, { c: LEA, c2: 0x3a2018, p: [0, -0.2, 0] }, 8); g.box(0.11, 0.09, 0.24, { c: 0x4a2a20, p: [0, -0.44, 0.045], t: [0.85, 0.85] }); g.cyl(0.097, 0.097, 0.04, { c: GOLD, p: [0, -0.04, 0] }, 8); }
      // scarf tails
      const sf = (b, w1, w2) => { g.b(b); g.ext([[-w1, 0], [w1, 0], [w2, 0.38], [-w2, 0.38]], 0.035, { c: SCARF, c2: 0xa81a2a, r: [-1.7, 0, 0] }); }; sf(I.sc1, 0.08, 0.1); sf(I.sc2, 0.1, 0.12); g.b(I.sc3); g.ext([[-0.12, 0], [0.12, 0], [0.15, 0.4], [0.03, 0.28], [-0.12, 0.44]], 0.03, { c: SCARF, c2: 0xff7a4a, r: [-1.7, 0, 0] });
      // hip lantern
      g.b(I.lamp); g.tor(0.05, 0.012, { c: GOLD, p: [0, -0.04, 0] }, TAU, 8); g.cone(0.095, 0.08, { c: GOLD, p: [0, -0.1, 0] }, 6); g.cyl(0.065, 0.055, 0.14, { c: 0xffc050, glow: 2.4, p: [0, -0.2, 0] }, 6); g.cyl(0.085, 0.085, 0.03, { c: GOLD, p: [0, -0.28, 0] }, 6);
      WEAPONS[weapon](g, I, col); return g.build();
    },
  };
}

/** full-body pose. s: {t, move, run, act, k} ; act poses are written by weapons via p.pose */
export function posePlayer(r, p, dt) {
  const t = p.animT, m = p.moveAmt; r.zero();
  if (p.hold === 'staff') { r.set('armR', -0.55, 0, 0.25); r.set('foreR', -0.75, 0, 0); r.set('wR', 0.35 - 0.9, 0.35, 0); }
  else if (p.hold === 'daggers') { r.set('armR', -0.2, 0, -0.3); r.set('foreR', -0.8); r.set('armL', -0.2, 0, 0.3); r.set('foreL', -0.8); r.set('wR', 0.5, 0.4, 0); r.set('wL', 0.5, -0.4, 0); }
  else if (p.hold === 'cleaver') { r.set('armR', 0.45, 0, -0.35); r.set('foreR', -0.5); r.set('wR', 2.5, -0.2, 0); }
  else if (p.hold === 'bow') { r.set('armL', -0.7, 0, 0.25); r.set('foreL', -0.5); r.set('wL', 1.0, 0.5, 0.6); }
  else if (p.hold === 'censers') { r.set('armR', -0.15, 0, -0.35); r.set('foreR', -0.3); r.set('armL', -0.15, 0, 0.35); r.set('foreL', -0.3); r.set('wR', 1.35 + Math.sin(t * 5) * 0.15); r.set('wL', 1.35 - Math.sin(t * 5) * 0.15); }
  else { r.set('armR', -0.65, 0, -0.15); r.set('foreR', -1.5); r.set('armL', -0.75, 0, 0.15); r.set('foreL', -1.4); }
  const br = Math.sin(t * 2.4) * 0.02;
  if (m > 0.1) {
    const f = p.sprint ? 15 : 12.5, s = Math.sin(t * f), c = Math.cos(t * f), a = (p.sprint ? 1.05 : 0.85) * m;
    r.set('legL', -s * a, 0, 0.03); r.set('legR', s * a, 0, -0.03); r.set('shinL', 0.35 + Math.max(0, c) * 1.15 * m); r.set('shinR', 0.35 + Math.max(0, -c) * 1.15 * m); r.pos('hips', 0, Math.abs(c) * 0.075 - 0.05, 0); r.set('hips', (p.sprint ? 0.42 : 0.2) * m, s * 0.16, 0); r.set('torso', 0.08, -s * 0.3, 0); r.set('head', -0.15 * m, s * 0.14, 0);
    if (!p.pose) { r.add('armR', s * 0.45 * m); r.add('armL', -s * 0.55 * m, 0, 0.06); r.add('foreL', -0.3); }
    r.set('skB', 0.55 * m + s * 0.12, 0, s * 0.08); r.set('skF', -0.5 * m * Math.abs(s)); r.set('hair', 0.75 * m + c * 0.14, 0, s * 0.18);
  } else { r.set('torso', 0.05 + br, 0, 0); r.pos('hips', 0, br - 0.02, 0); r.set('legL', -0.12, 0.2, 0.08); r.set('legR', 0.1, -0.25, -0.08); r.set('shinL', 0.14); r.set('shinR', 0.12); if (p.hold !== 'bow' && p.hold !== 'daggers' && p.hold !== 'fists' && p.hold !== 'censers') { r.set('armL', 0.1, 0, 0.18 + br); r.set('foreL', -0.3); } r.set('hair', Math.sin(t * 1.7) * 0.06); }
  const v = Math.min(1, p.speedNow / 12), w = Math.sin(t * 6), w2 = Math.sin(t * 6 - 1.1); // scarf streams behind
  r.set('sc1', -0.9 + v * 0.95 + w * 0.09, w2 * 0.15, 0); r.set('sc2', -0.32 + v * 0.35 + w2 * 0.16, w * 0.16, 0); r.set('sc3', -0.25 + v * 0.28 - w * 0.2, w2 * 0.24, 0);
  r.set('lamp', w * 0.12 * (0.4 + m), 0, w2 * 0.12);
  if (p.pose) p.pose(r, p);
  r.rate = p.pose ? p.poseRate || 26 : 16;
}
