// The first screen, a run that is still waiting, and full screen.
import { G } from '../../core/state.js';
import { audio, music } from '../../core/audio.js';
import { resumeRun } from '../../game/run/leaving.js';
import { waiting } from '../../game/checkpoint.js';
import { playScene } from '../../game/scenes/play.js';
import { MOMENT } from '../../game/scenes/registry.js';
import { REALMS } from '../../world/realms.js';
import { pic, time, markup } from '../parts.js';
import { HEROES } from '../../game/heroes.js';
import { tr } from '../../lang/index.js';
import { screenWay, toggleScreen } from '../device.js';
import { REALM_ORDER, ROOM_TYPE } from '../../constants/rooms.js';

/** at the lamp, or at a stop after a watch. The next watch is counted as somebody comes in */
const whereVigil = ({ run, d }) =>
  d.type === ROOM_TYPE.VIGIL
    ? tr('vigil.where.watch', { watch: tr(`vigil.watch.${run.watch + 1}.name`) })
    : tr('vigil.where.stop', { watch: tr(`vigil.watch.${run.watch}.name`) });

/** on the road, or at a stop between two stretches. The next stretch is counted as somebody comes in, too */
const whereVoyage = ({ run, d }) =>
  [ROOM_TYPE.VOYAGE, ROOM_TYPE.STAR].includes(d.type)
    ? tr('voyage.where.stage', { stage: tr(`voyage.stage.${run.leg + 1}.name`) })
    : tr('voyage.where.stop', { stage: tr(`voyage.stage.${run.leg}.name`) });

/** where a run that was left is waiting, in words */
const WHERE = (q) => {
  const r = q.run;
  if (q.place === 'vigil') return whereVigil(q);
  if (q.place === 'voyage') return whereVoyage(q);
  const on = q.d?.type === 'realm';
  const k = r.realm + (on ? 1 : 0);
  return q.place === 'room'
    ? tr('ui.where.chamberOf24', { k: k * 8 + (on ? 1 : r.room + 1), name: REALMS[REALM_ORDER[k]].name })
    : q.place === 'gatehall'
      ? tr('ui.where.theNinefoldSpireAt')
      : q.place === 'landing'
        ? tr('ui.where.theNinefoldSpireAbove', { floor: r.floor })
        : tr('ui.where.theNinefoldSpireFloor', { floor: r.floor + 1 });
};

const ago = (t) => {
  const m = Math.round((Date.now() - t) / 6e4);
  return m < 2
    ? tr('ui.ago.justNow')
    : m < 60
      ? tr('ui.ago.minute', { n: m })
      : m < 1440
        ? tr('ui.ago.hour', { n: Math.round(m / 60) })
        : tr('ui.ago.day', { n: Math.round(m / 1440) });
};

/** somebody who has never been down is told what this is about */
function firstNight(then) {
  G.hub.title = false;
  playScene(MOMENT.PROLOGUE, then, { alone: true });
}

export const TITLE = {
  title() {
    const w = waiting();
    this.open(
      markup`
        ${this.chip?.() || ''}
        <div class="title">
          <h1 aria-label="Lampwright"><i></i><span>ampwright</span></h1>
          <p>${tr('ui.title.theSunIsAt')}</p>
          <nav>
            ${
              w
                ? markup`
                  <button class="btn big" data-a="back" autofocus>${tr('ui.title.continue')}</button>
                  <p class="wait">
                    ${pic('h_' + w.set.hero)}
                    <span><b>${HEROES[w.set.hero].name}.</b> ${WHERE(w)}<small>${tr('ui.title.saved', { ago: ago(w.at) })}</small></span>
                  </p>
                `
                : ''
            }
            <button class="btn ${w ? '' : 'big'}" data-a="go" ${w ? '' : 'autofocus'}>
              ${G.save.runs ? tr('ui.title.returnToTheLamphouse') : tr('ui.title.lightTheLantern')}
            </button>
            <button class="btn" data-a="net">${tr('ui.title.playOnline')}</button>
            <button class="btn" data-a="set">${tr('ui.title.settings')}</button>
            <button class="btn" data-a="how">${tr('ui.title.controls')}</button>
            ${
              matchMedia('(pointer: coarse)').matches && /off|icon/.test(screenWay())
                ? `<button class="btn" data-a="full">${tr('ui.screen.full')}</button>`
                : ''
            }
          </nav>
          ${
            G.save.runs
              ? markup`
                <small>
                  ${tr('ui.title.descents', { n: G.save.runs })}, ${tr('ui.title.dawns', { n: G.save.wins })}
                </small>
              `
              : `<small>${tr('ui.title.bestWithHeadphonesKeyboard')}</small>`
          }
        </div>
      `,
      {
        back: () => {
          audio.start();
          this.close();
          if (!resumeRun(true)) {
            G.mode = 'hub';
            this.hubEnter();
          }
        },

        go: () => {
          audio.start().then?.(() => music.set('hub'));
          this.close();
          G.mode = 'hub';
          if (G.save.runs) this.hubEnter();
          else firstNight(() => this.hubEnter());
        },

        net: () => this.online('room'),
        me: () => this.online('me'),
        set: () => this.settings(),
        how: () => this.controls(),
        full: () => this.fullScreen(),
      },
      { close: false, cls: 'titlem' },
    );
    this.atTitle();
  },

  /** a run is still waiting: walk back into it, or let it go */
  still(next) {
    const q = waiting();
    if (!q) return false;
    const h = HEROES[q.set.hero];
    const up = q.run.rush;
    this.open(
      markup`
        <div class="panel left">
          <header><h2>${up ? tr('ui.still.theStairRemembersYou') : tr('ui.still.somebodyIsStillDown')}</h2></header>
          <div class="held">
            ${pic('h_' + h.id)}
            <div>
              <h3>${h.name}, ${h.title}</h3>
              <p class="d">
                ${tr('ui.still.inWickLifeGlints', { WHERE: WHERE(q), time: time(q.stats.time), lvl: q.run.lvl, hp: Math.ceil(q.me.hp), gold: q.run.gold, ago: ago(q.at) })}
              </p>
            </div>
          </div>
          <p class="d">${up ? tr('ui.still.startingClimb') : tr('ui.still.startingDescent')}</p>
          <footer>
            <button class="btn sm" data-a="close">${tr('ui.still.notYet')}</button>
            <button class="btn sm warn" data-a="new">${tr('ui.still.startAnother')}</button>
            <button class="btn big" data-a="back" autofocus>${tr('ui.still.goBackIn')}</button>
          </footer>
        </div>
      `,
      {
        back: () => {
          this.close();
          resumeRun(true);
        },

        new: () => {
          this.close();
          next();
        },
      },
    );
    return true;
  },

  /** hides the browser's bars, or says how to where a page may not */
  fullScreen() {
    if (screenWay() !== 'icon') {
      toggleScreen();
      return;
    }
    this.open(
      markup`
        <div class="panel mid">
          <header><h2>${tr('ui.screen.full')}</h2></header>
          <div class="body scroll">
            <p>${tr('ui.screen.why')}</p>
            <ol class="ways">
              <li>${tr('ui.screen.share')}</li>
              <li>${tr('ui.screen.add')}</li>
              <li>${tr('ui.screen.open')}</li>
            </ol>
            <p>${tr('ui.screen.save')}</p>
          </div>
          <footer><button class="btn sm" data-a="close">${tr('ui.controls.close')}</button></footer>
        </div>
      `,
    );
  },
};
