// Plays a compiled song into any audio context: the game's live one, or an offline one for tests.
import { INST, grid } from './instruments.js';
import { compile } from './scores.js';

const REL = { strings: 0.3, choir: 0.35, horn: 0.12, viol: 0.09, flute: 0.08, spic: 0.05, bass: 0.07, lute: 0.12, santur: 0.16 };
const ease = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
export class Player {
  constructor(ctx, bank, name, dest, rev) {
    this.ctx = ctx; this.bank = bank; this.s = compile(name); this.name = name; this.bar = 0; this.out = ctx.createGain(); this.send = ctx.createGain(); this.out.connect(dest); this.send.connect(rev);
    this.strips = this.s.parts.map((p) => { const g = ctx.createGain(); let o = g; if (p.pan && ctx.createStereoPanner) { o = ctx.createStereoPanner(); o.pan.value = p.pan; g.connect(o); } o.connect(this.out); if (p.rev) { const r = ctx.createGain(); r.gain.value = p.rev; o.connect(r).connect(this.send); } return g; }); this.rr = 0;
  }
  get length() { return this.s.bar * this.s.step; }
  level(p, I) { return p.v * (p.on ? ease(p.on[0], p.on[1], I) : 1) * (p.off ? 1 - ease(p.off[0], p.off[1], I) : 1); }
  hit(inst, t, v, dest) { const l = this.bank.get('#' + inst); if (!l) return; const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = l[this.rr++ % l.length]; g.gain.value = v; s.connect(g).connect(dest); s.start(t); s.onended = () => g.disconnect(); }
  /** schedule steps [from, to) of the current bar, which starts at time t0, at intensity I */
  play(t0, I, from = 0, to = this.s.bar) {
    const { step, parts, bars } = this.s, ctx = this.ctx;
    for (const e of bars[this.bar]) {
      if (e.at < from || e.at >= to) continue; const p = parts[e.p], lv = this.level(p, I); if (lv < 0.02) continue;
      const hum = 0.004 * (Math.random() - 0.5) * (p.hit ? 1 : 2.4), t = Math.max(ctx.currentTime, t0 + e.at * step + (e.at ? hum : 0)), v = lv * e.v * (0.93 + Math.random() * 0.14); if (p.hit) { this.hit(p.inst, t, v, this.strips[e.p]); continue; }
      const m = grid(p.inst, e.m), l = this.bank.get(p.inst + '/' + m); if (!l) continue; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = l[this.rr++ % l.length]; s.playbackRate.value = Math.pow(2, (e.m - m) / 12); g.gain.value = v; s.connect(g).connect(this.strips[e.p]); s.start(t);
      if (!p.ring) { const end = t + e.len * step * (p.inst === 'viol' || p.inst === 'flute' || p.inst === 'horn' ? 0.98 : 1), r = REL[p.inst] || 0.1; g.gain.setValueAtTime(v, Math.max(t, end - 0.01)); g.gain.setTargetAtTime(0, end, r); s.stop(end + r * 6); } s.onended = () => g.disconnect();
    }
  }
  advance() { this.bar++; if (this.bar < this.s.bars.length) return true; this.bar = 0; return !this.s.once; }
  fade(sec) { const t = this.ctx.currentTime; this.dead = true; for (const g of [this.out, this.send]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + sec); } setTimeout(() => { this.out.disconnect(); this.send.disconnect(); }, sec * 1000 + 500); }
}
