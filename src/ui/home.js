// Screens that belong to the isle: a word with somebody, the errand board with its map, and the door of the Spire.
import { G } from '../core/state.js';
import { store } from '../core/save.js';
import { audio } from '../core/audio.js';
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
} from '../game/quests.js';
import { CAST, known, lineOf } from '../game/folk.js';
import { LENGTH, openLength, ALL } from '../game/rush.js';
import { DIFF } from '../game/rules.js';
import { whoami } from './heroes.js';
import { RELICS, heat } from '../game/meta.js';
import { bossInfo } from '../game/bosses.js';
import { PLACE, HOME } from '../world/isle.js';
import { goTo } from '../game/hub.js';
import { img, pic, price, bold, time, markup } from './parts.js';
import { css, clamp, pick } from '../core/utils.js';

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
  armoury: ['armoury', 'The Armoury', 'Choose who goes down tonight'],
  cards: ['orrery', 'The Orrery', 'Set constellations with Ash'],
  vows: ['vow', 'The Vow Altar', 'Relics, and harder nights'],
  novas: ['brazier', 'The Brazier', 'Mastery and Novas'],
  ledger: ['ledger', 'The Ledger', 'Foes, Deeds and records'],
  spire: ['spire', 'Go up', 'Choose how far to climb'],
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
              <small>${c.name} gives you something to keep</small>
              <h3>${bold(gift.d)}</h3>
              <p>It stays with you for good.</p>
            </div>
          </div>
        `;
      }
      if (!q) {
        return markup`
          <div class="errand done">
            ${img(thanks.ic, '', 'xl')}
            <div><small>${dots}Every errand done</small><p>Their thanks: <b>${thanks.d}</b></p></div>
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
                ? '<button class="btn" data-a="yes" autofocus>I will do it</button>'
                : q.state === 'ready'
                  ? '<button class="btn" data-a="give" autofocus>Hand it in</button>'
                  : '<em>Not finished yet</em>'
            }
          </div>
          <p class="last">${img(thanks.ic)}When all ${l.length === 2 ? 'two' : 'three'} are done: ${thanks.d}</p>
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
            <button class="btn sm" data-a="talk">Talk some more</button>
            <button class="btn sm" data-a="close">Leave</button>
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
          line = pick(['Good. I shall be here.', 'I knew you would.', 'Off you go, then.']);
          if (current(n.id).state === 'ready') line = 'Oh. You have done it already. Show me.';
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
          c.does === 'spire' ? this.climb(G.climbGo) : this[c.does]();
        },
      },
      {
        onClose: () => {
          if (Object.keys(bloom()).length > before) G.rebloom?.();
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
    this.tag(`${of === 3 || of === 9 ? `Floor ${n} of ${of}` : `Floor ${n}`}. ${name}`);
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
        <div class="gatep">
          <div class="tower">
            ${towerSVG(len === 'short' ? 3 : 9, Math.min(best, 9))}
            <span>${best ? `Highest: floor ${best}` : 'Nobody has gone in yet'}</span>
          </div>
          <div class="in">
            <header><h2>The Ninefold Spire</h2><p>Nine floors. Nine tyrants. No stairs down.</p></header>
            <div class="lens">
              ${Object.entries(LENGTH)
                .map(([k, L], i) => {
                  const o = openLength(k);
                  const t = rs.times[`${k}_${lvl}`];
                  return markup`
                    <button data-a="len" data-v="${k}" data-key="${i + 1}" data-snd="ui" class="${k === len ? 'on' : ''}" ${o ? '' : 'disabled'}>
                      ${img(o ? L.icon : 'lock')}
                      <b>${L.name}</b>
                      <small>${o ? L.d : 'Clear all nine floors to open this'}</small>
                      <em>${t ? `${img('clock')}${time(t)}` : rs.best[k] ? `Floor ${rs.best[k]}` : ''}</em>
                    </button>
                  `;
                })
                .join('')}
            </div>
            <div class="nights">
              <b>Night</b>
              ${Object.entries(DIFF)
                .map(
                  ([k, D]) =>
                    markup`
                      <button data-a="lvl" data-v="${k}" data-snd="ui" class="${k === lvl ? 'on' : ''}" style="--c:${css(D.c)}">
                        ${D.name}
                      </button>
                    `,
                )
                .join('')}
            </div>
            <div class="lair">
              <b>Somewhere inside</b>
              <div>
                ${ALL.map((id) => {
                  const m = s.met[id] || s.bossKills[id];
                  return markup`
                    <span title="${m ? bossInfo(id).name : 'Not met yet'}">
                      ${pic(id === 'twins' ? 'cinder' : id, m ? '' : 'un')}
                    </span>
                  `;
                }).join('')}
              </div>
              <small>You will not be told the order.</small>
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
              <button class="btn sm" data-a="close">Not yet</button>
              <button class="btn big" data-a="go" autofocus>Go in</button>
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
      ['clock', st.best ? 'New best time' : 'Time', time(st.time)],
      ['spire', 'Floors cleared', n],
      ['might', 'Damage dealt', Math.round(st.dmg).toLocaleString('en-GB')],
      ['claw', 'Damage taken', Math.round(st.taken)],
      ['wick', 'Wicks gained', st.lvl || 1],
      ['shield', 'Floors unhurt', st.flawless || 0],
    ];
    this.open(
      markup`
        <div class="gatep over ${won ? 'won' : ''}">
          <div class="tower">${towerSVG(of, n, won ? 0 : st.floor)}</div>
          <div class="in">
            <header>
              <h1>${won ? (st.of === 9 ? 'The roof' : 'You came back out') : 'The stair goes dark'}</h1>
              <p>
                ${
                  won
                    ? st.of === 9
                      ? 'There is a hole in the sky the size of the Sun. You put your hand in it. It is warm.'
                      : 'Three floors, and the door opened by itself. It would like you to try again.'
                    : `You fell on floor ${st.floor}${st.by ? `, to ${st.by}` : ''}. ${pick(['The Spire sets you down on the doorstep, almost gently.', 'Something upstairs is laughing.', 'Cresset has kept the fire in.'])}`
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
              <span>${img('ash')}<b>+${st.ash}</b> Ash</span>
              <span>${img('shard')}<b>+${st.shards}</b> Starshard${st.shards === 1 ? '' : 's'}</span>
            </div>
            <footer>
              <button class="btn big" data-a="ok" autofocus>${won ? 'Walk down' : 'Wake on the doorstep'}</button>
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
  const s = G.save;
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
          <div class="tally">${img('quest')}<b>${doneCount()}</b> of ${total} errands done</div>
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
                            ? 'Go and ask about it'
                            : e.state === 'ready'
                              ? 'Done. Go and tell them'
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
                  ${away === 1 ? 'One more person' : `${away} more people`} would live here, if you met them below.
                </p>
              `
              : ''
          }
        </section>
        <section class="isle">
          <div class="chart" style="--r:${M.r}">
            <img alt="Map of the isle" src="${M.url}">
            ${Object.entries(PLACE)
              .map(([k, P]) => {
                const [x, y] = M.at(...P.at, G.arena.hAt(...P.at));
                return markup`
                  <button class="pin ${P.hot ? 'hot' : ''}" data-a="to" data-v="${k}" style="left:${x}%;top:${y}%" aria-label="Go to ${P.name}">
                    ${img(P.icon)}
                    <b>${P.name.replace('The ', '')}</b>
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
                  <div><h3>The isle</h3><p>Choose a place to step through the lamp and be there.</p></div>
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

// ------------------------------------------------------------ the tower itself, drawn floor by floor
/** n floors shown, how many are lit, and which one is burning red */
export function towerSVG(n = 9, lit = 0, now = 0) {
  const W = 300;
  const H = 640;
  const base = 560;
  const top = 128;
  const f = (base - top) / n;
  const w = (t) => 78 - 50 * Math.pow(t, 0.8);
  let b = '';
  let win = '';
  for (let i = 0; i < n; i++) {
    const y1 = base - i * f;
    const y0 = y1 - f;
    const a = w(i / n);
    const c = w((i + 0.86) / n);
    const m = 150;
    b += markup`
      <path d="M${m - a} ${y1}L${m - c} ${y0 + 5}L${m + c} ${y0 + 5}L${m + a} ${y1}Z" fill="url(#sb)" stroke="#120408" stroke-width="2"/>
      <path d="M${m - c - 7} ${y0 + 9}L${m - c - 3} ${y0 - 1}L${m + c + 3} ${y0 - 1}L${m + c + 7} ${y0 + 9}Z" fill="#3a2230" stroke="#120408" stroke-width="1.5"/>
    `;
    for (const s of [-1, 1]) {
      const L = 20 + (i % 2) * 12 + (n - i) * 1.6;
      b += markup`
        <path d="M${m + s * c} ${y0 + 12}C${m + s * (c + L)} ${y0 + 6} ${m + s * (c + L + 10)} ${y0 - 14} ${m + s * (c + L)} ${y0 - 34}C${m + s * (c + L + 4)} ${y0 - 12} ${m + s * (c + L * 0.6)} ${y0 - 2} ${m + s * c} ${y0 + 2}Z" fill="url(#sh)" stroke="#120408" stroke-width="1.5"/>
      `;
    }
    const on = i < lit;
    const hot = now === i + 1;
    const k = Math.min(1, f / 48);
    const wy = y0 + f * 0.62;
    for (const o of c > 40 ? [-1, 0, 1] : [-0.5, 0.5]) {
      const x = m + o * c * 0.52;
      const r = (o ? 5 : 6.5) * k + 1;
      const hh = (o ? 13 : 18) * k;
      win += markup`
        <path class="${hot ? 'now' : on ? 'lit' : ''}" d="M${x - r} ${wy + hh}L${x - r} ${wy - hh * 0.3}L${x} ${wy - hh}L${x + r} ${wy - hh * 0.3}L${x + r} ${wy + hh}Z"/>
      `;
    }
  }
  return markup`
    <svg class="tw" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <defs>
        <linearGradient id="sb">
          <stop offset="0" stop-color="#6a2a30"/>
          <stop offset=".45" stop-color="#4a1c28"/>
          <stop offset="1" stop-color="#1c0a14"/>
        </linearGradient>
        <linearGradient id="sh" x2="0" y2="1">
          <stop offset="0" stop-color="#f0dcb4"/>
          <stop offset="1" stop-color="#6a3a2c"/>
        </linearGradient>
        <linearGradient id="sl" x2="0" y2="1">
          <stop offset="0" stop-color="#ff7a24" stop-opacity="0"/>
          <stop offset=".6" stop-color="#ff8a34"/>
          <stop offset="1" stop-color="#ffe9a0"/>
        </linearGradient>
        <radialGradient id="sg">
          <stop offset="0" stop-color="#ff8a3a" stop-opacity=".85"/>
          <stop offset="1" stop-color="#ff4a14" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="150" cy="96" rx="130" ry="110" fill="url(#sg)" class="gl"/>
      <path class="ray" d="M138 -4L162 -4L157 96L143 96Z" fill="url(#sl)"/>
      <path class="arc" d="M150 20L132 44L146 50L118 88M154 8L176 34L162 42L188 78" fill="none" stroke="#ffb080" stroke-width="2"/>
      <ellipse cx="150" cy="596" rx="146" ry="36" fill="url(#sg)"/>
      <path d="M10 612L40 566L74 572L88 552L212 552L228 572L262 562L290 612L236 634L64 634Z" fill="#1a0c14" stroke="#0a0408" stroke-width="2"/>
      <path d="M34 606L70 586L64 622M100 624L120 600L112 574M196 626L186 596L212 578M262 608L236 592L242 622" fill="none" stroke="#ff7a2a" stroke-width="3" class="crk"/>
      ${b}
      <path d="M118 ${top + 3}L124 98L112 88L132 82L150 40L168 82L188 88L176 98L182 ${top + 3}Z" fill="url(#sb)" stroke="#120408" stroke-width="2"/>
      ${[-1, 1]
        .map(
          (s) =>
            markup`
              <path d="M${150 + s * 26} 100C${150 + s * 70} 92 ${150 + s * 78} 50 ${150 + s * 52} 14C${150 + s * 60} 52 ${150 + s * 48} 74 ${150 + s * 22} 82Z" fill="url(#sh)" stroke="#120408" stroke-width="2"/>
            `,
        )
        .join('')}
      <path class="lit" d="M143 112L143 92L150 76L157 92L157 112Z"/>
      <g class="win">${win}</g>
      <path d="M104 562L108 500L150 462L192 500L196 562Z" fill="#2c141e" stroke="#120408" stroke-width="2.5"/>
      ${[-1, 1]
        .map(
          (s) =>
            markup`
              <path d="M${150 + s * 44} 504C${150 + s * 84} 496 ${150 + s * 90} 462 ${150 + s * 72} 436C${150 + s * 76} 466 ${150 + s * 62} 482 ${150 + s * 38} 486Z" fill="url(#sh)" stroke="#120408" stroke-width="2"/>
            `,
        )
        .join('')}
      <path class="door" d="M128 562L128 524L150 494L172 524L172 562Z"/>
      <path d="M139 562L139 508M161 562L161 508M128 538L172 538" stroke="#3a0e0a" stroke-width="3"/>
    </svg>
  `;
}
