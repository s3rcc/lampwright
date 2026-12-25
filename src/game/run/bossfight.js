// A boss fight from the entrance to the last blow. What it is worth and where it leads is up to the mode.
import { G, later } from '../../core/state.js';
import { track } from '../quests.js';
import { store } from '../../core/save.js';
import { fx } from '../../render/fx.js';
import { audio, music } from '../../core/audio.js';
import { emit } from '../../core/events.js';
import { rgb, rand } from '../../core/utils.js';
import { ROOM_STATE } from '../../constants/rooms.js';
import { cure } from '../afflict.js';
import { RELIT, bossInfo, summonBoss } from '../bosses.js';
import { playIntro, skipIntro, tickIntro } from '../bosses/intro.js';
import { clearCombat } from '../combat/hazards.js';
import { v3 } from '../foes/attacks.js';
import { grade } from '../growth.js';
import { heat } from '../meta.js';
import { bossOf, modeOf } from '../modes.js';
import { isScene, tickScene } from '../scenes/play.js';
import { addShard } from '../purse.js';
import { isRisen, keepFromDying } from './relight.js';
import { tr } from '../../lang/index.js';

export const TAUNT = {
  hesk: tr('run.taunt.hesk'),
  vesper: tr('run.taunt.vesper'),
  groth: tr('run.taunt.groth'),
  ossuar: tr('run.taunt.ossuar'),
  vharok: tr('run.taunt.vharok'),
  cinder: tr('run.taunt.cinder'),
  ormgrath: tr('run.taunt.ormgrath'),
  ygrith: tr('run.taunt.ygrith'),
  orrhal: tr('run.taunt.orrhal'),
  ewald: tr('run.taunt.ewald'),
  morchel: tr('run.taunt.morchel'),
  harrow: tr('run.taunt.harrow'),
  halvard: tr('run.taunt.halvard'),
  brannock: tr('run.taunt.brannock'),
  quillon: tr('run.taunt.quillon'),
  ysmere: tr('run.taunt.ysmere'),
  holm: tr('run.taunt.holm'),
  vael: tr('run.taunt.vael'),
};

export const LAST = {
  hesk: tr('run.last.hesk'),
  vesper: tr('run.last.vesper'),
  groth: tr('run.last.groth'),
  ossuar: tr('run.last.ossuar'),
  vharok: tr('run.last.vharok'),
  twins: tr('run.last.twins'),
  ormgrath: tr('run.last.ormgrath'),
  ygrith: tr('run.last.ygrith'),
  orrhal: tr('run.last.orrhal'),
  ewald: tr('run.last.ewald'),
  morchel: tr('run.last.morchel'),
  harrow: tr('run.last.harrow'),
  halvard: tr('run.last.halvard'),
  brannock: tr('run.last.brannock'),
  quillon: tr('run.last.quillon'),
  ysmere: tr('run.last.ysmere'),
  holm: tr('run.last.holm'),
  vael: tr('run.last.vael'),
  harrowRelit: tr('run.last.harrowRelit'),
  halvardRelit: tr('run.last.halvardRelit'),
  orrhalRelit: tr('run.last.orrhalRelit'),
  vesperRelit: tr('run.last.vesperRelit'),
  vharokRelit: tr('run.last.vharokRelit'),
  vaelRelit: tr('run.last.vaelRelit'),
  morchelRelit: tr('run.last.morchelRelit'),
  quillonRelit: tr('run.last.quillonRelit'),
  holmRelit: tr('run.last.holmRelit'),
  grothRelit: tr('run.last.grothRelit'),
  brannockRelit: tr('run.last.brannockRelit'),
  ormgrathRelit: tr('run.last.ormgrathRelit'),
  ewaldRelit: tr('run.last.ewaldRelit'),
  ossuarRelit: tr('run.last.ossuarRelit'),
  ysmereRelit: tr('run.last.ysmereRelit'),
  heskRelit: tr('run.last.heskRelit'),
  twinsRelit: tr('run.last.twinsRelit'),
  ygrithRelit: tr('run.last.ygrithRelit'),
};

/** the music of this fight, and what follows if it is not over after the last blow */
export function bossMusic(id) {
  music.set(id);
  if (G.run.restless && RELIT[id]) music.soon(RELIT[id]);
}

export function bossIntro() {
  const r = G.run;
  const id = bossOf(r);
  const p = G.player;
  r.state = ROOM_STATE.FIGHT;
  r.t = 0;
  G.bosses = summonBoss(id);
  if (r.restless && RELIT[id]) keepFromDying(G.bosses);
  bossMusic(id);
  music.target = 1;
  p.yaw = p.aim = Math.PI * 1.25;
  modeOf(r).onBossMet(r);
  playIntro(id, G.bosses, bossInfo(id), v3.constructor, () => {
    later(1.1, () => G.ui.bark(bossInfo(id).name, TAUNT[id] || TAUNT.cinder));
  });
  if (G.net.on) skipIntro();
  G.save.met[id] = 1;
  store();
}

export function bossDown() {
  const r = G.run;
  const id = bossOf(r);
  const mode = modeOf(r);
  const realm = mode.realmOf(r);
  const b = G.bosses[0];
  r.state = ROOM_STATE.DOWN;
  r.cleared = true;
  clearCombat();
  for (const e of G.enemies) {
    if (!e.dead) {
      e.dead = true;
      e.deadT = 0;
    }
  }
  G.slow = 0.12;
  G.slowT = 1.5;
  fx.climax(b.x, b.z, 1);
  fx.shake(1);
  audio.play('nova');
  audio.play('death', { v: 0.6 });
  music.stop();
  G.darkT = 0;
  if (realm) {
    const rk = 'realm_' + realm;
    G.save.bossKills[rk] = (G.save.bossKills[rk] || 0) + 1;
  }
  G.save.bossKills[id] = (G.save.bossKills[id] || 0) + 1;
  for (let i = 0; i < 7; i++) {
    later(i * 0.22, () => {
      fx.boom(b.x + rand(-2, 2), b.z + rand(-2, 2), 2.6, rgb(b.def.soul), 0.8);
      audio.play('boom', { v: 0.5, p: rand(0.8, 1.3) });
    });
  }
  track('boss', { id, realm, heat: heat(G.save.vows) });
  mode.payForBoss(r);
  if (isRisen(b)) {
    G.save.bossKills[b.id] = (G.save.bossKills[b.id] || 0) + 1;
    addShard(1);
  }
  later(1.1, () => {
    G.ui.bossCard(tr('run.bossDown.vanquished'), LAST[isRisen(b) ? b.id : id]);
    G.bosses = null;
  });
  cure();
  emit('fightWon');
  grade();
  mode.afterBoss(r);
}

/** the moments in which the hero stands and watches */
export function tickCutscene(dt) {
  if (isScene()) {
    tickScene(dt);
  } else if (G.cine || G.rising) {
    tickIntro(dt);
  } else if (G.cutscene > 0) {
    G.cutscene = Math.max(0, G.cutscene - dt);
  }
}
