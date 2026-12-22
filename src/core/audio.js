import { G } from './state.js';
import { rand, clamp } from './utils.js';
import { TAKES, KEYED } from '../audio/effects.js';
import { SONGS, KEYS, needs, core, isBoss } from '../audio/scores.js';
import { Player } from '../audio/player.js';

// All sound is rendered in two workers while the title screen shows: one for effects, one for instruments.
let ctx = null; const bank = new Map(), last = {}, live = {}; let voices = 0, fxW = null, muW = [];
const got = ({ data: { k, take, chs } }) => { const b = new AudioBuffer({ length: chs[0].length, numberOfChannels: chs.length, sampleRate: 44100 }); chs.forEach((c, i) => b.copyToChannel(c, i)); const l = bank.get(k) || []; l[take] = b; bank.set(k, l); if (k === 'hall/big' && audio.hall) audio.hall.buffer = fit(b); if (k === 'hall/small' && audio.room) audio.room.buffer = fit(b); if (k.startsWith('bed/')) audio.air(audio.place); };
/** a convolver only takes a buffer at the device's own sample rate */
const fit = (b) => { if (b.sampleRate === ctx.sampleRate) return b; const r = b.sampleRate / ctx.sampleRate, n = Math.floor(b.length / r) - 1, o = ctx.createBuffer(b.numberOfChannels, n, ctx.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) { const x = b.getChannelData(c), y = o.getChannelData(c); for (let i = 0; i < n; i++) { const p = i * r, j = p | 0; y[i] = x[j] + (x[j + 1] - x[j]) * (p - j); } } return o; };
const FIRST = ['ui', 'uiOk', 'uiNo', 'swing1', 'swing2', 'hit1', 'hit2', 'dash', 'step', 'heavy', 'hitH', 'punch', 'hurt', 'die', 'crit', 'block', 'ready', 'coin'];
try {
  const w = () => { const x = new Worker(new URL('../audio/worker.js', import.meta.url), { type: 'module' }); x.onmessage = got; return x; }; fxW = w(); muW = (navigator.hardwareConcurrency || 4) > 4 ? [w(), w()] : [w()];
  fxW.postMessage({ want: ['hall/small', ...FIRST.map((n) => 'fx/' + n), 'bed/hub', ...Object.keys(TAKES).filter((n) => !FIRST.includes(n)).map((n) => 'fx/' + n), 'bed/wood', 'bed/brass', 'bed/abyss'] });
} catch { /* no workers: the game stays silent but playable */ }

/** share a list of samples between the instrument workers. The same key always goes to the same worker */
const order = (want, drop = []) => { const l = [...new Set(want)], id = (k) => { let h = 7; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (h >>> 3) % muW.length; }; muW.forEach((x, i) => x.postMessage({ drop, want: l.filter((k) => id(k) === i) })); };
const HEAVY = { nova: [0.55, 0.8], death: [0.45, 1.3], roar: [0.7, 0.8], boon: [0.65, 1.1], clear: [0.6, 1.3], boom: [0.86, 0.25], slam: [0.88, 0.2], bell: [0.75, 0.7] }; // these push the music back: [to, seconds]
const SCALE = [0, 2, 5, 7, 12]; // safe against any chord, major or minor
const snap = (p) => { const s = 12 * Math.log2(p), o = Math.floor(s / 12) * 12, r = s - o; return o + SCALE.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a)); };
const curve = (v) => v * v; // a slider the ear hears as even

export const audio = {
  ready: false, place: null, bank,
  async start() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch { return; }
    const gain = (to, v = 1) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, comp = (th, ra, at, re, kn) => { const c = ctx.createDynamicsCompressor(); c.threshold.value = th; c.ratio.value = ra; c.attack.value = at; c.release.value = re; c.knee.value = kn; return c; };
    const glue = comp(-20, 2.2, 0.012, 0.22, 12), limit = comp(-4, 20, 0.001, 0.09, 0); this.master = gain(null); this.post = gain(ctx.destination, 0.8); this.master.connect(glue).connect(limit).connect(this.post);
    this.sfxBus = gain(this.master); this.airBus = gain(this.master); this.duck = gain(this.master); this.push = gain(this.duck); this.musLP = ctx.createBiquadFilter(); this.musLP.type = 'lowpass'; this.musLP.Q.value = 0.4; this.musLP.frequency.value = 18000; this.musLP.connect(this.push); this.shine = ctx.createBiquadFilter(); this.shine.type = 'highshelf'; this.shine.frequency.value = 3200; this.shine.gain.value = 2.5; this.shine.connect(this.musLP); this.musBus = gain(this.shine);
    this.hall = ctx.createConvolver(); this.hall.connect(this.musBus); this.musRev = gain(this.hall); this.room = ctx.createConvolver(); this.room.connect(this.sfxBus); this.rev = gain(this.room); for (const [n, c] of [['big', this.hall], ['small', this.room]]) { const b = bank.get('hall/' + n); if (b) c.buffer = fit(b[0]); }
    this.volumes(); this.ready = true; if (this.place) this.air(this.place); music.boot();
  },
  volumes() { if (!ctx) return; const s = G.settings, t = ctx.currentTime, to = (g, v) => g.gain.setTargetAtTime(v, t, 0.02); to(this.master, curve(s.master) * 1.5); to(this.sfxBus, curve(s.sfx) * 1.9); to(this.airBus, curve(s.sfx) * 1.7); to(this.musBus, curve(s.music) * 1.75); },
  /** play(name, {v, p, pan, x, z, rv}) */
  play(name, o = {}) {
    if (!this.ready) return; const t = ctx.currentTime, l = bank.get('fx/' + name); if (!l || t - (last[name] || -1) < (o.gap ?? 0.035) || (live[name] || 0) > 4 || voices > 36) return; last[name] = t; live[name] = (live[name] || 0) + 1; voices++;
    const s = ctx.createBufferSource(), g = ctx.createGain(); let i = (Math.random() * l.length) | 0; if (l.length > 1 && i === l.i) i = (i + 1) % l.length; l.i = i; s.buffer = l[i]; const tuned = KEYED.has(name);
    s.playbackRate.value = tuned ? Math.pow(2, (snap(o.p || 1) + music.key) / 12) : (o.p || 1) * rand(0.95, 1.05); let v = (o.v ?? 1) * (tuned ? 1 : rand(0.86, 1.1)), out = g; s.connect(g);
    if (o.x !== undefined && G.player) { const dx = o.x - G.player.x, dz = o.z - G.player.z; v /= 1 + Math.max(0, Math.hypot(dx, dz) - 7) * 0.055; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp((dx - dz) * 0.05, -0.75, 0.75); g.connect(p); out = p; } }
    g.gain.value = v; out.connect(this.sfxBus); const rv = o.rv ?? (o.x !== undefined ? 0.22 : 0); let r = null; if (rv) { r = ctx.createGain(); r.gain.value = rv; out.connect(r).connect(this.rev); } const h = HEAVY[name]; if (h && v > 0.45) this.dip(1 - (1 - h[0]) * Math.min(1, v), h[1]);
    s.onended = () => { live[name]--; voices--; g.disconnect(); if (out !== g) out.disconnect(); r?.disconnect(); }; s.start();
  },
  /** push the music back for a moment so a big sound has room */
  dip(to = 0.6, sec = 0.22) { if (!ctx || !this.ready) return; const t = ctx.currentTime, g = this.push.gain; if (t < this.dipT && to > this.dipV) return; this.dipT = t + sec; this.dipV = to; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.015); g.setTargetAtTime(1, t + sec * 0.45, sec * 0.35); },
  duckTo(v, f = 18000, tc = 0.3) { if (!ctx) return; this.duck.gain.setTargetAtTime(v, ctx.currentTime, tc); this.musLP.frequency.setTargetAtTime(f, ctx.currentTime, tc); },
  /** the background air of a place, crossfaded */
  air(name) {
    this.place = name; if (!this.ready || this.airName === name) return; const b = bank.get('bed/' + name); if (!b) return; this.airName = name; const t = ctx.currentTime, old = this.airNode; if (old) { old.g.gain.setTargetAtTime(0, t, 0.5); old.s.stop(t + 4); }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b[0]; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, t, 0.8); s.connect(g).connect(this.airBus); s.start(t, rand(0, 6)); s.onended = () => g.disconnect(); this.airNode = { s, g };
  },
};

// ---------------------------------------------------------------- music
const WITH = { hub: ['fall', 'wood'], wood: ['hesk', 'vesper', 'groth', 'brass'], brass: ['ossuar', 'vharok', 'twins', 'abyss'], abyss: ['ormgrath', 'ygrith', 'orrhal', 'dawn'] }; // what may be needed soon
export const music = {
  song: null, want: null, inten: 0, target: 0, cur: null, key: 0,
  boot() { setInterval(() => this.tick(), 50); },
  /** ask for a song. The change happens as soon as its samples are ready, and the old song plays until then */
  set(name) { if (!SONGS[name] || this.want === name) return; this.want = name; if (WITH[name]) { audio.air(name); this.load(name); } this.tick(); },
  load(name) { const songs = [name, ...WITH[name]], keep = new Set([...songs, 'hub', 'fall'].flatMap(needs)), drop = [...bank.keys()].filter((k) => !/^(fx|bed|hall)\//.test(k) && !keep.has(k)); for (const k of drop) bank.delete(k); order(['hall/big', ...songs.flatMap(needs), '#crash', '#taiko', ...needs('fall')], drop); },
  stop() { this.want = null; this.cur?.fade(0.5); this.cur = this.song = null; },
  has(name) { for (const k of core(name)) if (!bank.has(k)) return false; return true; },
  tick() {
    if (!audio.ready || ctx.state !== 'running') return; const now = ctx.currentTime, dt = Math.min(0.2, now - (this.at || now)); this.at = now;
    if (this.want && this.want !== this.song && this.has(this.want)) { const f = !!this.cur; this.cur?.fade(isBoss(this.want) ? 0.35 : 0.9); this.song = this.want; const S = SONGS[this.song]; this.key = KEYS[S.key] + (S.tr || 0); this.cur = new Player(ctx, bank, this.song, audio.musBus, audio.musRev); this.next = now + (f ? 0.3 : 0.12); this.half = 0; this.hot = 0; if (isBoss(this.song)) this.inten = 0.8; }
    const c = this.cur; if (!c) return; let goal = this.target; if (isBoss(this.song)) { const b = G.bosses?.filter((e) => e.maxHp && !e.dead); goal = b?.length && b.every((e) => e.hp < e.maxHp * 0.5) ? 1 : 0.8; } this.inten += clamp(goal - this.inten, -0.45 * dt, 1.3 * dt);
    const { bar, step } = c.s, mid = Math.ceil(bar / 4) * 2; if (this.next < now - 0.4) this.next = now + 0.05; // the tab slept: pick up from here
    while (this.next < now + 0.3) {
      const h = this.half, a = h ? mid : 0, b = h ? bar : mid; c.play(this.next - a * step, this.inten, a, b); const hot = this.inten > 0.62; if (hot && !this.hot && !isBoss(this.song) && !h) { c.hit('crash', this.next, 0.28, c.out); c.hit('taiko', this.next, 0.5, c.out); } if (!h) this.hot = hot;
      this.next += (b - a) * step; this.half = h ? 0 : 1; if (h && !c.advance()) { this.cur = this.song = this.want = null; return; }
    }
  },
};
order(['hall/big', ...needs('hub'), ...needs('fall')]);
