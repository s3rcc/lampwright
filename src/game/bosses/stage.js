// The tools every boss entrance is told with: the camera, the clock, the mist and the roar at the end.
import { G, later } from '../../core/state.js';
import { fx } from '../../render/fx.js';
import { R } from '../../render/renderer.js';
import { audio } from '../../core/audio.js';
import { rgb, rand, chance, clamp, TAU } from '../../core/utils.js';

const S = Math.sin;
const K = Math.cos;
/** toward the gate the hero comes from */
export const Y0 = Math.PI / 4;
export const ease = (k) => k * k * (3 - 2 * k);
/** where the landmark at the back of the hall stands, on both axes */
export const LM = -14.4;
/** the scene being played. quiet: without a camera, while everybody may go on moving */
export let D = null;

export const begin = (scene) => (D = scene);

export const cut = (x, y, z, d, pitch, yaw = Y0) => {
  if (D.quiet) return;
  G.shot = { x, y, z, d, pitch, yaw, w: 1 };
  D.to = null;
};

export const drift = (o, t) => {
  if (D.quiet) return;
  const s = G.shot;
  const a = { ...s };
  D.to = { a, b: { ...s, ...o }, t: 0, T: t };
};

export function* hold(t, f) {
  let k = 0;
  while (k < t) {
    k += D.dt;
    f?.(Math.min(1, k / t));
    yield;
  }
}

export const snd = (n, v = 0.8, p = 1) => audio.play(n, { v, p });

const name = (e) => {
  G.ui.bossCard(D.info.name, D.info.title);
};

/** the roar every entrance ends on: title, shake, wave, wind on the camera */
export function* scream(e, c, o = {}) {
  const [y, d] = D.view;
  cut(
    D.id === 'twins' ? -3.7 : e.x,
    y,
    D.id === 'twins' ? -3.7 : e.z,
    d,
    -Math.asin(clamp((y - 1.5) / (d * (R.cam.aspect < 1.3 ? 1.5 : 1)), 0, 0.4)),
    Y0 + 0.13,
  );
  drift({ d: d * 0.94, yaw: Y0 + 0.1 }, 1.7);
  e.pn = 'roar';
  e.rig.rate = 24;
  snd('roar', 1, o.p || 0.75);
  if (o.two) later(0.18, () => snd('roar', 0.7, (o.p || 0.75) * 1.5));
  name(e);
  fx.shake(1);
  fx.wave(e.x, e.z, 16, c, 1, 0.12, 1.5);
  fx.light(e.x, 4, e.z, c, 18, 0.9, 5);
  yield* hold(o.t || 1.7, (k) => {
    if (k < 0.7) fx.shake(0.25);
    fx.wind?.();
    if (chance(0.7)) {
      const a = rand(TAU);
      fx.burst({
        n: 1,
        x: e.x + S(a) * 2,
        z: e.z + K(a) * 2,
        y: rand(0.5, 3),
        ang: a,
        spread: 0.2,
        sp: rand(9, 15),
        up: 1,
        drag: 1.5,
        c,
        kind: 0,
        size: 0.2,
        life: 0.7,
      });
    }
  });
}

export const fog = (n, y = 0.6) => {
  for (let i = 0; i < n; i++) {
    if (chance(0.4)) {
      fx.burst({
        n: 1,
        x: rand(-15, 6),
        z: rand(-15, 6),
        y: rand(0, y),
        sp: 0.7,
        up: 0.2,
        grav: 0,
        drag: 0.2,
        c: rgb(G.arena.realm.orn).map((v) => v * 0.13 + 0.03),
        kind: 2,
        size: rand(1.4, 2.6),
        life: 2.4,
        a: 0.3,
      });
    }
  }
};
