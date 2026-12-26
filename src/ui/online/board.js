// The boards: which one, your own place on it, and its rows in pages. The server sends the first fifty and your own place;
// looking for a name and turning pages happen here, among those fifty.
import { DIFF } from '../../game/rules.js';
import { HEROES } from '../../game/heroes.js';
import { cloud, board } from '../../net/cloud.js';
import { codeOf } from '../../net/fault.js';
import { tr, num } from '../../lang/index.js';
import { pic, time, markup } from '../parts.js';

const KINDS = ['run', 'climb_short', 'climb_full', 'endless', 'wins', 'kills'];
const PER = 10; // rows on one page
const SENT = 50; // rows the server sends

const B = {
  kind: 'run',
  level: 'med',
  coop: false,
  list: null, // { top: [{ name, hero, value, me }], mine: { place, value } } or { error }
  reading: false,
  asked: '',
  find: '',
  page: 0,
};

/** totals of a whole save: no company and no difficulty */
const total = () => ['wins', 'kills'].includes(B.kind);
const timed = () => !total() && B.kind !== 'endless';
const shown = (v) => (timed() ? time(v / 10) : num(v));
const heroOf = (id) => (Object.hasOwn(HEROES, id) ? id : 'maren');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const flat = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();

const pick = (what, name, l, on) =>
  markup`
    <label class="drop" data-v="${what}">
      <span>${name}</span>
      <select data-f="${what}">
        ${l.map(([k, words]) => `<option value="${k}" ${String(k) === String(on) ? 'selected' : ''}>${words}</option>`).join('')}
      </select>
    </label>
  `;

const row = (s) => {
  const h = HEROES[heroOf(s.hero)];
  return markup`
    <li class="${s.me ? 'mine' : ''}" data-place="${s.place}">
      <i class="${s.place < 4 ? `rnk m${s.place}` : ''}">${s.place}</i>
      ${s.hero === undefined ? '' : pic('h_' + heroOf(s.hero))}
      <b>${esc(s.name)}${s.me ? `<small>${tr('online.room.you')}</small>` : ''}</b>
      <span class="hr">${s.hero === undefined ? '' : `${h.name}<small>${h.role}</small>`}</span>
      <span class="val">${shown(s.value)}</span>
    </li>
  `;
};

/** the rows the search leaves, each with its place on the board */
const rows = () => {
  const l = B.list.top.map((s, i) => ({ ...s, place: i + 1 }));
  const q = flat(B.find.trim());
  return q ? l.filter((s) => flat(s.name).includes(q)) : l;
};

function mine() {
  const D = B.list;
  if (!D?.mine) return '';
  const own = D.top.find((s) => s.me);
  const cell = (name, v) => `<span><small>${name}</small><b>${v}</b></span>`;
  return markup`
    <section class="well yours">
      ${cell(tr('online.board.yourRank'), num(D.mine.place))}
      ${cell(tr(`online.board.best.${timed() ? 'time' : B.kind}`), shown(D.mine.value))}
      ${own ? cell(tr('online.board.hero'), HEROES[heroOf(own.hero)].name) : ''}
      ${D.mine.place <= SENT ? `<button class="btn sm" data-a="jump">${tr('online.board.jump')}</button>` : `<small>${tr('online.board.past', { n: SENT })}</small>`}
    </section>
  `;
}

function table(name) {
  const D = B.list;
  const all = rows();
  const pages = Math.max(1, Math.ceil(all.length / PER));
  B.page = Math.min(B.page, pages - 1);
  const here = all.slice(B.page * PER, (B.page + 1) * PER);
  const own = D.mine && !here.some((s) => s.me);
  return markup`
    <div class="well board ${B.reading ? 'stale' : ''}" aria-busy="${B.reading}">
      <div class="toph">
        <span>${tr('online.board.rank')}</span><span>${tr('online.board.player')}</span>
        <span class="hr">${tr('online.board.hero')}</span><span>${tr(`online.board.unit.${timed() ? 'time' : B.kind}`)}</span>
      </div>
      <ol class="top scroll">
        ${here.map(row).join('') || `<li class="none">${tr('online.board.nobody', { name: esc(B.find) })}</li>`}
      </ol>
      ${own ? `<ol class="top pinned">${row({ ...D.top.find((s) => s.me), name, ...D.mine, me: true })}</ol>` : ''}
      ${
        pages > 1
          ? markup`
            <nav class="pages">
              <button class="stp" data-a="page" data-v="-1" ${B.page ? '' : 'disabled'} aria-label="${tr('online.board.before')}">‹</button>
              <span>${tr('online.board.page', { n: B.page + 1, of: pages })}</span>
              <button class="stp" data-a="page" data-v="1" ${B.page < pages - 1 ? '' : 'disabled'} aria-label="${tr('online.board.after')}">›</button>
            </nav>
          `
          : ''
      }
    </div>
  `;
}

/** spin: the sign that something is on its way */
export function boardPage(spin) {
  const D = B.list;
  const filled = D?.top?.length;
  return markup`
    ${mine()}
    <div class="filters">
      ${pick(
        'kind',
        tr('online.board.mode'),
        KINDS.map((k) => [k, tr(`online.board.kind.${k}`)]),
        B.kind,
      )}
      ${
        timed()
          ? pick(
              'level',
              tr('online.board.difficulty'),
              Object.entries(DIFF).map(([k, d]) => [k, d.name]),
              B.level,
            )
          : ''
      }
      ${
        total()
          ? ''
          : pick(
              'coop',
              tr('online.board.party'),
              [
                [false, tr('online.board.alone')],
                [true, tr('online.board.together')],
              ],
              B.coop,
            )
      }
      <label class="drop find" data-v="find">
        <span>${tr('online.board.find')}</span>
        <input type="search" data-f="find" placeholder="${tr('online.board.findName')}" maxlength="16" autocomplete="off" spellcheck="false">
      </label>
      <button class="btn sm" data-a="again" ${B.reading ? 'disabled' : ''} aria-label="${tr('online.board.refresh')}">${B.reading ? spin : ''}${tr('online.board.refresh')}</button>
    </div>
    ${
      D?.error
        ? markup`
          <div class="notice" role="alert">
            <div><b>${tr('online.board.failed')}</b><p>${tr(`errors.${D.error}`)}</p></div>
            <button class="btn sm" data-a="again">${tr('online.board.again')}</button>
          </div>
        `
        : filled
          ? table(cloud.user?.name)
          : `<p class="lead">${D && !B.reading ? tr('online.board.empty') : spin + tr('online.board.reading')}</p>`
    }
  `;
}

/** draw: the panel anew; box: its window, if it is open. on: the buttons */
export function boards(draw, box) {
  const read = (fresh = false) => {
    const k = timed() ? `${B.kind}_${B.level}` : B.kind;
    const coop = total() ? false : B.coop;
    if (!cloud.user) {
      draw();
      return;
    }
    const at = (B.asked = k + coop);
    B.reading = true;
    if (B.list?.error) B.list = null;
    draw();
    board(k, coop, fresh)
      .catch((e) => ({ error: codeOf(e) }))
      .then((d) => {
        if (B.asked !== at) return;
        B.reading = false;
        B.list = d;
        const own = d.top?.findIndex((s) => s.me) ?? -1;
        if (own >= 0) d.mine ||= { place: own + 1, value: d.top[own].value };
        draw();
      });
  };
  const top = () => {
    const l = box()?.e.querySelector('.board .top');
    if (l) l.scrollTop = 0;
  };
  const alter = {
    kind: (v) => {
      B.kind = v;
      B.list = null; // another kind of number: the old rows would be read wrong
    },
    level: (v) => (B.level = v),
    coop: (v) => (B.coop = v === 'true'),
  };
  return {
    read,
    /** a filter or the search was changed */
    alter: (what, v) => {
      B.page = 0;
      if (what === 'find') {
        B.find = v;
        draw();
      } else {
        alter[what](v);
        read();
      }
      top();
    },
    on: {
      again: () => read(true),
      page: (d) => {
        B.page += +d;
        draw();
        top();
      },
      jump: () => {
        const e = box().e;
        B.find = '';
        const q = e.querySelector('[data-f=find]');
        if (q) q.value = '';
        B.page = Math.floor((B.list.mine.place - 1) / PER);
        draw();
        e.querySelector('.board .mine')?.scrollIntoView({ block: 'center' });
      },
    },
  };
}
