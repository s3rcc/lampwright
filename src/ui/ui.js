import { G } from '../core/state.js';
import { store, wipe, pack, unpack } from '../core/save.js';
import { input } from '../core/input.js';
import { audio, music } from '../core/audio.js';
import { R } from '../render/renderer.js';
import { RARITY_CSS, SPARK_CSS } from '../constants/rarity.js';
import { STARS, RAR, BOONS, SLOTS, boonText, boonValue } from '../game/boons.js';
import { castName } from '../game/folk.js';
import { enterHub } from '../game/hub.js';
import { quitRun, leaveRun, resumeRun } from '../game/run/leaving.js';
import { transition } from '../game/scene.js';
import { waiting } from '../game/checkpoint.js';
import { REALMS } from '../world/realms.js';
import { $, el, img, pic, time, purse, key, warm, warmStar, bold, hand, price, markup, ART, usePack } from './parts.js';
import { panel, row, refold } from './panel.js';
import { free, box } from './room.js';
import { HUB, PAGES, frame, nightView } from './menus.js';
import { HOME_UI } from './home.js';
import { active, have, QUESTS } from '../game/quests.js';
import { css, pick, clamp } from '../core/utils.js';
import { icon } from './icons.js';
import { DIFF } from '../game/rules.js';
import { AFF } from '../game/afflict.js';
import { CALLINGS, STEP, HEROES, inWords } from '../game/heroes.js';
import { suits, SPARK, sparkText, TIER, tier, blazeT, goldMul, need } from '../game/growth.js';
import { tr, num, short, someone, lang, LANGS, speakLanguage } from '../lang/index.js';
import { patch } from './patch.js';
import { screenWay, toggleScreen, onScreenChange, holdStill } from './device.js';
import { REALM_ORDER, ROOM_STATE, ROOM_TYPE } from '../constants/rooms.js';

const CTRL = [
  ['speed', tr('ui.ctrl.0.1'), 'W A S D', tr('ui.ctrl.0.3')],
  ['mark', tr('ui.ctrl.1.1'), tr('ui.ctrl.1.2'), tr('ui.ctrl.1.3')],
  ['attack', tr('ui.ctrl.2.1'), tr('ui.ctrl.2.2'), 'X'],
  ['special', tr('ui.ctrl.3.1'), tr('ui.ctrl.3.2'), 'Y'],
  ['cast', tr('ui.ctrl.4.1'), 'Q', 'B'],
  ['dash', tr('ui.ctrl.5.1'), tr('ui.ctrl.5.2'), 'A'],
  ['nova', tr('ui.ctrl.6.1'), 'F', 'RT'],
  ['gate', tr('ui.ctrl.7.1'), 'E', 'RB'],
  ['dust', tr('ui.ctrl.8.1'), tr('ui.ctrl.8.2'), tr('ui.ctrl.8.3')],
  ['settings', tr('ui.ctrl.9.1'), tr('ui.ctrl.9.2'), tr('ui.ctrl.9.3')],
];

/** one line for each star's trick, shown with its gifts */
const WORD = {
  ember: [tr('ui.word.ember.0'), tr('ui.word.ember.1')],
  tide: [tr('ui.word.tide.0'), tr('ui.word.tide.1')],
  storm: [tr('ui.word.storm.0'), tr('ui.word.storm.1')],
  frost: [tr('ui.word.frost.0'), tr('ui.word.frost.1')],
  moth: [tr('ui.word.moth.0'), tr('ui.word.moth.1')],
  thorn: [tr('ui.word.thorn.0'), tr('ui.word.thorn.1')],
  dawn: [tr('ui.word.dawn.0'), tr('ui.word.dawn.1')],
};

/** each Kindling keeps its own number in its star's suit */
const NUM = {};
const CNT = {};

for (const k in BOONS) {
  const s = BOONS[k].star;
  NUM[k] = CNT[s] = (CNT[s] ?? -1) + 1;
}

/** one Kindling as a card */
const boonCard = (b, o = {}) => {
  const d = BOONS[b.id];
  const pose = d.slot || (d.leg ? 'leg' : NUM[b.id] % 2 ? 'boon' : 'omen');
  return {
    art: d.duo ? [`${d.star}-boon`, `${d.star2}-boon`] : [`${d.star}-${pose}`],
    badge: d.slot || (d.leg ? 'crown' : d.duo ? 'twins' : 'passive'),
    no: NUM[b.id],
    name: d.name,
    c: RARITY_CSS[b.rar],
    r: b.rar,
    rank: `${RAR[b.rar]}${b.lvl > 1 ? ` ${tr('ui.boonCard.level', { lvl: b.lvl })}` : ''}`,
    d: boonText(b),
    seal: 1,
    ...o,
  };
};

/** where a run that was left is waiting, in words */
const WHERE = (q) => {
  const r = q.run;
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

let root;
let hud;
let H = {};
let stack = [];
let last = {};
const SRAR = [tr('ui.srar.0'), tr('ui.srar.1'), tr('ui.srar.2'), tr('ui.srar.3')];

const set = (k, v, f) => {
  if (last[k] !== v) {
    last[k] = v;
    f(v);
  }
};

/** what waits further along a realm: a wanderer or a guardian, the stall, the boss */
const WAY = { 3: 'event', 6: 'shop', 7: 'boss' };

export const ui = (G.ui = {
  ...HOME_UI,
  guard: 260,

  init() {
    root = $('#ui');
    hud = el(markup`
      <div id="hud" hidden>
        <div class="tl">
          <div class="depth"></div>
          <div class="where"><div class="realm"></div><div class="place"></div></div>
          <div class="dock"></div>
        </div>
        <div class="tr">
          <div class="till">
            <span class="purse gold">${img('gold', '#ffd060')}<b>0</b><small>${tr('ui.init.glints')}</small></span>
            <span class="purse ash">${img('ash', '#cbbbe0')}<b>0</b><small>${tr('ui.init.ash')}</small></span>
            <span class="purse shard">${img('shard', '#8affe0')}<b>0</b><small>${tr('ui.init.shards')}</small></span>
          </div>
          <button class="ibtn net0" data-a="net" aria-label="${tr('ui.title.playOnline')}">${img('twins')}</button>
          <button class="ibtn" data-a="pause" aria-label="${tr('ui.init.pause')}"><i></i><i></i></button>
        </div>
        <div class="boss"></div>
        <div class="marks"></div>
        <div class="voice" hidden><b></b><span></span></div>
        <div class="abil">
          ${['attack', 'special', 'cast', 'dash', 'lumen']
            .map(
              (k) =>
                markup`
                  <span data-k="${k}">
                    ${img(k)}${k === 'cast' || k === 'dash' ? '<i class="cd"></i>' : ''}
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
    root.append(hud);
    root.append(
      el(
        markup`
          <div id="fx">
            <div class="bar t"></div>
            <div class="bar b"></div>
            <div class="tag"></div>
            <div class="card"><b></b><small></small></div>
            <div class="bark"><b></b><span></span></div>
            <div class="toasts"></div>
            <div class="flash"></div>
            <div class="call"></div>
            <div class="lvl"></div>
            <div class="hints"></div>
            <div class="saved"><i></i>${tr('ui.init.saved')}</div>
          </div>
        `,
      ),
      el('<div id="modals"></div>'),
    );
    for (const [k, s] of Object.entries({
      dock: '.dock',
      realm: '.realm',
      place: '.place',
      where: '.where',
      say: '.voice',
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
      cast: '.abil [data-k=cast]',
      castI: '.abil [data-k=cast] .cd',
      dash: '.abil [data-k=dash]',
      dashI: '.abil [data-k=dash] .cd',
      abil: '.abil',
      marks: '.marks',
      prompt: '.prompt',
      pB: '.prompt b',
      pS: '.prompt small',
      fps: '.fps',
    })) {
      H[k] = $(s, hud);
    }
    warm();
    holdStill();
    onScreenChange(() => {
      $('.titlem [data-a=full]')?.toggleAttribute('hidden', screenWay() === 'on');
      this.sets?.();
    });
    root.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.a === 'pause') {
        this.pause();
        return;
      }
      if (b.dataset.a === 'net' && !stack.length) {
        audio.play('uiOk', { v: 0.5 });
        this.online();
        return;
      }
      const m = stack[stack.length - 1];
      if (!m || performance.now() - m.at < this.guard) return;
      audio.start();
      const f = m.on?.[b.dataset.a];
      if (f) {
        audio.play(b.dataset.snd || 'uiOk', { v: b.matches('.tarot') ? 1 : 0.5 });
        f(b.dataset.v, b);
      }
    });
    const over = (b) => {
      if (!b.matches('.hand > .tarot')) audio.play('ui', { v: 0.25 });
      // cards that are dealt under a resting pointer are not touched
      else if (performance.now() - (stack[stack.length - 1]?.at || 0) > 600) audio.play('cardUp', { gap: 0.07 });
    };
    const tell = (e) => {
      const t = e.target.closest?.('[data-d]');
      const m = stack[stack.length - 1];
      if (!t || !m?.page?.detail || m.told === t.dataset.d) return;
      m.told = t.dataset.d;
      $('.detail', m.e).innerHTML = m.page.detail(t.dataset.d);
      m.page.show?.(t.dataset.d, m.e);
    };
    root.addEventListener('pointerover', tell);
    root.addEventListener('focusin', tell);
    root.addEventListener('pointerover', (e) => {
      const b = e.target.closest('button');
      if (b && b !== this.hov && !b.disabled) over(b);
      this.hov = b;
    });
    root.addEventListener('focusin', (e) => {
      if (e.target.matches('button:focus-visible')) over(e.target);
    });
    // a card is heard when it is seen: its own animation calls the sound, however long the window took to draw, and a
    // window that is gone calls nothing
    root.addEventListener('animationstart', (e) => {
      const m = stack[stack.length - 1];
      if (!m?.e.contains(e.target) || !e.target.matches('.hand > .tarot')) return;
      if (e.animationName === 'turn') audio.play('card', { gap: 0.02 });
      if (e.animationName === 'sheen') audio.play('rare', { gap: 0.6 });
    });
    input.onMenu = (a) => {
      const m = stack[stack.length - 1];
      if (m) {
        if (m.close) {
          audio.play('ui', { v: 0.4 });
          this.close();
        }
      } else if (G.mode === 'run' || G.mode === 'hub') {
        if (!G.player.dead && !G.cutscene && !G.swap && G.run?.state !== ROOM_STATE.WON) this.pause(a === 'build');
      }
    };
    input.onNav = (d) => this.nav(d);
    input.onConfirm = () => {
      if (stack.length) document.activeElement?.click?.();
    };
    input.onPage = (d) => stack[stack.length - 1]?.turn?.(d);
    input.onKey = (c) => {
      if (!stack.length) return;
      if (c === 'KeyQ' || c === 'KeyE') {
        input.onPage(c === 'KeyQ' ? -1 : 1);
        return;
      }
      const d = { ArrowUp: 0, ArrowDown: 1, ArrowLeft: 2, ArrowRight: 3, KeyW: 0, KeyS: 1, KeyA: 2, KeyD: 3 }[c];
      if (d !== undefined && document.activeElement?.type !== 'range') this.nav(d);
      const n = +(/^Digit(\d)$/.exec(c)?.[1] || 0);
      if (n) $(`[data-key="${n}"]`, stack[stack.length - 1].e)?.click();
    };
    input.onBlur = () => {
      if (G.net.live) return;
      if (
        G.mode === 'run' &&
        !stack.length &&
        !G.player.dead &&
        !G.cutscene &&
        !G.swap &&
        G.run.state === ROOM_STATE.FIGHT
      ) {
        this.pause();
      }
    };
    this.touch();
  },

  // ------------------------------------------------------------ modal stack
  open(html, on = {}, o = {}) {
    const e = el(`<section class="modal ${o.cls || ''}" role="dialog" aria-modal="true">${html}</section>`);
    const m = { e, on, close: o.close !== false, at: performance.now(), onClose: o.onClose };
    if (m.close) on.close ||= () => this.close();
    stack.push(m);
    $('#modals').append(e);
    G.paused = true;
    input.clear();
    if (G.run) audio.duckTo(0.75, 1400, 0.12);
    document.body.classList.add('menu');
    if ($('.hand > .tarot', e)) {
      audio.settle();
      audio.play('deal');
    }
    const f = $('[autofocus]', e) || $('button:not([disabled])', e);
    if (input.pad && !input.touch) {
      f?.focus({ preventScroll: true });
    } else {
      e.tabIndex = -1;
    }
    return m;
  },

  close(all) {
    do {
      const m = stack.pop();
      if (!m) break;
      m.e.classList.add('out');
      setTimeout(() => m.e.remove(), 160);
      m.onClose?.();
    } while (all && stack.length);
    if (!stack.length) {
      G.paused = false;
      input.clear();
      audio.duckTo(1, 18000, 0.15);
      document.body.classList.remove('menu');
      document.activeElement?.blur?.();
    }
  },

  get busy() {
    return stack.length > 0;
  },

  /**
   * only what is different changes on the page (patch.js). fresh: a selector for what should come in anew, such as
   * cards dealt again. on: the window, if it may not be the topmost
   */
  redraw(html, { fresh, on } = {}) {
    const m = on || stack[stack.length - 1];
    const sc = [...m.e.querySelectorAll('.scroll,.pg')].map((q) => q.scrollTop);
    const a = document.activeElement?.dataset;
    const key = a && a.a ? `[data-a="${a.a}"]${a.v ? `[data-v="${a.v}"]` : ''}` : null;
    if (fresh) m.e.querySelectorAll(fresh).forEach((q) => q.remove());
    patch(m.e, html);
    m.told = null;
    m.e.querySelectorAll('.scroll,.pg').forEach((q, i) => {
      if (sc[i]) q.scrollTop = sc[i];
    });
    if (key && !m.e.contains(document.activeElement)) $(key, m.e)?.focus({ preventScroll: true });
  },

  nav(d) {
    const m = stack[stack.length - 1];
    if (!m) return;
    const l = [...m.e.querySelectorAll('button:not([disabled]),input')];
    const c = document.activeElement;
    if (!l.includes(c)) {
      l[0]?.focus();
      return;
    }
    const a = c.getBoundingClientRect();
    const x = a.x + a.width / 2;
    const y = a.y + a.height / 2;
    let b = null;
    let bs = 1e9;
    for (const q of l) {
      if (q === c) continue;
      const r = q.getBoundingClientRect();
      const dx = r.x + r.width / 2 - x;
      const dy = r.y + r.height / 2 - y;
      const f = [-dy, dy, -dx, dx][d];
      const s = Math.abs(d < 2 ? dx : dy);
      if (f < 6) continue;
      const v = f + s * 2.2;
      if (v < bs) {
        bs = v;
        b = q;
      }
    }
    b?.focus();
    b?.scrollIntoView({ block: 'nearest' });
  },

  // ------------------------------------------------------------ choices
  boons(star, list, cb, reroll) {
    const S = STARS[star];
    const met = G.save.met[star];
    const line = met ? pick(S.lines) : S.first;
    G.save.met[star] = (met || 0) + 1;
    const own = G.player.boons;
    const cards = (l) =>
      hand(
        l.map((b) => {
          const d = BOONS[b.id];
          const sw = b.swap && own.find((q) => q.id === b.swap);
          const up = b.flare !== undefined;
          return boonCard(b, {
            cls: up ? 'flare' : '',
            ...(up ? { rank: `<s>${RAR[b.flare]}</s> ${RAR[b.rar]}` } : {}),
            foot: sw
              ? `<span class="swap">${tr('ui.boons.replaces', { name: BOONS[sw.id].name })}</span>`
              : d.slot
                ? `${key.has(d.slot) ? key(d.slot) : ''}${tr('ui.boons.changesYour', { SLOTS: SLOTS[d.slot] })}`
                : tr('ui.boons.alwaysOn'),
          });
        }),
      );
    const view = (l) =>
      markup`
        <div class="star" style="--s:${css(S.hex)}">
          <header><h2>${img(star)}${S.name}<small>${S.title}</small></h2><p class="line">${line}</p></header>
          ${cards(l)}
          <footer>
            <p class="word">${img(star)}<span><b>${WORD[star][0]}</b>: ${WORD[star][1]}.</span></p>
            ${
              reroll && G.run?.rerolls > 0
                ? `<button class="btn sm" data-a="re">${img('dice')}${tr('ui.boons.rerollLeft', { rerolls: G.run.rerolls })}</button>`
                : ''
            }
          </footer>
        </div>
      `;
    this.open(
      view(list),
      {
        t: (i) => {
          this.close();
          cb(list[+i]);
          store();
        },

        re: () => {
          const n = reroll();
          if (n) {
            list = n;
            audio.play('deal');
            this.redraw(view(list), { fresh: '.hand' });
          }
        },
      },
      { close: false, cls: 'boonm' },
    );
  },

  /** her gift lies on the floor: fetch her cards */ near: warmStar,

  choose({ title, sub, icon: ic, items }) {
    this.open(
      markup`
        <div class="panel pick">
          <header>${img(ic, '#ffc65a', 'big')}<h2>${title}</h2><p>${sub}</p></header>
          ${hand(items)}
        </div>
      `,
      {
        t: (i) => {
          this.close();
          items[+i].act();
        },
      },
      { close: false },
    );
  },

  temper(h, l, cb) {
    this.choose({
      title: tr('ui.temper.aNewTechnique'),
      sub: tr('ui.temper.stillHotWhatDoes', { weapon: h.weapon, name: h.name }),
      icon: 'temper',
      items: l.map((t) => ({
        scene: 'forge',
        icon: t.icon,
        no: h.techs.findIndex((q) => q.id === t.id),
        name: t.name,
        d: bold(inWords(G.player.moves, t.d)),
        c: '#ff9a5a',
        rank: h.weapon,
        act: () => cb(t),
      })),
    });
  },

  dust(l, cb) {
    const next = (b) => BOONS[b.id].d(boonValue({ ...b, lvl: b.lvl + 1 }));
    this.choose({
      title: tr('ui.dust.stardust'),
      sub: tr('ui.dust.chooseAKindlingTo'),
      icon: 'dust',
      items: l.map((b) =>
        boonCard(b, {
          rank: tr('ui.dust.level', { lvl: b.lvl, lvl2: b.lvl + 1 }),
          d: `<s>${boonText(b)}</s>${next(b)}`,
          seal: 0,
          act: () => cb(b),
        }),
      ),
    });
  },

  event(ev, n, items, then) {
    this.hush();
    this.open(
      markup`
        <div class="panel pick event">
          <header class="who">
            ${pic(n.id)}
            <div><h2>${n.c.name}</h2><small>${n.c.title}</small><p class="story">${ev.d}</p></div>
          </header>
          ${hand(
            items.map((t, i) => ({ scene: 'night', icon: t.icon, no: i, name: t.name, d: bold(t.d), c: '#b088ff' })),
          )}
        </div>
      `,
      {
        t: (i) => {
          this.close();
          if (!items[+i].act(then)) {
            then();
          } else if (!stack.length) {
            then();
          }
          store();
        },
      },
      { close: false },
    );
  },

  /** a word with a trader: their face, what they say, and a short list of what else they do */
  trade(n, line, list, pay) {
    this.hush();
    let said = line;
    const view = () =>
      markup`
        <div class="panel trade">
          <header class="who">
            ${pic(n.id)}
            <div><h2>${n.c.name}</h2><small>${n.c.title}</small><p class="story">${said}</p></div>
          </header>
          <div class="svc">
            ${list()
              .map(
                (r, i) =>
                  markup`
                    <button data-a="b" data-v="${i}" data-key="${i + 1}" ${r.off ? 'disabled' : ''} data-snd="ui">
                      ${img(r.ic)}
                      <span><b>${r.name}</b><small>${bold(r.d)}</small></span>
                      ${price('gold', r.cost, G.run.gold)}
                    </button>
                  `,
              )
              .join('')}
          </div>
          <footer>
            <span class="have">${img('gold')}<b>${G.run.gold}</b></span>
            <button class="btn sm" data-a="close">${tr('ui.trade.leave')}</button>
          </footer>
        </div>
      `;
    this.open(view(), {
      b: (i) => {
        const r = list()[+i];
        const ok = pay(r.cost);
        said = this.sp?.t || said;
        if (ok && r.shut) {
          this.close();
          r.act();
          return;
        }
        if (ok) r.act();
        this.redraw(view());
        if (!ok) $('.trade', stack[stack.length - 1].e).classList.add('no');
      },
    });
  },

  /** one voice at a time, above the head of whoever is speaking */
  say(n, t) {
    this.sp = { n, t, until: performance.now() + 1500 + t.length * 52 };
    H.say.children[0].textContent = n.c.name;
    H.say.children[1].textContent = t;
    H.say.hidden = false;
    H.say.classList.remove('on');
    void H.say.offsetWidth;
    H.say.classList.add('on');
  },

  hush() {
    this.sp = null;
    $('#fx .bark')?.classList.remove('on');
    if (H.say) H.say.hidden = true;
  },

  voice() {
    const s = this.sp;
    if (!s) return;
    if (performance.now() > s.until || G.swap || G.cine) {
      this.hush();
      return;
    }
    const z = this.zoom || 1;
    const W = innerWidth / z;
    const q = R.toScreen(s.n.x, s.n.h + (s.n.lift || 0) + 0.3, s.n.z);
    const x = clamp(q.x / z, Math.min(150, W / 2), W - Math.min(150, W / 2)) | 0;
    const y = Math.max(q.y / z, 110) | 0;
    H.say.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
  },

  /** a Wick gained: three Sparks, one choice */
  sparks(lvl, roll, cb) {
    let l = roll();
    const r = G.run;
    const p = G.player;
    const view = () =>
      markup`
        <div class="panel pick grow">
          <header>
            <div class="wick">${lvl || img('ember', '#5a2a10')}</div>
            <h2>${lvl ? tr('ui.sparks.yourWickBurnsLonger') : tr('ui.sparks.somebodyBottledThis')}</h2>
            <p>${tr('ui.sparks.chooseASparkIt')}</p>
          </header>
          ${hand(
            l.map((k) => {
              const S = SPARK[k.id];
              const n = p.sparks.filter((q) => q.id === k.id).length;
              return {
                scene: 'wick',
                icon: S.icon,
                no: Object.keys(SPARK).indexOf(k.id),
                name: S.name,
                c: SPARK_CSS[k.rar],
                r: k.rar,
                rank: SRAR[k.rar],
                d: sparkText(k),
                foot: suits(k.id, p.path) ? CALLINGS[p.path].name : n ? tr('ui.sparks.youHave', { n }) : '',
                seal: 1,
              };
            }),
          )}
          ${
            r.rerolls > 0
              ? `<footer><button class="btn sm" data-a="re">${img('dice')}${tr('ui.boons.rerollLeft', { rerolls: r.rerolls })}</button></footer>`
              : ''
          }
        </div>
      `;
    this.open(
      view(),
      {
        t: (i) => {
          this.close();
          cb(l[+i]);
        },

        re: () => {
          if (r.rerolls < 1) return;
          r.rerolls--;
          l = roll();
          audio.play('deal');
          this.redraw(view(), { fresh: '.hand' });
        },
      },
      { close: false, cls: 'growm' },
    );
  },

  paths(lvl, h, cb) {
    this.open(
      markup`
        <div class="panel wide path">
          <header>
            <h2>${tr('ui.paths.whatDoesBecome', { name: h.name })}</h2>
            <p>${tr('ui.paths.wickChooseACalling', { lvl })}</p>
          </header>
          ${hand(
            Object.entries(h.callings).map(([k, q], i) => {
              const s = Object.values(q.steps);
              const f = s[0];
              const c = s.find((o) => o.cap);
              return {
                v: k,
                snd: 'oath',
                scene: q.scene,
                icon: q.icon,
                no: i,
                name: q.name,
                c: css(q.c),
                r: 4,
                rank: `“${q.line}”`,
                d: `<b>${f.name}</b><br>${f.d}<span class="capd">${tr('ui.paths.atWick12', { name: c.name, d: c.d })}</span>`,
              };
            }),
          )}
        </div>
      `,
      {
        t: (k) => {
          this.close();
          cb(k);
        },
      },
      { close: false, cls: 'growm' },
    );
  },

  steps(lvl, path, list, cb) {
    const P = CALLINGS[path];
    const S = Object.keys(P.steps);
    this.open(
      markup`
        <div class="panel pick">
          <header>
            ${img(P.icon, css(P.c), 'big')}
            <h2>${P.name}</h2>
            <p>
              ${
                list.some((k) => STEP[k].cap)
                  ? tr('ui.steps.wickTheCallingEnds', { lvl })
                  : tr('ui.steps.wickLearnOne', { lvl })
              }
            </p>
          </header>
          ${hand(
            list.map((k) => ({
              v: k,
              snd: 'oath',
              scene: CALLINGS[STEP[k].path].scene,
              icon: STEP[k].icon,
              no: S.includes(k) ? S.indexOf(k) : 9,
              name: STEP[k].name,
              c: css(CALLINGS[STEP[k].path].c),
              rank: S.includes(k) ? '' : tr('ui.steps.aLessonFrom', { name: CALLINGS[STEP[k].path].name }),
              r: STEP[k].cap ? 4 : 2,
              d: inWords(G.player.moves, STEP[k].d),
            })),
          )}
        </div>
      `,
      {
        t: (k) => {
          this.close();
          cb(k);
        },
      },
      { close: false, cls: 'growm' },
    );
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
          resumeRun();
        },

        new: () => {
          this.close();
          next();
        },
      },
    );
    return true;
  },

  descend(go, sure) {
    if (!sure && this.still(() => this.descend(go, 1))) return;
    this.open(
      nightView(),
      {
        t: (k) => {
          this.close();
          audio.play('door');
          go(k);
        },
      },
      { cls: 'descm' },
    );
  },

  // ------------------------------------------------------------ Lamphouse stations: one frame, five pages (menus.js)
  station(id) {
    const ids = Object.keys(HUB);
    let m;
    const draw = (top) => {
      this.redraw(frame(id, m.page));
      if (top) for (const q of m.e.querySelectorAll('.scroll,.pg')) q.scrollTop = 0;
    };
    const go = (k) => {
      id = k;
      m.told = null;
      m.page = PAGES[k](draw, this);
      m.on = { ...m.page.on, go: swap, close: () => this.close() };
    };
    const swap = (k) => {
      if (k === id) return;
      go(k);
      draw(true);
      audio.play('door', { v: 0.25, p: 1.6 });
    };
    m = this.open('', {}, { cls: 'hubm' });
    go(id);
    m.turn = (d) => swap(ids[(ids.indexOf(id) + d + ids.length) % ids.length]);
    draw();
    if (input.pad && !input.touch) $('.ribbon .on', m.e)?.focus({ preventScroll: true });
  },

  armoury() {
    this.station('armoury');
  },
  cards() {
    this.station('cards');
  },
  vows() {
    this.station('vows');
  },
  novas() {
    this.station('novas');
  },
  ledger() {
    this.station('ledger');
  },

  // ------------------------------------------------------------ system screens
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
          if (!resumeRun()) {
            G.mode = 'hub';
            this.hubEnter();
          }
        },

        go: () => {
          audio.start().then?.(() => music.set('hub'));
          this.close();
          G.mode = 'hub';
          this.hubEnter();
        },

        net: () => this.online('room'),
        me: () => this.online('me'),
        set: () => this.settings(),
        how: () => this.controls(),
        full: () => this.fullScreen(),
      },
      { close: false, cls: 'titlem' },
    );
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

  hubEnter() {
    R.zoomT = 1.1;
    this.realmCard(
      tr('ui.hubEnter.theLamphouse'),
      G.save.runs
        ? pick([
            tr('ui.hubEnter.theLampIsStill'),
            tr('ui.hubEnter.theKettleRemembersYou'),
            tr('ui.hubEnter.somewhereBelowABell'),
          ])
        : tr('ui.hubEnter.theDescentIsIn'),
    );
    if (!G.save.runs) this.hint('hub');
  },

  controls() {
    this.open(
      markup`
        <div class="panel">
          <header><h2>${tr('ui.title.controls')}</h2></header>
          <div class="body scroll">
            <table class="ctl keys">
              <thead><tr><th></th><th>${tr('ui.controls.keyboard')}</th><th>${tr('ui.controls.gamepad')}</th></tr></thead>
              <tbody>
                ${CTRL.map(
                  (c) => `<tr><td>${img(c[0])}${c[1]}</td><td><kbd>${c[2]}</kbd></td><td><kbd>${c[3]}</kbd></td></tr>`,
                ).join('')}
              </tbody>
            </table>
            <div class="tips">
              <p>
                ${img('omega')}
                <span>${tr('ui.controls.holdAttackSpecialOr')}</span>
              </p>
              <p>${img('thief')}<span>${tr('ui.controls.strikingFromBehindDeals')}</span></p>
              <p>${img('dash')}<span>${tr('ui.controls.youCanDashThrough')}</span></p>
            </div>
          </div>
          <footer><button class="btn sm" data-a="close">${tr('ui.controls.close')}</button></footer>
        </div>
      `,
    );
  },

  pause() {
    const p = G.player;
    const r = G.run;
    const bl =
      p.boons
        .map((b) => {
          const d = BOONS[b.id];
          const S = STARS[d.star];
          return markup`
            <li style="--c:${RARITY_CSS[b.rar]}">
              ${img(d.slot || d.star || 'dust', css(S.hex))}
              <span>
                <b>${d.name}</b> <em>${RAR[b.rar]}${b.lvl > 1 ? ` ${tr('ui.boonCard.level', { lvl: b.lvl })}` : ''}</em>
                <span class="d">${boonText(b)}</span>
              </span>
            </li>
          `;
        })
        .join('') +
      [...p.tmp]
        .map((id) => p.moves.techs.find((t) => t.id === id))
        .filter(Boolean)
        .map(
          (t) =>
            markup`
              <li style="--c:#ff9a5a">
                ${img(t.icon, '#ff9a5a')}
                <span>${tr('ui.pause.technique', { name: t.name })}<span class="d">${inWords(p.moves, t.d)}</span></span>
              </li>
            `,
        )
        .join('');
    const agg = {};
    for (const k of p.sparks) (agg[k.id] ||= []).push(k);
    const gl = p.steps
      .map((k) => [k, CALLINGS[STEP[k].path]])
      .map(
        ([k, P]) =>
          markup`
            <li style="--c:${css(P.c)}">
              ${img(STEP[k].icon)}
              <span><b>${STEP[k].name}</b> <em>${P.name}</em><span class="d">${inWords(p.moves, STEP[k].d)}</span></span>
            </li>
          `,
      )
      .join('');
    const sl = Object.entries(agg)
      .map(([k, l]) => {
        const m = Math.max(...l.map((q) => q.rar));
        return markup`
          <span style="--c:${SPARK_CSS[m]}">
            ${img(SPARK[k].icon, SPARK_CSS[m])}${SPARK[k].name}${l.length > 1 ? ` ×${l.length}` : ''}
          </span>
        `;
      })
      .join('');
    this.open(
      markup`
        <div class="panel wide">
          <header class="row">
            <h2>${r ? tr('ui.pause.theLanternGutters') : tr('ui.hubEnter.theLamphouse')}</h2>
            ${
              r
                ? markup`
                  <p>
                    ${tr('ui.pause.wick', { time: time(G.runStats.time), what: r.rush ? (r.rush.n > 9 ? tr('ui.pause.floor', { floor: r.floor }) : tr('ui.pause.floorOf', { floor: r.floor, n: r.rush.n })) : tr('ui.pause.chamberOf24', { depth: r.depth }), lvl: r.lvl })} <b style="color:${css(DIFF[r.diff].c)}">${DIFF[r.diff].name}</b>
                  </p>
                `
                : purse()
            }
          </header>
          <div class="cols">
            <nav class="menu">
              <button class="btn" data-a="close" autofocus>${img('play')}${tr('ui.pause.resume')}</button>
              <button class="btn" data-a="net">${img('twins')}${G.net.on ? tr('ui.pause.yourRoom') : tr('ui.title.playOnline')}</button>
              <button class="btn" data-a="set">${img('settings')}${tr('ui.title.settings')}</button>
              <button class="btn" data-a="how">${img('controls')}${tr('ui.title.controls')}</button>
              ${
                r && r.state !== ROOM_STATE.WON && G.save.run && !G.net.live
                  ? `<button class="btn" data-a="leave">${img('gate')}${tr('ui.pause.saveAndLeave')}</button>`
                  : ''
              }
              ${
                r
                  ? `<button class="btn warn" data-a="quit">${img('quit')}${r.rush ? tr('ui.pause.abandonClimb') : tr('ui.pause.abandonRun')}</button>`
                  : `<button class="btn" data-a="err">${img('quest')}${tr('ui.pause.errandsAndMap')}</button>`
              }
              ${G.net.shared ? `<p class="d note">${tr('ui.pause.yourFriendsPlayOn')}</p>` : ''}
              ${
                r && G.save.run && !G.net.live
                  ? markup`
                    <p class="d note">
                      ${tr(`ui.pause.savedAt.${r.rush ? (r.type === ROOM_TYPE.BOSS ? 'floor' : 'landing') : 'chamber'}`)}
                    </p>
                  `
                  : ''
              }
            </nav>
            <div class="body scroll">
              <div class="held">
                ${pic('h_' + p.hid)}
                <div>
                  <h3>${p.hero.name}, ${p.hero.title}</h3>
                  <p class="d"><b>${p.aspect.name}.</b> ${bold(p.aspect.d)}</p>
                  <p class="d"><b>${p.hero.trait.name}.</b> ${bold(p.hero.trait.d)}</p>
                </div>
              </div>
              <div class="nums you">
                ${[
                  ['heart', p.maxHp, tr('ui.pause.life')],
                  ['shield', Math.round(clamp(p.st.armor, 0, 0.6) * 100) + '%', tr('ui.pause.defense')],
                  ['cloak', Math.round(p.st.dodge * 100) + '%', tr('ui.pause.dodge')],
                  ['lumen', p.maxLumen, tr('ui.pause.lumen')],
                  ['speed', (p.hero.base.speed * (1 + p.st.speed)).toFixed(1), tr('ui.pause.speed')],
                  ['eye', Math.round(p.st.crit * 100) + '%', tr('ui.pause.critical')],
                ]
                  .map(([i, v, n]) => `<span>${img(i)}<b>${v}</b>${n}</span>`)
                  .join('')}
              </div>
              ${
                r
                  ? markup`
                    <div class="five">
                      ${Object.keys(SLOTS)
                        .map((k) => {
                          const b = p.boons.find((q) => BOONS[q.id].slot === k);
                          const S = b && STARS[BOONS[b.id].star];
                          return markup`
                            <span class="${b ? 'on' : ''}" style="--c:${S ? css(S.hex) : '#6b5a4c'}">
                              <i class="medal">${img(k)}${S ? `<i class="bdg">${img(S.id)}</i>` : ''}</i>
                              <b>${SLOTS[k]}</b>
                              <small>${b ? BOONS[b.id].name : tr('ui.pause.noKindling')}</small>
                            </span>
                          `;
                        })
                        .join('')}
                    </div>
                  `
                  : ''
              }${gl ? `<ul class="build">${gl}</ul>` : ''}${sl ? `<div class="spl">${sl}</div>` : ''}
              ${
                bl
                  ? `<ul class="build">${bl}</ul>`
                  : markup`
                    <p class="d">
                      ${r ? tr('ui.pause.noKindlingsYetClear') : tr('ui.pause.kindlingsYouGatherOn')}
                    </p>
                  `
              }
            </div>
          </div>
        </div>
      `,
      {
        set: () => this.settings(),
        how: () => this.controls(),
        net: () => this.online('room'),

        err: () => {
          this.close();
          this.errands();
        },

        leave: () => {
          this.close(true);
          leaveRun();
        },

        quit: (v, b) => {
          if (!b.dataset.sure) {
            b.dataset.sure = 1;
            b.textContent = tr('ui.pause.reallyAbandon');
            return;
          }
          this.close(true);
          quitRun();
        },
      },
    );
  },

  settings() {
    const S = G.settings;
    const sl = (k, n) =>
      markup`
        <label class="set">
          <span>${n}</span>
          <input type="range" min="0" max="1" step="0.05" value="${S[k]}" data-k="${k}">
          <output>${Math.round(S[k] * 100)}%</output>
        </label>
      `;
    const tg = (k, n, d) =>
      markup`
        <button class="set tog ${S[k] ? 'on' : ''}" data-a="t" data-v="${k}" role="switch" aria-checked="${!!S[k]}">
          <span>${n}<small>${d}</small></span>
          <i></i>
        </button>
      `;
    const view = () =>
      markup`
        <div class="panel">
          <header><h2>${tr('ui.title.settings')}</h2></header>
          <div class="body scroll sets">
            ${sl('master', tr('ui.settings.masterVolume'))}${sl('music', tr('ui.settings.music'))}${sl('sfx', tr('ui.settings.effects'))}${sl('voice', tr('ui.settings.friendsVoices'))}${sl('shake', tr('ui.settings.screenShake'))}${input.touch ? sl('pads', tr('ui.settings.touchButtons')) : ''}
            <div class="set">
              <span>${tr('ui.settings.quality')}</span>
              <span class="seg">
                ${['auto', 'low', 'medium', 'high']
                  .map(
                    (q) =>
                      markup`
                        <button data-a="q" data-v="${q}" class="${S.quality === q ? 'on' : ''}">
                          ${tr(`ui.settings.qualities.${q}`)}
                        </button>
                      `,
                  )
                  .join('')}
              </span>
            </div>
            <div class="set">
              <span>${tr('ui.settings.artwork')}<small>${tr('ui.settings.artworkIs')}</small></span>
              <span class="seg">
                ${ART.map((k) => `<button data-a="art" data-v="${k}" class="${S.art === k ? 'on' : ''}">${tr(`ui.settings.art.${k}`)}</button>`).join('')}
              </span>
            </div>
            ${
              Object.keys(LANGS).length > 1
                ? markup`
                  <div class="set">
                    <span>${tr('ui.settings.language')}</span>
                    <span class="seg">
                      ${Object.entries(LANGS)
                        .map(
                          ([k, n]) =>
                            `<button data-a="l" data-v="${k}" class="${k === lang ? 'on' : ''}">${n}</button>`,
                        )
                        .join('')}
                    </span>
                  </div>
                `
                : ''
            }
            ${
              screenWay()
                ? markup`
                  <button class="set tog ${screenWay() === 'on' ? 'on' : ''}" data-a="full" role="switch" aria-checked="${screenWay() === 'on'}">
                    <span>${tr('ui.screen.full')}<small>${tr('ui.screen.hides')}</small></span>
                    <i></i>
                  </button>
                `
                : ''
            }
            ${tg('reduced', tr('ui.settings.reducedMotion'), tr('ui.settings.noShakeFlashesOr'))}${tg(
              'holdOmega',
              tr('ui.settings.holdToCharge'),
              tr('ui.settings.holdingAButtonCharges'),
            )}${tg('aimAssist', tr('ui.settings.aimAssist'), tr('ui.settings.nudgesAttacksTowardClose'))}${tg(
              'pixelfx',
              tr('ui.settings.pixelEffects'),
              tr('ui.settings.pixelArtBurstsOn'),
            )}${tg('numbers', tr('ui.settings.damageNumbers'), tr('ui.settings.showDamageDealt'))}${tg(
              'fps',
              tr('ui.settings.frameRate'),
              tr('ui.settings.showFpsAndDraw'),
            )}
            ${
              G.mode !== 'run'
                ? markup`
                  <div class="set">
                    <span>
                      ${tr('ui.settings.yourSave')}
                      <small>${tr('ui.settings.itLivesInThis')}</small>
                    </span>
                    <span class="seg">
                      <button data-a="out">${tr('ui.settings.saveToAFile')}</button>
                      <button data-a="in">${tr('ui.settings.loadAFile')}</button>
                    </span>
                  </div>
                `
                : ''
            }
          </div>
          <footer>
            ${G.mode !== 'run' ? `<button class="btn sm warn" data-a="wipe">${tr('ui.settings.eraseSave')}</button>` : ''}
            <button class="btn sm" data-a="close">${tr('ui.settings.done')}</button>
          </footer>
        </div>
      `;
    const m = this.open(
      view(),
      {
        t: (k) => {
          S[k] = !S[k];
          store();
          this.redraw(view());
        },

        q: (q) => {
          S.quality = q;
          R.setTier(q);
          store();
          this.redraw(view());
        },

        art: (k) => {
          S.art = k;
          usePack(k);
          warm();
          store();
          this.redraw(view());
        },

        l: speakLanguage,
        full: () => this.fullScreen(),

        out: () => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([pack()], { type: 'application/json' }));
          a.download = `lampwright-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        },

        in: (v, b) => {
          if (!b.dataset.sure) {
            b.dataset.sure = 1;
            b.textContent = tr('ui.settings.replaceThisSave');
            return;
          }
          const f = document.createElement('input');
          f.type = 'file';
          f.accept = '.json,application/json';
          f.onchange = async () => {
            const ok = f.files[0]?.size < 2e6 && unpack(await f.files[0].text());
            if (!ok) {
              b.textContent = tr('ui.settings.notALampwrightSave');
              delete b.dataset.sure;
              return;
            }
            audio.volumes();
            R.setTier(G.settings.quality);
            this.close(true);
            transition(() => enterHub(true));
          };
          f.click();
        },

        wipe: (v, b) => {
          if (!b.dataset.sure) {
            b.dataset.sure = 1;
            b.textContent = tr('ui.settings.eraseEverything');
            return;
          }
          wipe();
          this.close(true);
          transition(() => enterHub(true));
        },
      },
      { onClose: store },
    );
    this.sets = () => m.e.isConnected && this.redraw(view(), { on: m });
    m.e.addEventListener('input', (e) => {
      const k = e.target.dataset.k;
      if (!k) return;
      S[k] = +e.target.value;
      e.target.nextElementSibling.textContent = Math.round(S[k] * 100) + '%';
      audio.volumes();
    });
  },

  summary(st, then) {
    const s = G.save;
    const rows = [
      ['clock', st.best ? tr('ui.summary.newBestTime') : tr('ui.summary.time'), time(st.time)],
      ['chamber', tr('ui.summary.chambers'), st.rooms],
      ['skull', tr('ui.summary.foesFelled'), st.kills],
      ['might', tr('ui.summary.damageDealt'), num(Math.round(st.dmg))],
      ['claw', tr('ui.summary.damageTaken'), Math.round(st.taken)],
      ['wick', tr('ui.summary.wicksGained'), st.lvl || 1],
      ['ember', tr('ui.summary.longestBlaze'), st.streak || 0],
      ['shield', tr('ui.summary.chambersUnhurt'), st.flawless || 0],
      ['gold', tr('ui.summary.glintsFound'), st.gold],
    ];
    this.open(
      markup`
        <div class="panel end ${st.won ? 'won' : ''}">
          <header>
            <h1>${st.won ? tr('ui.summary.dawn') : tr('ui.summary.theLanternGoesOut')}</h1>
            <p>
              ${
                st.won
                  ? tr('ui.summary.youCarryTheSun')
                  : `${st.by ? tr('ui.summary.youFellTo', { realm: st.realm, room: st.room, by: someone(st.by) }) : tr('ui.summary.youFellInChamber', { realm: st.realm, room: st.room })} ${pick([tr('ui.summary.someoneRelightsTheLamp'), tr('ui.summary.theTideCarriesYou'), tr('ui.summary.theStarsSawThey')])}`
              }
            </p>
            <p class="night" style="color:${css(DIFF[st.diff || 'med'].c)}">${DIFF[st.diff || 'med'].name}</p>
          </header>
          <div class="tiles">
            ${rows.map((r) => `<div>${img(r[0])}<b>${r[2]}</b><span>${r[1]}</span></div>`).join('')}
          </div>
          <div class="gain">
            <span>${img('ash', '#cbbbe0')}${tr('ui.summary.ash', { ash: st.ash })}</span>
            <span>${img('shard', '#8affe0')}${tr('ui.summary.starshard', { n: st.shards })}</span>
          </div>
          <footer>
            <button class="btn big" data-a="ok" autofocus>${st.won ? tr('ui.summary.goHome') : tr('ui.summary.wakeInTheLamphouse')}</button>
          </footer>
        </div>
      `,
      {
        ok: () => {
          this.close(true);
          then();
        },
      },
      { close: false, cls: 'endm' },
    );
    store();
    return s;
  },

  // ------------------------------------------------------------ transient feedback
  show(sel, ms, f) {
    const e = $(sel);
    if (/tag|card|lvl/.test(sel)) this.quiet = performance.now() + ms;
    f?.(e);
    e.classList.remove('on');
    void e.offsetWidth;
    e.classList.add('on');
    clearTimeout(e._t);
    e._t = setTimeout(() => e.classList.remove('on'), ms);
  },

  realmCard(a, b) {
    $('#fx .tag').classList.remove('on');
    this.show('#fx .card', 3000, (e) => {
      e.className = 'card';
      e.children[0].textContent = a;
      e.children[1].textContent = b || '';
    });
  },

  bossCard(a, b) {
    this.show('#fx .card', 2500, (e) => {
      e.className = 'card foe';
      e.children[0].textContent = a;
      e.children[1].textContent = b || '';
    });
  },

  roomTag(t) {
    if (t) this.tag(t);
  },

  tag(t) {
    $('#fx .card').classList.remove('on');
    this.show('#fx .tag', 1900, (e) => {
      e.textContent = t;
    });
  },

  bark(n, t) {
    this.show('#fx .bark', 1500 + t.length * 38, (e) => {
      e.children[0].textContent = n;
      e.children[1].textContent = t;
    });
  },

  novaFlash(n) {
    this.show('#fx .flash', 900, (e) => {
      e.textContent = n;
    });
    audio.dip();
  },

  bars(v) {
    $('#fx').classList.toggle('cine', v);
    hud.classList.toggle('cine', v);
  },

  /** toasts wait their turn: never two at once, never on top of a banner */
  toast(t, d) {
    (this.tq ||= []).push([t, d]);
    if (this.tq.length > 4) this.tq.shift();
    this.pump();
  },

  pump() {
    if (this.tb) return;
    const w = (this.quiet || 0) - performance.now();
    const next = (ms, f) => {
      this.tb = setTimeout(() => {
        this.tb = 0;
        f?.();
        this.pump();
      }, ms);
    };
    if (!this.tq.length) return;
    if (w > 0) {
      next(w);
      return;
    }
    const q = this.tq.shift();
    const e = el(`<div class="toast"><b>${q[0]}</b><span>${q[1] || ''}</span></div>`);
    $('#fx .toasts').append(e);
    next(3600, () => e.remove());
  },

  callout(t) {
    this.show('#fx .call', 1100, (e) => {
      e.textContent = t;
      e.className = 'call';
    });
  },

  blaze(t) {
    this.show('#fx .call', 1500, (e) => {
      e.textContent = t;
      e.className = 'call hot';
    });
  },

  levelUp(l) {
    this.show('#fx .lvl', 1700, (e) => {
      e.innerHTML = `<b>${tr('ui.levelUp.wick', { l })}</b><small>${tr('ui.levelUp.aSparkWaitsAt')}</small>`;
    });
  },

  grade(g) {
    this.show('#fx .tag', 2300, (e) => {
      e.innerHTML = g.length
        ? `${tr('ui.grade.chamberQuiet')}<span class="gr">${g.map((q) => `<i>${q}</i>`).join('')}</span>`
        : tr('ui.grade.chamberQuiet');
    });
  },

  hint(k) {
    if (input.touch) return;
    const l =
      k === 'hub'
        ? [
            ['W A S D', tr('ui.hint.move')],
            ['E', tr('ui.hint.useWhatYouStand')],
            [tr('ui.hint.click'), tr('ui.hint.swingAtTheStraw')],
          ]
        : [
            [tr('ui.hint.leftClick'), tr('ui.hint.attack')],
            [tr('ui.hint.rightClick'), tr('ui.hint.special')],
            [tr('ui.hint.space'), tr('ui.hint.dashThroughDanger')],
            ['Q', tr('ui.hint.castYourLantern')],
            [tr('ui.hint.hold'), tr('ui.hint.anyOfThemFor')],
          ];
    this.keyPanel ||= panel('keys', { icon: 'controls', title: tr('ui.hint.title') });
    if (!this.keyPanel.el.isConnected) $('#fx .hints').append(this.keyPanel.el);
    this.keyPanel.rows(l.map((q) => `<div class="pn-r"><kbd>${q[0]}</kbd><span>${q[1]}</span></div>`).join(''));
    this.keyPanel.show(true);
    this.show('#fx .hints', 13000);
  },

  saved() {
    this.show('#fx .saved', 1600);
  },

  hitFlash() {
    const e = H.life;
    e.classList.remove('hit');
    void e.offsetWidth;
    e.classList.add('hit');
  },

  // ------------------------------------------------------------ HUD, writes only what changed
  tick() {
    const p = G.player;
    const r = G.run;
    const s = G.save;
    const on = G.mode === 'run' || G.mode === 'hub';
    set('calm', !!G.settings.reduced, (v) => document.body.classList.toggle('calm', v));
    set('art', G.settings.art, usePack);
    set('hud', on, (v) => {
      hud.hidden = !v;
    });
    set('fresh', s.runs < 2, (v) => document.body.classList.toggle('fresh', v));
    if (!on || !p) return;
    set('mode', G.mode, (v) => {
      hud.dataset.mode = v;
    });
    const hp = Math.max(0, Math.ceil(p.hp));
    set('hp', hp + '/' + p.maxHp, () => {
      const k = clamp(p.hp / p.maxHp, 0, 1);
      H.lifeF.style.transform = H.lifeG.style.transform = `scaleX(${k})`;
      H.lifeT.textContent = `${hp} / ${p.maxHp}`;
      if (hp < (last.hp0 ?? hp)) this.hitFlash();
      last.hp0 = hp;
      H.life.classList.toggle('low', k < 0.3);
      H.life.style.width = clamp(150 + p.maxHp * 0.75, 200, 330) + 'px';
    });
    set('lum', (p.lumen | 0) + '/' + p.maxLumen, () => {
      H.lumF.style.transform = `scaleX(${clamp(p.lumen / p.maxLumen, 0, 1)})`;
      H.lumT.textContent = p.lumen | 0;
      H.lum.style.width = clamp(120 + p.maxLumen * 0.8, 160, 300) + 'px';
    });
    set('nova', p.nova | 0, (v) => {
      H.novaP.style.strokeDasharray = `${v} 100`;
      H.nova.classList.toggle('full', v >= 100);
      H.tb.nova.classList.toggle('full', v >= 100);
    });
    set('cast', Math.ceil(clamp(p.castCd / (p.castMax || 3), 0, 1) * 20), (v) => {
      H.castI.style.transform = `scaleY(${v / 20})`;
      H.cast.classList.toggle('rdy', !v);
    });
    set(
      'dashcd',
      p.dashN < p.hero.dash.n + p.st.dashes ? 0 : Math.ceil(clamp(p.dashCd / p.hero.dash.cd, 0, 1) * 8),
      (v) => {
        H.dashI.style.transform = `scaleY(${v / 8})`;
        H.dash.classList.toggle('rdy', !v);
        H.tb.dash.classList.toggle('wait', v > 0);
      },
    );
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
    set('wicks', p.wicks, (v) => {
      H.wicks.innerHTML = img('ember', '#ffc65a').repeat(v);
    });
    set('gold', r ? r.gold : -1, (v) => {
      H.gold.textContent = v;
      H.gold.parentNode.hidden = v < 0;
      this.pop(H.gold);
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
      this.pop(H[k]);
    };
    set('ash', s.ash, (v) => got('ash', v));
    set('shard', s.shards, (v) => got('shard', v));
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
      H.depth.innerHTML = r?.rush
        ? Array.from({ length: Math.min(9, r.rush.n) }, (_, i) => {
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
          }).join('')
        : r
          ? Array.from(
              { length: 8 },
              (_, i) =>
                markup`
                  <i class="${i + 1 < r.room ? 'd' : i + 1 === r.room ? 'n' : ''} ${i === 7 ? 'b' : ''} ${WAY[i] ? 'w' : ''}">
                    ${WAY[i] ? img(WAY[i]) : ''}
                  </i>
                `,
            ).join('')
          : '';
    });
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
      for (const e of hud.querySelectorAll('[data-key-of]')) e.innerHTML = key(e.dataset.keyOf);
    });
    this.marks();
    this.voice();
    this.thumbs(p, r);
    this.promises();
    const it = G.interact;
    set('it', it ? it.label + (it.sub || '') + (it.cost || '') + (it.omen?.name || '') : '', (v) => {
      H.prompt.hidden = !v;
      document.body.classList.toggle('canuse', !!v);
      if (v) {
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
          this.pop(H.blB);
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
    const A = p.aff || {};
    const ak = r ? Object.keys(A) : [];
    set('affs', ak.join(), () => {
      H.affs.innerHTML = ak
        .map(
          (k) =>
            markup`
              <span data-k="${k}" style="--c:${css(AFF[k].c)}">
                <svg viewBox="0 0 40 40">
                  <circle cx="20" cy="20" r="17"/>
                  <circle class="p" cx="20" cy="20" r="17" pathLength="100"/>
                </svg>
                ${img(AFF[k].icon, css(AFF[k].c))}
                <b>${AFF[k].name}</b>
              </span>
            `,
        )
        .join('');
    });
    ak.forEach((k, i) =>
      set('af' + i, k + Math.round((A[k].t / A[k].d) * 40), () => {
        const e = H.affs.children[i]?.querySelector('.p');
        if (e) e.style.strokeDasharray = `${clamp(A[k].t / A[k].d, 0, 1) * 100} 100`;
      }),
    );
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
    this.ft = (this.ft || 0) - 1;
    if (this.ft <= 0) {
      this.ft = 20;
      set(
        'fps',
        G.settings.fps
          ? tr('ui.tick.fpsDraws', { fps: Math.round(R.fps), calls: G.calls || 0, scale: Math.round(R.scale * 100) })
          : '',
        (v) => {
          H.fps.textContent = v;
        },
      );
    }
  },

  /** Signposts. What you can see needs no label: a ware shows its price, a station its name, the prompt says the rest.
   *  What you cannot see gets one round badge at the edge of the screen, with an arrow. */
  marks() {
    const run = G.mode === 'run' && G.run;
    const still = G.swap || G.cine || G.player?.dead;
    const l = G.mode === 'hub' || (run && !still) ? G.interactables.filter((i) => i.mark) : [];
    if (run && !still && run.state === ROOM_STATE.FIGHT) {
      const f = G.enemies.filter((e) => !e.dead && e.def);
      if (f.length < 4) l.push(...f);
    }
    set('mk', l.map((i) => (i.def ? 'f' + i.uid : `${i.label}${i.cost || ''}${i.poor ? 'p' : ''}`)).join(), () => {
      H.marks.innerHTML = l
        .map(
          (i) =>
            markup`
              <span>
                ${
                  i.ware
                    ? `${img('gold')}<b class="${i.poor ? 'poor' : ''}">${i.cost}</b>`
                    : markup`
                      ${img(i.def ? (i.boss ? 'boss' : 'skull') : i.mark)}${i.own || i.def ? '' : `<b>${short(i.label)}</b>`}${i.warn ? img(i.warn, '#ff8a6a', 'wn') : ''}
                      <i></i>
                    `
                }
              </span>
            `,
        )
        .join('');
      for (let n = 0; n < 16; n++) last['mk' + n] = null;
    });
    if (!this.zoom || this.zw !== innerWidth) {
      this.zw = innerWidth;
      this.zoom = +getComputedStyle(root).zoom || 1;
    }
    const put = (this.badges = []); // friends' names keep off these
    if (!l.length || stack.length) return;
    const z = this.zoom;
    const W = innerWidth / z;
    const T = innerHeight / z;
    l.forEach((i, n) => {
      const q = R.toScreen(i.x, i.ware ? 0 : i.def || i.own ? 0.8 : (i.top ?? 3), i.z);
      const px = q.x / z;
      const py = q.y / z + (i.ware ? 40 : i.def || i.own ? 0 : -18);
      const far =
        !i.ware &&
        !(G.mode === 'hub' && !i.big && !i.own) &&
        (px < 34 || px > W - 34 || py < (i.own ? 60 : 24) || py > T - 12);
      const seen = !far && (i.ware || !(i.own || i.def));
      const k0 = seen && !i.ware;
      let x = px | 0;
      let y = py | 0;
      if (k0 && x > W - 330) y = Math.max(y, 84);
      if (far) {
        const half = input.touch ? 24 : 30;
        [x, y] = free(px, py, half, half, input.touch ? 4 : 14, z, put).map(Math.round);
        put.push(box(x, y, half, half));
      }
      const a = far ? Math.round(Math.atan2(py - T / 2, px - W / 2) * 12) / 12 : 0;
      const k = far ? 'far' : seen ? (i.ware ? 'ware' : 'name') : 'gone';
      set('mk' + n, x + '_' + y + k + a + (G.interact === i), () => {
        const e = H.marks.children[n];
        e.className = `${k} ${i.def ? 'foe' : ''} ${G.interact === i ? 'on' : ''}`;
        if (k === 'gone') return;
        e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
        if (far) e.lastChild.style.transform = `rotate(${a}rad) translateX(${input.touch ? 24 : 31}px)`;
      });
    });
  },

  /** the errands you have taken on. At home they stay on screen; below they open for a moment when one of them moves */
  promises() {
    refold();
    const l = active().slice(0, 4);
    const v = l.map((k) => k + have(k)).join();
    const run = G.mode === 'run';
    if (v === last.qv && run === last.qr) return;
    const moved = last.qv !== undefined && v !== last.qv;
    const old = this.qn || {};
    last.qv = v;
    last.qr = run;
    this.qn = Object.fromEntries(l.map((k) => [k, have(k)]));
    if (!this.promised) {
      this.promised = panel('track', { icon: 'quest', title: tr('ui.promises.title'), small: true });
      H.dock.append(this.promised.el);
    }
    const p = this.promised;
    const ready = l.filter((k) => have(k) >= QUESTS[k].n);
    p.count(l.length ? `${ready.length}/${l.length}` : '');
    // below only the ones that moved: a fight is no time to read a list
    const told = run ? l.filter((k) => old[k] !== undefined && old[k] !== have(k)) : l;
    if (!run || told.length)
      p.rows(
        told
          .map((k) => {
            const n = have(k);
            const q = QUESTS[k];
            const ok = n >= q.n;
            return row({
              icon: ok ? 'ready' : 'quest',
              text: ok ? tr('ui.promises.tell', { castName: castName(q.who) }) : q.goal,
              value: ok ? '' : `${n}/${q.n}`,
              k: `${ok ? 'ready' : ''} ${old[k] !== undefined && old[k] !== n ? 'tick' : ''}`,
            });
          })
          .join(''),
      );
    clearTimeout(this.qt);
    if (!run) {
      p.show(l.length > 0);
      return;
    }
    p.show(l.length > 0 && moved);
    if (!moved) return;
    p.peek(2600);
    this.qt = setTimeout(() => p.show(G.mode !== 'run' && active().length > 0), 2600);
  },

  pop(e) {
    e.animate([{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], {
      duration: 150,
      easing: 'ease-out',
    });
  },

  // ------------------------------------------------------------ touch controls: same intents as keys
  touch() {
    const flat = (n) => `<img class="ic" alt="" draggable="false" src="${icon(n, '#ffeccb')}">`;
    const T = el(
      markup`
        <div id="touch">
          <div class="pad"><div class="stick"><i></i></div></div>
          <div class="acts">
            ${['attack', 'special', 'cast', 'dash', 'nova', 'interact']
              .map((k) => `<button data-t="${k}" aria-label="${k}">${flat(k === 'interact' ? 'event' : k)}</button>`)
              .join('')}
          </div>
        </div>
      `,
    );
    root.append(T);
    H.tb = {};
    for (const b of T.querySelectorAll('[data-t]')) H.tb[b.dataset.t] = b;
    addEventListener(
      'touchstart',
      () => {
        if (!input.touch) {
          input.touch = true;
          document.body.classList.add('touch');
        }
      },
      { passive: true, capture: true },
    );
    // the stick is born under the thumb and follows it if it wanders off
    const pad = $('.pad', T);
    const st = $('.stick', T);
    const nub = $('i', st);
    const RAD = 44;
    let id = null;
    let ox = 0;
    let oy = 0;
    const seat = () => {
      const r = pad.getBoundingClientRect();
      st.style.left = `${ox - r.x}px`;
      st.style.top = `${oy - r.y}px`;
    };
    const mv = (e) => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - ox;
      let dy = e.clientY - oy;
      const l = Math.hypot(dx, dy) || 1;
      if (l > RAD) {
        ox += dx * (1 - RAD / l);
        oy += dy * (1 - RAD / l);
        dx *= RAD / l;
        dy *= RAD / l;
        seat();
      }
      input.tx = dx / RAD;
      input.ty = -dy / RAD;
      nub.style.transform = `translate(${dx}px,${dy}px)`;
    };
    const off = (e) => {
      if (e?.pointerId !== undefined && e.pointerId !== id) return;
      id = null;
      input.tx = input.ty = 0;
      nub.style.transform = st.style.left = st.style.top = '';
      st.classList.remove('on');
    };
    pad.addEventListener('pointerdown', (e) => {
      if (G.cine) {
        input.pressed.interact = 0.16;
        return;
      }
      if (id !== null) return;
      id = e.pointerId;
      pad.setPointerCapture(id);
      ox = e.clientX;
      oy = e.clientY;
      seat();
      st.classList.add('on');
      mv(e);
      audio.start();
    });
    pad.addEventListener('pointermove', mv);
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(k, off);
    addEventListener('blur', off);
    document.addEventListener('visibilitychange', off);
    for (const b of T.querySelectorAll('[data-t]')) {
      let a = null;
      const up = () => {
        if (a) input.up(a);
        a = null;
        b.classList.remove('dn');
      };
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        up();
        a = b.dataset.t;
        if (a === 'attack') {
          if (this.usenow) {
            a = 'interact';
          } else {
            this.hitAt = performance.now();
          }
        }
        b.setPointerCapture(e.pointerId);
        input.down(a);
        b.classList.add('dn');
        audio.start();
      });
      for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, up);
      addEventListener('blur', up);
    }
  },

  /**
   * touch buttons show what can be done now: attack turns into "use" beside a thing, and the rest leaves
   * between fights
   */
  thumbs(p, r) {
    if (!input.touch) return;
    set('t-cine', !!G.cine, (v) => document.body.classList.toggle('cine', v));
    const it = G.interact;
    const now = performance.now();
    const fight =
      G.mode === 'run' && (r?.state === ROOM_STATE.FIGHT || G.enemies.some((e) => !e.dead && !e.fixed && e.def?.dmg));
    if (it !== this.useIt) {
      this.useIt = it;
      this.useAt = now;
    }
    // never mid-swing: someone still hammering attack must not pick a door by accident
    this.usenow = !!it && !fight && now - this.useAt > 250 && now - (this.hitAt || 0) > 500 && !input.held.attack;
    set('t-use', this.usenow ? it.mark || 'event' : '', (v) => {
      document.body.classList.toggle('usenow', !!v);
      H.tb.attack.innerHTML = v
        ? img(v)
        : `<img class="ic" alt="" draggable="false" src="${icon('attack', '#ffffff')}">`;
    });
    const near = G.mode === 'hub' && G.enemies.some((e) => Math.hypot(e.x - p.x, e.z - p.z) < 6);
    set('t-rest', !fight && !near, (v) => document.body.classList.toggle('rest', v));
    set('t-cast', p.castCd > 0, (v) => H.tb.cast.classList.toggle('wait', v));
    set('t-pads', G.settings.pads, (v) => root.style.setProperty('--pads', 0.15 + (v ?? 0.5) * 0.85));
  },
});
