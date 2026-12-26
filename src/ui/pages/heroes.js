// Who goes down tonight, and with which Aspect of their weapon: choose somebody, look at what they do, take up a weapon, go.
import { G } from '../../core/state.js';
import { store } from '../../core/save.js';
import { audio } from '../../core/audio.js';
import { HEROES, mine, awake, aspectOf, ownsAspect, novaOf } from '../../game/heroes.js';
import { openGate } from '../../game/hub.js';
import { CHARGES } from '../../game/combat/charges.js';
import { css } from '../../core/utils.js';
import { $, img, pic, scene, key, chip, chips, studs, price, bold, markup } from '../parts.js';
import { part, seg } from '../frame.js';
import { tr } from '../../lang/index.js';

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
const chargeChips = ({ n, cd }, ic = 'special') =>
  markup`
    <span class="chs">
      ${chip(ic, n, tr('heroPages.chargeChips.inARow'))}${chip('clock', tr('parts.seconds', { n: cd.toFixed(1) }), tr('heroPages.chargeChips.forOne'))}
    </span>
  `;

/** the little picture in front of a move. Who calls somebody with a held Attack pays no Lumen for it */
const signOf = (k, m) => (k === 'omA' && m.summon ? 'skull' : k === 'omA' || k === 'omS' ? 'lumen' : k);

/** what holding the button does. calls: how many of it are kept, if it is paid like that */
const held = (o, calls) =>
  calls
    ? `<p class="om">${tr('heroPages.heroPage.holdToCall', { o: o[0], o3: bold(o[3]) })}</p>${chargeChips(calls, 'skull')}`
    : `<p class="om">${tr('heroPages.heroPage.holdFor', { o: o[0], img: img('lumen'), o2: o[1], o3: bold(o[3]) })}</p>`;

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
  harp_base: 'tide',
  harp_conch: 'dawn',
  harp_fiddle: 'moth',
};

/** at this Reach and above somebody fights from afar */
const AFAR = 4;
const KIND = {
  all: [tr('heroPages.kind.all'), () => true],
  far: [tr('heroPages.kind.far'), (h) => h.rate[2] >= AFAR],
  near: [tr('heroPages.kind.near'), (h) => h.rate[2] < AFAR],
};

/** the Lampwright's own card. Every weapon has one: its stance, its country, its name */
const heroCard = (h, f, has) =>
  markup`
    <div class="stand" data-f="${f.id}" style="--c:${css(f.c)}">
      ${scene(COUNTRY[`${h.arm}_${f.id}`] || 'wick')}
      ${pic(`f_${h.id}_${f.id}`, has ? '' : 'un')}
      <small class="nm">${f.name}</small>
    </div>
  `;

/** four bars of five. was: what they are before, where that is worth showing */
const bars = (rate, was = rate) =>
  markup`
    <div class="rates">
      ${RN.map(([ic, name], i) => {
        const more = Math.sign(rate[i] - was[i]);
        return `<span class="${more > 0 ? 'good' : more < 0 ? 'bad' : ''}">${img(ic)}<b>${name}</b>${studs(rate[i])}<em>${rate[i]}/5</em></span>`;
      }).join('')}
    </div>
  `;

export function heroPage(draw, ui) {
  const s = G.save;
  let cur = s.hero;
  let sel = 'trait';
  let kind = 'all';
  const T = { attack: 'omA', special: 'omS', cast: 'omC' };
  /** the weapon on show: the one being looked at, or else the one in hand */
  const shown = () => (sel[0] === '@' && HEROES[cur].aspects.find((q) => q.id === sel.slice(1))) || aspectOf(cur);
  const detail = (k) => {
    const h = HEROES[cur];
    const m = shown().moves;
    if (k === 'trait') {
      return markup`
        ${img(h.trait.icon, '', 'xl')}
        <div><h3 class="run">${h.trait.name}</h3><div class="tells runy"><p>${bold(h.trait.d)}</p></div></div>
      `;
    }
    if (k[0] === '@') {
      const a = h.aspects.find((q) => q.id === k.slice(1));
      return markup`
        ${pic(`${h.arm}_${a.id}`, 'xl')}
        <div>
          <h3 class="run">${a.name}</h3>
          <div class="tells runy">
            <p>${bold(a.d)}</p>
            <p class="kit">
              ${['attack', 'special', 'omA', 'omS']
                .map((q) => `<span>${img(signOf(q, a.moves))}${a.moves.sk[q][0]}</span>`)
                .join('')}
            </p>
          </div>
        </div>
      `;
    }
    const o = T[k] && m.sk[T[k]];
    return markup`
      <span class="gl">${key(k)}</span>
      <div>
        <h3 class="run">${m.sk[k][0]}</h3>
        <div class="tells runy">
          <p>${bold(m.sk[k][1])}</p>
          ${k === 'special' ? chargeChips(m.charges || CHARGES) : ''}${k === 'dash' ? `${dashChips(h.dash)}<p class="om">${tr('heroPages.heroPage.outOfDash', { key: key('attack'), d: m.strike })}</p>` : ''}${o ? held(o, k === 'attack' && m.summon) : ''}
        </div>
      </div>
    `;
  };

  const cast = () => {
    const all = Object.values(HEROES);
    return markup`
      <section class="well whos">
        ${part(1, tr('heroPages.heroPage.chooseWho'))}
        ${seg(
          'kind',
          Object.entries(KIND).map(([k, [name, test]]) => [k, name, all.filter(test).length]),
          kind,
        )}
        <div class="cast6 scroll">
          ${all
            .map((q, i) => {
              const has = awake(q.id);
              const mark = q.id === s.hero ? 'check' : has ? '' : 'lock';
              return markup`
                <button data-a="w" data-v="${q.id}" data-key="${i + 1}" class="hc ${q.id === cur ? 'on' : ''} ${has ? '' : 'lk'}" ${KIND[kind][1](q) ? '' : 'hidden'} aria-label="${q.name}">
                  ${pic('h_' + q.id)}
                  <b class="run">${q.name}</b>
                  ${has ? '' : `<small>${price('ash', q.cost, s.ash)}</small>`}
                  ${mark ? `<em class="flag">${img(mark)}</em>` : ''}
                </button>
              `;
            })
            .join('')}
        </div>
      </section>
    `;
  };

  const who = () => {
    const h = HEROES[cur];
    const m = shown().moves;
    const B = h.base;
    const tile = (k, name) =>
      markup`
        <button class="mv m-${k} ${sel === k ? 'on' : ''}" data-a="see" data-v="${k}" data-d="${k}" data-snd="ui">
          ${k === 'trait' ? img(h.trait.icon) : key(k)}
          <span>
            <small>${name}</small>
            <b class="run">${k === 'trait' ? h.trait.name : m.sk[k][0]}</b>
          </span>
        </button>
      `;
    return markup`
      <section class="well looks scroll">
        ${part(2, tr('heroPages.heroPage.whatTheyDo'))}
        <div class="about">
          ${heroCard(h, shown(), awake(cur))}
          <div class="facts">
            <h3 class="run">${h.name} <small>${h.title}</small></h3>
            <p class="arm run">${h.weapon}<i></i>${h.role}</p>
            <p class="blurb runy">${h.blurb}</p>
            <div class="nums">
              <span>${img('heart')}${tr('heroPages.heroPage.life', { life: B.life })}</span>
              <span>${img('shield')}${tr('heroPages.heroPage.defense', { armor: pct(B.armor) })}</span>
              <span>${img('lumen')}${tr('heroPages.heroPage.lumen', { lumen: B.lumen })}</span>
              <span>${img('speed')}${tr('heroPages.heroPage.speed', { speed: B.speed.toFixed(1) })}</span>
            </div>
          </div>
        </div>
        <div class="mvs">
          ${tile('trait', tr('heroPages.heroPage.trait'))}${tile('attack', tr('heroPages.heroPage.attack'))}${tile('special', tr('heroPages.heroPage.special'))}${tile('cast', tr('heroPages.heroPage.cast'))}${tile('dash', tr('heroPages.heroPage.dash'))}
        </div>
        <div class="detail">${detail(sel)}</div>
      </section>
    `;
  };

  const arms = () => {
    const h = HEROES[cur];
    const has = awake(cur);
    const a = aspectOf(cur);
    const now = shown();
    return markup`
      <section class="well arms scroll">
        ${part(3, tr('heroPages.heroPage.chooseWeapon'))}
        <div class="forms">
          ${h.aspects
            .map((f) => {
              const o = has && ownsAspect(cur, f.id);
              const eq = has && f.id === a.id;
              const say = !has
                ? ''
                : eq
                  ? `${img('check')}${tr('heroPages.heroPage.inHand')}`
                  : o
                    ? tr('heroPages.heroPage.takeUp')
                    : `${tr('heroPages.heroPage.unlock')} ${price('shard', f.cost, s.shards)}`;
              return markup`
                <button class="fcard ${eq ? 'on' : ''} ${o ? '' : 'lk'}" data-a="${has ? 'f' : 'see'}" data-v="${has ? '' : '@'}${f.id}" data-d="@${f.id}" ${has && !o && s.shards < f.cost ? 'aria-disabled="true"' : ''} style="--c:${css(f.c)}">
                  ${pic(`${h.arm}_${f.id}`)}
                  <span class="tx"><b class="run">${f.name}</b><span class="chs run">${chips(f)}</span></span>
                  ${say ? `<em>${say}</em>` : ''}
                </button>
              `;
            })
            .join('')}
        </div>
        <div class="with">
          <h5 class="run">${tr('heroPages.heroPage.withWeapon', { name: now.name })}</h5>
          ${bars(now.moves.rate, h.rate)}
        </div>
      </section>
    `;
  };

  const go = () => {
    const h = HEROES[cur];
    return awake(cur)
      ? markup`
        <div class="act">
          <button class="btn big" data-a="down" autofocus>
            <span>${tr('heroPages.heroPage.goDown')}<small class="run">${tr('heroPages.heroPage.goAs', { name: h.name, weapon: aspectOf(cur).name })}</small></span>
          </button>
        </div>
      `
      : markup`
        <div class="act">
          <button class="btn big" data-a="buy" ${s.ash < h.cost ? 'disabled' : ''}>
            <span>
              ${tr('heroPages.heroPage.wake', { name: h.name })} ${price('ash', h.cost, s.ash)}
              <small class="run">“${h.line}”</small>
            </span>
          </button>
        </div>
      `;
  };

  return {
    view: () => markup`<div class="pg herop">${cast()}<div class="join scroll">${who()}${arms()}</div>${go()}</div>`,
    detail,

    /** pointing at a weapon turns up its card, pointing at a move brings back the one in hand */
    show(k, e) {
      const h = HEROES[cur];
      const f = (k[0] === '@' && h.aspects.find((q) => q.id === k.slice(1))) || aspectOf(cur);
      const o = $('.stand', e);
      if (!o || o.dataset.f === f.id) return;
      o.outerHTML = heroCard(h, f, awake(cur));
      $('.stand', e).classList.add('turn');
      $('.with', e).innerHTML =
        `<h5 class="run">${tr('heroPages.heroPage.withWeapon', { name: f.name })}</h5>${bars(f.moves.rate, h.rate)}`;
    },

    on: {
      kind: (k) => {
        kind = k;
        draw();
      },

      /** whoever is awake steps forward at once; the others can be looked at */
      w: (v) => {
        const other = v !== cur;
        cur = v;
        if (other) sel = 'trait';
        if (awake(v) && v !== s.hero) {
          become(v);
          audio.play('ready', { v: 0.4 });
        }
        draw(other && 'join');
      },

      see: (v) => {
        sel = v;
        draw();
      },

      down: () => {
        ui.close(true);
        openGate();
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
