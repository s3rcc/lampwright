// The Ledger: every foe and boss you have met, what you have done, and your records.
import { G } from '../../core/state.js';
import { css, clamp } from '../../core/utils.js';
import { AFF } from '../../game/afflict.js';
import { BOSSES, MINIS, RELIT, bossInfo, hallOf } from '../../game/bosses.js';
import { DEF } from '../../game/foes/registry.js';
import { DEEDS } from '../../game/growth.js';
import { DIFF, RANK } from '../../game/rules.js';
import { THEMES } from '../../world/themes.js';
import { tr } from '../../lang/index.js';
import { img, markup, pic, time } from '../parts.js';
import { REALM } from '../realms.js';

export function ledgerPage(draw) {
  const s = G.save;
  const foes = Object.keys(DEF)
    .filter((k) => DEF[k].rank)
    .sort((a, b) => DEF[a].rank - DEF[b].rank)
    .concat('magpie');
  const met = (k) => s.foes?.[k] || 0;
  let tab = 'foes';
  let sel = foes.find(met) || foes[0];
  let bsel = 'vesper';
  const bosses = ['wood', 'brass', 'abyss'].map((r) => [
    r,
    [
      MINIS[r],
      ...Object.keys(BOSSES)
        .filter((t) => THEMES[r][t])
        .flatMap((t) => BOSSES[t]),
    ],
  ]);
  const all = bosses.flatMap((q) => q[1]);
  const hall = Object.fromEntries(all.map((id) => [id, hallOf(id)]));
  const slain = (k) => s.bossKills[k] || met(k);
  const seen = (k) => slain(k) || s.met[k];
  bsel = all.find(seen) || bsel;
  const bar = (ic, n, v, max) =>
    markup`
      <span class="bar1">
        ${img(ic)}
        <b>${n}</b>
        <i><u style="transform:scaleX(${clamp(v / max, 0.04, 1)})"></u></i>
      </span>
    `;
  const sheet = (k) => {
    const d = DEF[k];
    const n = met(k);
    const R = RANK[d.rank] || { name: tr('menus.ledger.treasure'), c: 0xffd060 };
    const a = d.aff && AFF[d.aff[0]];
    return markup`
      <div class="plinth" style="--c:${css(R.c)}">${pic(k, n ? '' : 'un')}</div>
      <h3>${n ? d.name : tr('menus.ledger.notMetYet')}</h3>
      <div class="rk">
        <span class="rank" style="--c:${css(R.c)}">${R.name}</span>
        <span>${img('chamber')}${REALM[d.realm] || tr('menus.ledger.anywhere')}</span>
        ${d.heads ? `<span>${img('twins')}${tr('menus.ledger.onlyTogether')}</span>` : ''}
      </div>
      ${
        n
          ? markup`
            <p>${d.note || ''}</p>
            ${d.trick ? `<div class="does">${img('mark')}<span><b>${tr('menus.ledger.trick')}</b>${d.trick}</span></div>` : ''}
            ${bar('heart', tr('menus.ledger.life'), d.hp, 300)}${bar('claw', tr('menus.ledger.damage'), d.dmg, 20)}${bar('speed', tr('menus.ledger.speed'), d.sp, 6)}${a ? `<div class="does">${img(a.icon)}<span><b>${a.name}</b>${a.d}</span></div>` : ''}
            <div class="count">${img('skull')}${tr('menus.ledger.felled', { n })}</div>
          `
          : `<p>${tr('menus.ledger.itIsWaitingFor')}</p>`
      }
    `;
  };
  const two = (k) =>
    k === 'twins'
      ? `${pic('cinder', seen(k) ? '' : 'un')}${pic('rime', seen(k) ? '' : 'un')}`
      : pic(k, seen(k) ? '' : 'un');
  // who stood up in their place, once that has been seen
  const again = (k) => {
    const id = RELIT[k];
    if (!seen(id)) return '';
    const n = slain(id);
    return markup`
      <div class="again" style="--c:${css(DEF[id].soul)}">
        ${pic(id)}
        <span>
          <b>${DEF[id].name}, ${DEF[id].title}</b>
          ${n ? tr('menus.ledger.timeDefeated', { n }) : tr('menus.ledger.notBeatenYet')}
        </span>
      </div>
    `;
  };
  const bsheet = (k) => {
    const m = seen(k);
    const n = slain(k);
    const B = hall[k]
      ? bossInfo(k)
      : { name: DEF[k].name, title: tr('menus.ledger.guardsTheWayDown'), soul: DEF[k].soul };
    const r = bosses.find((q) => q[1].includes(k))[0];
    return markup`
      <div class="plinth big ${k}" style="--c:${css(B.soul)}">${two(k)}</div>
      <h3>${m ? B.name : tr('menus.ledger.someoneWaitsHere')}</h3>
      <p>${m ? B.title[0].toUpperCase() + B.title.slice(1) + '.' : tr('menus.ledger.youHaveNotCome')}</p>
      <div class="rk">
        <span>${img('chamber')}${hall[k] ? THEMES[r][hall[k]].name : tr('menus.ledger.fourthChamber')}</span>
        <span>${img('gate')}${REALM[r]}</span>
      </div>
      <div class="count">
        ${img(n ? 'deed' : 'skull')}${n ? tr('menus.ledger.timeDefeated', { n }) : m ? tr('menus.ledger.notBeatenYet') : tr('menus.ledger.unknown')}
      </div>
      ${again(k)}
    `;
  };
  const V = {
    foes: () =>
      markup`
        <div class="book">
          <div class="scroll grid">
            ${[1, 2, 3]
              .map(
                (r) =>
                  markup`
                    <h4 style="--c:${css(RANK[r].c)}"><i></i>${RANK[r].name}<small>${RANK[r].d}</small></h4>
                    <div class="cells">
                      ${foes
                        .filter((k) => DEF[k].rank === r)
                        .map((k) => cell(k, met(k), sel === k, RANK[r].c))
                        .join('')}
                    </div>
                  `,
              )
              .join('')}
            <h4 style="--c:${css(RANK[4].c)}">
              <i></i>
              ${tr('menus.ledger.rareSights')}
              <small>${tr('menus.ledger.anyFoeMayWear', { crowns: s.crowns || 0 })}</small>
            </h4>
            <div class="cells">${cell('magpie', met('magpie'), sel === 'magpie', 0xffd060)}</div>
          </div>
          <aside class="body detail">${sheet(sel)}</aside>
        </div>
      `,

    bosses: () =>
      markup`
        <div class="book">
          <div class="scroll grid big">
            ${bosses
              .map(
                ([r, l]) =>
                  markup`
                    <h4><i></i>${REALM[r]}</h4>
                    <div class="cells">
                      ${l
                        .map(
                          (k) =>
                            markup`
                              <button class="cell ${k} ${bsel === k ? 'on' : ''}" data-a="b" data-v="${k}" data-d="${k}" style="--c:${css(
                                hall[k] ? bossInfo(k).soul : DEF[k].soul,
                              )}" aria-label="${seen(k) ? (hall[k] ? bossInfo(k).name : DEF[k].name) : tr('menus.ledger.notMetYet')}">
                                ${two(k)}${slain(k) ? `<em>${img('deed')}</em>` : ''}
                                <b>${seen(k) ? (hall[k] ? bossInfo(k).name : DEF[k].name) : '?'}</b>
                              </button>
                            `,
                        )
                        .join('')}
                    </div>
                  `,
              )
              .join('')}
          </div>
          <aside class="body detail">${bsheet(bsel)}</aside>
        </div>
      `,

    deeds: () =>
      markup`
        <div class="scroll deeds">
          ${Object.entries(DEEDS)
            .sort((a, b) => !!s.deeds?.[a[0]] - !!s.deeds?.[b[0]])
            .map(([k, d]) => {
              const o = s.deeds?.[k];
              return markup`
                <div class="deed ${o ? 'on' : ''}">
                  ${img('deed', '', o ? '' : 'off')}
                  <span><b>${d.name}</b><span class="d">${d.d}</span></span>
                  <em>${o ? img('check') : `${img('ash')}+${d.ash}`}</em>
                </div>
              `;
            })
            .join('')}
        </div>
      `,

    rec: () =>
      markup`
        <div class="scroll recs">
          <div class="tiles">
            ${[
              ['gate', s.runs, tr('menus.ledger.descents')],
              ['dawn', s.wins, tr('menus.ledger.dawns')],
              ['skull', s.kills, tr('menus.ledger.foesFelled')],
              ['ember', s.bestStreak || 0, tr('menus.ledger.longestBlaze')],
              ['shield', s.flawless || 0, tr('menus.ledger.chambersUnhurt')],
              ['elite', s.crowns || 0, tr('menus.ledger.crownedFelled')],
            ]
              .map((r) => `<div>${img(r[0])}<b>${r[1]}</b><span>${r[2]}</span></div>`)
              .join('')}
          </div>
          <div class="nights">
            ${Object.entries(DIFF)
              .map(([k, D], i) => {
                const d = s.reach?.[k] || 0;
                return markup`
                  <div style="--c:${css(D.c)}">
                    <span class="flames">${img('ember').repeat(i + 1)}</span>
                    <b>${D.name}</b>
                    <span class="way"><i style="transform:scaleX(${d / 24})"></i></span>
                    <span>${d ? tr('menus.ledger.chamberOf24', { d }) : tr('menus.ledger.notYetTried')}</span>
                    <span>${img('dawn')}${s.clears?.[k] || 0}</span>
                    <span>${img('clock')}${s.times?.[k] ? time(s.times[k]) : '–'}</span>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `,
  };
  const cell = (k, n, on, c) =>
    markup`
      <button class="cell ${on ? 'on' : ''}" data-a="s" data-v="${k}" data-d="${k}" style="--c:${css(c)}" aria-label="${n ? DEF[k].name : tr('menus.ledger.notMetYet')}">
        ${pic(k, n ? '' : 'un')}${n ? `<em>${n}</em>` : ''}
      </button>
    `;
  const cnt = (l, f) => `${l.filter(f).length}/${l.length}`;
  const tabs = [
    ['foes', 'foe', tr('menus.ledger.foes'), cnt(foes, met)],
    ['bosses', 'boss', tr('menus.ledger.bosses'), cnt(all, slain)],
    ['deeds', 'deed', tr('menus.ledger.deeds'), `${Object.keys(s.deeds || {}).length}/${Object.keys(DEEDS).length}`],
    ['rec', 'clock', tr('menus.ledger.records'), ''],
  ];
  const view = () =>
    markup`
      <div class="pg led">
      <nav class="seg">
        ${tabs
          .map(
            (t, i) =>
              markup`
                <button data-a="tab" data-v="${t[0]}" data-key="${i + 1}" class="sg ${tab === t[0] ? 'on' : ''}">
                  ${img(t[1])}${t[2]}${t[3] ? `<small>${t[3]}</small>` : ''}
                </button>
              `,
          )
          .join('')}
      </nav>
      ${V[tab]()}
      </div>
    `;
  return {
    view,
    detail: (k) => (tab === 'bosses' ? bsheet((bsel = k)) : sheet((sel = k))),
    on: {
      tab: (t) => {
        tab = t;
        draw(true);
      },

      s: (k) => {
        sel = k;
        draw();
      },

      b: (k) => {
        bsel = k;
        draw();
      },
    },
  };
}
