// The Vow Altar: one relic to carry, and vows that make the night harder and pay more Ash. It is opened from the choice of
// the night, from the Spire, and from the altar on the isle.
import { G } from '../../core/state.js';
import { store } from '../../core/save.js';
import { audio } from '../../core/audio.js';
import { STARS } from '../../game/boons.js';
import { RELICS, VOWS, heat } from '../../game/meta.js';
import { css } from '../../core/utils.js';
import { tr } from '../../lang/index.js';
import { folio, part } from '../frame.js';
import { bold, chips, img, markup, studs } from '../parts.js';
import { REALM } from '../realms.js';

const NEED = { tooth: ['wood', 'hesk'], glass: ['brass', 'twins'], barrier: ['abyss', 'orrhal'] };
/** a vow is about the foes, or about you */
const GROUPS = [
  [tr('menus.vows.aboutFoes'), ['life', 'pain', 'haste', 'crowd', 'elite', 'boss']],
  [tr('menus.vows.aboutYou'), ['thirst', 'choice']],
];
const MOST = Object.values(VOWS).reduce((a, v) => a + v.max, 0);

const sworn = () => Object.keys(VOWS).filter((k) => G.save.vows[k]).length;

/** one line that says what has been sworn; also on the choice of the night */
export const vowsInShort = () => {
  const h = heat(G.save.vows);
  return h ? tr('menus.vows.inShort', { n: sworn(), h, ash: h * 10 }) : tr('menus.vows.noneSworn');
};

/** embark: words on the button that goes on from here, or nothing when there is no going on */
export function altarPage(draw, embark) {
  const s = G.save;
  const own = (k) => !NEED[k] || !!(s.bossKills['realm_' + NEED[k][0]] || s.bossKills[NEED[k][1]]);
  let sel = s.relic || 't_ember';

  const relic = ([k, r]) => {
    const o = own(k);
    const on = s.relic === k;
    const S = r.star && STARS[r.star];
    return markup`
      <button class="rel ${on ? 'on' : ''} ${o ? '' : 'lk'} ${sel === k ? 'sel' : ''}" data-a="r" data-v="${k}" aria-pressed="${on}" aria-label="${o ? r.name : tr('menus.vows.lockedRelic')}">
        ${img(r.ic)}
        <span><b class="run">${o ? r.name : tr('menus.vows.notFoundYet')}</b><small class="run" ${S ? `style="--c:${css(S.hex)}"` : ''}>${S ? S.name : o ? tr('menus.vows.trophy') : REALM[NEED[k][0]]}</small></span>
        <em class="flag">${on ? img('check') : o ? '' : img('lock')}</em>
      </button>
    `;
  };
  const detail = () => {
    const r = RELICS[sel];
    const o = own(sel);
    return markup`
      ${img(r.ic, '', o ? 'xl' : 'xl off')}
      <div>
        <h3 class="run">${o ? r.name : tr('menus.vows.notFoundYet')}</h3>
        <div class="tells runy">
          <p>${o ? bold(r.d) : tr('menus.vows.defeatAnyBossOf', { REALM: REALM[NEED[sel][0]] })}</p>
          ${o && !r.star ? `<span class="chs">${chips(r)}</span>` : ''}
        </div>
      </div>
    `;
  };
  const vow = (k) => {
    const v = VOWS[k];
    const n = s.vows[k] || 0;
    return markup`
      <div class="vow ${n ? 'on' : ''}">
        ${img(v.ic)}
        <span class="says"><b class="run">${v.name}</b><span class="d run">${bold(v.d(Math.max(1, n)))}</span></span>
        ${studs(n, v.max, 'red')}
        <span class="stps">
          <button class="stp" data-a="dn" data-v="${k}" aria-label="${tr('menus.vows.lower', { name: v.name })}" ${n ? '' : 'disabled'}>−</button>
          <b>${n}<small>/${v.max}</small></b>
          <button class="stp" data-a="up" data-v="${k}" aria-label="${tr('menus.vows.raise', { name: v.name })}" ${n < v.max ? '' : 'disabled'}>+</button>
        </span>
      </div>
    `;
  };

  const view = () => {
    const h = heat(s.vows);
    const found = Object.keys(RELICS).filter(own).length;
    return folio({
      cls: 'altar',
      title: tr('menus.vows.title'),
      body: markup`
        <div class="pg alt scroll">
          <section class="well relics">
            ${part(1, tr('menus.vows.relic'), tr('menus.vows.found', { n: found, all: Object.keys(RELICS).length }))}
            <div class="rels scroll">${Object.entries(RELICS).map(relic).join('')}</div>
            <div class="detail">${detail()}</div>
          </section>
          <section class="well swear">
            ${part(2, tr('menus.vows.vows'), tr('menus.vows.swornOf', { n: sworn(), all: Object.keys(VOWS).length }))}
            <div class="heat ${h ? 'hot' : ''}">
              <span>${img('skull')}${tr('menus.vows.danger', { h, max: MOST })}</span>
              <div>${Array.from({ length: MOST }, (_, i) => `<i class="${i < h ? 'y' : ''}"></i>`).join('')}</div>
              <span>${img('ash')}${tr('menus.vows.ash', { h: h * 10 })}</span>
            </div>
            <div class="vowl scroll">
              ${GROUPS.map(([name, l]) => `<h5>${name}</h5>${l.map(vow).join('')}`).join('')}
            </div>
          </section>
        </div>
      `,
      foot: markup`
        <p class="sum">
          <span>${img(s.relic ? RELICS[s.relic].ic : 'relic', '', s.relic ? '' : 'off')}${s.relic ? RELICS[s.relic].name : tr('menus.vows.noneCarried')}</span>
          <span>${img('vow')}${vowsInShort()}</span>
        </p>
        <button class="btn sm warn" data-a="none" ${h ? '' : 'disabled'}>${tr('menus.vows.takeBack')}</button>
        <button class="btn ${embark ? 'sm' : ''}" data-a="close" ${embark ? '' : 'autofocus'}>${embark ? tr('menus.vows.back') : tr('menus.vows.done')}</button>
        ${embark ? `<button class="btn" data-a="embark" autofocus>${embark}</button>` : ''}
      `,
    });
  };

  const re = () => {
    G.player.recalc();
    G.player.hp = G.player.maxHp;
    store();
    draw();
  };
  const step = (by) => (k) => {
    s.vows[k] = Math.max(0, Math.min(VOWS[k].max, (s.vows[k] || 0) + by));
    re();
  };
  return {
    view,
    on: {
      /** the one that is carried goes back on the altar when it is chosen again */
      r: (k) => {
        const again = sel === k;
        sel = k;
        if (!own(k)) {
          audio.play('uiNo', { v: 0.4 });
          draw();
          return;
        }
        s.relic = s.relic === k && again ? null : k;
        re();
      },
      up: step(1),
      dn: step(-1),
      none: () => {
        s.vows = {};
        re();
      },
    },
  };
}
