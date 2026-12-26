// The display in a fight. It writes only what has changed; each part of it has a function of its own.
import { G } from '../../core/state.js';
import { input } from '../../core/input.js';
import { R } from '../../render/renderer.js';
import { STARS, BOONS, SLOTS } from '../../game/boons.js';
import { $, el, img, key, markup, usePack } from '../parts.js';
import { css, clamp } from '../../core/utils.js';
import { DIFF } from '../../game/rules.js';
import { drawn } from '../../game/spare/hand.js';
import { countOf, isWorn, shareOf } from '../../game/spare/spares.js';
import { AFF } from '../../game/afflict.js';
import { DOOMS } from '../../game/saint/dooms.js';
import { TIER, tier, blazeT, goldMul, need } from '../../game/growth.js';
import { tr } from '../../lang/index.js';
import { ROOM_TYPE } from '../../constants/rooms.js';
import { page, H, last, set, pop } from '../page.js';
import { findGauge, gauge, gaugeHtml } from './gauge.js';
import { findOil, oil, oilHtml, watches } from './oil.js';
import { findVoyage, stages, voyage, voyageHtml } from './voyage.js';

const LONG = 110; // letters: from here on a prompt needs more than two lines
/** what waits further along a realm: a wanderer or a guardian, the stall, the boss */
const WAY = { 3: 'event', 6: 'shop', 7: 'boss' };

/** makes the display and remembers its parts */
export function buildHud() {
  const hud = el(markup`
      <div id="hud" hidden>
        <div class="tl">
          <div class="depth"></div>
          <div class="where"><div class="realm"></div><div class="place"></div></div>
          ${oilHtml()}
          ${voyageHtml()}
          <div class="dock"></div>
        </div>
        <div class="tr">
          <div class="till">
            <span class="purse gold">${img('gold', '#ffd060')}<b>0</b><small>${tr('ui.init.glints')}</small></span>
            <span class="purse ash">${img('ash', '#cbbbe0')}<b>0</b><small>${tr('ui.init.ash')}</small></span>
            <span class="purse shard">${img('shard', '#8affe0')}<b>0</b><small>${tr('ui.init.shards')}</small></span>
          </div>
          <button class="ibtn net0" data-a="net" aria-label="${tr('ui.title.playOnline')}">${img('twins')}</button>
          <button class="ibtn emo0" aria-label="${tr('ui.emotes.title')}">${img('emo-grin')}</button>
          <button class="ibtn" data-a="pause" aria-label="${tr('ui.init.pause')}"><i></i><i></i></button>
        </div>
        <div class="boss"></div>
        <div class="marks"></div>
        <div class="overhead"></div>
        <div class="voice" hidden><b></b><span></span></div>
        <div class="abil">
          <span data-k="spare" hidden>
            <i class="ic0"></i>
            <i class="hull"></i>
            <b class="left"></b>
            <i class="bdg"></i>
            <u data-key-of="swap"></u>
            <em>${tr('spare.hand')}</em>
          </span>
          ${['attack', 'special', 'cast', 'dash', 'lumen']
            .map(
              (k) =>
                markup`
                  <span data-k="${k}">
                    ${img(k)}${['special', 'cast', 'dash'].includes(k) ? '<i class="cd"></i>' : ''}
                    ${k === 'special' || k === 'attack' ? '<i class="uses"></i>' : ''}
                    <i class="bdg"></i>
                    ${k === 'lumen' ? '' : `<u data-key-of="${k}"></u>`}
                    <em>${SLOTS[k]}</em>
                  </span>
                `,
            )
            .join('')}
        </div>
        <div class="blaze" hidden><b></b><span><em></em><small></small></span><div><i></i></div></div>
        <div class="affs"></div>
        ${gaugeHtml()}
        <div class="vitals">
          <div class="nova">
            <svg viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="43"/>
              <circle class="p" cx="50" cy="50" r="43" pathLength="100"/>
            </svg>
            ${img('nova')}
            <u data-key-of="nova"></u>
            <em>${tr('ui.init.nova')}</em>
          </div>
          <div class="bars">
            <div class="wicks"></div>
            <div class="trait"><i class="ic0"></i><b></b><span></span></div>
            <div class="life"><i class="g"></i><i class="f"></i><span></span></div>
            <div class="lum"><i class="f"></i><span></span></div>
            <div class="xp"><b></b><div><i></i></div></div>
          </div>
        </div>
        <div class="prompt" hidden><u data-key-of="interact"></u><div><b></b><small></small></div></div>
        <div class="fps"></div>
      </div>
    `);

  for (const [k, s] of Object.entries({
    dock: '.dock',
    realm: '.realm',
    place: '.place',
    where: '.where',
    say: '.voice',
    own: '.overhead',
    ash0: '.purse.ash',
    shard0: '.purse.shard',
    blaze: '.blaze',
    blB: '.blaze b',
    blN: '.blaze em',
    blG: '.blaze small',
    blT: '.blaze i',
    affs: '.affs',
    xp: '.xp',
    xpL: '.xp b',
    xpF: '.xp i',
    depth: '.depth',
    gold: '.gold b',
    ash: '.ash b',
    shard: '.shard b',
    boss: '.boss',
    nova: '.nova',
    novaP: '.nova .p',
    wicks: '.wicks',
    trait: '.trait',
    trI: '.trait .ic0',
    trB: '.trait b',
    trS: '.trait span',
    life: '.life',
    lifeF: '.life .f',
    lifeG: '.life .g',
    lifeT: '.life span',
    lum: '.lum',
    lumF: '.lum .f',
    lumT: '.lum span',
    usesI: '.abil [data-k=special] .cd',
    uses: '.abil [data-k=special] .uses',
    calls: '.abil [data-k=attack] .uses',
    cast: '.abil [data-k=cast]',
    castI: '.abil [data-k=cast] .cd',
    dash: '.abil [data-k=dash]',
    dashI: '.abil [data-k=dash] .cd',
    abil: '.abil',
    spare: '.abil [data-k=spare]',
    spareI: '.abil [data-k=spare] .ic0',
    spareN: '.abil .left',
    marks: '.marks',
    prompt: '.prompt',
    pB: '.prompt b',
    pS: '.prompt small',
    fps: '.fps',
  })) {
    H[k] = $(s, hud);
  }

  findGauge(hud);
  findOil(hud);
  findVoyage(hud);
  page.hud = hud;
  page.root.append(hud);
}

/** life was lost */
function hitFlash() {
  const e = H.life;
  e.classList.remove('hit');
  void e.offsetWidth;
  e.classList.add('hit');
}

/** life and lumen */
function life(p) {
  const hp = Math.max(0, Math.ceil(p.hp));
  set('hp', hp + '/' + p.maxHp, () => {
    const k = clamp(p.hp / p.maxHp, 0, 1);
    H.lifeF.style.transform = H.lifeG.style.transform = `scaleX(${k})`;
    H.lifeT.textContent = `${hp} / ${p.maxHp}`;
    if (hp < (last.hp0 ?? hp)) hitFlash();
    last.hp0 = hp;
    H.life.classList.toggle('low', k < 0.3);
    H.life.style.width = clamp(150 + p.maxHp * 0.75, 200, 330) + 'px';
  });
  set('lum', (p.lumen | 0) + '/' + p.maxLumen, () => {
    H.lumF.style.transform = `scaleX(${clamp(p.lumen / p.maxLumen, 0, 1)})`;
    H.lumT.textContent = p.lumen | 0;
    H.lum.style.width = clamp(120 + p.maxLumen * 0.8, 160, 300) + 'px';
  });
}

const EIGHTHS = 8; // steps in which a dot fills up

/** what is in store, as dots over a button, also over the one on a phone. The next one fills up like a clock.
 *  k: name of the row in H, act: the button */
function dots(k, act, { left, wait }, { n, cd }) {
  const next = left < n ? EIGHTHS - Math.ceil(clamp(wait / cd, 0, 1) * EIGHTHS) : 0;
  set(k, `${left}/${n}/${next}`, () => {
    const row = Array.from({ length: n }, (_, i) =>
      i < left ? '<b class="on"></b>' : i === left ? `<b style="--k:${(next / EIGHTHS) * 100}%"></b>` : '<b></b>',
    ).join('');
    H[k].innerHTML = row;
    H.tb[act].querySelector('.uses').innerHTML = row;
  });
}

/** how far each ability is from being ready */
function abilities(p) {
  set('nova', p.nova | 0, (v) => {
    H.novaP.style.strokeDasharray = `${v} 100`;
    H.nova.classList.toggle('full', v >= 100);
    H.tb.nova.classList.toggle('full', v >= 100);
  });
  const { cd } = p.chargesOf();
  const { left, wait } = p.charges;
  dots('uses', 'special', p.charges, p.chargesOf());
  dots('calls', 'attack', p.calls, drawn(p) ? { n: 0, cd: 1 } : p.callsOf());
  set('specialwait', !left && !drawn(p), (v) => H.tb.special.classList.toggle('wait', v));
  set('usescd', left ? 0 : Math.ceil(clamp(wait / cd, 0, 1) * 20), (v) => {
    H.usesI.style.transform = `scaleY(${v / 20})`;
  });
  set('cast', Math.ceil(clamp(p.castCd / (p.castMax || 3), 0, 1) * 20), (v) => {
    H.castI.style.transform = `scaleY(${v / 20})`;
    H.cast.classList.toggle('rdy', !v);
  });
  const dash = p.dashOf();
  set('dashcd', p.dashN < dash.n + p.st.dashes ? 0 : Math.ceil(clamp(p.dashCd / dash.cd, 0, 1) * 8), (v) => {
    H.dashI.style.transform = `scaleY(${v / 8})`;
    H.dash.classList.toggle('rdy', !v);
    H.tb.dash.classList.toggle('wait', v > 0);
  });
}

/** the second hand: what is in it, how much is left of it, and whether it is out */
function spare(p) {
  const s = p.spare;
  set('spare', s?.id || '', (v) => {
    H.spare.hidden = H.tb.swap.hidden = !v;
    if (!v) return;
    H.spareI.innerHTML = img(s.def.icon);
    H.spare.classList.toggle('worn', isWorn(s.def));
    H.tb.swap.querySelector('.ic0').innerHTML = img(s.def.icon);
  });
  set('spareout', !!s?.out, (v) => {
    H.spare.classList.toggle('out', v);
    H.tb.swap.classList.toggle('out', v);
  });
  if (!s) return;
  set('spareleft', s.id + Math.ceil(s.left), () => {
    H.spareN.textContent = H.tb.swap.querySelector('.left').textContent = countOf(s);
    H.spare.classList.toggle('low', shareOf(s) < 0.25);
    H.spare.style.setProperty('--left', `${shareOf(s) * 100}%`);
  });
  set('sparehull', isWorn(s.def) ? Math.round((s.hull / s.def.hull) * 40) : 0, (v) => {
    H.spare.style.setProperty('--hull', v / 40);
  });
}

/** the hero's own trick: pips if there are few, else a bar */
function trait(p) {
  const tm = p.trMax;
  const pip = tm <= 10;
  set('tr0', p.hid + tm, () => {
    H.trI.innerHTML = img(p.hero.trait.icon);
    H.trB.textContent = p.hero.trait.name;
    H.trS.className = pip ? 'pip' : 'bar';
    H.trS.innerHTML = pip ? '<i></i>'.repeat(tm) : '<i></i>';
    last.tr1 = null;
  });
  const full = p.tr >= tm - 0.01 || p.sure > 0 || p.hot > 0;
  set('tr1', pip ? p.tr | 0 : Math.round((p.tr / tm) * 60), (v) => {
    if (pip) {
      [...H.trS.children].forEach((e, i) => e.classList.toggle('y', i < v));
    } else {
      H.trS.firstChild.style.transform = `scaleX(${v / 60})`;
    }
  });
  set('tr2', full, (v) => H.trait.classList.toggle('full', v));
}

/** what the hero carries */
function purses(p, r, s) {
  set('wicks', p.wicks, (v) => {
    H.wicks.innerHTML = img('ember', '#ffc65a').repeat(v);
  });
  set('gold', r ? r.gold : -1, (v) => {
    H.gold.textContent = v;
    H.gold.parentNode.hidden = v < 0;
    pop(H.gold);
  });
  const got = (k, v) => {
    H[k].textContent = v;
    const e = H[k + '0'];
    if (!e._seen) {
      e._seen = 1;
      return;
    }
    e.classList.add('new');
    clearTimeout(e._t);
    e._t = setTimeout(() => e.classList.remove('new'), 2600);
    pop(H[k]);
  };
  set('ash', s.ash, (v) => got('ash', v));
  set('shard', s.shards, (v) => got('shard', v));
}

/** a climb's floors, nine at a time */
function floors(r) {
  return Array.from({ length: Math.min(9, r.rush.n) }, (_, i) => {
    const f = r.rush.n > 9 ? Math.floor(Math.max(0, r.floor - 1) / 9) * 9 + i + 1 : i + 1;
    return markup`
              <i class="${
                f < r.floor || (f === r.floor && r.type !== ROOM_TYPE.BOSS)
                  ? 'd'
                  : f === r.floor
                    ? 'n'
                    : f === r.floor + 1
                      ? 'up'
                      : ''
              }">
              </i>
            `;
  }).join('');
}

/** a realm's eight chambers */
function chambers(r) {
  return Array.from(
    { length: 8 },
    (_, i) =>
      markup`
                  <i class="${i + 1 < r.room ? 'd' : i + 1 === r.room ? 'n' : ''} ${i === 7 ? 'b' : ''} ${WAY[i] ? 'w' : ''}">
                    ${WAY[i] ? img(WAY[i]) : ''}
                  </i>
                `,
  ).join('');
}

/** realm, chamber, difficulty and omen */
function place(r) {
  set('room', r ? r.depth : 0, () => {
    H.where.classList.remove('on');
    void H.where.offsetWidth;
    H.where.classList.add('on');
    H.where.classList.toggle('om', !!r?.omenD);
    H.realm.textContent = G.arena.realm.name;
    H.depth.classList.toggle('climb', !!r?.rush);
    H.place.innerHTML = r
      ? markup`
          ${r.rush && r.floor ? `${tr('ui.tick.floor', { floor: r.floor })} ` : ''}${G.arena.theme?.name || ''}
          <i style="color:${css(DIFF[r.diff].c)}">${DIFF[r.diff].name}</i>
          ${
            r.omenD
              ? `<i class="om" style="color:${css(r.omenD.c)}">${img(r.omenD.icon, css(r.omenD.c))}${r.omenD.name}</i>`
              : ''
          }
        `
      : '';
    H.depth.innerHTML = !r ? '' : r.watch ? watches(r) : r.leg ? stages(r) : r.rush ? floors(r) : chambers(r);
  });
}

/** which star has changed which ability, and the keys to press */
function gifts(p, r) {
  set('slots', p.boons.length * 100 + p.boons.reduce((a, b) => a + b.lvl + b.rar * 7, 0) + (r ? 1e6 : 0), () => {
    for (const e of H.abil.children) {
      const b = p.boons.find((q) => BOONS[q.id].slot === e.dataset.k);
      const S = b && STARS[BOONS[b.id].star];
      e.classList.toggle('on', !!b);
      e.style.setProperty('--c', S ? css(S.hex) : '#4a2c2a');
      $('.bdg', e).innerHTML = S ? img(S.id) : '';
    }
  });
  set('pad', !!input.pad, () => {
    for (const e of page.hud.querySelectorAll('[data-key-of]')) e.innerHTML = key(e.dataset.keyOf);
  });
}

/** what can be used here */
function prompt() {
  const it = G.interact;
  set('it', it ? it.label + (it.sub || '') + (it.cost || '') + (it.omen?.name || '') : '', (v) => {
    H.prompt.hidden = !v;
    document.body.classList.toggle('canuse', !!v);
    if (v) {
      H.prompt.classList.toggle('long', (it.sub || '').length > LONG);
      H.pB.textContent = it.label;
      H.pS.textContent = (it.cost ? `${tr('ui.tick.glints', { cost: it.cost })} ` : '') + (it.sub || '');
      if (it.omen) {
        H.pS.append(
          el(
            markup`
                <span class="omen" style="color:${css(it.omen.c)}">
                  ${img(it.omen.icon, css(it.omen.c))}
                  <b>${tr('ui.tick.omen', { name: it.omen.name })}</b> ${it.omen.d}
                </span>
              `,
          ),
        );
      }
    }
  });
}

/** experience, and the blaze of felled foes */
function progress(r) {
  if (r) {
    set('xp', r.lvl + '_' + Math.round((r.xp / need(r.lvl)) * 60) + '_' + r.owed.length, () => {
      H.xpL.textContent = r.lvl;
      H.xpF.style.transform = `scaleX(${clamp(r.xp / need(r.lvl), 0, 1)})`;
      H.xp.classList.toggle('up', r.owed.length > 0);
    });
    const t = tier(r);
    set('bl', r.streak > 2 ? r.streak + '_' + t : '', (v) => {
      H.blaze.hidden = !v;
      if (v) {
        H.blB.textContent = r.streak;
        H.blN.textContent = TIER[t].name || tr('ui.tick.blaze');
        H.blG.textContent = tr('ui.tick.glints2', { goldMul: goldMul(r).toFixed(1) });
        H.blaze.dataset.t = t;
        pop(H.blB);
      }
    });
    if (r.streak > 2) {
      set('blt', Math.round(clamp(r.streakT / blazeT(), 0, 1) * 40), (v) => {
        H.blT.style.transform = `scaleX(${v / 40})`;
      });
    }
  }
  set('xpv', !!r, (v) => {
    H.xp.hidden = !v;
    if (!v) H.blaze.hidden = true;
  });
}

/** a ring that runs down round a picture. n: a number in its corner */
const ringOf = (id, { c, icon, name }, share = 1, n = '') => markup`
  <span data-k="${id}" style="--c:${css(c)}">
    <svg viewBox="0 0 40 40">
      <circle cx="20" cy="20" r="17"/>
      <circle class="p" cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="${share * 100} 100"/>
    </svg>
    ${img(icon, css(c))}
    ${n && `<u>${n}</u>`}
    <b>${name}</b>
  </span>
`;

/** what foes have done to them, for seconds, and what the One-Armed Saint has laid on them, for so many fights */
function afflictions(p, r) {
  const A = p.aff || {};
  const ak = r ? Object.keys(A) : [];
  const dooms = r?.dooms || [];
  set('affs', ak.join() + '|' + dooms.map((d) => d.id + d.left).join(), () => {
    H.affs.innerHTML =
      ak.map((k) => ringOf(k, AFF[k])).join('') +
      dooms.map(({ id, left }) => ringOf(id, DOOMS[id], left / DOOMS[id].fights, left)).join('');
  });
  ak.forEach((k, i) =>
    set('af' + i, k + Math.round((A[k].t / A[k].d) * 40), () => {
      const e = H.affs.children[i]?.querySelector('.p');
      if (e) e.style.strokeDasharray = `${clamp(A[k].t / A[k].d, 0, 1) * 100} 100`;
    }),
  );
}

/** bars of the bosses */
function bossBars() {
  const B = G.bosses;
  set('bn', B ? B.map((b) => b.uid).join() : '', () => {
    H.boss.innerHTML = B
      ? B.map(
          (b) =>
            markup`
                <div class="bb" style="--c:${css(b.def.soul)}">
                  <b>${b.def.name}${b.def.title && B.length < 2 ? `<small>${b.def.title}</small>` : ''}</b>
                  <div><i class="g"></i><i class="f"></i><i class="a"></i></div>
                </div>
              `,
        ).join('')
      : '';
    H.boss.classList.toggle('duo', B?.length > 1);
  });
  if (B) {
    B.forEach((b, i) => {
      set('b' + i, b.uid + '_' + Math.round((b.hp / b.maxHp) * 500) + '_' + Math.round(b.armor), () => {
        const q = H.boss.children[i];
        if (!q) return;
        const k = clamp(b.hp / b.maxHp, 0, 1);
        q.querySelector('.f').style.transform = q.querySelector('.g').style.transform = `scaleX(${k})`;
        q.querySelector('.a').style.transform = `scaleX(${b.maxArmor ? b.armor / b.maxArmor : 0})`;
        q.classList.toggle('dead', !!b.dead);
      });
    });
  }
}

/** frames until the next look at the speed */
let wait = 0;

/** frames per second, if asked for */
function speed() {
  wait--;
  if (wait <= 0) {
    wait = 20;
    set(
      'fps',
      G.settings.fps
        ? tr('ui.tick.fpsDraws', {
            fps: Math.round(R.fps),
            calls: G.calls || 0,
            scale: Math.round((R.scale / devicePixelRatio) * 100),
          })
        : '',
      (v) => {
        H.fps.textContent = v;
      },
    );
  }
}

export const HUD = {
  tick() {
    const p = G.player;
    const r = G.run;
    const s = G.save;
    const on = G.mode === 'run' || G.mode === 'hub';
    set('calm', !!G.settings.reduced, (v) => document.body.classList.toggle('calm', v));
    set('art', G.settings.art, usePack);
    set('hud', on, (v) => {
      page.hud.hidden = !v;
    });
    set('fresh', s.runs < 2, (v) => document.body.classList.toggle('fresh', v));
    if (!on || !p) return;
    set('mode', G.mode, (v) => {
      page.hud.dataset.mode = v;
    });
    life(p);
    abilities(p);
    spare(p);
    gauge(p);
    oil(r);
    voyage(r);
    trait(p);
    purses(p, r, s);
    place(r);
    gifts(p, r);
    this.marks();
    this.voice();
    this.tickEmoji();
    this.tickWheel();
    this.thumbs(p, r);
    this.promises();
    prompt();
    progress(r);
    afflictions(p, r);
    bossBars();
    speed();
  },
};
