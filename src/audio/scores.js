// The score. Melodies are written out as "Note.length" in sixteenths, chords one per bar, accompaniment as patterns over the chord.
// The Lampwright theme (hub A) is the seed: up a fourth, up a third, one step back. Every other tune in the game grows out of that shape.
import { grid } from './instruments.js';

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], sus: [0, 5, 7], maj7: [0, 4, 7, 11], dim: [0, 3, 6], add9: [0, 2, 4, 7], madd9: [0, 2, 3, 7], 5: [0, 7] };
const acc = (s) => (s === '#' ? 1 : s === 'b' ? -1 : 0);
export const midi = (s) => { const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); if (!m) throw new Error('bad note ' + s); return PC[m[1]] + acc(m[2]) + (+m[3] + 1) * 12; };
export const chord = (s) => { const m = /^([A-G])([#b]?)([a-z0-9]*)$/.exec(s); if (!m || !QUAL[m[3]]) throw new Error('bad chord ' + s); const r = (PC[m[1]] + acc(m[2]) + 12) % 12; return { root: r, pcs: QUAL[m[3]].map((x) => (x + r) % 12), order: QUAL[m[3]] }; };
/** "A4.4 D5.2 -.2 | E5.8" -> [{m, at, len}], bars must add up */
export function line(s, len) { const o = []; s.split('|').forEach((b, k) => { let at = 0; for (const w of b.trim().split(/\s+/)) { const [n, l] = w.split('.'); if (n !== '-') o.push({ m: midi(n), at: k * len + at, len: +l }); at += +l; } if (at !== len) throw new Error(`bar ${k + 1} has ${at} of ${len}: ${b}`); }); return o; }

// part kinds. arp: digits climb the chord from `lo`. bass: r root, 5 fifth, o octave, u root below. pad: voice-led chord. mel: the section's written tune. riff: a written figure. hit: percussion, X strong, x plain, o soft
// `on: [a, b]` is the fight intensity where a layer enters (and `off` where it leaves)
const P = (kind, inst, v, o) => ({ kind, inst, v, ...o });

const HUB = {
  bar: 12, step: 0.2, swing: 0, key: 'D',
  sec: {
    I: { ch: 'Dm Bbmaj7 Dm Asus' },
    A: { ch: 'Dm C Bb F Gm Dm A Dm', mel: 'A4.4 D5.2 F5.4 E5.2 | E5.3 D5.1 C5.2 G4.4 C5.2 | D5.4 F5.2 A5.4 G5.2 | F5.3 E5.1 F5.2 C5.6 | Bb4.4 D5.2 G5.4 F5.2 | F5.3 E5.1 D5.2 A4.4 D5.2 | E5.4 F5.2 E5.4 C#5.2 | D5.10 -.2',
      cm: 'F4.12 | E4.6 G4.6 | F4.6 D4.6 | A4.6 F4.6 | D4.6 Bb4.6 | A4.6 F4.6 | G4.6 A4.6 | F4.10 -.2' },
    B: { ch: 'F C Dm Am Bb F Gm A', mel: 'C5.4 F5.2 A5.6 | G5.4 E5.2 C5.4 G5.2 | F5.4 D5.2 A4.4 F5.2 | E5.10 -.2 | D5.4 F5.2 Bb5.6 | A5.4 F5.2 C5.4 F5.2 | G5.3 F5.1 D5.2 Bb4.4 G4.2 | A4.4 C#5.2 E5.6',
      cm: 'A4.12 | G4.6 E4.6 | A4.6 F4.6 | C5.6 A4.6 | F4.6 D4.6 | C5.6 A4.6 | Bb4.6 G4.6 | E4.6 C#4.6' },
  },
  form: [{ s: 'I' }, { s: 'A', lead: 'flute' }, { s: 'A', lead: 'viol', cm: 'harp' }, { s: 'B', lead: 'flute', cm: 'viol' }, { s: 'A', lead: 'viol', cm: 'flute' }, { s: 'I' }, { s: 'B', lead: 'viol', cm: 'harp' }, { s: 'A', lead: 'flute', cm: 'viol' }],
  parts: [
    P('arp', 'harp', 0.62, { pat: ['0.2.3.4.3.2.', '0.2.4.3.4.2.'], lo: 45, pan: -0.25, rev: 0.4, ring: 1 }),
    P('arp', 'lute', 0.44, { pat: ['....2.....3.', '....3...2...'], lo: 57, pan: 0.35, rev: 0.35, ring: 1, not: ['I'] }),
    P('bass', 'bass', 0.34, { pat: ['r.........5.', 'r.....5.....'], lo: 36, rev: 0.12 }),
    P('pad', 'strings', 0.42, { n: 3, lo: 50, hi: 67, rev: 0.5 }),
    P('mel', 'lead', 1.12, { pan: 0.08, rev: 0.45 }), P('cm', 'cm', 0.54, { pan: -0.3, rev: 0.5 }),
    P('pad', 'choir', 0.34, { n: 3, lo: 53, hi: 69, rev: 0.6, only: ['B'] }),
    P('hit', 'dum', 0.4, { pat: ['x.....o...o.'], rev: 0.2, on: [0.45, 0.6] }), P('hit', 'tamb', 0.41, { pat: ['....x.....x.'], pan: 0.4, rev: 0.25, on: [0.45, 0.6] }),
  ],
};
const DAWN = { // the theme in the major: you brought it back
  bar: 12, step: 0.142, key: 'D',
  sec: { A: { ch: 'D A Bm G Em D A D', mel: 'A4.4 D5.2 F#5.4 E5.2 | E5.3 D5.1 C#5.2 A4.4 C#5.2 | D5.4 F#5.2 B5.4 A5.2 | G5.3 F#5.1 G5.2 D5.6 | B4.4 E5.2 G5.4 F#5.2 | F#5.3 E5.1 D5.2 A4.4 D5.2 | E5.4 F#5.2 E5.4 C#5.2 | D5.12', cm: 'F#4.12 | E4.6 A4.6 | F#4.6 D4.6 | B4.6 G4.6 | G4.6 B4.6 | A4.6 F#4.6 | G4.6 A4.6 | F#4.12' },
    B: { ch: 'G D Em Bm G D A A', mel: 'D5.4 G5.2 B5.6 | A5.4 F#5.2 D5.4 A5.2 | G5.4 E5.2 B4.4 G5.2 | F#5.12 | G5.4 A5.2 B5.4 G5.2 | A5.4 F#5.2 D5.6 | E5.4 F#5.2 G5.4 E5.2 | A5.12', cm: 'B4.12 | F#4.12 | G4.12 | D5.12 | D5.12 | A4.12 | C#5.12 | E5.6 C#5.6' } },
  form: [{ s: 'A', lead: 'viol', cm: 'horn' }, { s: 'A', lead: 'flute', cm: 'horn', dbl: 'viol' }, { s: 'B', lead: 'viol', cm: 'horn' }, { s: 'A', lead: 'viol', cm: 'horn', dbl: 'flute' }],
  parts: [P('arp', 'harp', 0.6, { pat: ['0.1.2.3.4.5.'], lo: 45, pan: -0.25, rev: 0.4, ring: 1 }), P('arp', 'lute', 0.65, { pat: ['0..23.0..32.'], lo: 57, pan: 0.35, rev: 0.25 }), P('bass', 'bass', 0.43, { pat: ['r.....5...o.'], lo: 36, rev: 0.1 }), P('pad', 'strings', 0.55, { n: 4, lo: 50, hi: 72, rev: 0.5 }), P('pad', 'choir', 0.5, { n: 3, lo: 57, hi: 74, rev: 0.6 }), P('mel', 'lead', 1.32, { rev: 0.4 }), P('dbl', 'dbl', 0.68, { oct: 12, rev: 0.4 }), P('cm', 'cm', 0.68, { rev: 0.5, pan: -0.2 }), P('hit', 'taiko', 0.40, { pat: ['X.....x...x.'], rev: 0.25 }), P('hit', 'tamb', 0.74, { pat: ['x.o.x.x.o.x.'], pan: 0.35, rev: 0.2 }), P('hit', 'crash', 0.5, { pat: ['X...........'], every: 8, rev: 0.3 })],
};
const FALL = { bar: 12, step: 0.24, key: 'D', once: 1, sec: { A: { ch: 'Dm Bb Gm A Dm', mel: 'A4.4 D5.2 F5.4 E5.2 | D5.8 Bb4.4 | G4.4 Bb4.2 E5.4 D5.2 | C#5.10 -.2 | D4.12' } }, form: [{ s: 'A', lead: 'viol' }], parts: [P('pad', 'strings', 0.5, { n: 3, lo: 45, hi: 64, rev: 0.6 }), P('bass', 'bass', 0.31, { pat: ['r...........'], lo: 33, rev: 0.3 }), P('arp', 'harp', 0.4, { pat: ['0...2...3...'], lo: 45, rev: 0.6, ring: 1 }), P('mel', 'lead', 1.08, { rev: 0.6 })] };

const WOOD = { // seven to the bar, limping forward: 2 + 2 + 3
  bar: 14, step: 0.109, key: 'E',
  sec: {
    I: { ch: 'Em Em C D' },
    A: { ch: 'Em Em C D Em G Am B', mel: 'B4.4 E5.4 G5.6 | F#5.4 E5.2 D5.2 E5.6 | G5.4 E5.4 C5.6 | D5.4 F#5.4 A5.6 | B5.4 A5.2 G5.2 F#5.6 | G5.4 D5.4 B4.6 | C5.4 E5.4 A5.2 G5.2 F#5.2 | F#5.4 D#5.4 B4.4 -.2' },
    B: { ch: 'Am Em D G C Am B B', mel: 'A5.8 G5.2 E5.4 | G5.4 F#5.4 E5.6 | F#5.8 E5.2 D5.4 | D5.4 B4.4 G4.6 | E5.4 G5.4 C6.6 | B5.4 A5.4 E5.6 | F#5.4 A5.4 B5.6 | D#5.4 F#5.4 B4.4 -.2' },
    C: { ch: 'Em D C B', mel: 'E5.14 | D5.8 F#5.6 | E5.8 G5.6 | F#5.8 D#5.6' },
  },
  form: [{ s: 'I' }, { s: 'A', lead: 'viol' }, { s: 'B', lead: 'flute' }, { s: 'I' }, { s: 'A', lead: 'flute', dbl: 'viol' }, { s: 'C', lead: 'horn' }, { s: 'B', lead: 'viol', dbl: 'flute' }],
  parts: [
    P('arp', 'harp', 0.5, { pat: ['0...2...3.4...', '0...3...2.1...'], lo: 52, pan: -0.3, rev: 0.45, ring: 1, off: [0.5, 0.7] }),
    P('arp', 'lute', 0.81, { pat: ['0.13.21.3.21.2', '0.13.42.1.32.1'], lo: 52, pan: 0.22, rev: 0.16, on: [0.3, 0.55] }),
    P('arp', 'lute', 0.44, { pat: ['3..4..3.4..3..', '4..3..4.3..4..'], lo: 64, pan: -0.45, rev: 0.22, on: [0.6, 0.8], not: ['C'] }),
    P('bass', 'bass', 0.48, { pat: ['r...r...r.5...', 'r...r...o.5.r.'], lo: 36, rev: 0.05 }),
    P('pad', 'strings', 0.34, { n: 3, lo: 52, hi: 69, rev: 0.5 }), P('pad', 'choir', 0.3, { n: 3, lo: 55, hi: 71, rev: 0.6, only: ['C', 'B'], on: [0.3, 0.6] }),
    P('arp', 'spic', 0.42, { pat: ['0.0.1.0.2.1.0.', '0.0.2.0.1.0.2.'], lo: 52, pan: -0.15, rev: 0.25, on: [0.62, 0.85] }),
    P('mel', 'lead', 0.96, { rev: 0.4, pan: 0.05, on: [0.25, 0.4] }), P('dbl', 'dbl', 0.46, { rev: 0.4, oct: -12, on: [0.6, 0.8] }),
    P('hit', 'dum', 0.75, { pat: ['x...x...x.o.o.', 'x...x...x..o.x'], rev: 0.12, on: [0.28, 0.5] }), P('hit', 'tek', 0.68, { pat: ['..o..ox..o..xo', '..o.o.x..oxo.o'], pan: 0.3, rev: 0.15, on: [0.35, 0.6] }),
    P('hit', 'taiko', 0.41, { pat: ['X.......x.....', 'X.......x..x..'], rev: 0.22, on: [0.6, 0.78] }), P('hit', 'shaker', 0.68, { pat: ['x.o.x.o.x.o.o.'], pan: -0.4, on: [0.4, 0.6] }), P('hit', 'tamb', 0.54, { pat: ['....x.....x...'], pan: 0.45, rev: 0.2, on: [0.62, 0.8] }),
  ],
};
const BRASS = { // a forge with a heartbeat. Hijaz on D: flat second, raised third
  bar: 16, step: 0.128, key: 'D',
  sec: {
    I: { ch: 'D D Eb D' },
    A: { ch: 'D Eb D Cm D Eb Gm D', mel: 'A4.4 D5.4 F#5.6 Eb5.2 | G5.6 F#5.2 Eb5.8 | D5.3 Eb5.1 F#5.4 A5.6 G5.2 | G5.4 Eb5.4 C5.8 | A4.4 D5.4 F#5.4 A5.4 | Bb5.6 A5.2 G5.4 Eb5.4 | D5.4 G5.4 Bb5.4 A5.2 G5.2 | F#5.3 Eb5.1 D5.10 -.2' },
    B: { ch: 'Gm Gm D D Cm Eb D D', mel: 'D5.8 Bb5.6 A5.2 | G5.6 A5.2 Bb5.8 | A5.6 G5.2 F#5.4 D5.4 | Eb5.4 F#5.4 D5.8 | C5.4 Eb5.4 G5.6 Eb5.2 | Bb5.8 G5.8 | A5.4 Bb5.2 A5.2 G5.4 F#5.4 | Eb5.4 F#5.2 Eb5.2 D5.8' },
  },
  form: [{ s: 'I' }, { s: 'A', lead: 'santur' }, { s: 'B', lead: 'viol' }, { s: 'I' }, { s: 'A', lead: 'viol', dbl: 'santur' }, { s: 'B', lead: 'santur', dbl: 'horn' }],
  parts: [
    P('riff', 'santur', 0.42, { mel: 'D4.2 -.4 Eb4.2 D4.8 | -.4 A4.2 G4.2 F#4.8 | Eb4.2 -.4 G4.2 F#4.8 | D4.16', pan: 0.3, rev: 0.4, only: ['I'] }),
    P('riff', 'bass', 0.51, { mel: 'D2.3 D2.3 Eb2.2 D2.4 F#2.2 Eb2.2 | D2.3 D2.3 A2.2 G2.2 F#2.2 Eb2.4', only: ['I'], on: [0.28, 0.5], rev: 0.06 }),
    P('bass', 'bass', 0.50, { pat: ['r..r..r.r...5.o.', 'r..r..r.r.5.r...'], lo: 36, not: ['I'], on: [0.28, 0.5], rev: 0.06 }), P('bass', 'bass', 0.60, { pat: ['r...............'], lo: 36, off: [0.3, 0.5], rev: 0.25 }),
    P('arp', 'santur', 0.47, { pat: ['0.21.32.0.21.321', '0.12.32.0.12.421'], lo: 57, pan: -0.35, rev: 0.2, on: [0.4, 0.65], not: ['I'] }),
    P('arp', 'spic', 0.5, { pat: ['0.000.100.001.10', '0.000.100.102.10'], lo: 50, pan: 0.15, rev: 0.2, on: [0.55, 0.75] }),
    P('pad', 'strings', 0.46, { n: 3, lo: 48, hi: 66, rev: 0.5 }), P('pad', 'horn', 0.3, { n: 2, lo: 45, hi: 58, rev: 0.4, only: ['B'], on: [0.55, 0.8] }),
    P('mel', 'lead', 0.96, { rev: 0.35, on: [0.25, 0.4] }), P('dbl', 'dbl', 0.43, { rev: 0.4, oct: -12, on: [0.6, 0.8] }),
    P('hit', 'kick', 0.45, { pat: ['x.....x.x.......', 'x.....x.x..x....'], on: [0.4, 0.6] }), P('hit', 'taiko', 0.40, { pat: ['X.......x.......', 'X.......x.....x.'], rev: 0.25, on: [0.28, 0.5] }),
    P('hit', 'anvil', 0.57, { pat: ['....x.......x...', '....x.......x.o.'], pan: 0.28, rev: 0.35, on: [0.45, 0.65] }), P('hit', 'clank', 0.54, { pat: ['..o..o.o..o..o.o'], pan: -0.4, rev: 0.2, on: [0.5, 0.7] }), P('hit', 'hat', 0.74, { pat: ['x.o.x.o.x.o.x.oo'], pan: 0.4, on: [0.62, 0.8] }), P('hit', 'clank', 0.41, { pat: ['............x...'], every: 2, pan: -0.5, rev: 0.6, off: [0.4, 0.55] }),
  ],
};
const ABYSS = { // ten slow eighths, 3 + 3 + 2 + 2, like something breathing under the floor
  bar: 20, step: 0.112, key: 'C',
  sec: {
    I: { ch: 'Cm Ab Cm G' },
    A: { ch: 'Cm Ab Fm G Cm Eb Db G', mel: 'G4.6 C5.6 Eb5.8 | D5.4 C5.2 Ab4.6 C5.8 | F5.6 Ab5.6 G5.4 F5.4 | G5.6 D5.6 B4.8 | Eb5.6 G5.6 C6.8 | Bb5.6 G5.6 Eb5.8 | F5.6 Ab5.6 G5.4 F5.4 | G5.6 D5.6 B4.8' },
    B: { ch: 'Fm Cm Ab Eb Fm Db G G', mel: 'C5.12 F5.8 | Eb5.12 D5.4 C5.4 | C5.6 Eb5.6 Ab5.8 | G5.12 F5.4 Eb5.4 | Ab5.6 G5.6 F5.8 | F5.6 Eb5.6 Db5.8 | D5.6 G5.6 B5.8 | B5.4 Ab5.4 G5.4 F5.4 D5.4' },
  },
  form: [{ s: 'I' }, { s: 'A', lead: 'flute' }, { s: 'B', lead: 'viol' }, { s: 'I' }, { s: 'A', lead: 'viol', dbl: 'flute' }, { s: 'B', lead: 'flute', dbl: 'horn' }],
  parts: [
    P('arp', 'glass', 0.5, { pat: ['0.....2.....3...4...', '4.....3.....2...1...'], lo: 72, pan: 0.35, rev: 0.6, ring: 1 }),
    P('arp', 'harp', 0.52, { pat: ['0.1.2.3.2.1.0.2.3.2.', '0.1.2.4.2.1.0.3.4.3.'], lo: 48, pan: -0.3, rev: 0.4, ring: 1 }), P('arp', 'harp', 0.34, { pat: ['.4.3.4.5.4.3.4.5.4.3'], lo: 60, pan: 0.4, rev: 0.4, on: [0.55, 0.8] }),
    P('bass', 'bass', 0.45, { pat: ['r.....r.....5...o...', 'r.....r.....5...r.5.'], lo: 36, rev: 0.1 }), P('pad', 'choir', 0.42, { n: 3, lo: 53, hi: 70, rev: 0.6 }), P('pad', 'strings', 0.3, { n: 3, lo: 48, hi: 65, rev: 0.5, on: [0.2, 0.4] }),
    P('arp', 'spic', 0.46, { pat: ['0.0.0.1.0.0.2.1.0.1.', '0.0.0.2.0.0.1.0.2.1.'], lo: 48, pan: 0.12, rev: 0.25, on: [0.5, 0.75] }),
    P('mel', 'lead', 0.96, { rev: 0.5, on: [0.25, 0.4] }), P('dbl', 'dbl', 0.43, { rev: 0.5, oct: -12, on: [0.6, 0.8] }),
    P('hit', 'taiko', 0.45, { pat: ['X.....x.....x...o...', 'X.....x.....x...x.o.'], rev: 0.3, on: [0.3, 0.55] }), P('hit', 'taikoH', 0.5, { pat: ['...o.....o....o...x.', '..o..o...o..o...x.xo'], pan: 0.25, rev: 0.25, on: [0.5, 0.72] }), P('hit', 'shaker', 0.61, { pat: ['x.oox.oox.oox.oox.oo'], pan: -0.35, on: [0.45, 0.65] }), P('hit', 'tamb', 0.47, { pat: ['......x.........x...'], pan: 0.4, rev: 0.3, on: [0.62, 0.8] }), P('hit', 'gong', 0.35, { pat: ['X...................'], every: 8, rev: 0.4 }),
  ],
};

// ---------------------------------------------------------------- bosses
const BWOOD = { // a hunt at full gallop
  bar: 12, step: 0.104, key: 'E',
  sec: {
    I: { ch: 'Em Em C B' },
    A: { ch: 'Em Em C C Am Am B B', mel: 'E4.6 G4.4 F#4.2 | E4.6 B3.6 | C4.6 E4.4 D4.2 | E4.12 | A4.6 C5.4 B4.2 | A4.6 E4.6 | F#4.4 G4.2 F#4.4 D#4.2 | B3.12' },
    B: { ch: 'Em G D Am C Em F B', mel: 'B5.6 G5.4 E5.2 | D5.6 G5.6 | F#5.4 G5.2 A5.6 | E5.12 | G5.6 E5.4 C5.2 | B4.6 E5.6 | F5.4 E5.2 F5.4 A5.2 | B5.6 A5.4 F#5.2' },
    C: { ch: 'Em C Am B Em C F B', mel: 'E5.12 | G5.12 | A5.8 G5.4 | F#5.12 | G5.12 | C5.8 E5.4 | F5.12 | D#5.6 F#5.6' },
  },
  form: [{ s: 'I' }, { s: 'A', lead: 'horn' }, { s: 'B', lead: 'viol', dbl: 'flute' }, { s: 'A', lead: 'horn', dbl: 'viol' }, { s: 'C', lead: 'choir' }, { s: 'B', lead: 'viol', dbl: 'horn' }],
  parts: [
    P('arp', 'spic', 0.62, { pat: ['0.00.10.00.2', '0.00.20.00.1'], lo: 52, rev: 0.2, pan: -0.12 }), P('arp', 'lute', 0.65, { pat: ['0.21.30.21.3', '0.12.30.12.4'], lo: 52, pan: 0.3, rev: 0.12, not: ['C'] }), P('bass', 'bass', 0.53, { pat: ['r..r.rr..5.o', 'r..r.rr..o.5'], lo: 36, rev: 0.05 }),
    P('pad', 'strings', 0.4, { n: 3, lo: 52, hi: 70, rev: 0.45 }), P('pad', 'choir', 0.42, { n: 3, lo: 55, hi: 72, rev: 0.55, not: ['A'] }), P('pad', 'horn', 0.3, { n: 2, lo: 45, hi: 57, rev: 0.4, only: ['C', 'B'] }),
    P('mel', 'lead', 1.33, { rev: 0.35 }), P('dbl', 'dbl', 0.61, { rev: 0.4, oct: 12, low: -12 }),
    P('hit', 'taiko', 0.56, { pat: ['X....xx..x.x', 'X..x..x..x.x'], rev: 0.22 }), P('hit', 'taikoH', 0.6, { on: [0.7, 1], pat: ['..oo.x..oo.x', '.oo.ox.oo.xx'], pan: 0.25, rev: 0.2 }), P('hit', 'snare', 0.54, { on: [0.7, 1], pat: ['...x.....x.o'], pan: -0.1, rev: 0.2 }), P('hit', 'shaker', 0.68, { on: [0.7, 1], pat: ['x.ox.ox.ox.o'], pan: -0.35 }), P('hit', 'crash', 0.55, { pat: ['X...........'], every: 8, rev: 0.3 }), P('hit', 'swellC', 0.4, { pat: ['X...........'], every: 8, at: 6, rev: 0.3 }),
  ],
};
const BBRASS = { // the furnace marches
  bar: 16, step: 0.107, key: 'D',
  sec: {
    I: { ch: 'D D Eb D' },
    A: { ch: 'D D Eb D Gm Gm Eb D', mel: 'D4.3 D4.1 F#4.4 Eb4.4 D4.4 | A4.6 G4.2 F#4.8 | Bb4.4 G4.4 Eb4.8 | F#4.4 Eb4.2 D4.10 | D4.3 D4.1 G4.4 Bb4.4 A4.4 | G4.6 A4.2 Bb4.8 | G4.4 Bb4.4 Eb5.4 D5.4 | C5.4 Bb4.2 A4.10' },
    B: { ch: 'Gm D Eb D Cm Gm Eb D', mel: 'Bb5.8 A5.4 G5.4 | A5.12 F#5.4 | G5.8 F#5.4 Eb5.4 | D5.16 | Eb5.4 G5.4 C6.8 | Bb5.8 D5.8 | Eb5.4 G5.4 Bb5.4 A5.4 | F#5.4 Eb5.4 D5.8' },
    C: { ch: 'D Eb D Cm', mel: 'F#5.16 | G5.12 Eb5.4 | F#5.8 A5.8 | G5.8 Eb5.8' },
  },
  form: [{ s: 'I' }, { s: 'A', lead: 'horn' }, { s: 'B', lead: 'viol', dbl: 'santur' }, { s: 'A', lead: 'horn', dbl: 'santur' }, { s: 'C', lead: 'choir' }, { s: 'B', lead: 'viol', dbl: 'horn' }],
  parts: [
    P('arp', 'spic', 0.62, { pat: ['0.000.010.000.10', '0.000.010.020.10'], lo: 50, rev: 0.18, pan: -0.1 }), P('arp', 'santur', 0.52, { pat: ['3.21.3.23.21.3.2', '3.42.3.43.21.3.2'], lo: 57, pan: 0.35, rev: 0.2, not: ['A'] }), P('bass', 'bass', 0.55, { pat: ['r.rr..r.r.rr..5.', 'r.rr..r.r.5.o.5.'], lo: 36, rev: 0.05 }),
    P('pad', 'strings', 0.4, { n: 3, lo: 50, hi: 68, rev: 0.45 }), P('pad', 'choir', 0.42, { n: 3, lo: 53, hi: 70, rev: 0.55, not: ['A'] }), P('pad', 'horn', 0.34, { n: 2, lo: 45, hi: 57, rev: 0.4, only: ['C', 'B'] }),
    P('mel', 'lead', 1.33, { rev: 0.35 }), P('dbl', 'dbl', 0.57, { rev: 0.35, oct: 12, low: -12 }),
    P('hit', 'kick', 0.50, { pat: ['x.....x...x.....', 'x.....x...x..x..'] }), P('hit', 'taiko', 0.51, { pat: ['X.......X.....x.', 'X..x....X...x.x.'], rev: 0.22 }), P('hit', 'snare', 0.68, { on: [0.7, 1], pat: ['....x..o....x...', '....x..o....x.xx'], rev: 0.2 }), P('hit', 'anvil', 0.62, { pat: ['..x...x...x...x.', '..x...x...x..xx.'], pan: 0.3, rev: 0.3 }), P('hit', 'clank', 0.57, { on: [0.7, 1], pat: ['o.oxo.oxo.oxo.ox'], pan: -0.4, rev: 0.15 }), P('hit', 'crash', 0.55, { pat: ['X...............'], every: 8, rev: 0.3 }), P('hit', 'swellC', 0.4, { pat: ['....X...........'], every: 8, at: 6, rev: 0.3 }),
  ],
};
const BABYSS = { // the Lampwright theme itself, turned dark and given to the brass
  bar: 16, step: 0.103, key: 'C',
  sec: {
    I: { ch: 'Cm Cm Ab G' },
    A: { ch: 'Cm Bb Ab Eb Fm Cm G Cm', mel: 'G4.4 C5.4 Eb5.6 D5.2 | D5.3 C5.1 Bb4.4 F4.8 | C5.4 Eb5.4 G5.6 F5.2 | Eb5.3 D5.1 Eb5.4 Bb4.8 | Ab4.4 C5.4 F5.6 Eb5.2 | Eb5.3 D5.1 C5.4 G4.8 | D5.4 Eb5.4 D5.4 B4.4 | C5.16' },
    B: { ch: 'Ab Eb Fm G Ab Db G G', mel: 'C6.12 Bb5.4 | G5.12 Bb5.4 | Ab5.8 G5.4 F5.4 | G5.16 | Ab5.4 G5.4 Ab5.4 C6.4 | Ab5.12 F5.4 | G5.8 F5.4 D5.4 | B4.8 D5.8' },
    C: { ch: 'Cm Ab Fm G', mel: 'Eb5.16 | C5.8 Eb5.8 | F5.12 Eb5.4 | D5.16' },
  },
  form: [{ s: 'I' }, { s: 'A', lead: 'horn' }, { s: 'B', lead: 'viol', dbl: 'flute' }, { s: 'C', lead: 'choir' }, { s: 'A', lead: 'horn', dbl: 'viol' }, { s: 'B', lead: 'choir', dbl: 'viol' }],
  parts: [
    P('arp', 'spic', 0.62, { pat: ['0.00.00.0.00.010', '0.00.00.0.01.020'], lo: 48, rev: 0.2, pan: -0.1 }), P('arp', 'harp', 0.42, { pat: ['0123432101234321', '0124542101245421'], lo: 48, pan: 0.3, rev: 0.3 }), P('bass', 'bass', 0.53, { pat: ['r..r..r.r..r..5.', 'r..r..r.o..5..r.'], lo: 36, rev: 0.06 }),
    P('pad', 'strings', 0.42, { n: 3, lo: 48, hi: 67, rev: 0.5 }), P('pad', 'choir', 0.5, { n: 4, lo: 51, hi: 72, rev: 0.6 }), P('pad', 'horn', 0.32, { n: 2, lo: 43, hi: 56, rev: 0.4, only: ['C', 'B'] }), P('riff', 'toll', 0.45, { mel: 'C4.16 | -.16', rev: 0.4, chordRoot: 1, only: ['I', 'C'] }),
    P('mel', 'lead', 1.36, { rev: 0.4 }), P('dbl', 'dbl', 0.61, { rev: 0.4, oct: 12, low: -12 }),
    P('hit', 'taiko', 0.58, { pat: ['X..x..x.X..x..x.', 'X..x..x.X..x.xx.'], rev: 0.25 }), P('hit', 'taikoH', 0.55, { on: [0.7, 1], pat: ['.o..o..o.o..o.xx', '.oo.oo.o.oo.oxxx'], pan: 0.25, rev: 0.2 }), P('hit', 'snare', 0.57, { on: [0.7, 1], pat: ['....x.......x.o.'], rev: 0.25 }), P('hit', 'hat', 0.68, { on: [0.7, 1], pat: ['x.oox.oox.oox.oo'], pan: -0.35 }), P('hit', 'crash', 0.55, { pat: ['X...............'], every: 8, rev: 0.3 }), P('hit', 'gong', 0.4, { pat: ['X...............'], every: 16, rev: 0.4 }), P('hit', 'swellC', 0.4, { pat: ['....X...........'], every: 8, at: 6, rev: 0.3 }),
  ],
};

/** nine bosses, three pieces: each boss gets its own key, pace, lead and extra colour, so no two fights sound alike */
const own = (base, tr, pace, form, extra = []) => ({ ...base, tr, step: base.step / pace, form: base.form.map((f, i) => ({ ...f, ...(form[f.s] || {}) })), parts: [...base.parts, ...extra] });
export const SONGS = {
  hub: HUB, dawn: DAWN, fall: FALL, wood: WOOD, brass: BRASS, abyss: ABYSS,
  hesk: own(BWOOD, 0, 1.06, {}), vesper: own(BWOOD, 1, 0.92, { A: { lead: 'choir', dbl: 'horn' }, B: { lead: 'viol', dbl: 'choir' } }, [P('riff', 'toll', 0.5, { mel: 'E4.12 | -.12', rev: 0.5, chordRoot: 1 })]), groth: own(BWOOD, -3, 0.86, { B: { lead: 'horn', dbl: 'viol' } }, [P('hit', 'gong', 0.45, { pat: ['X...........'], every: 8, rev: 0.4 }), P('hit', 'kick', 0.43, { pat: ['x.....x.....'] })]),
  ossuar: own(BBRASS, -2, 0.9, { A: { lead: 'horn', dbl: 'choir' } }, [P('riff', 'toll', 0.4, { mel: 'D4.16 | -.16', rev: 0.5, chordRoot: 1 })]), vharok: own(BBRASS, 0, 1, {}), twins: own(BBRASS, 2, 1.1, { A: { lead: 'santur', dbl: 'viol' }, B: { lead: 'flute', dbl: 'santur' } }, [P('hit', 'stick', 0.55, { pat: ['x...o...x...o...'], pan: -0.3, rev: 0.25 })]),
  ormgrath: own(BABYSS, -2, 0.94, { B: { lead: 'horn', dbl: 'viol' } }), ygrith: own(BABYSS, 2, 1, { A: { lead: 'choir', dbl: 'horn' }, C: { lead: 'viol' } }, [P('arp', 'glass', 0.4, { pat: ['3...4...5...4...'], lo: 67, rev: 0.6, ring: 1, pan: -0.3 })]), orrhal: own(BABYSS, 0, 1.06, {}),
};
export const isBoss = (n) => n in SONGS && !['hub', 'dawn', 'fall', 'wood', 'brass', 'abyss'].includes(n);

// ---------------------------------------------------------------- compile to plain events
const above = (pc, lo) => { let m = Math.floor(lo / 12) * 12 + pc; while (m < lo) m += 12; return m; };
function ladder(c, lo, n) { const o = []; for (let m = lo; o.length < n && m < lo + 60; m++) if (c.pcs.includes(m % 12)) o.push(m); return o; }
/** pick the voicing that moves least from the last one */
function voice(c, prev, n, lo, hi) { let best = null, bs = 1e9; const cand = []; for (let m = lo; m <= hi; m++) if (c.pcs.includes(m % 12)) cand.push(m); const go = (i, set) => { if (set.length === n) { const have = new Set(set.map((m) => m % 12)); let s = (Math.min(n, 3) - Math.min(3, have.size)) * 9; if (!have.has(c.pcs[1])) s += 6; if (prev) for (let k = 0; k < n; k++) s += Math.abs(set[k] - prev[k]); else s += Math.abs((set[0] + set[n - 1]) / 2 - (lo + hi) / 2); for (let k = 1; k < n; k++) if (set[k] - set[k - 1] < 3) s += 3; if (s < bs) { bs = s; best = set; } return; } for (let j = i; j < cand.length; j++) if (!set.length || cand[j] - set[set.length - 1] <= 12) go(j + 1, [...set, cand[j]]); }; go(0, []); return best || cand.slice(0, n); }
const cache = {};
/** -> { bar, step, parts, bars: [[{p, at, m | hit, len, v}]] } */
export function compile(name) {
  if (cache[name]) return cache[name]; const S = SONGS[name], tr = S.tr || 0, parts = [], bars = [], prev = new Map(); let B = 0;
  const slot = (p, inst) => { let i = parts.findIndex((q) => q.src === p && q.inst === inst); if (i < 0) i = parts.push({ src: p, inst, v: p.v, pan: p.pan || 0, rev: p.rev || 0, on: p.on, off: p.off, ring: p.ring, hit: p.kind === 'hit' }) - 1; return i; };
  for (const F of S.form) {
    const X = S.sec[F.s], ch = X.ch.split(' ').map(chord), mel = X.mel && line(X.mel, S.bar), cm = X.cm && line(X.cm, S.bar);
    ch.forEach((c, b) => {
      const ev = []; bars.push(ev);
      for (const p of S.parts) {
        if ((p.only && !p.only.includes(F.s)) || (p.not && p.not.includes(F.s))) continue; if (p.every && b % p.every !== (p.at || 0) % p.every) continue;
        const pat = p.pat && p.pat[b % p.pat.length].padEnd(S.bar, '.'), put = (i, at, m, len, v = 1) => ev.push({ p: i, at, m: m + tr, len, v });
        if (p.kind === 'hit') { const i = slot(p, p.inst); for (let k = 0; k < S.bar; k++) { const x = pat[k]; if (x !== '.') ev.push({ p: i, at: k, len: 1, v: x === 'X' ? 1.15 : x === 'x' ? 0.85 : 0.42 }); } if (b === ch.length - 1 && (p.inst === 'taikoH' || p.inst === 'tek')) for (let k = S.bar - 5; k < S.bar; k++) ev.push({ p: i, at: k, len: 1, v: 0.45 + (k - S.bar + 5) * 0.14 }); }
        else if (p.kind === 'arp') { const i = slot(p, p.inst), L = ladder(c, p.lo, 9); for (let k = 0; k < S.bar; k++) if (pat[k] !== '.') { let e = k + 1; while (e < S.bar && pat[e] === '.') e++; put(i, k, L[+pat[k]], p.ring ? S.bar : e - k, k === 0 ? 1.1 : k % 4 === 0 ? 0.95 : 0.78); } }
        else if (p.kind === 'bass') { const i = slot(p, p.inst), r = above(c.root, p.lo); for (let k = 0; k < S.bar; k++) { const x = pat[k]; if (x === '.') continue; let e = k + 1; while (e < S.bar && pat[e] === '.') e++; put(i, k, x === '5' ? r + 7 : x === 'o' ? r + 12 : r, e - k, k === 0 ? 1.08 : 0.86); } }
        else if (p.kind === 'pad') { const i = slot(p, p.inst), v = voice(c, prev.get(p), p.n, p.lo, p.hi); prev.set(p, v); for (const m of v) put(i, 0, m, S.bar * 1.04, 1); }
        else if (p.kind === 'riff') { const L = line(p.mel, S.bar), n = Math.max(1, p.mel.split('|').length), q = b % n; for (const e of L) if (Math.floor(e.at / S.bar) === q) put(slot(p, p.inst), e.at % S.bar, p.chordRoot ? above(c.root, 57) : e.m, e.len, e.at % S.bar ? 0.85 : 1.05); }
        else { const src = p.kind === 'cm' ? cm : mel, who = p.kind === 'mel' ? F.lead : p.kind === 'cm' ? F.cm : F.dbl; if (!src || !who) continue; const i = slot(p, who); for (const e of src) if (Math.floor(e.at / S.bar) === b) { let m = e.m; if (p.kind === 'dbl') m += who === 'horn' || who === 'choir' ? p.low ?? p.oct : m + p.oct > 88 ? 0 : p.oct; if (who === 'horn') while (m > 74) m -= 12; if (who === 'flute') while (m < 64) m += 12; if (who === 'choir') while (m > 79) m -= 12; put(i, e.at % S.bar, m, e.len, e.at % S.bar === 0 ? 1.05 : 0.92); if (who === 'santur') for (let k = 2; k < e.len - 1; k += 2) put(i, (e.at % S.bar) + k, m, 2, 0.42 + 0.2 * (k / e.len)); } }
      }
      ev.sort((x, y) => x.at - y.at); B++;
    });
  }
  return (cache[name] = { name, bar: S.bar, step: S.step, once: S.once, parts, bars });
}
/** every sample a song needs: ['lute/52', '#taiko', ...] */
export function needs(name) { const s = compile(name), o = new Set(); for (const b of s.bars) for (const e of b) { const p = s.parts[e.p]; o.add(p.hit ? '#' + p.inst : p.inst + '/' + grid(p.inst, e.m)); } const late = (k) => (/^(strings|choir|horn)/.test(k) ? 1 : 0); return [...o].sort((a, b) => late(a) - late(b)); }
/** the slow-to-render instruments may join a song that is already playing */
export const core = (name) => needs(name).filter((k) => !/^(strings|choir|horn)/.test(k));
export const KEYS = { D: 0, E: 2, C: -2 };
