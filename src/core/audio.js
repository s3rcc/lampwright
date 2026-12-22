import { G } from './state.js';
import { rnd, rand, clamp, TAU } from './utils.js';

let ctx = null, SR = 44100; const bufs = {}, last = {}, live = {};
const N = () => rnd() * 2 - 1;
/** f(t,i) -> sample; peak-normalised */
function make(name, dur, f, vol = 0.8) {
  const n = (dur * SR) | 0, b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0); let pk = 1e-4;
  for (let i = 0; i < n; i++) { const s = f(i / SR, i); d[i] = s; const a = s < 0 ? -s : s; if (a > pk) pk = a; }
  const fd = Math.min(400, n >> 2); for (let i = 0; i < n; i++) { d[i] = (d[i] / pk) * vol; if (i > n - fd) d[i] *= (n - i) / fd; }
  bufs[name] = b; return b;
}
const lp = () => { let y = 0; return (x, c) => (y += (x - y) * c); };          // one-pole low-pass, c in 0..1
const bp = () => { let l = 0, b = 0; return (x, f, q = 0.4) => { l += f * b; const h = x - l - q * b; b += f * h; return b; }; }; // state-variable band-pass
const osc = () => { let p = 0; return (f) => { p += f / SR; return Math.sin(p * TAU); }; };
const sat = (x) => Math.tanh(x);
const E = (t, k) => Math.exp(-t * k);

function sfx() {
  const whoosh = (name, d, f0, f1, q = 0.5, v = 0.5) => { const b = bp(), b2 = bp(); make(name, d, (t) => { const x = t / d, e = Math.sin(Math.PI * Math.pow(x, 0.6)), f = f0 + (f1 - f0) * x; return b2(b(N(), f, q), f * 1.1, q) * e; }, v); };
  whoosh('swing1', 0.2, 0.12, 0.3); whoosh('swing2', 0.18, 0.2, 0.38, 0.4, 0.4); whoosh('heavy', 0.36, 0.05, 0.16, 0.4, 0.75); whoosh('dash', 0.26, 0.3, 0.07, 0.6, 0.55); whoosh('throw', 0.22, 0.14, 0.45, 0.35, 0.4);
  const hit = (name, d, f, k, nk, v = 0.9) => { const o = osc(), l = lp(), h = bp(); make(name, d, (t) => sat(o(f * (0.35 + E(t, 38))) * E(t, k) * 2.2 + l(N(), 0.35) * E(t, nk) * 1.5 + h(N(), 0.7, 0.8) * E(t, 90) * 1.2), v); };
  hit('hit1', 0.16, 210, 26, 42, 0.7); hit('hit2', 0.17, 250, 24, 46, 0.7); hit('hitH', 0.34, 130, 12, 20, 0.95); hit('punch', 0.14, 170, 30, 60, 0.8);
  { const a = osc(), b = osc(), c = osc(), h = bp(); make('crit', 0.42, (t) => (a(1480) * 0.5 + b(2217) * 0.35 + c(3322) * 0.2) * E(t, 9) + h(N(), 0.9, 0.5) * E(t, 60) * 2, 0.5); }
  { const a = osc(), b = osc(), c = osc(); make('block', 0.4, (t) => (a(620) + b(947) * 0.8 + c(1730) * 0.6) * E(t, 11) + N() * E(t, 80), 0.55); }
  { const o = osc(), l = lp(), l2 = lp(); make('boom', 0.95, (t) => sat(o(95 * (0.3 + E(t, 12))) * E(t, 4.5) * 2 + l2(l(N(), 0.12 + 0.3 * E(t, 14)), 0.4) * E(t, 5) * 5), 0.95); }
  { const o = osc(), l = lp(); make('slam', 0.6, (t) => sat(o(78 * (0.4 + E(t, 16))) * E(t, 7) * 3 + l(N(), 0.2) * E(t, 13) * 3), 1); }
  { const l = lp(), b = bp(); make('fire', 0.55, (t) => (l(N(), 0.12) * 2 + (rnd() > 0.995 ? N() * 3 : 0) + b(N(), 0.12, 0.6)) * Math.sin(Math.PI * Math.pow(t / 0.55, 0.35)), 0.6); }
  { const b = bp(); let g = 0; make('zap', 0.28, (t, i) => { if (i % 90 === 0) g = rnd() > 0.35 ? rand(0.4, 1) : 0; return sat((b(N(), 0.75, 0.5) * 2 + Math.sign(Math.sin(t * TAU * (120 + 700 * E(t, 20)))) * 0.5) * g) * E(t, 9); }, 0.45); }
  { const o = [1900, 2513, 3170, 4211].map((f) => [osc(), f]); make('ice', 0.5, (t) => o.reduce((s, [q, f], i) => s + q(f) * E(t, 8 + i * 5), 0) * 0.5 + N() * E(t, 70), 0.4); }
  { const o = [880, 1320, 2750].map((f) => [osc(), f]), b = bp(); let g = 0; make('shatter', 0.6, (t, i) => { if (rnd() < 0.0025) g = 1; g *= 0.996; return b(N(), 0.85, 0.35) * (E(t, 12) + g * 0.8 * E(t, 4)) * 2 + o.reduce((s, [q, f]) => s + q(f * 1.7) * E(t, 14), 0) * 0.3; }, 0.6); }
  { const a = osc(), b = osc(), l = lp(); make('hex', 0.7, (t) => sat(a(170 - 60 * t + 20 * Math.sin(t * 40)) * E(t, 5) + b(85) * E(t, 4) + l(N(), 0.08) * E(t, 8) * 3), 0.7); }
  { const l = bp(), l2 = lp(); make('water', 0.5, (t) => l2(l(N(), 0.09 + 0.12 * Math.sin(t * 20 + 9 * t * t) ** 2, 0.4), 0.4) * E(t, 6) * Math.min(1, t * 60), 0.65); }
  { const o = osc(), o2 = osc(), l = lp(); make('arrow', 0.24, (t) => o(300 * E(t, 14) + 90) * E(t, 24) + l(N(), 0.5) * E(t, 26) * 0.8 + o2(1500 * E(t, 20)) * E(t, 40) * 0.3, 0.55); }
  { const o = osc(), o2 = osc(), l = lp(); make('bolt', 0.32, (t) => sat(o(760 * E(t, 9) + 130) * 1.3 + o2(384 * E(t, 9))) * E(t, 11) + l(N(), 0.3) * E(t, 24), 0.5); }
  { const o = osc(), o2 = osc(), l = lp(); make('beam', 0.75, (t) => sat(o(210 + 40 * Math.sin(t * 60)) + o2(421) * 0.8 + l(N(), 0.4) * 1.6) * Math.min(1, t * 80) * E(t, 3.6), 0.6); }
  { const o = osc(), o2 = osc(); make('charge', 0.7, (t) => (o(180 + 520 * t * t) * 0.6 + o2((180 + 520 * t * t) * 1.5) * 0.35) * Math.min(1, t * 3), 0.3); }
  { const a = osc(), b = osc(), c = osc(); make('ready', 0.35, (t) => (a(987) + b(1480) * 0.7 + c(1975) * 0.4) * E(t, 9), 0.35); }
  { const o = osc(), l = lp(); make('hurt', 0.4, (t) => sat(o(190 * (0.4 + E(t, 9))) * 2 + l(N(), 0.25) * 2) * E(t, 9), 0.9); }
  { const o = osc(), l = lp(); make('die', 0.45, (t) => sat(o(240 * E(t, 6) + 40) * 1.4 + l(N(), 0.2) * 3 * E(t, 3)) * E(t, 7), 0.6); }
  { const o = [1, 1.005, 0.5, 1.5].map((m) => [osc(), m]), l = lp(); make('roar', 1.5, (t) => { const f = 68 + 34 * Math.sin(t * 2.4) + 8 * Math.sin(t * 47); let s = 0; for (const [q, m] of o) s += Math.sign(q(f * m)) * 0.4; return l(sat(s + N() * 0.55), 0.09) * Math.sin(Math.PI * Math.pow(t / 1.5, 0.45)); }, 0.95); }
  { const o = [1, 2.01, 2.74, 3.76, 5.4].map((m) => [osc(), m]); make('bell', 2.2, (t) => o.reduce((s, [q, m], i) => s + q(196 * m) * E(t, 1.6 + i * 1.3) / (i + 1), 0), 0.75); }
  { const b = bp(); make('gear', 0.35, (t) => b(N(), 0.5, 0.3) * (Math.sin(t * TAU * 38) > 0.4 ? 1 : 0.15) * E(t, 5), 0.4); }
  { const o = osc(); make('ui', 0.07, (t) => o(620 + 300 * t * 14) * E(t, 60), 0.3); }
  { const o = osc(), o2 = osc(), l = lp(); make('uiOk', 0.3, (t) => (o(t < 0.07 ? 523 : 784) + o2(t < 0.07 ? 1046 : 1568) * 0.3) * E(t % 0.07 + (t > 0.07 ? t - 0.07 : 0), 12) + l(N(), 0.2) * E(t, 60), 0.35); }
  { const o = osc(); make('uiNo', 0.22, (t) => Math.sign(o(t < 0.09 ? 170 : 128)) * E(t, 12), 0.18); }
  const chord = (name, fs, d, step, v) => { const o = fs.map(() => [osc(), osc()]); make(name, d, (t) => fs.reduce((s, f, i) => { const u = t - i * step; return u < 0 ? s : s + (o[i][0](f) + o[i][1](f * 2.003) * 0.35) * E(u, 3.2) * Math.min(1, u * 90); }, 0), v); };
  chord('boon', [293.7, 440, 587.3, 740, 880, 1174.7], 2.2, 0.07, 0.55); chord('pickup', [587.3, 880, 1174.7], 0.8, 0.05, 0.4); chord('coin', [1568, 2093], 0.35, 0.05, 0.25); chord('heal', [392, 494, 587, 784], 1.4, 0.09, 0.4); chord('clear', [220, 330, 440, 554.4, 659.3], 2.4, 0.1, 0.5); chord('door', [146.8, 220, 293.7], 1.4, 0.03, 0.5);
  { const o = osc(), o2 = osc(), l = lp(); make('nova', 1.5, (t) => sat(o(520 * E(t, 3) + 50) * 1.2 + o2(780 * E(t, 3) + 75) * 0.6 + l(N(), 0.25 * E(t, 2) + 0.03) * 4) * E(t, 2.6), 1); }
  { const o = osc(), l = lp(); make('death', 2.6, (t) => sat(o(150 * E(t, 1.3) + 32) * 1.6 + l(N(), 0.03) * 5) * E(t, 1.5), 0.95); }
  { const o = osc(); make('spawn', 0.5, (t) => o(130 + 420 * t * t * 3) * Math.sin(Math.PI * t / 0.5) + N() * 0.12 * Math.sin(Math.PI * t / 0.5), 0.25); }
  { const o = osc(); make('blip', 0.05, (t) => o(330) * E(t, 50), 0.18); }
  { const l = lp(); make('step', 0.07, (t) => l(N(), 0.18) * E(t, 70), 0.14); }
  // instruments
  const ks = (name, f, d, bright, v) => { const L = Math.round(SR / f), r = new Float32Array(L).map(N); for (let k = 0; k < bright; k++) for (let i = 0; i < L; i++) r[i] = (r[i] + r[(i + 1) % L]) / 2; let p = 0; make(name, d, () => { const x = r[p], n = (p + 1) % L; r[p] = (x + r[n]) * 0.4988; p = n; return x; }, v); };
  ks('lute', 220, 1.8, 1, 0.5); ks('bass', 55, 1.4, 5, 0.9); ks('harp', 440, 1.6, 2, 0.4);
  { const o = osc(), l = lp(); make('kick', 0.32, (t) => sat(o(48 + 130 * E(t, 34)) * E(t, 9) * 2.4 + l(N(), 0.4) * E(t, 110)), 0.95); }
  { const o = osc(), b = bp(); make('tom', 0.36, (t) => o(92 + 70 * E(t, 22)) * E(t, 10) + b(N(), 0.2, 0.7) * E(t, 26) * 0.7, 0.7); }
  { const b = bp(); make('hat', 0.07, (t) => b(N(), 1.1, 0.7) * E(t, 60), 0.22); }
  { const b = bp(); make('shake', 0.11, (t) => b(N(), 0.9, 0.6) * Math.sin(Math.PI * Math.min(1, t / 0.1)), 0.16); }
  { const o = osc(), b = bp(); make('snare', 0.22, (t) => o(190) * E(t, 24) * 0.7 + b(N(), 0.5, 0.8) * E(t, 17) * 1.5, 0.55); }
}

export const audio = {
  ready: false,
  async start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    SR = ctx.sampleRate; const m = (this.master = ctx.createGain()), lim = ctx.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.15; m.connect(lim).connect(ctx.destination);
    this.sfxBus = ctx.createGain(); this.sfxBus.connect(m); this.musBus = ctx.createGain(); this.duck = ctx.createGain(); this.musLP = ctx.createBiquadFilter(); this.musLP.type = 'lowpass'; this.musLP.frequency.value = 18000; this.musBus.connect(this.musLP).connect(this.duck).connect(m);
    const rv = ctx.createConvolver(), L = SR * 2.2 | 0, ir = ctx.createBuffer(2, L, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < L; i++) { const t = i / L; y += (N() - y) * (0.55 - 0.45 * t); d[i] = y * Math.pow(1 - t, 3.2); } } rv.buffer = ir; this.rev = ctx.createGain(); this.rev.gain.value = 0.32; this.rev.connect(rv).connect(m);
    this.volumes(); sfx(); this.ready = true; music.boot();
  },
  volumes() { if (!ctx) return; const s = G.settings; this.master.gain.value = s.master; this.sfxBus.gain.value = s.sfx; this.musBus.gain.value = s.music * 0.75; },
  /** play(name,{v,p,pan,x,z,rv}) */
  play(name, o = {}) {
    if (!this.ready) return; const t = ctx.currentTime, b = bufs[name]; if (!b || t - (last[name] || 0) < (o.gap ?? 0.035)) return; if ((live[name] || 0) > 5) return; last[name] = t; live[name] = (live[name] || 0) + 1;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = (o.p || 1) * rand(0.94, 1.06); g.gain.value = o.v ?? 1; let out = g; s.connect(g);
    if (o.x !== undefined && G.player && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(((o.x - G.player.x) - (o.z - G.player.z)) * 0.05, -0.7, 0.7); g.connect(p); out = p; }
    out.connect(this.sfxBus); if (o.rv) { const r = ctx.createGain(); r.gain.value = o.rv; out.connect(r).connect(this.rev); }
    s.onended = () => { live[name]--; g.disconnect(); if (out !== g) out.disconnect(); }; s.start();
  },
  /** dip music while an impact is held */
  dip() { if (!ctx || !this.ready) return; const t = ctx.currentTime, g = this.musBus.gain, v = G.settings.music * 0.75; g.cancelScheduledValues(t); g.setValueAtTime(v * 0.6, t); g.linearRampToValueAtTime(v, t + 0.22); },
  duckTo(v, f = 18000, tc = 0.3) { if (!ctx) return; this.duck.gain.setTargetAtTime(v, ctx.currentTime, tc); this.musLP.frequency.setTargetAtTime(f, ctx.currentTime, tc); },
};

// ---------------------------------------------------------------- music
const SONGS = { // semitones from A3 lute base; root offset, scale, chord roots (scale degrees), bpm
  hub: { bpm: 76, root: 5, sc: [0, 2, 3, 5, 7, 9, 10], ch: [0, 3, 5, 4], drums: 0, lead: 'harp', swing: 0.12 },
  wood: { bpm: 104, root: 5, sc: [0, 2, 3, 5, 7, 9, 10], ch: [0, 0, 6, 3], drums: 1, lead: 'lute', swing: 0.08 },
  brass: { bpm: 118, root: 7, sc: [0, 1, 4, 5, 7, 8, 10], ch: [0, 1, 0, 6], drums: 2, lead: 'lute', swing: 0 },
  abyss: { bpm: 126, root: 3, sc: [0, 2, 3, 5, 7, 8, 11], ch: [0, 5, 3, 4], drums: 3, lead: 'harp', swing: 0 },
};
const DR = [ // 16-step: kick, tom, snare, hat
  null,
  ['x...x..x..x.x...', '..x...x..x....xx', '....x.......x...', 'x.x.x.x.x.x.x.x.'],
  ['x..x..x.x..x..x.', '..x..x....x..x.x', '....x.......x..x', 'xxx.xxx.xxx.xxxx'],
  ['x...x...x...x...', '...x..x....x..xx', '....x..x....x...', 'x.xxx.xxx.xxx.xx'],
];
export const music = {
  song: null, want: null, inten: 0, target: 0, boss: 0, step: 0, next: 0, vol: 1,
  boot() { setInterval(() => this.tick(), 40); if (this.want) this.set(this.want); },
  set(name) { this.want = name; if (!ctx || !audio.ready || this.song === name) return; this.song = name; this.s = SONGS[name]; this.step = 0; this.next = ctx.currentTime + 0.35; this.motif(); if (this.pad) this.stopPad(); },
  stop() { this.want = this.song = null; this.stopPad(); },
  stopPad() { const p = this.pad; this.pad = null; if (p) { p.g.gain.setTargetAtTime(0, ctx.currentTime, 0.5); for (const o of p.o) o.stop(ctx.currentTime + 2.5); } },
  motif() { const len = 32, m = (this.m = new Array(len).fill(null)); let d = 4; const rh = [0, 3, 6, 8, 10, 12, 14]; for (let b = 0; b < 2; b++) for (const r of rh) if (rnd() < 0.72) { d += Math.round(rand(-2.4, 2.4)); d = clamp(d, 0, 11); m[b * 16 + r] = d; } this.arp = [0, 2, 4, 7, 4, 2, 4, 9].sort(() => rand(-1, 1)); },
  deg(d, oct = 0) { const s = this.s.sc, n = s.length, o = Math.floor(d / n); return this.s.root + s[((d % n) + n) % n] + (o + oct) * 12; },
  note(name, semi, t, v, rv = 0.25, base = 0) { const b = bufs[name]; if (!b) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = Math.pow(2, (semi - base) / 12); g.gain.value = v; s.connect(g); g.connect(audio.musBus); if (rv) { const r = ctx.createGain(); r.gain.value = rv * G.settings.music; g.connect(r).connect(audio.rev); } s.start(t); s.onended = () => g.disconnect(); },
  chordPad(ch, t, dur, v) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500 + this.inten * 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + dur * 0.3); g.gain.linearRampToValueAtTime(v * 0.8, t + dur * 0.8); g.gain.linearRampToValueAtTime(0, t + dur * 1.15); f.connect(g).connect(audio.musBus); g.connect(audio.rev);
    const os = [0, 2, 4].map((k, i) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 110 * Math.pow(2, this.deg(ch + k) / 12); o.detune.value = rand(-9, 9) + i * 3; o.connect(f); o.start(t); o.stop(t + dur * 1.2); return o; }); os[0].onended = () => { g.disconnect(); f.disconnect(); };
  },
  tick() {
    if (!this.song || ctx.state !== 'running') return; const s = this.s; this.inten += clamp(this.target - this.inten, -0.02, 0.05); const sd = 60 / s.bpm / 4;
    if (this.next < ctx.currentTime - 0.5) this.next = ctx.currentTime + 0.05;
    while (this.next < ctx.currentTime + 0.16) {
      const i = this.step, st = i % 16, bar = (i / 16) | 0, t = this.next + (st % 2 ? sd * s.swing : 0), ch = s.ch[bar % s.ch.length], I = this.inten, L = this.song === 'hub';
      if (st === 0) { this.chordPad(ch, t, sd * 16, L ? 0.075 : 0.035 + I * 0.012); if (bar % 16 === 15) this.motif(); }
      if (s.drums && I > 0.25) { const d = DR[s.drums], v = clamp((I - 0.2) * 1.4, 0, 1), fill = bar % 8 === 7 && st > 11; if (d[0][st] === 'x') this.note('kick', 0, t, 0.75 * v, 0); if ((d[1][st] === 'x' || fill) && I > 0.4) this.note('tom', (st * 5) % 7 - 3, t, 0.42 * v, 0.2); if (d[2][st] === 'x' && I > 0.55) this.note('snare', 0, t, 0.4 * v, 0.2); if (d[3][st] === 'x' && I > 0.35) this.note(st % 4 === 2 ? 'shake' : 'hat', 0, t, 0.5 * v * (st % 4 ? 0.6 : 1), 0); }
      const bp = L ? 'x.......x.......' : I > 0.5 ? 'x..x..x.x..x.xx.' : 'x.....x...x.....'; if (bp[st] === 'x') this.note('bass', this.deg(ch + (st === 6 || st === 14 ? 4 : 0)) - (this.deg(ch) > 9 ? 12 : 0), t, L ? 0.62 : 0.5 + I * 0.12, 0.05);
      if (st % (L ? 4 : I > 0.6 ? 1 : 2) === 0 && (st % 2 === 0 || rnd() < 0.55)) this.note('lute', this.deg(ch + this.arp[(st >> (L ? 2 : 1)) % 8]), t, (L ? 0.52 : 0.17 + I * 0.08) * rand(0.75, 1), 0.35);
      const md = this.m[i % 32]; if (md !== null && (L ? bar % 4 < 2 : I > 0.15 && bar % 8 > 1)) this.note(s.lead, this.deg(md + (ch % 2), 1), t, L ? 0.62 : 0.24 + I * 0.1, 0.6, s.lead === 'harp' ? 12 : 0);
      if (this.boss && st % 8 === 0) this.note('bass', this.deg(ch) + 12, t, 0.35, 0.3); if (this.boss && bar % 2 === 0 && st === 0) this.note('slam', -5, t, 0.3, 0.4);
      this.step++; this.next += sd;
    }
  },
};
