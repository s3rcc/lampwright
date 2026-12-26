import { G } from './state.js';
import { rand, clamp } from './utils.js';
import { fetchAhead, SOON, NEXT, SOMEDAY } from './ahead.js';
import lib from '../audio/library.json';

// Everything heard is a recording: see tools/audio. Files are fetched when a place needs them and decoded
// when they are about to play.
let ctx = null;
const sheets = {}; // file -> its sound and how far the decoder shifted it
const home = {};
for (const f in lib.sheets) for (const k of lib.sheets[f]) home[k] = f;
const raw = new Map();
const last = {};
const live = {};
const ringing = new Set();
let voices = 0;

const load = async (f, o) => {
  const r = await fetch(`${import.meta.env.BASE_URL}audio/${f}.mp3`, o);
  if (!r.ok) throw new Error(f + ' ' + r.status);
  return r.arrayBuffer();
};

const fetched = (f) => {
  if (!raw.has(f)) {
    raw.set(
      f,
      load(f).catch((e) => {
        raw.delete(f);
        throw e;
      }),
    );
  }
  return raw.get(f);
};

const ahead = (l, when = NEXT) => l.forEach((f) => fetchAhead(when, () => sheets[f] || fetched(f)));
const decode = async (f) => ctx.decodeAudioData((await fetched(f)).slice(0));
// harp, glass and bells, played in D: they follow the key of the music
const KEYED = new Set([
  'bell',
  'battle',
  'rage',
  'pickup',
  'ready',
  'boon',
  'heal',
  'clear',
  'uiOk',
  'uiNo',
  'deal',
  'take',
  'rare',
  'oath',
  'tally',
  'toll',
  'pluck',
  'chord',
  'gliss',
  'horn',
  'fiddle',
  'pizz',
]);
// long tails that make way when a window with a choice opens
const TAIL = new Set(['coin', 'boon', 'nova', 'ready', 'clear', 'heal', 'pickup', 'temper', 'bell', 'death', 'kill']);

// these push the music back: [to, seconds]. Blows do it for an instant, which is what makes them land over a loud band
const HEAVY = {
  nova: [0.4, 1],
  death: [0.35, 1.4],
  roar: [0.5, 0.9],
  rage: [0.35, 1.1],
  boon: [0.6, 1.1],
  clear: [0.5, 1.3],
  battle: [0.5, 0.45],
  wave: [0.7, 0.3],
  kill: [0.5, 0.4],
  boom: [0.6, 0.35],
  slam: [0.66, 0.3],
  hurt: [0.6, 0.35],
  crit: [0.74, 0.2],
  hitH: [0.72, 0.18],
  beam: [0.7, 0.5],
  bell: [0.75, 0.7],
};

const SCALE = [0, 2, 5, 7, 12]; // safe against any chord, major or minor

const snap = (p) => {
  const s = 12 * Math.log2(p);
  const o = Math.floor(s / 12) * 12;
  const r = s - o;
  return o + SCALE.reduce((a, b) => (Math.abs(b - r) < Math.abs(a - r) ? b : a));
};

const curve = (v) => v * v;

const ease = (a, b, x) => {
  const k = clamp((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
}; // a slider the ear hears as even

/** a small stone room for sounds that happen at a distance */
const stone = () => {
  const n = Math.round(ctx.sampleRate * 0.7);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const x = b.getChannelData(c);
    let y = 0;
    for (let i = 0; i < n; i++) {
      const t = i / ctx.sampleRate;
      y += (Math.random() * 2 - 1 - y) * (0.7 * Math.exp(-t * 5) + 0.08);
      x[i] = t < 0.008 ? 0 : y * Math.exp(-t * 8.5);
    }
  }
  return b;
};

export const audio = {
  ready: false,
  place: null,
  only: null, // a set of names: nothing else of the world is heard
  names: Object.keys(lib.fx),
  get loaded() {
    return !!sheets.fx;
  },

  async start() {
    if (ctx) {
      if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
      return;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    } catch {
      return;
    }
    const gain = (to, v = 1) => {
      const g = ctx.createGain();
      g.gain.value = v;
      if (to) g.connect(to);
      return g;
    };
    const comp = (th, ra, at, re, kn) => {
      const c = ctx.createDynamicsCompressor();
      c.threshold.value = th;
      c.ratio.value = ra;
      c.attack.value = at;
      c.release.value = re;
      c.knee.value = kn;
      return c;
    };
    const glue = comp(-16, 1.8, 0.015, 0.25, 12);
    const limit = comp(-4, 20, 0.001, 0.09, 0);
    this.master = gain(null);
    this.post = gain(ctx.destination, 0.8);
    this.master.connect(glue).connect(limit).connect(this.post);
    this.sfxBus = gain(this.master);
    this.airBus = gain(this.master);
    this.duck = gain(this.master);
    this.talk = gain(this.duck);
    this.push = gain(this.talk);
    this.musLP = ctx.createBiquadFilter();
    this.musLP.type = 'lowpass';
    this.musLP.Q.value = 0.4;
    this.musLP.frequency.value = 18000;
    this.musLP.connect(this.push);
    this.musBus = gain(this.musLP);
    this.room = ctx.createConvolver();
    this.room.buffer = stone();
    this.room.connect(this.sfxBus);
    this.rev = gain(this.room);
    this.volumes();
    this.ready = true;
    if (this.place) this.air(this.place);
    music.boot();
    const unfold = async (f) => {
      try {
        const b = await decode(f);
        const x = b.getChannelData(0);
        const n = Math.round(b.sampleRate * lib.click * 2);
        let k = 0;
        for (let i = 0; i < n; i++) if (Math.abs(x[i]) > Math.abs(x[k])) k = i;
        sheets[f] = { b, skew: Math.abs(x[k]) > 0.2 ? k / b.sampleRate - lib.click : 0 };
        raw.delete(f);
      } catch {
        /* the game plays on without effects */
      }
    };
    await Promise.all(['fx', ...Object.keys(lib.sheets)].map(unfold));
  },

  volumes() {
    if (!ctx) return;
    const s = G.settings;
    const t = ctx.currentTime;
    const to = (g, v) => g.gain.setTargetAtTime(v, t, 0.02);
    to(this.master, curve(s.master) * 1.5);
    to(this.sfxBus, curve(s.sfx) * 1.9);
    to(this.airBus, curve(s.sfx) * 1.7);
    to(this.musBus, curve(s.music) * 2.5);
  },

  /** play(name, {v, p, pan, x, z, rv}) */
  play(name, o = {}) {
    const l = lib.fx[name];
    const sheet = sheets[home[name] || 'fx'];
    if (!this.ready || !sheet || !l) return;
    if (this.only && !this.only.has(name) && !name.startsWith('ui')) return;
    const t = ctx.currentTime;
    if (t - (last[name] || -1) < (o.gap ?? 0.035) || (live[name] || 0) > 4 || voices > 36) return;
    last[name] = t;
    live[name] = (live[name] || 0) + 1;
    voices++;
    const s = ctx.createBufferSource();
    const g = ctx.createGain();
    let i = (Math.random() * l.length) | 0;
    if (l.length > 1 && i === l.i) i = (i + 1) % l.length;
    l.i = i;
    s.buffer = sheet.b;
    const tuned = KEYED.has(name);
    s.playbackRate.value = tuned ? Math.pow(2, (snap(o.p || 1) + music.key) / 12) : (o.p || 1) * rand(0.95, 1.05);
    let v = (o.v ?? 1) * (tuned ? 1 : rand(0.86, 1.1));
    let out = g;
    s.connect(g);
    if (o.x !== undefined && G.player) {
      const dx = o.x - G.player.x;
      const dz = o.z - G.player.z;
      v /= 1 + Math.max(0, Math.hypot(dx, dz) - 7) * 0.055;
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = clamp((dx - dz) * 0.05, -0.75, 0.75);
        g.connect(p);
        out = p;
      }
    }
    g.gain.value = v;
    out.connect(this.sfxBus);
    const rv = o.rv ?? (o.x !== undefined ? 0.22 : 0);
    let r = null;
    if (rv) {
      r = ctx.createGain();
      r.gain.value = rv;
      out.connect(r).connect(this.rev);
    }
    const h = HEAVY[name];
    if (h && v > 0.45) this.dip(1 - (1 - h[0]) * Math.min(1, v), h[1]);
    const me = { g, s, tail: TAIL.has(name) };
    ringing.add(me);
    s.onended = () => {
      live[name]--;
      voices--;
      ringing.delete(me);
      g.disconnect();
      if (out !== g) out.disconnect();
      r?.disconnect();
    };
    s.start(0, l[i][0] + sheet.skew, l[i][1]);
  },

  /** the world falls silent but for these sounds and those of windows, and the music makes room. null: all of it is back */
  hearOnly(names) {
    this.only = names && new Set(names);
    this.duckTo(names ? 0.6 : 1);
    if (names) this.settle(0.12, true);
  },

  /** what still rings from the world dies away, so that a window opens into quiet. all: short sounds too */
  settle(sec = 0.3, all = false) {
    if (!ctx) return;
    const t = ctx.currentTime;
    for (const me of ringing) {
      if (!all && !me.tail) continue;
      const { g, s } = me;
      g.gain.setTargetAtTime(0, t, sec / 3);
      s.stop(t + sec * 1.6);
      ringing.delete(me);
    }
  },

  /** push the music back for a moment so a big sound has room */
  dip(to = 0.6, sec = 0.22) {
    if (!ctx || !this.ready) return;
    const t = ctx.currentTime;
    const g = this.push.gain;
    if (t < this.dipT && to > this.dipV) return;
    this.dipT = t + sec;
    this.dipV = to;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(to, t, 0.015);
    g.setTargetAtTime(1, t + sec * 0.45, sec * 0.35);
  },

  /** the music steps back while a friend is speaking */
  hushFor(speaking) {
    this.talk?.gain.setTargetAtTime(speaking ? 0.35 : 1, ctx.currentTime, speaking ? 0.08 : 0.5);
  },

  duckTo(v, f = 18000, tc = 0.3) {
    if (!ctx) return;
    this.duck.gain.setTargetAtTime(v, ctx.currentTime, tc);
    this.musLP.frequency.setTargetAtTime(f, ctx.currentTime, tc);
  },

  /** the background air of a place, crossfaded */
  async air(name) {
    this.place = name;
    if (!this.ready || this.airName === name || !lib.beds[name]) return;
    this.airName = name;
    let b;
    try {
      b = await decode('bed_' + name);
    } catch {
      if (this.airName === name) this.airName = null;
      return;
    }
    if (this.airName !== name) return;
    const t = ctx.currentTime;
    const old = this.airNode;
    if (old) {
      old.g.gain.setTargetAtTime(0, t, 0.5);
      old.s.stop(t + 4);
    }
    const g = ctx.createGain();
    const s = loop(b, lib.beds[name], g);
    g.gain.value = 0;
    g.gain.setTargetAtTime(1, t, 0.8);
    g.connect(this.airBus);
    s.start(t, lib.pre + rand(0, lib.beds[name] - 1));
    s.onended = () => g.disconnect();
    this.airNode = { s, g };
  },
};

/** a file that carries a little of its own end in front: any window of the loop's length has no seam */
const loop = (b, len, to) => {
  const s = ctx.createBufferSource();
  s.buffer = b;
  if (len) {
    s.loop = true;
    s.loopStart = lib.pre;
    s.loopEnd = lib.pre + len;
  }
  s.connect(to);
  return s;
};

// ---------------------------------------------------------------- music
// One piece for each place, one for the bosses of each realm and one for those of them who get up again. A piece has a layer that always plays and
// one that joins for the fight, or when a boss is half beaten.
const BOSS = {
  hesk: 'boss_wood',
  vesper: 'boss_wood',
  groth: 'boss_wood',
  ossuar: 'boss_brass',
  vharok: 'boss_brass',
  twins: 'boss_brass',
  ormgrath: 'boss_abyss',
  ygrith: 'boss_abyss',
  orrhal: 'boss_abyss',
  ewald: 'boss_wood',
  morchel: 'boss_wood',
  harrow: 'boss_wood',
  halvard: 'boss_brass',
  brannock: 'boss_brass',
  quillon: 'boss_brass',
  ysmere: 'boss_abyss',
  holm: 'boss_abyss',
  vael: 'boss_abyss',
  harrowRelit: 'relit_wood',
  halvardRelit: 'relit_brass',
  orrhalRelit: 'relit_abyss',
  vesperRelit: 'relit_wood',
  vharokRelit: 'relit_brass',
  vaelRelit: 'relit_abyss',
  morchelRelit: 'relit_wood',
  quillonRelit: 'relit_brass',
  holmRelit: 'relit_abyss',
  grothRelit: 'relit_wood',
  brannockRelit: 'relit_brass',
  ormgrathRelit: 'relit_abyss',
  ewaldRelit: 'relit_wood',
  ossuarRelit: 'relit_brass',
  ysmereRelit: 'relit_abyss',
  heskRelit: 'relit_wood',
  twinsRelit: 'relit_brass',
  ygrithRelit: 'relit_abyss',
};

const SECOND = 'relit_'; // these files are only for whoever meets a Restless boss

const SONG = (id) => lib.songs[BOSS[id] || id];

const WITH = {
  hub: ['fall', 'wood'],
  wood: ['boss_wood'],
  brass: ['boss_brass'],
  abyss: ['boss_abyss', 'dawn'],
}; // what comes next is fetched early

export const music = {
  song: null,
  want: null,
  inten: 0,
  target: 0,
  cur: null,
  key: 0,
  next: null,
  names: [...Object.keys(lib.songs).filter((k) => !Object.values(BOSS).includes(k)), ...Object.keys(BOSS)],

  boot() {
    setInterval(() => this.tick(), 60);
    if (this.want) this.open(this.want);
  },

  /** ask for a song. The old one plays until the new one is ready */
  set(id) {
    if (!SONG(id) || this.want === id) return;
    this.want = id;
    if (lib.beds[id]) audio.air(id);
    for (const f of SONG(id).files) fetched(f).catch(() => {});
    if (audio.ready) this.open(id);
  },

  /** this one will be needed in the middle of a fight: it is fetched now, and kept */
  soon(id) {
    this.next = id;
    ahead(SONG(id).files);
  },

  async open(id) {
    const S = SONG(id);
    let bufs;
    try {
      bufs = await Promise.all(S.files.map(decode));
    } catch {
      if (this.want === id) this.want = null;
      return;
    }
    if (this.want !== id || this.song === id) return;
    const had = !!this.cur;
    const t = ctx.currentTime + (had ? 0.35 : 0.08);
    const boss = !!BOSS[id];
    this.cur?.fade(boss ? 0.5 : 1.4);
    this.song = id;
    this.key = S.key;
    if (boss) this.inten = 0.8;
    const out = ctx.createGain();
    out.gain.value = S.gain;
    const parts = bufs.map((b) => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(out);
      const s = loop(b, S.len, g);
      s.start(t, S.once ? 0 : lib.pre);
      return { s, g };
    });
    out.connect(audio.musBus);
    const me = (this.cur = {
      boss,
      parts,
      dead: false,

      fade(sec) {
        const n = ctx.currentTime;
        this.dead = true;
        out.gain.setValueAtTime(S.gain, n);
        out.gain.linearRampToValueAtTime(0, n + sec);
        parts.forEach((p) => p.s.stop(n + sec + 0.05));
      },
    });
    this.mix(true);
    parts[0].s.onended = () => {
      out.disconnect();
      if (this.cur === me && !me.dead) this.cur = this.song = this.want = null;
    };
    ahead((WITH[id] || []).flatMap((k) => lib.songs[k].files));
    if (!boss || id === this.next) this.next = null;
    const keep = new Set(['fall', id, this.next || id, ...(WITH[id] || [])].flatMap((k) => SONG(k).files));
    for (const f of raw.keys())
      if (!f.startsWith('bed') && f !== 'fx' && !(f in lib.sheets) && !keep.has(f)) raw.delete(f);
  },

  stop() {
    this.want = null;
    this.cur?.fade(0.7);
    this.cur = this.song = null;
  },

  /**
   * how much of the fight layer is heard now. The calm layer steps back behind it; the last wave, an elite or
   * a guardian pushes it a little further
   */
  mix(now) {
    const c = this.cur;
    if (!c) return;
    const f = c.parts[1] ? (c.boss ? ease(0.82, 1, this.inten) : ease(0.35, 0.75, this.inten)) : 0;
    const set = (p, v) => {
      if (now) {
        p.g.gain.value = v;
      } else {
        p.g.gain.setTargetAtTime(v, ctx.currentTime, 0.12);
      }
    };
    set(c.parts[0], !c.parts[1] ? 1 : c.boss ? 1 - 0.18 * f : 1.25 - 0.6 * f);
    if (c.parts[1]) set(c.parts[1], c.boss ? f * 0.85 : f * (0.9 + 0.2 * ease(0.8, 1, this.inten)));
  },

  tick() {
    if (!this.cur || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const dt = Math.min(0.2, now - (this.at || now));
    this.at = now;
    let goal = this.target;
    if (this.cur.boss) {
      const b = G.bosses?.filter((e) => e.maxHp && !e.dead);
      goal = b?.length && b.every((e) => e.hp < e.maxHp * 0.5) ? 1 : 0.8;
      if (goal === 1 && !this.cur.raged) {
        this.cur.raged = true;
        audio.play('rage');
      }
    }
    const was = this.inten;
    this.inten += clamp(goal - was, -0.25 * dt, 2.4 * dt);
    if (this.inten !== was) this.mix();
  },
};

ahead(['fx', 'cards', 'foley', 'song'], SOON);
ahead(['hub', 'bed_hub', 'fall']);
// the music of the whole way down goes into the browser's own store, not into memory: nobody waits for it later
for (const f of new Set([
  ...Object.values(lib.songs).flatMap((s) => s.files.filter((f) => !f.startsWith(SECOND))),
  ...Object.keys(lib.beds).map((k) => 'bed_' + k),
])) {
  fetchAhead(SOMEDAY, () => raw.has(f) || load(f, { priority: 'low' }));
}
