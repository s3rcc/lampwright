// How a run ended: what is in the window, and how its lines are told one after another. The window itself is pages/end.js.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { on } from '../../core/events.js';
import { store } from '../../core/save.js';
import { pick } from '../../core/utils.js';
import { account } from '../../game/tally.js';
import { num, someone, tr } from '../../lang/index.js';
import { $ } from '../parts.js';
import { ALL, LINES, endView, slayer, stair, wayDown } from '../pages/end.js';
import { tower } from './home.js';

/** what became of the fallen, by the scene that shows it (game/scenes/defeats.js) */
const FATE = {
  relit: tr('ui.summary.someoneRelightsTheLamp'),
  undertow: tr('ui.summary.theTideCarriesYou'),
  starfall: tr('ui.summary.theStarsSawThey'),
};
const TOGETHER = ['assists', 'downs'];
const COUNT = 420; // ms a number takes to run up

/** the notes of the lines, in half tones from the string: up to a dawn, down into the dark */
const UP = [-12, -10, -7, -5, 0, 2, 5, 7, 12];
const DOWN = [12, 7, 5, 2, 0, -5, -7, -10, -12];
const note = (l, i) => 2 ** (l[Math.min(i, l.length - 1)] / 12);

/** everything both ways to play have in common */
const common = (st, me) => ({
  won: !!st.won,
  diff: st.diff || 'med',
  time: me.time,
  lvl: me.lvl,
  rooms: st.rooms,
  floors: st.down,
  ash: st.ash,
  shards: st.shards,
});

/**
 * Lines come in one after another, each with a note, and its number runs up. The page's own animation is the clock
 * (--t in pages/end.js), so what is heard is always what is seen. A press on anything but a button shows all of it
 */
function tell(m, run, finish) {
  let i = 0;
  const l = [...m.e.querySelectorAll('.rv')];
  m.e.addEventListener('animationstart', (e) => {
    const row = e.target;
    if (e.animationName !== 'told' || !row.matches('.rv')) return;
    if (row.matches('.gain')) audio.play(run.won ? 'clear' : 'snuff', { v: run.won ? 0.42 : 1 });
    else audio.play(run.won ? 'tally' : 'toll', { p: note(run.won ? UP : DOWN, i++), v: 0.9 });
    const b = $('b', row);
    if (row.dataset.k && b) runUp(b, row.dataset.k);
  });
  m.e.addEventListener('animationend', (e) => {
    if (e.animationName === 'told' && e.target === l.at(-1)) finish();
  });
}

function runUp(b, k) {
  const { says } = LINES[k];
  const end = b.textContent;
  const to = Number(says ? NaN : end.replace(/\D/g, ''));
  if (!Number.isFinite(to) || to < 3) return;
  const t0 = performance.now();
  const step = (t) => {
    if (b.closest('.done') || !b.isConnected) return;
    const x = Math.min(1, (t - t0) / COUNT);
    b.textContent = x < 1 ? num(Math.round(to * (1 - (1 - x) ** 3))) : end;
    if (x < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export const SUMMARY = {
  /** the end of a descent. st: the run's numbers, then: what happens when it has been read */
  summary(st, then) {
    const me = account(st);
    const fell = st.by
      ? tr('ui.summary.youFellTo', { realm: st.realm, room: st.room, by: someone(st.by) })
      : tr('ui.summary.youFellInChamber', { realm: st.realm, room: st.room });
    const depth = G.run?.depth || st.rooms;
    this.end(me, then, {
      ...common(st, me),
      title: st.won ? tr('ui.summary.dawn') : tr('ui.summary.theLanternGoesOut'),
      text: st.won ? tr('ui.summary.youCarryTheSun') : `${fell} ${FATE[G.cine?.id] || pick(Object.values(FATE))}`,
      by: st.won ? '' : slayer(st.by),
      way: st.won ? null : (at) => wayDown(depth, at),
      lead: ['kills', 'dealt', 'time'],
      rest: ['taken', 'streak', 'flawless', 'rooms', 'lvl', 'gold'],
      names: st.best ? { time: tr('ui.summary.newBestTime') } : null,
      go: st.won ? tr('ui.summary.goHome') : tr('ui.summary.wakeInTheLamphouse'),
    });
    store();
    return G.save;
  },

  /** the end of a climb up the Spire */
  climbEnd(st, then) {
    const me = account(st);
    const of = Number.isFinite(st.of) ? st.of : Math.max(9, st.floor);
    const won = !!st.won;
    const fell = st.by
      ? tr('home.climbEnd.youFellTo', { floor: st.floor, by: st.by })
      : tr('home.climbEnd.youFellOnFloor', { floor: st.floor });
    const after = [
      tr('home.climbEnd.theSpireSetsYou'),
      tr('home.climbEnd.somethingUpstairsIsLaughing'),
      tr('home.climbEnd.cressetHasKeptThe'),
    ];
    const roof = st.of === 9;
    this.end(me, then, {
      ...common(st, me),
      title: !won
        ? tr('home.climbEnd.theStairGoesDark')
        : roof
          ? tr('home.climbEnd.theRoof')
          : tr('home.climbEnd.youCameBackOut'),
      text: !won
        ? `${fell} ${pick(after)}`
        : roof
          ? tr('home.climbEnd.thereIsAHole')
          : tr('home.climbEnd.threeFloorsAndThe'),
      by: won ? '' : slayer(st.by),
      left: won ? '' : tower(of, st.down, st.floor),
      way: (at) => stair(st.order, st.down, at),
      lead: ['floors', 'dealt', 'time'],
      rest: ['kills', 'taken', 'streak', 'flawless', 'lvl'],
      names: {
        flawless: tr('home.climbEnd.floorsUnhurt'),
        ...(st.best ? { time: tr('ui.summary.newBestTime') } : null),
      },
      go: won ? tr('home.climbEnd.walkDown') : tr('home.climbEnd.wakeOnTheDoorstep'),
    });
  },

  /** the end of a night at the lamp */
  vigilEnd(st, then) {
    const me = account(st);
    const won = !!st.won;
    const watch = tr(`vigil.watch.${st.watch}.name`);
    const fell = st.by ? tr('vigil.end.fellTo', { by: someone(st.by), watch }) : tr('vigil.end.fell', { watch });
    const after = [tr('vigil.end.after.0'), tr('vigil.end.after.1'), tr('vigil.end.after.2')];
    this.end(me, then, {
      ...common(st, me),
      watches: st.kept,
      title: won ? tr('vigil.end.dawn') : tr('vigil.end.dark'),
      text: won ? tr('vigil.end.won') : `${fell} ${pick(after)}`,
      by: won ? '' : slayer(st.by),
      lead: ['watches', 'dealt', 'time'],
      rest: ['kills', 'taken', 'streak', 'flawless', 'lvl', 'gold'],
      names: {
        flawless: tr('vigil.end.unhurt'),
        ...(st.best ? { time: tr('ui.summary.newBestTime') } : null),
      },
      go: won ? tr('vigil.end.home') : tr('ui.summary.wakeInTheLamphouse'),
    });
  },

  /** the end of a voyage with the Last Ferry */
  voyageEnd(st, then) {
    const me = account(st);
    const won = !!st.won;
    const stage = tr(`voyage.stage.${st.leg}.name`);
    const how = st.sunk
      ? tr('voyage.end.sunk', { stage })
      : st.by
        ? tr('voyage.end.fellTo', { by: someone(st.by), stage })
        : tr('voyage.end.fell', { stage });
    const after = [tr('voyage.end.after.0'), tr('voyage.end.after.1'), tr('voyage.end.after.2')];
    this.end(me, then, {
      ...common(st, me),
      legs: Math.min(st.kept, 3),
      title: won ? tr('voyage.end.won') : tr('voyage.end.lost'),
      text: won ? tr('voyage.end.wonText') : `${how} ${pick(after)}`,
      by: won || st.sunk ? '' : slayer(st.by),
      lead: ['legs', 'dealt', 'time'],
      rest: ['kills', 'taken', 'streak', 'flawless', 'lvl', 'gold'],
      names: {
        flawless: tr('voyage.end.unhurt'),
        ...(st.best ? { time: tr('ui.summary.newBestTime') } : null),
      },
      go: won ? tr('voyage.end.home') : tr('ui.summary.wakeInTheLamphouse'),
    });
  },

  /** me: account() of this hero. then: called once, when the window has been closed */
  end(me, then, run) {
    const mine = { ...me, id: 'me', name: tr('online.room.you') };
    const people = () => [mine, ...G.net.accounts()];
    if (people().length > 1) run.rest = [...run.rest, ...TOGETHER];
    const S = { who: mine.id, done: !!G.settings.reduced };
    const view = () => endView(run, people(), S);
    const draw = () => this.redraw(view(), { on: m });
    const finish = () => {
      if (S.done) return false;
      S.done = true;
      draw();
      if (!document.activeElement?.closest('.fellow')) $('[data-a=ok]', m.e)?.focus({ preventScroll: true });
      return true;
    };
    const look = (who) => {
      S.done = true;
      S.who = who;
      draw();
      const b = $('.told', m.e);
      b.scrollTop = 0;
      if (!G.settings.reduced) b.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 160 });
    };
    const signOff = on('accountTold', draw);
    const m = this.open(
      view(),
      {
        who: look,
        ok: () => {
          this.close(true);
          then();
        },
      },
      { close: false, cls: `endm ${run.won ? 'dawn' : 'dusk'}`, onClose: signOff },
    );
    m.turn = (d) => {
      const l = people();
      if (l.length < 2) return;
      const ids = [...l.map((a) => a.id), ALL];
      audio.play('ui', { v: 0.5 });
      look(ids[(ids.indexOf(S.who) + d + ids.length) % ids.length]);
    };
    const page = $('.end', m.e);
    page.focus({ preventScroll: true });
    if (S.done) {
      audio.play(run.won ? 'clear' : 'toll', { v: 0.42 });
      return;
    }
    tell(m, run, finish);
    m.e.addEventListener('click', (e) => {
      if (!e.target.closest('button')) finish();
    });
    page.addEventListener('keydown', (e) => {
      if (e.target === page && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        finish();
      }
    });
  },
};
