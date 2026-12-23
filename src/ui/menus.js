// The Lamphouse stations and the difficulty board. Every station shares one frame: a ribbon to walk between
// them, a title that says what
// the place is for, pictures to choose from, and one spot where whatever you point at is explained.
import { G } from '../core/state.js';
import { store } from '../core/save.js';
import { audio } from '../core/audio.js';
import { STARS } from '../game/boons.js';
import { heroPage, masteryPage, whoami } from './heroes.js';
import { CARDS, RELICS, VOWS, heat } from '../game/meta.js';
import { DIFF, RANK } from '../game/rules.js';
import { AFF } from '../game/afflict.js';
import { DEEDS } from '../game/growth.js';
import { DEF } from '../game/foekit.js';
import { BOSSES, MINIS, bossInfo } from '../game/bosses.js';
import { THEMES } from '../world/themes.js';
import { input } from '../core/input.js';
import { css, clamp } from '../core/utils.js';
import { errandPage } from './home.js';
import { img, pic, purse, key, chip, chips, studs, price, bold, time, markup } from './parts.js';

export const HUB = {
  armoury: ['Heroes', 'armoury', 'Who goes down tonight?', 'Seven Lampwrights, one weapon each. No two fight alike.'],
  cards: ['Orrery', 'orrery', 'The Orrery', 'Lasting powers. Each one fills sockets.'],
  vows: ['Vow Altar', 'vow', 'The Vow Altar', 'Carry one relic. Swear vows for a harder night and more Ash.'],
  novas: ['Mastery', 'brazier', 'The Brazier', 'What your Lampwright learns here is never forgotten.'],
  ledger: ['Ledger', 'ledger', 'The Ledger', 'Everything you have met, felled and done.'],
  errands: ['Errands', 'quest', 'The Errand Board', 'What people need, and the quickest way to them.'],
};

export const frame = (id, p) => {
  const h = HUB[id];
  return markup`
    <div class="panel wide hub h-${id}">
      <nav class="ribbon" aria-label="Lamphouse">
        <kbd class="k">${input.pad ? 'LB' : 'Q'}</kbd>
        ${Object.entries(HUB)
          .map(
            ([k, q]) =>
              markup`
                <button data-a="go" data-v="${k}" class="${k === id ? 'on' : ''}" ${k === id ? 'aria-current="page"' : ''}>
                  ${img(q[1])}
                  <span>${q[0]}</span>
                </button>
              `,
          )
          .join('')}
        <kbd class="k">${input.pad ? 'RB' : 'E'}</kbd>
      </nav>
      <header class="row"><div><h2>${h[2]}</h2><p>${h[3]}</p></div>${purse()}</header>
      ${p.view()}
      <button class="shut" data-a="close" aria-label="Close"></button>
    </div>
  `;
};

const REALM = { wood: 'Sunken Wood', brass: 'Brass Necropolis', abyss: 'Tidal Abyss', any: 'Anywhere' };

// ------------------------------------------------------ the five stations: each returns view() and what its buttons do
export const PAGES = {
  errands: (draw, ui) => errandPage(draw, ui),
  armoury: heroPage,
  novas: masteryPage,

  cards(draw) {
    const s = G.save;
    const used = () => s.equipped.reduce((a, c) => a + CARDS[c].cost, 0);
    const upc = () => 1 + ((s.capacity - 10) >> 1);
    let sel = s.equipped[0] || 'hearth';
    const eff = (k) =>
      chips(CARDS[k]) +
      (CARDS[k].wick ? chip('wick', '1', 'Revive', 'good') : '') +
      (CARDS[k].gold ? chip('gold', '+' + CARDS[k].gold, 'to start', 'good') : '');
    const state = (k) => {
      const c = CARDS[k];
      const o = s.cards.includes(k);
      const on = s.equipped.includes(k);
      return on ? 'set' : o ? (used() + c.cost <= s.capacity ? 'own' : 'full') : s.ash >= c.ash ? 'buy' : 'poor';
    };
    const SAY = {
      set: 'Set. Choose it again to take it down.',
      own: 'Yours. Choose it to set it.',
      full: 'Yours, but there are not enough free sockets.',
      buy: 'Choose it to unlock it for good.',
      poor: 'Fall, and bring home more Ash.',
    };
    const detail = (k) =>
      k === '+'
        ? markup`
          ${img('orrery', '', 'xl')}
          <div><h3>Widen the Orrery</h3><p>One more socket, for good. The Orrery holds up to 24.</p></div>
        `
        : markup`
          ${img(CARDS[k].ic, '', 'xl')}
          <div><h3>${CARDS[k].name}</h3><p>${bold(CARDS[k].d)}</p></div>
          <div class="say s-${state(k)}">
            ${s.cards.includes(k) ? '' : price('ash', CARDS[k].ash, s.ash)}
            <span>${SAY[state(k)]}</span>
          </div>
        `;
    const view = () => {
      const u = used();
      const max = s.capacity >= 24;
      return markup`
        <div class="pg orr">
          <div class="sockets">
            <b>${u}<small> of ${s.capacity} sockets</small></b>
            <span>${Array.from({ length: s.capacity }, (_, i) => `<i class="${i < u ? 'y' : ''}"></i>`).join('')}</span>
          </div>
          <div class="sky scroll">
            ${Object.entries(CARDS)
              .map(([k, c]) => {
                const st = state(k);
                return markup`
                  <button class="ccard s-${st}" data-a="c" data-v="${k}" data-d="${k}" ${
                    st === 'poor' || st === 'full' ? 'aria-disabled="true"' : ''
                  }>
                    <span class="cost">${'<i></i>'.repeat(c.cost)}</span>
                    ${img(c.ic)}
                    <b>${c.name}</b>
                    <span class="chs">${eff(k)}</span>
                    <em>
                      ${
                        st === 'set'
                          ? `${img('check')}Set`
                          : st === 'own'
                            ? 'Set it'
                            : st === 'full'
                              ? 'No room'
                              : price('ash', c.ash, s.ash)
                      }
                    </em>
                  </button>
                `;
              })
              .join('')}
            <button class="ccard plus s-${max ? 'set' : s.shards >= upc() ? 'buy' : 'poor'}" data-a="cap" data-d="+" ${
              max || s.shards < upc() ? 'aria-disabled="true"' : ''
            }>
              ${img('orrery')}
              <b>${max ? 'Fully widened' : 'One more socket'}</b>
              <em>${max ? '' : price('shard', upc(), s.shards)}</em>
            </button>
          </div>
          <div class="detail">${detail(sel)}</div>
        </div>
      `;
    };
    const ap = () => {
      G.player.recalc();
      G.player.hp = G.player.maxHp;
      store();
      draw();
    };
    const no = () => audio.play('uiNo', { v: 0.4 });
    return {
      view,
      detail: (k) => detail((sel = k)),
      on: {
        c: (k) => {
          const c = CARDS[k];
          const st = state(k);
          sel = k;
          if (st === 'poor' || st === 'full') {
            no();
            return;
          }
          if (st === 'buy') {
            s.ash -= c.ash;
            s.cards.push(k);
            if (used() + c.cost <= s.capacity) s.equipped.push(k);
          } else if (st === 'set') {
            s.equipped = s.equipped.filter((q) => q !== k);
          } else {
            s.equipped.push(k);
          }
          ap();
        },

        cap: () => {
          if (s.shards >= upc() && s.capacity < 24) {
            s.shards -= upc();
            s.capacity++;
            ap();
          } else {
            no();
          }
        },
      },
    };
  },

  vows(draw) {
    const s = G.save;
    const need = { tooth: ['wood', 'hesk'], glass: ['brass', 'twins'], barrier: ['abyss', 'orrhal'] };
    const own = (k) => !need[k] || !!(s.bossKills['realm_' + need[k][0]] || s.bossKills[need[k][1]]);
    let sel = s.relic || 't_ember';
    const detail = (k) => {
      const r = RELICS[k];
      const o = own(k);
      const S = r.star && STARS[r.star];
      return markup`
        ${img(r.ic, '', o ? 'xl' : 'xl off')}
        <div>
          <h3>${o ? r.name : 'Not found yet'}</h3>
          <p>${o ? bold(r.d) : `Defeat any boss of the ${REALM[need[k][0]]} to earn this.`}</p>
          <span class="chs">${o && !S ? chips(r) : ''}</span>
        </div>
      `;
    };
    const view = () => {
      const h = heat(s.vows);
      const max = Object.values(VOWS).reduce((a, v) => a + v.max, 0);
      return markup`
        <div class="pg alt">
          <section>
            <h4>${img('relic')}Relic <small>${s.relic ? RELICS[s.relic].name : 'none carried'}</small></h4>
            <div class="rels">
              ${Object.entries(RELICS)
                .map(([k, r]) => {
                  const o = own(k);
                  return markup`
                    <button class="rel ${s.relic === k ? 'on' : ''} ${o ? '' : 'lk'}" data-a="r" data-v="${k}" data-d="${k}" aria-label="${o ? r.name : 'Locked relic'}" ${o ? '' : 'aria-disabled="true"'}>
                      ${img(r.ic)}
                      ${
                        s.relic === k
                          ? `<em class="flag">${img('check')}</em>`
                          : o
                            ? ''
                            : `<em class="flag">${img('lock')}</em>`
                      }
                    </button>
                  `;
                })
                .join('')}
            </div>
            <div class="detail">${detail(sel)}</div>
          </section>
          <section>
            <h4>${img('vow')}Vows <small>stack as many as you dare</small></h4>
            <div class="heat ${h ? 'hot' : ''}">
              <span>${img('skull')}<b>${h}</b> danger</span>
              <div><i style="transform:scaleX(${h / max})"></i></div>
              <span>${img('ash')}<b>+${h * 10}%</b> Ash</span>
            </div>
            <div class="vowl scroll">
              ${Object.entries(VOWS)
                .map(([k, v]) => {
                  const n = s.vows[k] || 0;
                  return markup`
                    <div class="vow ${n ? 'on' : ''}">
                      ${img(v.ic)}
                      <span>
                        <b>${v.name}</b>
                        <span class="d">${bold(v.d(Math.max(1, n)))}</span>
                        ${studs(n, v.max, 'red')}
                      </span>
                      <span class="stps">
                        <button class="stp" data-a="up" data-v="${k}" aria-label="Raise ${v.name}" ${n < v.max ? '' : 'disabled'}>
                          +
                        </button>
                        <button class="stp" data-a="dn" data-v="${k}" aria-label="Lower ${v.name}" ${n ? '' : 'disabled'}>
                          −
                        </button>
                      </span>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </section>
        </div>
      `;
    };
    const re = () => {
      G.player.recalc();
      G.player.hp = G.player.maxHp;
      store();
      draw();
    };
    return {
      view,
      detail: (k) => detail((sel = k)),
      on: {
        r: (k) => {
          sel = k;
          if (!own(k)) {
            audio.play('uiNo', { v: 0.4 });
            return;
          }
          s.relic = s.relic === k ? null : k;
          re();
        },

        up: (k) => {
          s.vows[k] = Math.min(VOWS[k].max, (s.vows[k] || 0) + 1);
          re();
        },

        dn: (k) => {
          s.vows[k] = Math.max(0, (s.vows[k] || 0) - 1);
          re();
        },
      },
    };
  },

  ledger(draw) {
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
          .map((t) => BOSSES[t]),
      ],
    ]);
    const hall = Object.fromEntries(Object.entries(BOSSES).map(([t, b]) => [b, t]));
    const all = bosses.flatMap((q) => q[1]);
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
      const R = RANK[d.rank] || { name: 'Treasure', c: 0xffd060 };
      const a = d.aff && AFF[d.aff[0]];
      return markup`
        <div class="plinth" style="--c:${css(R.c)}">${pic(k, n ? '' : 'un')}</div>
        <h3>${n ? d.name : 'Not met yet'}</h3>
        <div class="rk">
          <span class="rank" style="--c:${css(R.c)}">${R.name}</span>
          <span>${img('chamber')}${REALM[d.realm] || 'Anywhere'}</span>
        </div>
        ${
          n
            ? markup`
              <p>${d.note || ''}</p>
              ${bar('heart', 'Life', d.hp, 300)}${bar('claw', 'Damage', d.dmg, 20)}${bar('speed', 'Speed', d.sp, 6)}${
                a ? `<div class="does">${img(a.icon)}<span><b>${a.name}</b>${a.d}</span></div>` : ''
              }
              <div class="count">${img('skull')}<b>${n}</b> felled</div>
            `
            : '<p>It is waiting for you somewhere below.</p>'
        }
      `;
    };
    const two = (k) =>
      k === 'twins'
        ? `${pic('cinder', seen(k) ? '' : 'un')}${pic('rime', seen(k) ? '' : 'un')}`
        : pic(k, seen(k) ? '' : 'un');
    const bsheet = (k) => {
      const m = seen(k);
      const n = slain(k);
      const B = hall[k] ? bossInfo(k) : { name: DEF[k].name, title: 'Guards the way down', soul: DEF[k].soul };
      const r = bosses.find((q) => q[1].includes(k))[0];
      return markup`
        <div class="plinth big ${k}" style="--c:${css(B.soul)}">${two(k)}</div>
        <h3>${m ? B.name : 'Someone waits here'}</h3>
        <p>${m ? B.title[0].toUpperCase() + B.title.slice(1) + '.' : 'You have not come this far yet.'}</p>
        <div class="rk">
          <span>${img('chamber')}${hall[k] ? THEMES[r][hall[k]].name : 'Fourth chamber'}</span>
          <span>${img('gate')}${REALM[r]}</span>
        </div>
        <div class="count">
          ${img(n ? 'deed' : 'skull')}${
            n ? `<b>${n}</b> time${n > 1 ? 's' : ''} defeated` : m ? 'Not beaten yet' : 'Unknown'
          }
        </div>
      `;
    };
    const V = {
      foes: () =>
        markup`
          <div class="pg book">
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
                Rare sights
                <small>Any foe may wear a crown. You have felled ${s.crowns || 0} of those.</small>
              </h4>
              <div class="cells">${cell('magpie', met('magpie'), sel === 'magpie', 0xffd060)}</div>
            </div>
            <aside class="body detail">${sheet(sel)}</aside>
          </div>
        `,

      bosses: () =>
        markup`
          <div class="pg book">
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
                                )}" aria-label="${
                                  seen(k) ? (hall[k] ? bossInfo(k).name : DEF[k].name) : 'Not met yet'
                                }">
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
          <div class="pg scroll deeds">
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
          <div class="pg scroll recs">
            <div class="tiles">
              ${[
                ['gate', s.runs, 'Descents'],
                ['dawn', s.wins, 'Dawns'],
                ['skull', s.kills, 'Foes felled'],
                ['ember', s.bestStreak || 0, 'Longest Blaze'],
                ['shield', s.flawless || 0, 'Chambers unhurt'],
                ['elite', s.crowns || 0, 'Crowned felled'],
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
                      <span>${d ? `Chamber ${d} of 24` : 'Not yet tried'}</span>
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
        <button class="cell ${on ? 'on' : ''}" data-a="s" data-v="${k}" data-d="${k}" style="--c:${css(c)}" aria-label="${n ? DEF[k].name : 'Not met yet'}">
          ${pic(k, n ? '' : 'un')}${n ? `<em>${n}</em>` : ''}
        </button>
      `;
    const cnt = (l, f) => `${l.filter(f).length}/${l.length}`;
    const tabs = [
      ['foes', 'foe', 'Foes', cnt(foes, met)],
      ['bosses', 'boss', 'Bosses', cnt(all, slain)],
      ['deeds', 'deed', 'Deeds', `${Object.keys(s.deeds || {}).length}/${Object.keys(DEEDS).length}`],
      ['rec', 'clock', 'Records', ''],
    ];
    const view = () =>
      markup`
        <nav class="seg">
          ${tabs
            .map(
              (t, i) =>
                markup`
                  <button data-a="tab" data-v="${t[0]}" data-key="${i + 1}" class="${tab === t[0] ? 'on' : ''}">
                    ${img(t[1])}${t[2]}${t[3] ? `<small>${t[3]}</small>` : ''}
                  </button>
                `,
            )
            .join('')}
        </nav>
        ${V[tab]()}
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
  },
};

// ------------------------------------------------------------ how dark is the night
export function nightView() {
  const s = G.save;
  const W = whoami();
  const h = heat(s.vows);
  const pct = (v) => (Math.abs(v - 1) < 0.005 ? 'Normal' : `${v > 1 ? '+' : '−'}${Math.round(Math.abs(v - 1) * 100)}%`);
  const row = (ic, n, v, up = false) =>
    markup`
      <div class="${Math.abs(v - 1) < 0.005 ? '' : v > 1 === up ? 'good' : 'bad'}">
        ${img(ic)}
        <span>${n}</span>
        <b>${pct(v)}</b>
      </div>
    `;
  const kit = (ic, a, b, k = '') => `<span class="kit ${k}">${ic}<span><small>${a}</small>${b}</span></span>`;
  const rel = s.relic && RELICS[s.relic];
  return markup`
    <div class="panel wide desc">
      <header class="row">
        <div>
          <h2>How dark is the night?</h2>
          <p>Darker nights hurt more and pay more. You can change your mind next time.</p>
        </div>
      </header>
      <div class="diffs">
        ${Object.entries(DIFF)
          .map(
            ([k, D], i) =>
              markup`
                <button class="dcard ${s.difficulty === k ? 'on' : ''}" data-a="t" data-v="${k}" data-key="${i + 1}" ${s.difficulty === k ? 'autofocus' : ''} style="--c:${css(D.c)};--i:${i}">
                  <span class="flames">${img('ember').repeat(i + 1)}</span>
                  <h3>${D.name}</h3>
                  <p>${D.sub}</p>
                  <div class="st">
                    <h5>Foes</h5>
                    ${row('toughness', 'Life', D.hp)}${row('claw', 'Damage', D.dmg)}${row('crowd', 'Numbers', D.count)}${row('elite', 'Rare foes', D.rare)}${row('gloom', 'Afflictions', D.aff)}
                  </div>
                  <div class="st pay">
                    <h5>Reward</h5>
                    ${row('ash', 'Ash', D.ash, true)}${row('gold', 'Glints', D.gold, true)}
                  </div>
                  <em>
                    ${
                      s.clears?.[k]
                        ? `${img('dawn')}${s.clears[k]} dawn${s.clears[k] > 1 ? 's' : ''}${s.times?.[k] ? `, best ${time(s.times[k])}` : ''}`
                        : s.reach?.[k]
                          ? `${img('gate')}Chamber ${s.reach[k]} of 24`
                          : 'Not yet tried'
                    }
                  </em>
                </button>
              `,
          )
          .join('')}
      </div>
      <footer class="carry">
        <b>You carry</b>
        ${kit(W.bust, 'Lampwright', W.h.name)}${kit(W.arm, W.h.weapon, W.a.name)}${kit(
          img(rel ? rel.ic : 'relic', '', rel ? '' : 'off'),
          'Relic',
          rel ? rel.name : 'None',
        )}${kit(img(W.nova.icon), 'Nova', W.nova.name)}${h ? kit(img('vow'), 'Vows', `+${h * 10}% Ash`) : ''}
        <button class="btn sm" data-a="close">Not yet</button>
      </footer>
    </div>
  `;
}
