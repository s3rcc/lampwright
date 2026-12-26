// How dark is the night? The difficulty of a descent, the way to the Vow Altar, and what you carry down.
import { G } from '../../core/state.js';
import { css } from '../../core/utils.js';
import { RELICS } from '../../game/meta.js';
import { DIFF } from '../../game/rules.js';
import { tr } from '../../lang/index.js';
import { folio } from '../frame.js';
import { img, markup, time } from '../parts.js';
import { vowsInShort } from './altar.js';
import { whoami } from './heroes.js';

/** how far somebody came in a night of the descent, in words */
const descents = (k) => {
  const s = G.save;
  if (s.clears?.[k]) return dawns(s.clears[k], s.times?.[k]);
  return s.reach?.[k] ? `${img('gate')}${tr('menus.nightView.chamberOf24', { reach: s.reach[k] })}` : '';
};

const dawns = (n, best) =>
  `${img('dawn')}${best ? tr('menus.nightView.dawnBest', { n, time: time(best) }) : tr('menus.nightView.dawn', { n })}`;

const DESCENT = {
  title: tr('menus.nightView.howDarkIsThe'),
  go: tr('menus.nightView.embark'),
  says: (k) => DIFF[k].sub,
  record: descents,
};

/** the same choice for a night at the lamp */
export const VIGIL = {
  title: tr('vigil.station.name'),
  sub: tr('vigil.start.d'),
  go: tr('vigil.start.go'),
  says: (k) => tr(`vigil.start.night.${k}`),

  record: (k) => {
    const v = G.save.vigil;
    if (v.clears[k]) return dawns(v.clears[k], v.times[k]);
    return v.best[k] ? `${img('lantern')}${tr('vigil.start.kept', { n: v.best[k] })}` : '';
  },
};

/** and for a voyage with the Last Ferry */
export const VOYAGE = {
  title: tr('voyage.station.name'),
  sub: tr('voyage.start.d'),
  go: tr('voyage.start.go'),
  says: (k) => tr(`voyage.start.night.${k}`),

  record: (k) => {
    const v = G.save.voyage;
    if (v.clears[k]) return dawns(v.clears[k], v.times[k]);
    return v.best[k] ? `${img('anchor')}${tr('voyage.start.kept', { n: v.best[k] })}` : '';
  },
};

/** level: the night that is chosen. way: the words that go with it */
export function nightView(level, way = DESCENT) {
  const s = G.save;
  const W = whoami();
  const pct = (v) =>
    Math.abs(v - 1) < 0.005
      ? tr('menus.nightView.normal')
      : `${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}%`;
  const row = (ic, n, v, up = false) =>
    markup`
      <div class="${Math.abs(v - 1) < 0.005 ? '' : v > 1 === up ? 'good' : 'bad'}">
        ${img(ic)}
        <span>${n}</span>
        <b>${pct(v)}</b>
      </div>
    `;
  const tricks = (from) => {
    const [cls, when] = from === 1 ? ['bad', 'always'] : from > 4 ? ['good', 'never'] : ['', 'together'];
    return markup`
      <div class="${cls}">
        ${img('mark')}
        <span>${tr('menus.nightView.tricks')}</span>
        <b>${tr(`menus.nightView.tricksWhen.${when}`)}</b>
      </div>
    `;
  };
  const kit = (ic, a, b) => `<span class="kit">${ic}<span><small>${a}</small>${b}</span></span>`;
  const rel = s.relic && RELICS[s.relic];
  const stats = (D) => markup`
    <div class="st">
      <h5>${tr('menus.ledger.foes')}</h5>
      ${row('toughness', tr('menus.ledger.life'), D.hp)}${row('claw', tr('menus.ledger.damage'), D.dmg)}${row('crowd', tr('menus.nightView.numbers'), D.count)}${row('elite', tr('menus.nightView.rareFoes'), D.rare)}${row('gloom', tr('menus.nightView.afflictions'), D.aff)}${tricks(D.tricks)}
    </div>
    <div class="st pay">
      <h5>${tr('menus.nightView.reward')}</h5>
      ${row('ash', tr('menus.nightView.ash'), D.ash, true)}${row('gold', tr('menus.nightView.glints'), D.gold, true)}
    </div>
  `;
  const night = ([k, D], i) => {
    const on = level === k;
    return markup`
      <button class="dcard ${on ? 'on' : ''}" data-a="lvl" data-v="${k}" data-key="${i + 1}" data-snd="ui" aria-pressed="${on}" style="--c:${css(D.c)};--i:${i}">
        <span class="flames">${img('ember').repeat(i + 1)}</span>
        <h3>${D.name}</h3>
        <p>${way.says(k)}</p>
        ${stats(D)}
        <em>${way.record(k) || tr('menus.ledger.notYetTried')}</em>
        <span class="pickd">${on ? `${img('check')}${tr('menus.nightView.selected')}` : tr('menus.nightView.select')}</span>
      </button>
    `;
  };
  return folio({
    cls: 'desc',
    title: way.title,
    sub: way.sub,
    body: markup`
      <div class="pg nightp">
        <div class="diffs scroll">${Object.entries(DIFF).map(night).join('')}</div>
        <section class="leafc dsee">${stats(DIFF[level])}</section>
        <div class="well toaltar">
          ${img('vow')}
          <span><b>${tr('menus.vows.title')}</b><small class="run">${vowsInShort()}</small></span>
          <button class="btn sm" data-a="vows">${tr('menus.nightView.swear')}</button>
        </div>
      </div>
    `,
    foot: markup`
      <div class="carry">
        ${kit(W.bust, tr('menus.nightView.lampwright'), W.h.name)}${kit(W.arm, W.h.weapon, W.a.name)}${kit(
          img(rel ? rel.ic : 'relic', '', rel ? '' : 'off'),
          tr('menus.nightView.relic'),
          rel ? rel.name : tr('menus.nightView.none'),
        )}${kit(img(W.nova.icon), tr('menus.nightView.nova'), W.nova.name)}
      </div>
      <button class="btn sm" data-a="close">${tr('menus.nightView.notYet')}</button>
      <button class="btn big" data-a="go" autofocus>${way.go}</button>
    `,
  });
}
