import * as THREE from 'three';
import { fx } from '../render/fx.js';
import { rng, TAU } from '../core/utils.js';

// Every icon is drawn in a -50..50 box, so one drawing serves the HUD, the menus and the in-world signs.
const poly = (x, p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
const fill = (x, p) => { poly(x, p); x.fill(); x.stroke(); };
const circ = (x, a, b, r, f = 1) => { x.beginPath(); x.arc(a, b, r, 0, TAU); if (f) x.fill(); x.stroke(); };
const rays = (x, n, r0, r1, w) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU - Math.PI / 2, b = w / r0; x.beginPath(); x.moveTo(Math.cos(a - b) * r0, Math.sin(a - b) * r0); x.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); x.lineTo(Math.cos(a + b) * r0, Math.sin(a + b) * r0); x.closePath(); x.fill(); x.stroke(); } };
const flame = (x, s = 1, dy = 0) => { x.beginPath(); x.moveTo(0, -42 * s + dy); x.bezierCurveTo(26 * s, -14 * s + dy, 30 * s, 6 * s + dy, 18 * s, 24 * s + dy); x.bezierCurveTo(10 * s, 36 * s + dy, -10 * s, 36 * s + dy, -18 * s, 24 * s + dy); x.bezierCurveTo(-30 * s, 6 * s + dy, -12 * s, -6 * s + dy, 0, -42 * s + dy); x.closePath(); x.fill(); x.stroke(); };
const lite = (x, a = 0.55) => { x.fillStyle = `rgba(255,255,255,${a})`; };
const I = {
  // stars
  ember: (x) => { flame(x, 1.05); lite(x, 0.75); flame(x, 0.5, 12); },
  tide: (x) => { x.beginPath(); x.moveTo(-42, 22); x.bezierCurveTo(-34, -30, 20, -52, 40, -14); x.bezierCurveTo(26, -26, 4, -22, 4, -2); x.bezierCurveTo(4, 14, 26, 16, 42, 8); x.lineTo(42, 34); x.lineTo(-42, 34); x.closePath(); x.fill(); x.stroke(); lite(x); circ(x, 20, -6, 6); },
  storm: (x) => { fill(x, [[10, -46], [-26, 6], [-4, 6], [-12, 46], [28, -10], [6, -10]]); },
  frost: (x) => { x.lineCap = 'round'; for (const [w, s] of [[13, x.strokeStyle], [7, x.fillStyle]]) { x.lineWidth = w; x.strokeStyle = s; for (let i = 0; i < 6; i++) { x.save(); x.rotate((i * TAU) / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -42); x.moveTo(-12, -36); x.lineTo(0, -24); x.lineTo(12, -36); x.stroke(); x.restore(); } } },
  moth: (x) => { for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 3, -8); x.bezierCurveTo(s * 20, -44, s * 50, -34, s * 42, -8); x.bezierCurveTo(s * 38, 6, s * 20, 6, s * 26, 12); x.bezierCurveTo(s * 34, 34, s * 12, 42, s * 3, 12); x.closePath(); x.fill(); x.stroke(); } lite(x, 0.8); circ(x, -26, -14, 6); circ(x, 26, -14, 6); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, 4, 5, 22, 0, 0, TAU); x.fill(); x.stroke(); },
  thorn: (x) => { fill(x, [[0, -46], [11, -8], [40, -26], [18, 4], [36, 34], [4, 16], [-4, 46], [-9, 14], [-40, 24], [-16, -2], [-34, -32], [-8, -12]]); lite(x); circ(x, 0, 2, 7); },
  dawn: (x) => { rays(x, 9, 24, 47, 6); circ(x, 0, 0, 22); lite(x); circ(x, 0, 0, 10); },
  // slots
  attack: (x) => { fill(x, [[34, -42], [40, -34], [-8, 18], [-18, 8]]); fill(x, [[-26, 6], [-6, 26], [-13, 33], [-20, 26], [-34, 40], [-41, 33], [-27, 19], [-33, 13]]); },
  special: (x) => { circ(x, 0, 0, 25); rays(x, 4, 27, 47, 7); lite(x); circ(x, -6, -6, 9); },
  cast: (x) => { fill(x, [[-15, -26], [15, -26], [23, 22], [-23, 22]]); fill(x, [[-28, 22], [28, 22], [28, 32], [-28, 32]]); fill(x, [[-20, -34], [20, -34], [15, -26], [-15, -26]]); x.beginPath(); x.arc(0, -36, 9, Math.PI, 0); x.stroke(); lite(x, 0.9); flame(x, 0.38, 1); },
  dash: (x) => { for (const o of [-16, 12]) fill(x, [[o - 20, -32], [o - 4, -32], [o + 22, 0], [o - 4, 32], [o - 20, 32], [o + 4, 0]]); },
  nova: (x) => { rays(x, 12, 20, 47, 5); circ(x, 0, 0, 19); lite(x, 0.85); circ(x, 0, 0, 9); },
  lumen: (x) => { x.beginPath(); x.moveTo(0, -44); x.bezierCurveTo(22, -12, 28, 2, 28, 14); x.arc(0, 14, 28, 0, Math.PI); x.bezierCurveTo(-28, 2, -22, -12, 0, -44); x.fill(); x.stroke(); lite(x); circ(x, -9, 16, 7); },
  passive: (x) => { fill(x, [[0, -40], [12, -12], [40, 0], [12, 12], [0, 40], [-12, 12], [-40, 0], [-12, -12]]); },
  // rewards and doors
  temper: (x) => { x.save(); x.rotate(0.7); fill(x, [[-6, -14], [6, -14], [7, 44], [-7, 44]]); fill(x, [[-28, -40], [22, -40], [34, -27], [22, -14], [-28, -14]]); x.restore(); },
  dust: (x) => { for (const [a, b, s] of [[-12, 6, 1], [20, -20, 0.62], [20, 26, 0.45]]) { x.save(); x.translate(a, b); x.scale(s, s); fill(x, [[0, -34], [9, -9], [34, 0], [9, 9], [0, 34], [-9, 9], [-34, 0], [-9, -9]]); x.restore(); } },
  heart: (x) => { x.beginPath(); x.moveTo(0, 40); x.bezierCurveTo(-52, 4, -40, -40, -14, -34); x.bezierCurveTo(-4, -32, 0, -22, 0, -18); x.bezierCurveTo(0, -22, 4, -32, 14, -34); x.bezierCurveTo(40, -40, 52, 4, 0, 40); x.fill(); x.stroke(); lite(x, 0.85); flame(x, 0.42, -2); },
  vial: (x) => { fill(x, [[-9, -42], [9, -42], [9, -18], [26, 14], [20, 38], [-20, 38], [-26, 14], [-9, -18]]); lite(x, 0.6); poly(x, [[-19, 12], [19, 12], [15, 32], [-15, 32]]); x.fill(); },
  gold: (x) => { circ(x, 0, 0, 34); lite(x, 0.45); circ(x, 0, 0, 23); x.fillStyle = 'rgba(0,0,0,.45)'; poly(x, [[0, -16], [5, -5], [16, 0], [5, 5], [0, 16], [-5, 5], [-16, 0], [-5, -5]]); x.fill(); },
  ash: (x) => { fill(x, [[-38, 30], [-22, 2], [-6, 14], [6, -10], [20, 8], [38, 30]]); for (const [a, b, r] of [[-10, -20, 5], [12, -32, 4], [24, -14, 3]]) circ(x, a, b, r); },
  shard: (x) => { fill(x, [[4, -46], [24, -8], [8, 44], [-20, 10]]); lite(x); poly(x, [[4, -40], [6, 34], [-14, 8]]); x.fill(); },
  elite: (x) => { fill(x, [[-38, 26], [-42, -24], [-18, -2], [0, -38], [18, -2], [42, -24], [38, 26]]); lite(x, 0.8); circ(x, 0, 12, 7); },
  skull: (x) => { x.beginPath(); x.arc(0, -8, 32, Math.PI * 0.8, Math.PI * 2.2); x.lineTo(18, 36); x.lineTo(-18, 36); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#0c0814'; circ(x, -13, -4, 9); circ(x, 13, -4, 9); fill(x, [[0, 6], [5, 16], [-5, 16]]); },
  shop: (x) => { x.beginPath(); x.moveTo(-14, -20); x.bezierCurveTo(-46, 10, -38, 40, 0, 40); x.bezierCurveTo(38, 40, 46, 10, 14, -20); x.closePath(); x.fill(); x.stroke(); fill(x, [[-18, -40], [18, -40], [13, -20], [-13, -20]]); lite(x, 0.8); circ(x, 0, 12, 10); },
  event: (x) => { circ(x, 0, -10, 12); fill(x, [[-24, 40], [-14, 4], [14, 4], [24, 40]]); fill(x, [[-28, -14], [0, -46], [28, -14]]); },
  spring: (x) => { I.lumen(x); lite(x, 0.9); fill(x, [[-5, 0], [5, 0], [5, 9], [14, 9], [14, 19], [5, 19], [5, 28], [-5, 28], [-5, 19], [-14, 19], [-14, 9], [-5, 9]]); },
  gate: (x) => { x.beginPath(); x.moveTo(-32, 42); x.lineTo(-32, -8); x.arc(0, -8, 32, Math.PI, 0); x.lineTo(32, 42); x.closePath(); x.fill(); x.stroke(); x.fillStyle = 'rgba(0,0,0,.6)'; x.beginPath(); x.moveTo(-18, 42); x.lineTo(-18, -6); x.arc(0, -6, 18, Math.PI, 0); x.lineTo(18, 42); x.closePath(); x.fill(); },
  lock: (x) => { x.beginPath(); x.arc(0, -10, 17, Math.PI, 0); x.lineWidth += 5; x.stroke(); x.lineWidth -= 5; fill(x, [[-26, -8], [26, -8], [26, 36], [-26, 36]]); },
  // afflictions and omens
  gloom: (x) => { circ(x, 0, 0, 36); x.save(); x.fillStyle = 'rgba(8,4,16,.92)'; x.beginPath(); x.arc(9, -5, 28, 0, TAU); x.fill(); x.restore(); circ(x, 12, -4, 7); },
  haze: (x) => { for (const [y, w] of [[-26, 24], [-8, 40], [10, 32], [28, 20]]) fill(x, [[-w, y - 5], [w, y - 5], [w + 5, y], [w, y + 5], [-w, y + 5], [-w - 5, y]]); },
  mire: (x) => { x.beginPath(); x.moveTo(-42, 8); x.bezierCurveTo(-20, -12, 20, -12, 42, 8); x.lineTo(34, 34); x.bezierCurveTo(10, 44, -10, 44, -34, 34); x.closePath(); x.fill(); x.stroke(); circ(x, -12, -24, 9); circ(x, 14, -34, 6); },
  hush: (x) => { fill(x, [[-38, -14], [-18, -14], [4, -36], [4, 36], [-18, 14], [-38, 14]]); fill(x, [[14, -16], [20, -22], [42, 16], [36, 22]]); fill(x, [[36, -22], [42, -16], [20, 22], [14, 16]]); },
  dizzy: (x) => { x.save(); x.lineCap = 'round'; for (const [w, s] of [[17, x.strokeStyle], [9, x.fillStyle]]) { x.lineWidth = w; x.strokeStyle = s; x.beginPath(); for (let i = 0; i < 60; i++) { const a = i * 0.24, r = 3 + i * 0.6; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); } x.restore(); },
  root: (x) => { fill(x, [[-7, -44], [7, -44], [8, -6], [40, 12], [34, 22], [8, 12], [18, 44], [4, 44], [0, 20], [-4, 44], [-18, 44], [-8, 12], [-34, 22], [-40, 12], [-8, -6]]); },
  drop: (x) => { x.beginPath(); x.moveTo(0, -44); x.bezierCurveTo(10, -14, 30, 4, 30, 18); x.arc(0, 18, 30, 0, Math.PI); x.bezierCurveTo(-30, 4, -10, -14, 0, -44); x.fill(); x.stroke(); lite(x, 0.6); x.beginPath(); x.arc(-10, 18, 8, 0, TAU); x.fill(); },
  mark: (x) => { x.save(); x.lineWidth += 8; x.strokeStyle = 'rgba(8,4,16,.92)'; x.beginPath(); x.arc(0, 0, 28, 0, TAU); x.stroke(); x.lineWidth -= 5; x.strokeStyle = x.fillStyle; x.stroke(); x.restore(); for (let i = 0; i < 4; i++) { x.save(); x.rotate((i * Math.PI) / 2); fill(x, [[-5, -46], [5, -46], [3, -16], [-3, -16]]); x.restore(); } },
  // weapons
  staff: (x) => { x.save(); x.rotate(0.6); fill(x, [[-4, -14], [4, -14], [4, 48], [-4, 48]]); circ(x, 0, -28, 15); lite(x, 0.9); circ(x, 0, -28, 7); x.restore(); },
  daggers: (x) => { for (const s of [-1, 1]) { x.save(); x.rotate(s * 0.7); fill(x, [[0, -46], [8, -14], [6, 8], [-6, 8], [-8, -14]]); fill(x, [[-14, 8], [14, 8], [14, 14], [-14, 14]]); fill(x, [[-4, 14], [4, 14], [4, 36], [-4, 36]]); x.restore(); } },
  cleaver: (x) => { x.save(); x.rotate(0.6); fill(x, [[-10, -48], [24, -38], [26, 6], [-10, 10]]); fill(x, [[-10, 10], [2, 9], [2, 48], [-9, 48]]); x.restore(); },
  bow: (x) => { x.lineWidth += 7; x.beginPath(); x.arc(-16, 0, 40, -1.15, 1.15); x.stroke(); x.save(); x.lineWidth -= 9; x.strokeStyle = x.fillStyle; x.lineWidth = 7; x.beginPath(); x.arc(-16, 0, 40, -1.15, 1.15); x.stroke(); x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, -37); x.lineTo(-14, 0); x.lineTo(0, 37); x.stroke(); x.restore(); x.lineWidth = 4; fill(x, [[-26, -3], [30, -3], [30, -11], [46, 0], [30, 11], [30, 3], [-26, 3]]); },
  censers: (x) => { for (const [a, b] of [[-20, 16], [22, -4]]) { x.beginPath(); x.moveTo(a, b - 14); x.lineTo(a * 0.3, -44); x.stroke(); circ(x, a, b, 17); lite(x, 0.7); circ(x, a, b, 6); x.fillStyle = x.__c; } },
  fists: (x) => { fill(x, [[-30, -8], [-26, -28], [-12, -30], [-10, -34], [4, -34], [6, -30], [18, -28], [20, -22], [32, -18], [30, 10], [18, 24], [18, 42], [-18, 42], [-20, 20]]); x.beginPath(); for (const a of [-11, 5, 19]) { x.moveTo(a, -28); x.lineTo(a, -4); } x.stroke(); },
};
I.boon = I.passive; I.boss = I.skull; I.mini = I.skull; I.combat = I.attack;
export function drawIcon(x, name, color = '#fff', s = 1) { x.save(); x.scale(s, s); x.fillStyle = x.__c = color; x.strokeStyle = 'rgba(8,4,16,.92)'; x.lineWidth = 5; x.lineJoin = 'round'; (I[name] || I.passive)(x); x.restore(); }
const urls = new Map();
/** data URL for DOM use */
export function icon(name, color = '#ffe9c4', size = 72) {
  const k = name + color + size; if (urls.has(k)) return urls.get(k); const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.translate(size / 2, size / 2); drawIcon(x, name, color, size / 108); const u = c.toDataURL(); urls.set(k, u); return u;
}
/** a unique small constellation per card */
export function constellation(id, on = true, size = 120) {
  const k = 'c' + id + on; if (urls.has(k)) return urls.get(k); let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const r = rng(h), c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), n = 5 + ((r() * 3) | 0), p = [];
  for (let t = 0; p.length < n && t < 200; t++) { const q = [16 + r() * (size - 32), 16 + r() * (size - 32)]; if (p.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) > 24)) p.push(q); } x.strokeStyle = on ? 'rgba(255,214,140,.75)' : 'rgba(150,140,180,.4)'; x.lineWidth = 2; const used = [p[0]], left = p.slice(1); while (left.length) { let b = null, bd = 1e9; for (const u of used) for (const q of left) { const d = Math.hypot(u[0] - q[0], u[1] - q[1]); if (d < bd) { bd = d; b = [u, q]; } } x.beginPath(); x.moveTo(...b[0]); x.lineTo(...b[1]); x.stroke(); used.push(b[1]); left.splice(left.indexOf(b[1]), 1); }
  p.forEach((q, i) => { x.save(); x.translate(...q); const s = i ? 0.16 : 0.27; drawIcon(x, 'passive', on ? (i ? '#ffe9c4' : '#ffc65a') : '#8a84a4', s); x.restore(); }); const u = c.toDataURL(); urls.set(k, u); return u;
}

// ------------------------------------------------------------ in-world atlas: digits, letters and signs
const N = 10, S = 1024, cell = S / N, uv = new Map();
export function buildAtlas() {
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); let i = 0; const put = (k, f) => { const a = i % N, b = (i / N) | 0; i++; x.save(); x.beginPath(); x.rect(a * cell, b * cell, cell, cell); x.clip(); x.translate((a + 0.5) * cell, (b + 0.5) * cell); f(); x.restore(); uv.set(k, [a / N, 1 - (b + 1) / N, 1 / N]); };
  x.textAlign = 'center'; x.textBaseline = 'middle'; for (const ch of '0123456789+!ABCDEFGHIJKLMNOPQRSTUVWXYZ') put(ch, () => { x.font = `800 ${/\d/.test(ch) ? 92 : 82}px "Alegreya Sans", sans-serif`; x.lineWidth = 15; x.lineJoin = 'round'; x.strokeStyle = 'rgba(6,3,14,.95)'; x.strokeText(ch, 0, 4); x.fillStyle = '#fff'; x.fillText(ch, 0, 4); });
  for (const k of ['ember', 'tide', 'storm', 'frost', 'moth', 'thorn', 'dawn', 'temper', 'dust', 'heart', 'vial', 'gold', 'ash', 'shard', 'elite', 'skull', 'shop', 'event', 'spring', 'gate', 'cast', 'passive', 'nova', 'attack', 'gloom', 'haze', 'mark']) put('#' + k, () => drawIcon(x, k, '#fff', 0.92));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; fx.setAtlas(t); fx.glyph = (ch) => uv.get(ch); fx.sign = sign;
}
export const sign = (name) => uv.get('#' + name) || uv.get('#passive');

// ------------------------------------------------------------ painted portraits of the seven stars
const LOOK = {
  ember: { hair: 'flame', skin: '#c9704a', robe: '#7a1420', c: '#ff7a2a', c2: '#ffd27a', deep: '#2a0710', crown: 'flame' },
  tide: { hair: 'wave', skin: '#5f8fb0', robe: '#0f2f6a', c: '#3fa8ff', c2: '#c0f0ff', deep: '#050f2c', crown: 'shell', beard: 1 },
  storm: { hair: 'spike', skin: '#d8b070', robe: '#4a3a0c', c: '#ffe14a', c2: '#fffbd0', deep: '#1a1408', crown: 'bolt' },
  frost: { hair: 'long', skin: '#d4e6f2', robe: '#2a4a78', c: '#8aeaff', c2: '#ffffff', deep: '#08182c', crown: 'ice' },
  moth: { hair: 'veil', skin: '#cbb2e0', robe: '#2c1450', c: '#b868ff', c2: '#f0d0ff', deep: '#12062a', crown: 'moth' },
  thorn: { hair: 'braid', skin: '#9a7048', robe: '#1c4020', c: '#86e050', c2: '#e8ffb0', deep: '#08180a', crown: 'horn' },
  dawn: { hair: 'curl', skin: '#f0c0a8', robe: '#8a3a5a', c: '#ffa6c8', c2: '#fff0d8', deep: '#2a0f22', crown: 'sun' },
};
const ports = new Map();
export function portrait(id) {
  if (ports.has(id)) return ports.get(id); const L = LOOK[id], W = 460, H = 620, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), r = rng(id.length * 91 + id.charCodeAt(0) * 7), cx = 230, hy = 232; x.lineJoin = 'round';
  const ink = '#0b0614', shape = (f, col, w = 6) => { x.beginPath(); f(); x.closePath(); x.fillStyle = col; x.fill(); if (w) { x.lineWidth = w; x.strokeStyle = ink; x.stroke(); } }, grad = (y0, y1, a, b) => { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }, M = (f) => { f(1); x.save(); x.translate(cx * 2, 0); x.scale(-1, 1); f(-1); x.restore(); };
  // halo: a clock of rays, broken into glass panes
  const g = x.createRadialGradient(cx, hy, 30, cx, hy, 260); g.addColorStop(0, L.c); g.addColorStop(0.55, L.c + '66'); g.addColorStop(1, L.c + '00'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU, q = i % 2 ? 176 : 206; shape(() => { x.moveTo(cx + Math.cos(a - 0.05) * 146, hy + Math.sin(a - 0.05) * 146); x.lineTo(cx + Math.cos(a) * q, hy + Math.sin(a) * q); x.lineTo(cx + Math.cos(a + 0.05) * 146, hy + Math.sin(a + 0.05) * 146); }, i % 2 ? L.c : L.c2, 3); }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, b = ((i + 1) / 14) * TAU; shape(() => { x.arc(cx, hy, 140, a, b); x.arc(cx, hy, 100, b, a, true); }, [L.deep, L.robe, L.c + '99'][(r() * 3) | 0], 4); } x.fillStyle = L.deep; x.beginPath(); x.arc(cx, hy, 100, 0, TAU); x.fill();
  // back hair
  const hair = grad(90, 480, L.c2, L.c), dark = grad(120, 560, L.c, L.robe);
  if (L.hair === 'flame') M(() => shape(() => { x.moveTo(cx - 6, 92); x.bezierCurveTo(130, 60, 96, 150, 70, 120); x.bezierCurveTo(90, 190, 40, 220, 66, 300); x.bezierCurveTo(30, 330, 60, 400, 120, 420); x.lineTo(cx - 4, 400); }, dark));
  if (L.hair === 'wave') M(() => shape(() => { x.moveTo(cx, 110); x.bezierCurveTo(120, 90, 108, 200, 92, 250); x.bezierCurveTo(60, 300, 120, 330, 84, 390); x.bezierCurveTo(70, 440, 130, 450, 150, 470); x.lineTo(cx, 420); }, dark));
  if (L.hair === 'spike') M(() => shape(() => { x.moveTo(cx, 84); x.lineTo(170, 60); x.lineTo(160, 112); x.lineTo(96, 96); x.lineTo(126, 160); x.lineTo(70, 180); x.lineTo(120, 220); x.lineTo(88, 280); x.lineTo(150, 270); x.lineTo(cx, 300); }, dark));
  if (L.hair === 'long') M(() => shape(() => { x.moveTo(cx, 116); x.bezierCurveTo(130, 110, 122, 220, 118, 330); x.lineTo(96, 560); x.lineTo(150, 520); x.lineTo(170, 590); x.lineTo(cx, 500); }, dark));
  if (L.hair === 'veil') M(() => shape(() => { x.moveTo(cx, 96); x.bezierCurveTo(100, 90, 90, 260, 60, 420); x.bezierCurveTo(44, 500, 60, 560, 40, 620); x.lineTo(cx, 620); }, grad(90, 600, L.robe, L.deep)));
  if (L.hair === 'braid') { M(() => shape(() => { x.moveTo(cx, 110); x.bezierCurveTo(130, 100, 124, 200, 138, 270); x.lineTo(cx, 300); }, dark)); for (let i = 0; i < 6; i++) shape(() => { x.ellipse(130 - i * 3 + (i % 2) * 14, 290 + i * 40, 24 - i * 1.6, 28, i % 2 ? 0.6 : -0.6, 0, TAU); }, i % 2 ? L.c : dark, 5); }
  if (L.hair === 'curl') M(() => { for (let i = 0; i < 9; i++) { const a = 1.7 + i * 0.32; shape(() => x.arc(cx + Math.cos(a) * (96 + (i % 2) * 14), hy - 14 - Math.sin(a) * -1 * (i < 5 ? -100 : -104) * 0.98 + (i > 5 ? 26 : 0), 36, 0, TAU), i % 2 ? L.c : dark, 5); } });
  // shoulders and robe
  shape(() => { x.moveTo(cx - 34, 356); x.bezierCurveTo(130, 384, 60, 400, 22, 620); x.lineTo(W - 22, 620); x.bezierCurveTo(400, 400, 330, 384, cx + 34, 356); }, grad(360, 620, L.robe, L.deep), 7);
  M(() => { shape(() => { x.moveTo(cx - 8, 440); x.lineTo(150, 372); x.lineTo(112, 398); x.lineTo(196, 560); x.lineTo(cx - 6, 620); }, L.c, 5); shape(() => { x.moveTo(cx - 8, 470); x.lineTo(150, 404); x.lineTo(206, 540); x.lineTo(cx - 6, 600); }, L.robe, 4); shape(() => { x.moveTo(60, 470); x.lineTo(118, 406); x.lineTo(140, 460); x.lineTo(84, 540); }, L.c + 'aa', 4); });
  shape(() => { x.moveTo(cx - 32, 300); x.lineTo(cx + 32, 300); x.lineTo(cx + 40, 376); x.lineTo(cx, 420); x.lineTo(cx - 40, 376); }, L.skin); x.fillStyle = 'rgba(10,0,30,.35)'; poly(x, [[cx - 30, 318], [cx + 32, 310], [cx + 36, 352], [cx - 10, 372]]); x.fill();
  // face, lit from the left
  const face = () => { x.moveTo(cx - 66, 190); x.bezierCurveTo(cx - 70, 262, cx - 44, 312, cx, 334); x.bezierCurveTo(cx + 44, 312, cx + 70, 262, cx + 66, 190); x.bezierCurveTo(cx + 54, 120, cx - 54, 120, cx - 66, 190); }; shape(face, L.skin, 7); x.save(); x.beginPath(); face(); x.clip(); x.fillStyle = 'rgba(20,0,50,.34)'; poly(x, [[cx + 14, 110], [cx + 80, 110], [cx + 80, 340], [cx - 6, 340], [cx + 24, 290], [cx + 6, 262], [cx + 20, 220]]); x.fill(); x.fillStyle = L.c + '55'; x.fillRect(cx - 80, 280, 160, 70); x.restore();
  x.lineCap = 'round'; M((s) => { x.save(); x.shadowColor = L.c; x.shadowBlur = 24; shape(() => { x.moveTo(cx - 50, 224); x.quadraticCurveTo(cx - 32, 206, cx - 13, 226); x.quadraticCurveTo(cx - 32, 236, cx - 50, 224); }, L.c2, 0); x.restore(); x.strokeStyle = ink; x.lineWidth = 6; x.beginPath(); x.moveTo(cx - 54, 224); x.quadraticCurveTo(cx - 32, 202, cx - 11, 226); x.stroke(); x.lineWidth = 7; x.beginPath(); x.moveTo(cx - 56, 198); x.quadraticCurveTo(cx - 36, L.hair === 'spike' || L.hair === 'flame' ? 196 : 184, cx - 14, L.hair === 'spike' || L.hair === 'flame' ? 208 : 198); x.stroke(); if (s > 0) { x.strokeStyle = L.c; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 34, 242); x.lineTo(cx - 34, 268); x.stroke(); } });
  x.strokeStyle = ink; x.lineWidth = 4; x.beginPath(); x.moveTo(cx + 3, 222); x.lineTo(cx + 9, 262); x.lineTo(cx - 4, 268); x.stroke(); x.lineWidth = 5; x.beginPath(); x.moveTo(cx - 20, 292); x.quadraticCurveTo(cx + 2, id === 'frost' ? 290 : 302, cx + 22, id === 'storm' ? 284 : 290); x.stroke();
  if (L.beard) M(() => shape(() => { x.moveTo(cx, 300); x.bezierCurveTo(cx - 30, 296, cx - 60, 280, cx - 68, 236); x.bezierCurveTo(cx - 76, 320, cx - 60, 390, cx - 26, 440); x.bezierCurveTo(cx - 24, 400, cx - 8, 420, cx, 450); }, hair, 5));
  // fringe
  M((s) => shape(() => { x.moveTo(cx + 2, 118); x.bezierCurveTo(cx - 60, 104, cx - 92, 150, cx - 78, 232); x.bezierCurveTo(cx - 66, 200, cx - 50, 178, cx + (s > 0 ? -20 : 2), 158); }, L.hair === 'veil' ? grad(100, 240, L.c, L.robe) : hair, 6));
  // crown and brow jewel
  const cr = (f) => { x.save(); x.translate(cx, 112); x.shadowColor = L.c; x.shadowBlur = 18; f(); x.restore(); }; cr(() => { if (L.crown === 'flame') { x.translate(0, -22); drawIcon(x, 'ember', L.c2, 1.15); } else if (L.crown === 'shell') { for (let i = -3; i <= 3; i++) shape(() => { x.moveTo(i * 13, 16); x.lineTo(i * 24 - 9, -30 + Math.abs(i) * 7); x.lineTo(i * 24 + 9, -30 + Math.abs(i) * 7); }, i % 2 ? L.c : L.c2, 4); } else if (L.crown === 'bolt') { for (const s of [-1, 0, 1]) { x.save(); x.translate(s * 44, -18 + Math.abs(s) * 14); x.rotate(s * 0.35); drawIcon(x, 'storm', L.c2, s ? 0.7 : 1); x.restore(); } } else if (L.crown === 'ice') { for (let i = -4; i <= 4; i++) shape(() => { x.moveTo(i * 15 - 7, 14 + Math.abs(i) * 4); x.lineTo(i * 19, -58 + Math.abs(i) * 13 + (i % 2 ? 20 : 0)); x.lineTo(i * 15 + 7, 14 + Math.abs(i) * 4); }, i % 2 ? L.c : L.c2, 4); } else if (L.crown === 'moth') { x.translate(0, -12); drawIcon(x, 'moth', L.c, 1.5); } else if (L.crown === 'horn') for (const s of [-1, 1]) shape(() => { x.moveTo(s * 34, 10); x.bezierCurveTo(s * 70, -20, s * 60, -60, s * 96, -86); x.bezierCurveTo(s * 96, -40, s * 90, 0, s * 52, 24); }, L.c, 5); else { x.translate(0, -16); drawIcon(x, 'dawn', L.c2, 1.05); } });
  x.save(); x.translate(cx, 172); drawIcon(x, 'passive', L.c2, 0.24); x.restore();
  // brushed light and dust
  x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 90; i++) { x.strokeStyle = r() < 0.5 ? `rgba(255,255,255,${0.02 + r() * 0.05})` : `rgba(0,0,20,${0.03 + r() * 0.06})`; x.lineWidth = 3 + r() * 14; const a = r() * W, b = r() * H, q = 0.9 + r() * 0.5, l = 20 + r() * 80; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(q) * l, b + Math.sin(q) * l); x.stroke(); } x.globalCompositeOperation = 'destination-out'; const f = x.createLinearGradient(0, 500, 0, 620); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = f; x.fillRect(0, 500, W, 120); x.globalCompositeOperation = 'source-over';
  const u = c.toDataURL('image/webp', 0.9); ports.set(id, u); return u;
}
