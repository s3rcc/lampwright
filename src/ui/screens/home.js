// Screens that belong to the isle: a word with somebody, the errand board with its map, and the door of the Spire.
import { G } from '../../core/state.js';
import { store } from '../../core/save.js';
import { audio } from '../../core/audio.js';
import {
  QUESTS,
  THANKS,
  current,
  chain,
  stateOf,
  thanked,
  active,
  have,
  accept,
  handIn,
  bloom,
  doneCount,
} from '../../game/quests.js';
import { CAST, known, lineOf } from '../../game/folk.js';
import { LENGTH, openLength, ALL } from '../../game/run/spire.js';
import { DIFF } from '../../game/rules.js';
import { whoami } from '../heroes.js';
import { RELICS, heat } from '../../game/meta.js';
import { bossInfo } from '../../game/bosses.js';
import { PLACE, HOME } from '../../world/isle.js';
import { goTo, rebloom } from '../../game/hub.js';
import { startMode } from '../../game/modes.js';
import { GAME_MODE } from '../../constants/modes.js';
import { img, pic, price, bold, time, markup } from '../parts.js';
import { css, clamp, pick } from '../../core/utils.js';
import { tr, num, short } from '../../lang/index.js';

const pay = (p) =>
  `${p.ash ? price('ash', '+' + p.ash, 1e9) : ''}${p.shard ? price('shard', '+' + p.shard, 1e9) : ''}`.replace(
    /poor/g,
    '',
  );

const bar = (id) => {
  const d = QUESTS[id];
  const n = have(id);
  return `<span class="qbar"><i style="transform:scaleX(${clamp(n / d.n, 0, 1)})"></i><b>${n} / ${d.n}</b></span>`;
};

const WORK = {
  armoury: ['armoury', tr('home.work.armoury.1'), tr('home.work.armoury.2')],
  cards: ['orrery', tr('home.work.cards.1'), tr('home.work.cards.2')],
  vows: ['vow', tr('home.work.vows.1'), tr('home.work.vows.2')],
  novas: ['brazier', tr('home.work.novas.1'), tr('home.work.novas.2')],
  ledger: ['ledger', tr('home.work.ledger.1'), tr('home.work.ledger.2')],
  spire: ['spire', tr('home.work.spire.1'), tr('home.work.spire.2')],
};

// ------------------------------------------------------------ talking
export const HOME_UI = {
  folk(n) {
    this.hush();
    let line = lineOf(n.id);
    let gift = null;
    const c = n.c;
    const thanks = THANKS[n.id];
    const quest = () => {
      const q = current(n.id);
      const l = chain(n.id);
      const dots = `<span class="steps">${l.map((k) => `<i class="${stateOf(k)}"></i>`).join('')}</span>`;
      if (gift) {
        return markup`
          <div class="errand gift">
            ${img(gift.ic, '', 'xl')}
            <div>
              <small>${tr('home.folk.givesYouSomethingTo', { name: c.name })}</small>
              <h3>${bold(gift.d)}</h3>
              <p>${tr('home.folk.itStaysWithYou')}</p>
            </div>
          </div>
        `;
      }
      if (!q) {
        return markup`
          <div class="errand done">
            ${img(thanks.ic, '', 'xl')}
            <div><small>${tr('home.folk.everyErrandDone', { dots })}</small><p>${tr('home.folk.theirThanks', { d: thanks.d })}</p></div>
          </div>
        `;
      }
      return markup`
        <div class="errand ${q.state}">
          <div class="qh">${img(q.state === 'ready' ? 'ready' : 'quest')}<h3>${q.name}</h3>${dots}</div>
          <p class="goal">${q.goal}<small>${q.where}</small></p>
          ${q.state === 'new' ? '' : bar(q.id)}
          <div class="qf">
            <span class="pay">${pay(q.pay)}</span>
            ${
              q.state === 'new'
                ? `<button class="btn" data-a="yes" autofocus>${tr('home.folk.iWillDoIt')}</button>`
                : q.state === 'ready'
                  ? `<button class="btn" data-a="give" autofocus>${tr('home.folk.handItIn')}</button>`
                  : `<em>${tr('home.folk.notFinishedYet')}</em>`
            }
          </div>
          <p class="last">${img(thanks.ic)}${tr('home.folk.whenAllAreDone', { many: tr(`home.folk.many.${l.length}`), d: thanks.d })}</p>
        </div>
      `;
    };
    const view = () => {
      const w = WORK[c.does];
      return markup`
        <div class="panel trade folk">
          <header class="who">
            ${pic(n.id)}
            <div><h2>${c.name}</h2><small>${c.title}</small><p class="story">${line}</p></div>
          </header>
          ${quest()}
          <div class="svc">
            ${
              w
                ? markup`
                  <button data-a="work" data-snd="ui">
                    ${img(w[0])}
                    <span><b>${w[1]}</b><small>${w[2]}</small></span>
                  </button>
                `
                : ''
            }
          </div>
          <footer>
            <button class="btn sm" data-a="talk">${tr('home.folk.talkSomeMore')}</button>
            <button class="btn sm" data-a="close">${tr('home.folk.leave')}</button>
          </footer>
        </div>
      `;
    };
    const first = current(n.id);
    if (first?.state === 'new') line = first.ask;
    const before = Object.keys(bloom()).length;
    this.open(
      view(),
      {
        yes: () => {
          accept(current(n.id).id);
          line = pick([tr('home.folk.goodIShallBe'), tr('home.folk.iKnewYouWould'), tr('home.folk.offYouGoThen')]);
          if (current(n.id).state === 'ready') line = tr('home.folk.ohYouHaveDone');
          n.nod = 0.7;
          this.redraw(view());
        },

        give: () => {
          const q = current(n.id);
          gift = handIn(q.id);
          line = q.done;
          n.nod = 0.9;
          this.redraw(view());
        },

        talk: () => {
          gift = null;
          line = lineOf(n.id);
          n.talk = 1;
          this.redraw(view());
        },

        work: () => {
          this.close();
          c.does === 'spire' ? this.climb((options) => startMode(GAME_MODE.SPIRE, options)) : this[c.does]();
        },
      },
      {
        onClose: () => {
          if (Object.keys(bloom()).length > before) rebloom();
        },
      },
    );
  },

  /** where am I: smaller than a realm's card */
  placeTag(a, b, hot) {
    this.show('#fx .card', 2300, (e) => {
      e.className = `card place ${hot ? 'hot' : ''}`;
      e.children[0].textContent = a;
      e.children[1].textContent = b || '';
    });
  },

  floorTag(n, of, name) {
    this.tag(
      `${of === 3 || of === 9 ? tr('home.floorTag.floorOf', { n, of }) : tr('home.floorTag.floor', { n })}. ${name}`,
    );
  },
  errands() {
    this.station('errands');
  },

  // ------------------------------------------------------------ the Spire
  climb(go, sure) {
    if (!sure && this.still(() => this.climb(go, 1))) return;
    const s = G.save;
    const rs = s.rush || { best: {}, clears: {}, times: {} };
    let len = rs.last && openLength(rs.last) ? rs.last : 'short';
    let lvl = DIFF[s.difficulty] ? s.difficulty : 'med';
    const view = () => {
      const W = whoami();
      const rel = s.relic && RELICS[s.relic];
      const h = heat(s.vows);
      const best = rs.best[len] || 0;
      return markup`
        <div class="panel gatep">
          ${tower(len === 'short' ? 3 : 9, Math.min(best, 9), 0, best ? tr('home.climb.highest', { best }) : tr('home.climb.nobodyHasGoneIn'))}
          <div class="in">
            <header><h2>${tr('home.climb.theNinefoldSpire')}</h2><p>${tr('home.climb.nineFloorsNineTyrants')}</p></header>
            <div class="lens">
              ${Object.entries(LENGTH)
                .map(([k, L], i) => {
                  const o = openLength(k);
                  const t = rs.times[`${k}_${lvl}`];
                  return markup`
                    <button data-a="len" data-v="${k}" data-key="${i + 1}" data-snd="ui" class="${k === len ? 'on' : ''}" ${o ? '' : 'disabled'}>
                      ${img(o ? L.icon : 'lock')}
                      <b>${L.name}</b>
                      <small>${o ? L.d : tr('home.climb.clearAllNineFloors')}</small>
                      <em>${t ? `${img('clock')}${time(t)}` : rs.best[k] ? tr('home.climb.floor', { best: rs.best[k] }) : ''}</em>
                    </button>
                  `;
                })
                .join('')}
            </div>
            <div class="dark">
              <b>${tr('home.climb.night')}</b>
              ${Object.entries(DIFF)
                .map(
                  ([k, D], i) =>
                    markup`
                      <button data-a="lvl" data-v="${k}" data-snd="ui" class="${k === lvl ? 'on' : ''}" style="--c:${css(D.c)}">
                        <span class="flames">${img('ember').repeat(i + 1)}</span>
                        ${D.name}
                      </button>
                    `,
                )
                .join('')}
            </div>
            <div class="lair">
              <b>${tr('home.climb.somewhereInside')}</b>
              <div class="all">
                ${ALL.map((id) => {
                  const m = s.met[id] || s.bossKills[id];
                  return markup`
                    <span title="${m ? bossInfo(id).name : tr('home.climb.notMetYet')}">
                      ${pic(id === 'twins' ? 'cinder' : id, m ? '' : 'un')}
                    </span>
                  `;
                }).join('')}
              </div>
              <small>${tr('home.climb.youWillNotBe')}</small>
            </div>
            <footer>
              <span class="kits">
                ${W.bust}
                <span>${W.h.name}</span>
                ${W.arm}${img(
                  rel ? rel.ic : 'relic',
                  '',
                  rel ? '' : 'off',
                )}${img(W.nova.icon)}${h ? `${img('vow')}<b>+${h * 10}%</b>` : ''}
              </span>
              <button class="btn sm" data-a="close">${tr('home.climb.notYet')}</button>
              <button class="btn big" data-a="go" autofocus>${tr('home.climb.goIn')}</button>
            </footer>
          </div>
        </div>
      `;
    };
    this.open(
      view(),
      {
        len: (k) => {
          len = k;
          this.redraw(view());
        },

        lvl: (k) => {
          lvl = k;
          this.redraw(view());
        },

        go: () => {
          (s.rush ||= rs).last = len;
          store();
          this.close();
          audio.play('door', { p: 0.6 });
          audio.play('roar', { v: 0.4, p: 0.7 });
          go({ len, level: lvl });
        },
      },
      { cls: 'spirem' },
    );
  },

  climbEnd(st, then) {
    const won = st.won;
    const n = st.down;
    const of = Number.isFinite(st.of) ? st.of : Math.max(9, st.floor);
    const rows = [
      ['clock', st.best ? tr('home.climbEnd.newBestTime') : tr('home.climbEnd.time'), time(st.time)],
      ['spire', tr('home.climbEnd.floorsCleared'), n],
      ['might', tr('home.climbEnd.damageDealt'), num(Math.round(st.dmg))],
      ['claw', tr('home.climbEnd.damageTaken'), Math.round(st.taken)],
      ['wick', tr('home.climbEnd.wicksGained'), st.lvl || 1],
      ['shield', tr('home.climbEnd.floorsUnhurt'), st.flawless || 0],
    ];
    this.open(
      markup`
        <div class="panel gatep over ${won ? 'won' : ''}">
          ${tower(of, n, won ? 0 : st.floor)}
          <div class="in">
            <header>
              <h1>${won ? (st.of === 9 ? tr('home.climbEnd.theRoof') : tr('home.climbEnd.youCameBackOut')) : tr('home.climbEnd.theStairGoesDark')}</h1>
              <p>
                ${
                  won
                    ? st.of === 9
                      ? tr('home.climbEnd.thereIsAHole')
                      : tr('home.climbEnd.threeFloorsAndThe')
                    : `${st.by ? tr('home.climbEnd.youFellTo', { floor: st.floor, by: st.by }) : tr('home.climbEnd.youFellOnFloor', { floor: st.floor })} ${pick([tr('home.climbEnd.theSpireSetsYou'), tr('home.climbEnd.somethingUpstairsIsLaughing'), tr('home.climbEnd.cressetHasKeptThe')])}`
                }
              </p>
            </header>
            <div class="lair">
              <div>
                ${st.order
                  .map(
                    (id, i) =>
                      markup`
                        <span class="${i < n ? 'ok' : 'no'}">
                          ${pic(id === 'twins' ? 'cinder' : id)}
                          <i>${i + 1}</i>
                        </span>
                      `,
                  )
                  .join('')}
              </div>
            </div>
            <div class="tiles">
              ${rows.map((r) => `<div>${img(r[0])}<b>${r[2]}</b><span>${r[1]}</span></div>`).join('')}
            </div>
            <div class="gain">
              <span>${img('ash')}${tr('home.climbEnd.ash', { ash: st.ash })}</span>
              <span>${img('shard')}${tr('home.climbEnd.starshard', { n: st.shards })}</span>
            </div>
            <footer>
              <button class="btn big" data-a="ok" autofocus>${won ? tr('home.climbEnd.walkDown') : tr('home.climbEnd.wakeOnTheDoorstep')}</button>
            </footer>
          </div>
        </div>
      `,
      {
        ok: () => {
          this.close(true);
          then();
        },
      },
      { close: false, cls: 'spirem' },
    );
  },
};

// ------------------------------------------------------------ the errand board
let chart = null;

/** the isle as it really is: every walkable square, coloured by height, turned the way the camera sees it */
function isleMap() {
  if (chart && G.arena.nx) return chart;
  const a = G.arena;
  const P = [];
  for (const k of a.cells) P.push([a.X(k), a.Z(k), a.hc[k]]);
  const u = (x, z) => (x - z) * 0.7071;
  const v = (x, z) => (x + z) * 0.7071 * 0.8;
  let x0 = 1e9;
  let x1 = -1e9;
  let y0 = 1e9;
  let y1 = -1e9;
  for (const [x, z] of P) {
    const a2 = u(x, z);
    const b = v(x, z);
    x0 = Math.min(x0, a2);
    x1 = Math.max(x1, a2);
    y0 = Math.min(y0, b);
    y1 = Math.max(y1, b);
  }
  x0 -= 4;
  x1 += 4;
  y0 -= 7;
  y1 += 4;
  const s = 11;
  const c = document.createElement('canvas');
  c.width = (x1 - x0) * s;
  c.height = (y1 - y0) * s;
  const g = c.getContext('2d');
  const put = (l, f) => {
    for (const [x, z, h] of l) {
      const X = (u(x, z) - x0) * s;
      const Y = (v(x, z) - y0 - h * 0.55) * s;
      f(X, Y, h, x);
    }
  };
  const dia = (X, Y, r) => {
    g.beginPath();
    g.moveTo(X, Y - r * 0.8);
    g.lineTo(X + r, Y);
    g.lineTo(X, Y + r * 0.8);
    g.lineTo(X - r, Y);
    g.fill();
  };
  P.sort((a2, b) => a2[0] + a2[1] - b[0] - b[1]);
  g.fillStyle = '#3a2214';
  put(P, (X, Y, h) => {
    dia(X, Y, 11);
    g.fillRect(X - 9, Y, 18, 7 + h * 6);
  });
  g.fillStyle = '#7c5230';
  put(P, (X, Y) => {
    g.fillRect(X - 7, Y, 14, 5);
  });
  put(P, (X, Y, h, x) => {
    const hot = x < -26;
    const l = 58 + h * 8;
    g.fillStyle = hot ? `hsl(8 45% ${l - 22}%)` : `hsl(36 52% ${l}%)`;
    dia(X, Y, 7.6);
  });
  return (chart = {
    url: c.toDataURL(),
    at: (x, z, h = 0) => [((u(x, z) - x0) / (x1 - x0)) * 100, ((v(x, z) - y0 - h * 0.55) / (y1 - y0)) * 100],
    r: (x1 - x0) / (y1 - y0),
  });
}

export function errandPage(draw, ui) {
  let sel = active()[0] || null;
  const order = () => {
    const l = [];
    for (const w in CAST) {
      if (known(w)) {
        const q = current(w);
        if (q) l.push(q);
      }
    }
    const k = { ready: 0, on: 1, new: 2 };
    return l.sort((a, b) => k[a.state] - k[b.state]);
  };
  const total = Object.keys(QUESTS).length;
  const view = () => {
    const M = isleMap();
    const l = order();
    const p = G.player;
    const me = M.at(p.x, p.z, p.gy);
    const q = sel && QUESTS[sel];
    const away = Object.keys(CAST).filter((w) => !known(w)).length;
    return markup`
      <div class="pg err">
        <section class="scroll">
          <div class="tally">${img('quest')}${tr('home.errandPage.ofErrandsDone', { doneCount: doneCount(), total })}</div>
          ${l
            .map(
              (e) =>
                markup`
                  <button class="qrow ${e.state} ${sel === e.id ? 'on' : ''}" data-a="see" data-v="${e.id}" data-snd="ui">
                    ${pic(e.who)}
                    <span>
                      <small>${CAST[e.who].name}</small>
                      <b>${e.name}</b>
                      <span class="d">
                        ${
                          e.state === 'new'
                            ? tr('home.errandPage.goAndAskAbout')
                            : e.state === 'ready'
                              ? tr('home.errandPage.doneGoAndTell')
                              : e.goal
                        }
                      </span>
                      ${e.state === 'on' ? bar(e.id) : ''}
                    </span>
                    <em>${img(e.state === 'on' ? 'clock' : e.state === 'ready' ? 'ready' : 'quest')}</em>
                  </button>
                `,
            )
            .join('')}
          ${Object.keys(CAST)
            .filter((w) => known(w) && thanked(w))
            .map(
              (w) =>
                markup`
                  <div class="qrow done">
                    ${pic(w)}
                    <span><small>${CAST[w].name}</small><span class="d">${THANKS[w].d}</span></span>
                    <em>${img('check')}</em>
                  </div>
                `,
            )
            .join('')}
          ${
            away
              ? markup`
                <p class="d away">
                  ${tr('home.errandPage.wouldLiveHereIf', { n: away })}
                </p>
              `
              : ''
          }
        </section>
        <section class="isle">
          <div class="chart" style="--r:${M.r}">
            <img alt="${tr('home.errandPage.mapOfTheIsle')}" src="${M.url}">
            ${Object.entries(PLACE)
              .map(([k, P]) => {
                const [x, y] = M.at(...P.at, G.arena.hAt(...P.at));
                return markup`
                  <button class="pin ${P.hot ? 'hot' : ''}" data-a="to" data-v="${k}" style="left:${x}%;top:${y}%" aria-label="${tr('home.errandPage.goTo', { name: P.name })}">
                    ${img(P.icon)}
                    <b>${short(P.name)}</b>
                  </button>
                `;
              })
              .join('')}
            ${l
              .filter((e) => e.state !== 'on' || e.id === sel)
              .map((e) => {
                const h = HOME[e.who];
                const [x, y] = M.at(h[0], h[1], G.arena.hAt(h[0], h[1]) + 1.6);
                return markup`
                  <i class="dot ${e.state}" style="left:${x}%;top:${y}%">
                    ${img(e.state === 'ready' ? 'ready' : 'quest')}
                  </i>
                `;
              })
              .join('')}
            <i class="me" style="left:${me[0]}%;top:${me[1]}%"></i>
          </div>
          <div class="detail">
            ${
              q && stateOf(sel) !== 'new'
                ? markup`
                  ${img('quest', '', 'xl')}
                  <div><h3>${q.name}</h3><p>${q.goal}. ${q.where}.</p></div>
                  <span class="pay">${pay(q.pay)}</span>
                `
                : markup`
                  ${img('map', '', 'xl')}
                  <div><h3>${tr('home.errandPage.theIsle')}</h3><p>${tr('home.errandPage.chooseAPlaceTo')}</p></div>
                `
            }
          </div>
        </section>
      </div>
    `;
  };
  return {
    view,
    on: {
      see: (k) => {
        sel = k;
        draw();
      },

      to: (k) => {
        ui.close(true);
        goTo(k);
      },
    },
  };
}

// ------------------------------------------------------------ the tower itself, a print (tools/print/spire.py)
/** where each floor of the print begins, as a share of its height from the top; the last is the eaves */
const SILL = [0.8152, 0.7355, 0.6615, 0.5926, 0.5286, 0.469, 0.4137, 0.3622, 0.3142, 0.2697];

/** of: how far this climb goes. Floors below lit burn, now is the one that burns red. A climb without a roof fits the nine */
function tower(of = 9, lit = 0, now = 0, says = '') {
  const k = of > 9 ? 9 / of : 1;
  const band = (a, b, c) =>
    `<i class="${c}" style="clip-path:inset(${(SILL[b] * 100).toFixed(2)}% 0 ${(100 - SILL[a] * 100).toFixed(2)}%)"></i>`;
  const up = Math.min(9, Math.floor(lit * k));
  const at = now ? Math.min(9, Math.max(up + 1, Math.ceil(now * k))) : 0;
  return markup`
    <div class="tower">
      <div class="tw" aria-hidden="true">
        ${up ? band(0, up, 'lit') : ''}${at ? band(at - 1, at, 'now') : ''}${of < 9 ? `<b style="top:${SILL[of] * 100}%">${of}</b>` : ''}
      </div>
      ${says ? `<span>${says}</span>` : ''}
    </div>
  `;
}
