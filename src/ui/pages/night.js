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

/** level: the night that is chosen */
export function nightView(level) {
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
  const record = (k) =>
    s.clears?.[k]
      ? `${img('dawn')}${s.times?.[k] ? tr('menus.nightView.dawnBest', { n: s.clears[k], time: time(s.times[k]) }) : tr('menus.nightView.dawn', { n: s.clears[k] })}`
      : s.reach?.[k]
        ? `${img('gate')}${tr('menus.nightView.chamberOf24', { reach: s.reach[k] })}`
        : tr('menus.ledger.notYetTried');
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
        <p>${D.sub}</p>
        ${stats(D)}
        <em>${record(k)}</em>
        <span class="pickd">${on ? `${img('check')}${tr('menus.nightView.selected')}` : tr('menus.nightView.select')}</span>
      </button>
    `;
  };
  return folio({
    cls: 'desc',
    title: tr('menus.nightView.howDarkIsThe'),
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
      <button class="btn big" data-a="go" autofocus>${tr('menus.nightView.embark')}</button>
    `,
  });
}
