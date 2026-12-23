// PixelFX draws its blasts from the side: the floor is a line, a shock ring on it a thin ellipse. The game's
// camera looks down on the floor. This load hook lets the bake draw the same art from up there: same shapes,
// painter, colours and timing, only the viewpoint moves. Nothing in node_modules is written.
//
//   - whatever flies in a list (smoke, sparks, rocks) gets a direction round the centre when it is born, so what
//     was thrown left and right is thrown all round: see look()
//   - rings and scorch on the floor open up from thin ellipses to the shape a circle has from the camera
//   - a shock circle in the air becomes a dome: round above, cut by the floor below
import { registerHooks } from 'node:module';

const FLOOR = 0.8; // sin(camera pitch): how deep a floor circle looks
const TALL = 0.6; // cos(camera pitch): how tall something upright looks
const WIDE = 1.2; // turning a spread round makes it look narrower: this gives the width back

let down = false;
let turn = 0;
let step = 0;
const dir = new WeakMap(); // thing in flight -> its direction round the centre
let seen = []; // where things were a moment ago, so smoke leaves in the direction of the fire that made it

const direct = (q) => {
  if (dir.has(q)) return dir.get(q);
  const from = Math.abs(q.x) > 14 && seen.find((o) => o.at < step && Math.hypot(o.x - q.x, o.y - q.y) < 2.5);
  const a = from ? from.a : (turn += 2.39996) + Math.sin(turn * 7.3) * 0.5; // the golden angle: an even spread, a little off
  dir.set(q, a);
  return a;
};

/** gives newcomers their direction; called at the start of each list's step */
globalThis.TRACK = (list) => {
  if (!down) return;
  step++;
  seen = seen.filter((o) => step - o.at < 24);
  for (const q of list) {
    const a = direct(q);
    if (Math.abs(q.x) > 12) seen.push({ x: q.x, y: q.y, a, at: step });
  }
};

/** the list as the camera sees it, far things first. round: laid out as a ball already, only pressed a little */
globalThis.LOOK = (list, round) => {
  if (!down) return list;
  return list
    .map((q) => {
      const a = round ? 0 : direct(q);
      const s = Math.sin(a) * FLOOR * WIDE;
      const c = round ? 1 : Math.cos(a) * WIDE;
      const t = round ? FLOOR : TALL;
      const o = Object.create(q);
      o.x = q.x * c;
      o.y = q.x * s + Math.min(0, q.y) * t;
      o.vx = (q.vx || 0) * c;
      o.vy = (q.vx || 0) * s + (q.vy || 0) * t;
      o.depth = q.x * s;
      return o;
    })
    .sort((a, b) => a.depth - b.depth);
};

/** below its middle a shock circle ends on the floor */
globalThis.DOME = (dy) => (down && dy > 0 ? dy / FLOOR : dy);

export const lookDown = (on) => {
  down = on;
  turn = 0;
  step = 0;
  seen = [];
};

const swap = (s, from, to, n = 1) => {
  const got = s.split(from).length - 1;
  if (got !== n) throw new Error(`look-down: "${from}" found ${got} times, expected ${n}: PixelFX changed`);
  return s.split(from).join(to);
};

/** rewrites only what comes after a mark: the drawing part of a file, not its simulation */
const after = (s, mark, f) => {
  const i = s.lastIndexOf(mark);
  if (i < 0) throw new Error(`look-down: no "${mark}"`);
  return s.slice(0, i) + f(s.slice(i));
};
const heights = (name) => (s) => s.replace(new RegExp(`(?<![\\w.])${name}(?!\\w)`, 'g'), `(${name} * ${TALL})`);
const steps = (s) => s.replaceAll('update(dt) {', 'update(dt) { TRACK(this.list);');
const lists = (s) => s.replaceAll('of this.list)', 'of LOOK(this.list))');

const EDITS = {
  'core/sim.js': (s) => lists(steps(s)),
  'core/painter.js': (s) => {
    s = swap(
      s,
      'const dx = x - cx, dy = y - cy, d2 = dx * dx + dy * dy;\n      if (d2 > r * r || d2 < r0 * r0) return;',
      'const dx = x - cx, dy = DOME(y - cy), d2 = dx * dx + dy * dy;\n      if (d2 > r * r || d2 < r0 * r0) return;',
    );
    return swap(
      s,
      'Math.hypot(sx + 0.5 - cx, sy + 0.5 - cy) - R',
      'Math.hypot(sx + 0.5 - cx, DOME(sy + 0.5 - cy)) - R',
    );
  },
  'explosions/small-explosion.js': (s) => {
    s = swap(s, 'rx = rx0 * Math.min(1, t / 0.08), ry = 4', `rx = rx0 * Math.min(1, t / 0.08), ry = rx * ${FLOOR}`);
    s = swap(s, 'for (let y = 0; y <= 2; y++)', 'for (let y = Math.floor(-ry); y <= ry; y++)');
    s = swap(s, 'if ((x & 3) === 0) p.glow', 'if ((x & 3) === 0 && (y & 3) === 0) p.glow');
    s = swap(s, '80 * S * ease.outCubic(k), 0.16', `56 * S * ease.outCubic(k), ${FLOOR}`, 2);
    return after(s, 'draw(p) {', (d) => heights('Y')(swap(d, 'of rocks.list)', 'of LOOK(rocks.list))')));
  },
  'explosions/plasma-explosion.js': (s) => {
    s = swap(
      s,
      'const d = Math.hypot(x, y), a = Math.atan2(y, x), edge',
      'const d = Math.hypot(x, DOME(y)), a = Math.atan2(y, x), edge',
    );
    // half of what it throws would go into the floor
    s = s.replaceAll('Math.sin(a) * sp, R.range', '-Math.abs(Math.sin(a) * sp), R.range');
    return swap(
      s,
      'band(p, 0, 4, 12 + 86 * ease.outCubic(u), 0.28',
      `band(p, 0, 0, 12 + 72 * ease.outCubic(u), ${FLOOR}`,
    );
  },
  'shadow/_lib.js': (s) => {
    s = swap(s, 'const cy = py + 0.5, dy = cy - y, dy2', 'const cy = py + 0.5, dy = DOME(cy - y), dy2');
    return lists(steps(s));
  },
  'shadow/dark-explosion.js': (s) => {
    s = swap(s, 'const Y = -54', 'const Y = -22');
    s = swap(s, '(v, g) => (Y + Math.sin(g) * rr > 0.5 ? 0 : Math.min(1, q * 1.6))', '() => Math.min(1, q * 1.6)');
    s = swap(s, 'rf, 0.16,', `rf, ${FLOOR},`);
    s = swap(s, 'p.glow(s * rf, -2, 16', 'p.glow(s * rf, 0, 16');
    s = swap(s, 'of bits.list) shard', 'of LOOK(bits.list)) shard');
    const cut = s.indexOf('function sphere');
    const end = s.indexOf('export function create');
    s = s.slice(0, cut) + heights('Y')(s.slice(cut, end)) + s.slice(end);
    const a = s.indexOf('    drawBack(p) {');
    const b = s.indexOf('// where the shock meets the floor');
    return s.slice(0, a) + heights('Y')(s.slice(a, b).replace('y: Y', 'y: (Y)')) + s.slice(b);
  },
  'ice/_lib.js': (s) => lists(steps(s)),
  'ice/ice-shatter.js': (s) => {
    const a = s.indexOf('      for (let x = -22; x <= 26; x++) {');
    const b = s.indexOf('    for (const s of scuffs) {');
    if (a < 0 || b < a) throw new Error('look-down: the frost patch moved');
    // the frost on the floor is a round patch from here
    const patch = `      for (let y = -21; y <= 21; y++)
        for (let x = -26; x <= 26; x++) {
          const h = rand(x, y * 7 + 41), d = Math.hypot(x / 26, y / 21) + h * 0.3;
          if (d < 1 && h < 0.75 - d * 0.5) p.dot(x, y, h < 0.12 ? WHITE : h < 0.35 ? C[6] : C[5], out * clamp((1.1 - d) / 0.25));
        }
`;
    return s.slice(0, a) + patch + s.slice(b).replace('of scuffs)', 'of [])');
  },
  'ice/snowflake-burst.js': (s) => {
    s = swap(s, 'const POP = 0.16, CY = -48', 'const POP = 0.16, CY = -22');
    return after(s, 'draw(p) {', (d) => heights('CY')(swap(d, 'of flakes)', 'of LOOK(flakes, true))')));
  },
  'lightning/_lib.js': (s) => {
    s = swap(s, 'Math.max(2.5, rx * 0.12)', `rx * ${FLOOR}`);
    return swap(
      s,
      'for (let y = Math.floor(cy); y <= cy + ry; y++)',
      'for (let y = Math.floor(cy - ry); y <= cy + ry; y++)',
    );
  },
  'lightning/lightning-strike.js': (s) => {
    s = swap(s, 'RX = 28, SY = 0.22, REACH = 52', `RX = 28, SY = ${FLOOR}, REACH = 46`);
    s = swap(s, 'y = clamp(y + Math.sin(a) * 0.45, 0, 5);', `y += Math.sin(a) * 1.5 * ${FLOOR};`);
    s = swap(
      s,
      'for (let i = 0; i < 6; i++) grow(R.range(-1, 1), R.range(0, 1), i % 2 ? R.range(-0.5, 0.7) : Math.PI + R.range(-0.7, 0.5),',
      'for (let i = 0; i < 7; i++) grow(R.range(-1, 1), R.range(-1, 1), (i / 7) * TAU + R.range(-0.3, 0.3),',
    );
    return s;
  },
  'spawn/poof.js': (s) => {
    s = swap(
      s,
      'const live = balls.filter((b) => b.delay <= 0);',
      'const live = LOOK(balls.filter((b) => b.delay <= 0), true);',
    );
    s = swap(s, '(b.y - CY + 6) / 14', `(b.y - CY * ${TALL} + 6) / 14`);
    return after(s, 'draw(p) {', heights('CY'));
  },
  'holy/heal.js': (s) => {
    s = swap(s, 'const SY = 0.3,', `const SY = ${FLOOR},`);
    s = swap(s, 'const y = hoopY(t), r = hoopR(t)', `const y = hoopY(t) * ${TALL}, r = hoopR(t)`);
    s = swap(
      s,
      'return [Math.cos(th) * r, m.y0 - m.v * aa, Math.sin(th)];',
      `return [Math.cos(th) * r, (m.y0 - m.v * aa) * ${TALL} + Math.sin(th) * r * SY, Math.sin(th)];`,
    );
    return swap(s, 'sparkle(p, 0, TOPY,', `sparkle(p, 0, TOPY * ${TALL},`);
  },
  'holy/smite.js': (s) => {
    s = swap(s, 'SY = 0.38', `SY = ${FLOOR}`);
    s = swap(s, 'SY * 0.8', 'SY', 2);
    s = swap(s, '6 + 84 * ease.outCubic(k)', '6 + 60 * ease.outCubic(k)', 2);
    s = swap(s, 'Array.from({ length: 7 }', 'Array.from({ length: 9 }');
    s = swap(
      s,
      'const a = 0.12 + (i / 6) * (Math.PI - 0.24) + R.range(-0.12, 0.12), L = R.range(30, 54) * (Math.abs(Math.sin(a)) > 0.7 ? 0.6 : 1);',
      'const a = (i / 9) * TAU + R.range(-0.2, 0.2), L = R.range(26, 50);',
    );
    s = swap(s, 'oval(p, 0, 0, 5, 1.6,', 'oval(p, 0, 0, 5, 4,');
    s = swap(s, 'q[0], q[1] - 1,', 'q[0], -1,');
    s = swap(s, 'q[0], q[1] - 2,', 'q[0], -2,');
    return swap(s, 'of chips.list)', 'of LOOK(chips.list))');
  },
  'water/_lib.js': (s) => {
    s = swap(s, 'y = d.z * this.sy - d.h;', `y = d.z * this.sy - d.h * ${TALL};`);
    s = swap(s, 'd.vz * this.sy - d.vh,', `d.vz * this.sy - d.vh * ${TALL},`);
    return after(s, 'export class Mist', (d) => lists(steps(d)));
  },
  'water/splash.js': (s) => {
    s = swap(s, 'const SY = 0.22', `const SY = ${FLOOR}`);
    s = swap(s, 'y = s * r * SY - H * v;', `y = s * r * SY - H * v * ${TALL};`);
    s = swap(s, 'y = s * rt * SY - H;', `y = s * rt * SY - H * ${TALL};`);
    s = swap(s, 'y0 = Math.sin(f.a) * rt * SY - H,', `y0 = Math.sin(f.a) * rt * SY - H * ${TALL},`);
    s = swap(s, 'const top = -h;', `const top = -h * ${TALL};`);
    return swap(s, 'p.ellipse(0, 0, 10, 2.4,', 'p.ellipse(0, 0, 10, 8,');
  },
};

registerHooks({
  load(url, context, next) {
    const r = next(url, context);
    const at = url.replaceAll('\\', '/');
    if (!at.includes('/pixelfx/')) return r;
    const f = Object.keys(EDITS).find((k) => at.endsWith('/' + k));
    if (!f) return r;
    return { ...r, source: EDITS[f](String(r.source).replaceAll('\r\n', '\n')) };
  },
});
