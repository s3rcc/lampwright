// Sound-building toolkit. Pure functions on Float32Arrays: no Web Audio here, so it runs in a worker, in Node and in tests.
export const SR = 44100, TAU = Math.PI * 2;
let S = 1;
export const seed = (x) => { S = x >>> 0 || 1; };
export const rnd = () => { S = (S + 0x6d2b79f5) | 0; let t = Math.imul(S ^ (S >>> 15), 1 | S); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const N = () => rnd() * 2 - 1;
export const rr = (a, b) => a + rnd() * (b - a);
export const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
export const buf = (sec) => new Float32Array(Math.max(1, Math.ceil(sec * SR)));
export const gen = (sec, f) => { const b = buf(sec); for (let i = 0; i < b.length; i++) b[i] = f(i / SR, i); return b; };
export const add = (d, x, at = 0, g = 1) => { const o = Math.round(at * SR), n = Math.min(x.length, d.length - o); for (let i = Math.max(0, -o); i < n; i++) d[i + o] += x[i] * g; return d; };
export const env = (b, f) => { for (let i = 0; i < b.length; i++) b[i] *= f(i / SR); return b; };
/** attack then exponential fall; d is the time to -60 dB */
export const ad = (a, d) => (t) => (t < a ? t / a : Math.exp((-(t - a) / d) * 6.9));
/** smooth hump with its top at p (0..1) of length d */
export const hump = (d, p = 0.5, k = 1) => { const a = p / (1 - p); return (t) => { const x = Math.min(1, Math.max(0, t / d)); return Math.pow(Math.sin(Math.PI * Math.pow(x, 1 / Math.log2(1 / Math.max(0.05, Math.min(0.95, p))))), k) * (a ? 1 : 1); }; };
export function noise(sec, color = 'white') {
  if (color === 'pink') { let a = 0, b = 0, c = 0; return gen(sec, () => { const w = N(); a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; c = 0.57 * c + w * 1.0526913; return (a + b + c + w * 0.1848) * 0.22; }); }
  if (color === 'brown') { let y = 0; return gen(sec, () => (y += (N() - y * 0.06) * 0.12)); }
  return gen(sec, N);
}
/** state-variable filter in place. type lp | hp | bp | pk (adds the band at gain g). fc: Hz or f(t) */
export function filt(b, type, fc, q = 0.707, g = 1) {
  let s1 = 0, s2 = 0, G = 0, a1 = 0, a2 = 0, a3 = 0; const k = 1 / q, fn = typeof fc === 'function';
  const set = (f) => { G = Math.tan((Math.PI * Math.min(SR * 0.46, Math.max(12, f))) / SR); a1 = 1 / (1 + G * (G + k)); a2 = G * a1; a3 = G * a2; }; if (!fn) set(fc);
  for (let i = 0; i < b.length; i++) {
    if ((i & 15) === 0) { if (fn) set(fc(i / SR)); if (s1 < 1e-14 && s1 > -1e-14) s1 = 0; if (s2 < 1e-14 && s2 > -1e-14) s2 = 0; } const x = b[i], v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
    b[i] = type === 'lp' ? v2 : type === 'bp' ? v1 * k : type === 'hp' ? x - k * v1 - v2 : x + v1 * k * g;
  }
  return b;
}
export const sat = (b, d = 2) => { const n = Math.tanh(d); for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * d) / n; return b; };
/** oscillator with a moving pitch (read every 16 samples). shape sin | saw | tri. Adds into `o` when given */
export function tone(sec, f, shape = 'sin', o = buf(sec), at = 0, g = 1) {
  let p = shape === 'sin' ? 0 : rnd(), d = 0, inv = 1; const fn = typeof f === 'function', s0 = Math.round(at * SR), n = o.length - s0; if (!fn) { d = f / SR; inv = 1 / d; }
  for (let i = 0; i < n; i++) {
    if (fn && (i & 15) === 0) { d = f(i / SR) / SR; inv = 1 / d; } p += d; if (p >= 1) p -= 1; let y;
    if (shape === 'saw') { y = 2 * p - 1; if (p < d) { const t = p * inv; y -= t + t - t * t - 1; } else if (p > 1 - d) { const t = (p - 1) * inv; y -= t * t + t + t + 1; } } else y = shape === 'sin' ? Math.sin(p * TAU) : 1 - 4 * Math.abs(p - 0.5);
    o[s0 + i] += y * g;
  } return o;
}
/** a struck object: modes [freq, amp, t60] */
export function modal(sec, modes) {
  const b = buf(sec); for (const [f, a, t60] of modes) { if (f > SR * 0.45) continue; const r = Math.exp(-6.9 / (t60 * SR)), c = 2 * r * Math.cos((TAU * f) / SR), r2 = r * r; let y1 = 0, y2 = 0, x = a * Math.sin((TAU * f) / SR); const n = Math.min(b.length, Math.ceil(t60 * SR * 1.3)); for (let i = 0; i < n; i++) { const y = c * y1 - r2 * y2 + x; x = 0; y2 = y1; y1 = y; b[i] += y; if (y < 1e-14 && y > -1e-14 && y2 < 1e-14 && y2 > -1e-14 && i > 9) break; } }
  return b;
}
export const RATIO = { bar: [1, 2.756, 5.404, 8.933, 13.34], plate: [1, 1.52, 1.98, 2.44, 3.01, 3.86, 4.72, 5.9], glass: [1, 2.32, 4.25, 6.63, 9.38], wood: [1, 2.57, 4.31, 6.2], skin: [1, 1.594, 2.136, 2.296, 2.653, 2.918, 3.156, 3.5], coin: [1, 1.41, 2.09, 2.77, 3.9], bell: [0.5, 1, 1.183, 1.506, 2, 2.514, 2.662, 3.011, 4.166, 5.433] };
/** modes of a material from its fundamental: higher modes start quieter and die sooner */
export const mat = (kind, f, t60, tilt = 0.8, damp = 0.7, jit = 0.004) => RATIO[kind].map((m, i) => [f * m * (1 + N() * jit), Math.pow(m / RATIO[kind][0], -tilt) * rr(0.8, 1.2), t60 * Math.pow(m / RATIO[kind][0], -damp)]);
export const thump = (sec, hi, lo, glide, d) => env(tone(sec, (t) => lo + (hi - lo) * Math.exp(-t / glide)), ad(0.0015, d));
export const crack = (sec = 0.012, fc = 2500) => env(filt(noise(sec), 'hp', fc), ad(0.0002, sec));
/** plucked string: extended Karplus-Strong with pick position, tuned loop and a set ring time */
export function pluck(f, sec, { bright = 0.5, pos = 0.18, t60 = 3, soft = 0.3, g = 1 } = {}) {
  const P = SR / f, a = Math.min(0.92, Math.max(0.02, 1 - bright)) * 0.55, w = (TAU * f) / SR, pd = Math.atan2(a * Math.sin(w), 1 - a * Math.cos(w)) / w, D = P - pd, L = Math.floor(D - 0.2), fr = D - L, ap = (1 - fr) / (1 + fr);
  const line = new Float32Array(L), ex = new Float32Array(L), r = Math.exp((-6.9 * P) / (t60 * SR)); let y = 0, m = 0; for (let i = 0; i < L; i++) { y += (N() - y) * (1 - soft * 0.85); ex[i] = y; } const c = Math.max(1, Math.round(L * pos)); for (let i = 0; i < L; i++) { line[i] = ex[i] - ex[(i + L - c) % L] * 0.95; m += line[i]; } m /= L; for (let i = 0; i < L; i++) line[i] -= m;
  const b = buf(sec); let p = 0, lp = 0, x1 = 0, y1 = 0; for (let i = 0; i < b.length; i++) { const x = line[p]; b[i] = x * g; lp = x * (1 - a) + lp * a; const o = ap * lp + x1 - ap * y1; x1 = lp; y1 = o; line[p] = o * r; if (++p >= L) p = 0; } return b;
}
/** small feedback-delay room, returns [L, R] */
export function room(b, { t60 = 1, mix = 0.25, size = 1, damp = 0.35, tail = t60 * 0.8, pre = 0.008 } = {}) {
  const src = Array.isArray(b) ? b : [b, b], n = src[0].length + Math.ceil(tail * SR), out = [new Float32Array(n), new Float32Array(n)], T = [1153, 1481, 1789, 2137, 2473, 2843, 3181, 3547].map((x) => Math.round(x * size)), D = T.map((x) => new Float32Array(x)), G = T.map((x) => Math.pow(0.001, x / (t60 * SR))), l = new Float32Array(8), p = new Int32Array(8), v = new Float32Array(8), pd = Math.round(pre * SR);
  for (let i = 0; i < n; i++) { const k = i - pd, x = k >= 0 && k < src[0].length ? src[0][k] : 0, z = k >= 0 && k < src[1].length ? src[1][k] : 0; let s = 0; for (let j = 0; j < 8; j++) { v[j] = D[j][p[j]]; l[j] += (v[j] - l[j]) * (1 - damp); if (l[j] < 1e-14 && l[j] > -1e-14) l[j] = 0; s += l[j]; } s *= 0.25; for (let j = 0; j < 8; j++) { D[j][p[j]] = (l[j] - s) * G[j] + (j & 1 ? z : x) * 0.5; if (++p[j] >= T[j]) p[j] = 0; } out[0][i] = (i < src[0].length ? src[0][i] : 0) + (v[0] - v[2] + v[4] - v[6]) * mix; out[1][i] = (i < src[1].length ? src[1][i] : 0) + (v[1] - v[3] + v[5] - v[7]) * mix; }
  return out;
}
/** loudness of the loudest 90 ms, roughly as the ear weighs it, in dB */
export function loud(chs) { let best = 0; const w = Math.round(SR * 0.09), e = new Float32Array(chs[0].length); for (const c of chs) { const x = filt(filt(c.slice(), 'hp', 90), 'pk', 2800, 0.6, 0.55); for (let i = 0; i < x.length; i++) e[i] += (x[i] * x[i]) / chs.length; } let s = 0; for (let i = 0; i < e.length; i++) { s += e[i]; if (i >= w) s -= e[i - w]; if (s > best) best = s; } return 10 * Math.log10(best / w + 1e-12); }
/** bring to a loudness, take out DC, fade the ends, and round off any peak over full scale */
export function finish(chs, db = -18, fade = 0.012) {
  const g = Math.pow(10, (db - loud(chs)) / 20); for (const c of chs) { filt(c, 'hp', 24); let pk = 0; for (let i = 0; i < c.length; i++) { c[i] *= g; const a = Math.abs(c[i]); if (a > pk) pk = a; } if (pk > 0.9) for (let i = 0; i < c.length; i++) { const a = Math.abs(c[i]); if (a > 0.6) c[i] = Math.sign(c[i]) * (0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38)); } const n = Math.min(c.length >> 1, Math.round(fade * SR)); for (let i = 0; i < n; i++) c[c.length - 1 - i] *= i / n; for (let i = 0; i < 24; i++) c[i] *= i / 24; } return chs;
}
/** cut silence from the end */
export function trim(chs, db = -66) { const lim = Math.pow(10, db / 20); let n = 0; for (const c of chs) for (let i = c.length - 1; i > n; i--) if (Math.abs(c[i]) > lim) { n = i; break; } n = Math.min(chs[0].length, n + 400); return chs.map((c) => c.slice(0, n)); }
