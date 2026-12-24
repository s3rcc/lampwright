// Two stations about who you are: the Armoury (who goes down tonight, and with which Aspect of their weapon)
// and the Brazier (what they have learned for good).
import { G } from '../core/state.js';
import { store } from '../core/save.js';
import { audio } from '../core/audio.js';
import {
  HEROES,
  mine,
  awake,
  aspectOf,
  movesOf,
  inWords,
  ownsAspect,
  novasOf,
  novaOf,
  nodeState,
  NODES,
} from '../game/heroes.js';
import { CHARGES } from '../game/combat/charges.js';
import { css } from '../core/utils.js';
import { $, img, pic, scene, key, chip, chips, studs, price, bold, markup } from './parts.js';
import { tr } from '../lang/index.js';

const RN = [
  ['might', tr('heroPages.rn.0.1')],
  ['speed', tr('heroPages.rn.1.1')],
  ['reach', tr('heroPages.rn.2.1')],
  ['area', tr('heroPages.rn.3.1')],
];

const pct = (v) => Math.round((v || 0) * 100) + '%';
const no = () => audio.play('uiNo', { v: 0.4 });

/** step into somebody else's boots, right there on the isle */
export function become(id) {
  const s = G.save;
  const p = G.player;
  s.hero = id;
  p.setHero(id);
  p.stop();
  p.recalc();
  p.hp = p.maxHp;
  p.lumen = p.maxLumen;
  store();
}

/** the row that says who you are: portrait, weapon, Nova */
export const whoami = (s = G.save) => {
  const h = HEROES[s.hero];
  const a = aspectOf(s.hero);
  return { h, a, bust: pic('h_' + h.id), arm: pic(`${h.arm}_${a.id}`), nova: novaOf(h.id) };
};

/** how far, how soon again, how long untouchable: the three numbers that make a dash */
const dashChips = (D) =>
  markup`
    <span class="chs">
      ${chip('reach', (D.t * D.v).toFixed(1), tr('heroPages.dashChips.paces'))}${chip('clock', tr('parts.seconds', { n: D.cd.toFixed(2) }), tr('heroPages.dashChips.toComeBack'))}${chip(
        'cloak',
        tr('parts.seconds', { n: D.inv.toFixed(2) }),
        tr('heroPages.dashChips.untouchable'),
      )}
    </span>
  `;

/** how many Specials in a row, and how soon one is back */
const chargeChips = ({ n, cd }) =>
  markup`
    <span class="chs">
      ${chip('special', n, tr('heroPages.chargeChips.inARow'))}${chip('clock', tr('parts.seconds', { n: cd.toFixed(1) }), tr('heroPages.chargeChips.forOne'))}
    </span>
  `;

/** what lies behind each weapon on its card */
const COUNTRY = {
  staff_base: 'wick',
  staff_moon: 'night',
  staff_coil: 'storm',
  daggers_base: 'night',
  daggers_viper: 'thorn',
  daggers_mist: 'moth',
  cleaver_base: 'forge',
  cleaver_bulwark: 'dawn',
  cleaver_red: 'ember',
  bow_base: 'dawn',
  bow_hunter: 'thorn',
  bow_hail: 'frost',
  censers_base: 'wick',
  censers_incense: 'dawn',
  censers_drown: 'tide',
  fists_base: 'forge',
  fists_titan: 'ember',
  fists_spark: 'storm',
  pike_base: 'tide',
  pike_whaler: 'frost',
  pike_moon: 'night',
  crook_base: 'night',
  crook_hunt: 'moth',
  crook_barrow: 'ember',
};

/** the Lampwright's own card. Every weapon has one: its stance, its country, its name */
const heroCard = (h, f, has) =>
  markup`
    <div class="stand" data-f="${f.id}" style="--c:${css(f.c)}">
      ${scene(COUNTRY[`${h.arm}_${f.id}`] || 'wick')}
      ${pic(`f_${h.id}_${f.id}`, has ? '' : 'un')}
      <div class="nm"><h3>${h.name}</h3><small>${has ? f.name : h.title}</small></div>
    </div>
  `;

export function heroPage(draw) {
  const s = G.save;
  let cur = s.hero;
  let sel = 'trait';
  const T = { attack: 'omA', special: 'omS', cast: 'omC' };
  /** the moves on show: those of the Aspect being looked at, or else of the one in hand */
  const shown = () => (sel[0] === '@' && HEROES[cur].aspects.find((q) => q.id === sel.slice(1))) || aspectOf(cur);
  const detail = (k) => {
    const h = HEROES[cur];
    const m = shown().moves;
    if (k === 'trait') {
      return markup`
        ${img(h.trait.icon, '', 'xl')}
        <div><small>${tr('heroPages.heroPage.trait')}</small><h3>${h.trait.name}</h3><p>${bold(h.trait.d)}</p></div>
      `;
    }
    if (k[0] === '@') {
      const a = h.aspects.find((q) => q.id === k.slice(1));
      return markup`
        ${pic(`${h.arm}_${a.id}`, 'xl')}
        <div>
          <small>${tr('heroPages.heroPage.aspect')}</small>
          <h3>${a.name}</h3>
          <p>${bold(a.d)}</p>
          <p class="kit">
            ${['attack', 'special', 'omA', 'omS']
              .map((q) => `<span>${img(q === 'omA' || q === 'omS' ? 'lumen' : q)}${a.moves.sk[q][0]}</span>`)
              .join('')}
          </p>
        </div>
      `;
    }
    const o = T[k] && m.sk[T[k]];
    return markup`
      <span class="gl">${key(k)}</span>
      <div>
        <h3>${m.sk[k][0]}</h3>
        <p>${bold(m.sk[k][1])}</p>
        ${k === 'special' ? chargeChips(m.charges || CHARGES) : ''}${k === 'dash' ? `${dashChips(h.dash)}<p class="om">${tr('heroPages.heroPage.outOfDash', { key: key('attack'), d: m.strike })}</p>` : ''}${o ? `<p class="om">${tr('heroPages.heroPage.holdFor', { o: o[0], img: img('lumen'), o2: o[1], o3: bold(o[3]) })}</p>` : ''}
      </div>
    `;
  };
  const view = () => {
    const h = HEROES[cur];
    const has = awake(cur);
    const a = aspectOf(cur);
    const m = shown().moves;
    const B = h.base;
    const on = s.hero === cur;
    const tile = (k, n) =>
      markup`
        <button class="mv ${sel === k ? 'on' : ''}" data-a="see" data-v="${k}" data-d="${k}">
          ${k === 'trait' ? img(h.trait.icon) : key(k)}
          <span>
            <small>${n}</small>
            <b>${k === 'trait' ? h.trait.name : m.sk[k][0]}</b>
            ${
              T[k]
                ? `<em>${m.sk[T[k]][0]}</em>`
                : k === 'dash'
                  ? `<em>${h.dash.style}${h.dash.n > 1 ? ` ×${h.dash.n}` : ''}</em>`
                  : ''
            }
          </span>
        </button>
      `;
    return markup`
      <div class="pg who6">
        <nav class="cast6">
          ${Object.values(HEROES)
            .map(
              (q, i) =>
                markup`
                  <button data-a="w" data-v="${q.id}" data-key="${i + 1}" class="${q.id === cur ? 'on' : ''} ${awake(q.id) ? '' : 'lk'}" aria-label="${q.name}">
                    ${pic('h_' + q.id)}
                    <b>${q.name}</b>
                    ${
                      q.id === s.hero
                        ? `<em class="flag">${img('check')}</em>`
                        : awake(q.id)
                          ? ''
                          : `<em class="flag">${img('lock')}</em>`
                    }
                  </button>
                `,
            )
            .join('')}
        </nav>
        ${heroCard(h, a, has)}
        <div class="sheet">
          <div class="hd">
            <b>${h.weapon}</b>
            <span>${h.role}</span>
            <div class="nums">
              <span>${img('heart')}${tr('heroPages.heroPage.life', { life: B.life })}</span>
              <span>${img('shield')}${tr('heroPages.heroPage.defense', { armor: pct(B.armor) })}</span>
              <span>${img('lumen')}${tr('heroPages.heroPage.lumen', { lumen: B.lumen })}</span>
              <span>${img('speed')}${tr('heroPages.heroPage.speed', { speed: B.speed.toFixed(1) })}</span>
            </div>
          </div>
          <p>${h.blurb}</p>
          <div class="rates">
            ${RN.map(([ic, n], i) => `<span>${img(ic)}<b>${n}</b>${studs(m.rate[i])}</span>`).join('')}
          </div>
          <div class="mvs">
            ${tile('trait', tr('heroPages.heroPage.trait'))}${tile('attack', tr('heroPages.heroPage.attack'))}${tile('special', tr('heroPages.heroPage.special'))}${tile('cast', tr('heroPages.heroPage.cast'))}${tile('dash', tr('heroPages.heroPage.dash'))}
          </div>
          <div class="go">
            <div class="detail">${detail(sel)}</div>
            ${
              has
                ? markup`
                  <button class="btn big" data-a="play" ${on ? 'disabled' : 'autofocus'}>
                    ${on ? tr('heroPages.heroPage.youAre', { name: h.name }) : tr('heroPages.heroPage.playAs', { name: h.name })}
                  </button>
                `
                : ''
            }
          </div>
        </div>
        ${
          has
            ? markup`
              <div class="forms">
                ${h.aspects
                  .map((f) => {
                    const o = ownsAspect(cur, f.id);
                    const eq = f.id === a.id;
                    return markup`
                      <button class="fcard ${eq ? 'on' : ''} ${o ? '' : 'lk'}" data-a="f" data-v="${f.id}" data-d="@${f.id}" ${!o && s.shards < f.cost ? 'aria-disabled="true"' : ''} style="--c:${css(f.c)}">
                        ${pic(`${h.arm}_${f.id}`)}
                        <span class="tx"><b>${f.name}</b><span class="chs">${chips(f)}</span></span>
                        <em>
                          ${eq ? `${img('check')}${tr('heroPages.heroPage.inHand')}` : o ? tr('heroPages.heroPage.takeUp') : `${tr('heroPages.heroPage.unlock')} ${price('shard', f.cost, s.shards)}`}
                        </em>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            `
            : markup`
              <div class="forms sale">
                <div>
                  <b>“${h.line}”</b>
                  <span>${tr('heroPages.heroPage.asleepUnderTheStairs')}</span>
                </div>
                <button class="btn big" data-a="buy" ${s.ash < h.cost ? 'disabled' : ''}>
                  ${tr('heroPages.heroPage.wake', { name: h.name })} ${price('ash', h.cost, s.ash)}
                </button>
              </div>
            `
        }
      </div>
    `;
  };
  return {
    view,
    detail: (k) => detail(k),

    /** pointing at a weapon turns up its card, pointing at a move brings back the one in hand */
    show(k, e) {
      const h = HEROES[cur];
      const f = (k[0] === '@' && h.aspects.find((q) => q.id === k.slice(1))) || aspectOf(cur);
      const o = $('.stand', e);
      if (!o || o.dataset.f === f.id) return;
      o.outerHTML = heroCard(h, f, awake(cur));
      $('.stand', e).classList.add('turn');
    },

    on: {
      w: (v) => {
        if (v !== cur) {
          cur = v;
          sel = 'trait';
        }
        draw();
      },

      see: (v) => {
        sel = v;
        draw();
      },

      play: () => {
        become(cur);
        audio.play('ready', { v: 0.6 });
        draw();
      },

      buy: () => {
        const h = HEROES[cur];
        if (awake(cur) || s.ash < h.cost) return;
        s.ash -= h.cost;
        s.awake.push(cur);
        audio.play('win', { v: 0.4 });
        become(cur);
        draw();
      },

      f: (v) => {
        const h = HEROES[cur];
        const f = h.aspects.find((q) => q.id === v);
        const M = mine(cur);
        sel = '@' + v;
        if (!ownsAspect(cur, v)) {
          if (s.shards < f.cost) {
            no();
            draw();
            return;
          }
          s.shards -= f.cost;
          M.aspects.push(v);
        }
        M.aspect = v;
        if (cur === s.hero) become(cur);
        store();
        audio.play('block', { v: 0.5 });
        draw();
      },
    },
  };
}

export function masteryPage(draw) {
  const s = G.save;
  const id = s.hero;
  const h = HEROES[id];
  const M = mine(id);
  const m = movesOf(id);
  const all = h.mastery.flatMap((b) => b.nodes);
  const node = (k) => all.find((n) => n.id === k);
  let sel = (all.find((n) => nodeState(id, n) === 'next') || all[0]).id;
  let tab = 'learn';
  const SAY = {
    have: tr('heroPages.masteryPage.learnedForGood'),
    next: tr('heroPages.masteryPage.chooseItToLearn'),
    poor: tr('heroPages.masteryPage.fallAndBringHome'),
    far: tr('heroPages.masteryPage.learnTheOneBefore'),
  };
  const st = (n) => {
    const q = nodeState(id, n);
    return q === 'next' && s.ash < n.ash ? 'poor' : q;
  };
  const detail = (k) => {
    const n = node(k);
    const q = st(n);
    return markup`
      ${img(n.icon, '', 'xl')}
      <div><h3>${n.name}</h3><p>${bold(inWords(m, n.d))}</p></div>
      <div class="say s-${q}">${q === 'have' ? '' : price('ash', n.ash, s.ash)}<span>${SAY[q]}</span></div>
    `;
  };
  const learn = () =>
    markup`
      <div class="tree">
        ${h.mastery
          .map(
            (b) =>
              markup`
                <section>
                  <h4>${img(b.icon)}${b.name}</h4>
                  <div>
                    ${b.nodes
                      .map((n) => {
                        const q = st(n);
                        return markup`
                          <button class="nd s-${q}" data-a="n" data-v="${n.id}" data-d="${n.id}" ${q === 'far' || q === 'poor' ? 'aria-disabled="true"' : ''}>
                            <i>${img(q === 'far' ? 'lock' : n.icon)}</i>
                            <span>
                              <b>${n.name}</b>
                              ${
                                n.id === 'c3'
                                  ? `<small>${tr('heroPages.masteryPage.newNova')}</small>`
                                  : chips(n)
                                    ? `<span class="chs">${chips(n)}</span>`
                                    : `<small class="dd">${bold(inWords(m, n.d))}</small>`
                              }
                            </span>
                            <em>${q === 'have' ? img('check') : price('ash', n.ash, s.ash)}</em>
                          </button>
                        `;
                      })
                      .join('')}
                  </div>
                </section>
              `,
          )
          .join('')}
      </div>
      <div class="detail">${detail(sel)}</div>
    `;
  const nova = () => {
    const own = novasOf(id);
    const cur = novaOf(id).id;
    return markup`
      <div class="nov two">
        ${Object.values(h.novas)
          .map((n) => {
            const o = own.includes(n.id);
            return markup`
              <button class="ncard ${cur === n.id ? 'on' : ''} ${o ? '' : 'lk'}" data-a="nova" data-v="${n.id}" ${o ? '' : 'aria-disabled="true"'}>
                ${img(n.icon)}
                <div>
                  <h3>${n.name}</h3>
                  <span class="chs">${n.chips.map((t) => chip(...t)).join('')}</span>
                  <p>${bold(n.d)}</p>
                  <em>
                    ${
                      cur === n.id
                        ? `${img('check')}${tr('heroPages.masteryPage.lit')}`
                        : o
                          ? tr('heroPages.masteryPage.lightIt')
                          : `${img('lock')}${tr('heroPages.masteryPage.learnItUnder', { name: h.mastery[2].name })}`
                    }
                  </em>
                </div>
              </button>
            `;
          })
          .join('')}
      </div>
      <p class="how">
        ${img('attack')}
        <span>${tr('heroPages.masteryPage.hitFoes')}</span>
        <i></i>
        ${img('nova')}
        <span>${tr('heroPages.masteryPage.theRingFills')}</span>
        <i></i>
        ${key('nova')}
        <span>${tr('heroPages.masteryPage.spendItAll')}</span>
      </p>
    `;
  };
  const below = () =>
    markup`
      <div class="below scroll">
        <section>
          <h4>${img('wick')}${tr('heroPages.masteryPage.callings')} <small>${tr('heroPages.masteryPage.chooseOneAtWick')}</small></h4>
          <div class="calls">
            ${Object.values(h.callings)
              .map((c) => {
                const l = Object.values(c.steps);
                const cap = l.find((q) => q.cap);
                return markup`
                  <div style="--c:${css(c.c)}">
                    ${img(c.icon)}
                    <span>
                      <b>${c.name}</b>
                      <small>“${c.line}”</small>
                      <p>${inWords(m, l[0].d)}</p>
                      <p>${tr('heroPages.masteryPage.atWick12', { d: inWords(m, cap.d) })}</p>
                    </span>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>
        <section>
          <h4>${img('temper')}${tr('heroPages.masteryPage.techniques')} <small>${tr('heroPages.masteryPage.upToThreeA')}</small></h4>
          <div class="techs">
            ${m.techs
              .map(
                (t) => `<div>${img(t.icon)}<span><b>${t.name}</b><small>${bold(inWords(m, t.d))}</small></span></div>`,
              )
              .join('')}
          </div>
        </section>
      </div>
    `;
  const TAB = {
    learn: ['dawn', tr('heroPages.masteryPage.mastery'), () => `${M.learned.length}/${NODES}`, learn],
    nova: ['nova', tr('heroPages.masteryPage.nova'), null, nova],
    below: ['gate', tr('heroPages.masteryPage.onADescent'), null, below],
  };
  const view = () =>
    markup`
      <div class="pg mast">
        <div class="mh">
          ${pic('h_' + id)}
          <div><h3>${h.name}</h3><small>${h.title}</small></div>
          <nav class="seg">
            ${Object.entries(TAB)
              .map(
                ([k, t]) =>
                  markup`
                    <button data-a="tab" data-v="${k}" class="${tab === k ? 'on' : ''}">
                      ${img(t[0])}
                      <b>${t[1]}</b>
                      ${t[2] ? `<small>${t[2]()}</small>` : ''}
                    </button>
                  `,
              )
              .join('')}
          </nav>
        </div>
        ${TAB[tab][3]()}
      </div>
    `;
  return {
    view,
    detail: (k) => detail((sel = k)),
    on: {
      tab: (t) => {
        tab = t;
        draw(true);
      },

      n: (k) => {
        sel = k;
        const n = node(k);
        const q = st(n);
        if (q !== 'next') {
          if (q !== 'have') no();
          draw();
          return;
        }
        s.ash -= n.ash;
        M.learned.push(k);
        if (k === 'c3') M.nova = Object.keys(h.novas)[1];
        const nx = all[all.indexOf(n) + 1];
        if (nx && nodeState(id, nx) === 'next') sel = nx.id;
        become(id);
        audio.play('ready', { v: 0.6 });
        draw();
      },

      nova: (k) => {
        if (!novasOf(id).includes(k)) {
          no();
          return;
        }
        M.nova = k;
        become(id);
        audio.play('ready', { v: 0.5 });
        draw();
      },
    },
  };
}
