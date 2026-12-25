// A doom comes down on a hero, and goes again after so many won fights or with a votive heart. What each of them does
// is in dooms.js; the list of those that last is in the run, so it is saved with it.
import { G } from '../../core/state.js';
import { on } from '../../core/events.js';
import { audio } from '../../core/audio.js';
import { input } from '../../core/input.js';
import { rgb } from '../../core/utils.js';
import { fx } from '../../render/fx.js';
import { tr } from '../../lang/index.js';
import { DOOMS, laid, outlived } from './dooms.js';

const GONE = [0.75, 0.9, 1];

/** what it takes at once. It never takes the last of anybody's life, and it is no blow: no hull and no guard helps */
function take(p, { life = 0, gold = 0 }) {
  const c = [1, 0.3, 0.35];
  if (life) {
    const lost = Math.min(p.hp - 1, Math.round(p.hp * life));
    if (lost > 0) p.hp -= lost;
    fx.number(p.x, 2.4, p.z, 0, c, 1.1, String(Math.max(0, lost)));
  }
  if (gold) {
    const lost = Math.round(G.run.gold * gold);
    G.run.gold -= lost;
    fx.number(p.x, 2.4, p.z, 0, c, 1.1, String(lost));
  }
}

/** the doom has reached them */
export function strike(p, id) {
  const doom = DOOMS[id];
  const c = rgb(doom.c);
  take(p, doom);
  G.run.dooms = laid(G.run.dooms, id);
  p.recalc();
  p.flash = 1;
  p.rig.squash(0.8, 0.3);
  audio.play('hex', { v: 0.8, p: 0.7 });
  audio.play('hurt', { v: 0.5, p: 0.8 });
  fx.wave(p.x, p.z, 3, c, 0.45);
  fx.rune(p.x, p.z, 2, c, 1, 1, 4);
  fx.light(p.x, 1.4, p.z, c, 8, 0.5, 3);
  fx.burst({ n: 24, x: p.x, z: p.z, y: 1.2, c, sp: 5, up: 4, grav: 6, life: 0.7, size: 0.14 });
  fx.shake(0.35);
  input.rumble(160, 0.7, 0.4);
  G.ui.toast(doom.name, doom.fights ? `${doom.d}. ${tr('saint.fights', { n: doom.fights })}` : doom.d);
}

/** set(dooms): what is left of them. Says so if one has gone */
function change(p, dooms) {
  const had = G.run.dooms;
  if (!had.length) return;
  G.run.dooms = dooms;
  p.recalc();
  const gone = had.filter((d) => !dooms.some((q) => q.id === d.id));
  if (!gone.length) return;
  fx.wave(p.x, p.z, 2.6, GONE, 0.5);
  audio.play('heal', { v: 0.5, p: 1.2 });
  G.ui.toast(tr('saint.lifted'), gone.map((d) => DOOMS[d.id].name).join(', '));
}

/** all of them at once */
export const lift = (p) => change(p, []);

on('fightWon', () => change(G.player, outlived(G.run.dooms)));
