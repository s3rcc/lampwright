// The Online panel: rooms, boards and the account.
// Whatever takes time goes through act(): the button that was pressed says what it is doing, the rest waits, and what
// came of it is said right beside it.
import { G } from '../../core/state.js';
import { enterHub } from '../../game/hub.js';
import { leaveRun } from '../../game/run/leaving.js';
import { transition } from '../../game/scene.js';
import { HEROES } from '../../game/heroes.js';
import { DIFF } from '../../game/rules.js';
import {
  cloud,
  ways,
  resume,
  signIn,
  signUp,
  guest,
  through,
  forgot,
  newPassword,
  signOut,
  forget,
  setName,
  deleteMe,
  board,
} from '../../net/cloud.js';
import { link, kick, leave, named, tidyCode, isCode, MAX, LOCAL } from '../../net/link.js';
import { Fault, codeOf } from '../../net/fault.js';
import { net } from '../../net/coop/index.js';
import google from '../../assets/logo/google.svg';
import discord from '../../assets/logo/discord.svg';
import { comeback, openRoom, enterRoom, goodbye } from '../../net/coop/comeback.js';
import { tr, num, lang } from '../../lang/index.js';
import { ui } from '../ui.js';
import { el, img, pic, time, markup } from '../parts.js';
import { ROOM_STATE } from '../../constants/rooms.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const TABS = ['room', 'board', 'me'];
const V = {
  tab: 'room',
  form: '', // in | up | lost | new
  busy: '', // what is being done: the name of its button
  note: null, // { at: the button it belongs to, text, bad }
  sure: '', // a button that asks once more
  copied: false,
  board: 'run',
  level: 'med',
  coop: false,
  list: null,
  reading: false,
};
let box = null; // the panel while it is open
let invite = '';

const signed = () => !!cloud.user || LOCAL;

/** why nothing can be started online right now: run | offline | server | browser, or '' */
const barred = () => {
  if (link.on) return '';
  if (G.mode === 'run') return 'run';
  if (LOCAL) return '';
  if (navigator.onLine === false) return 'offline';
  if (cloud.state === 'offline' && !cloud.user) return 'server';
  return window.RTCPeerConnection ? '' : 'browser';
};

const canLeave = () => G.run && G.run.state !== ROOM_STATE.WON && G.save.run && !net.live;

// ------------------------------------------------------------ pieces
const spin = '<i class="spin"></i>';

/** id: what it does, and the name act() knows it by */
const btn = (id, label, o = {}) => {
  const on = V.busy === id;
  return markup`
    <button type="${o.type || 'button'}" class="btn ${o.cls || ''} ${on ? 'doing' : ''}" data-a="${o.a || id}"
      ${on ? 'aria-busy="true"' : ''} ${V.busy || o.off ? 'disabled' : ''}>
      ${on ? spin + tr(`online.doing.${id}`) : label}
    </button>
  `;
};

/** what came of something, beside the button that did it */
const note = (...at) =>
  V.note && at.includes(V.note.at)
    ? `<p class="note2 ${V.note.bad ? 'bad' : ''}" role="${V.note.bad ? 'alert' : 'status'}">${esc(V.note.text)}</p>`
    : '';

const field = (n, label, o = {}) =>
  markup`
    <label class="fld">
      <span>${label}</span>
      <input type="${o.type || 'text'}" name="${n}" value="${esc(o.value)}" maxlength="${o.max || 100}" autocomplete="${
        o.auto || 'off'
      }" spellcheck="false" ${o.more || ''} ${V.busy || o.off ? 'disabled' : ''}>
    </label>
  `;

const seg = (a, l, v) =>
  `<span class="seg">${l
    .map(
      ([k, n]) =>
        `<button type="button" data-a="${a}" data-v="${k}" class="${String(v) === String(k) ? 'on' : ''}" aria-pressed="${String(v) === String(k)}">${n}</button>`,
    )
    .join('')}</span>`;

/** says up front why something is closed, and offers the way out */
const notice = (why) => {
  const sure = why === 'server' && V.sure === 'drop';
  const way =
    why === 'run' && canLeave()
      ? btn('away', tr('online.notice.run.way'), { cls: 'sm' })
      : why === 'server'
        ? btn('retry', tr('online.notice.server.way'), { cls: 'sm' }) +
          btn('drop', sure ? tr('online.notice.server.reallyDrop') : tr('online.me.out'), { cls: 'sm warn' })
        : '';
  const text = sure
    ? tr('online.notice.server.dropIs')
    : why === 'run' && !canLeave()
      ? tr('online.notice.run.textOver')
      : tr(`online.notice.${why}.text`);
  return markup`
    <div class="notice" role="status">
      <div><b>${tr(`online.notice.${why}.title`)}</b><p>${text}</p></div>
      ${way}
    </div>
  `;
};

const PLACES = { google: 'Google', discord: 'Discord' };
const LOGO = { google, discord };
/** their own marks, in their own colours: people look for these, not for the words */
const logo = (k, label, linked) => markup`
  <button type="button" class="logo ${k} ${V.busy === k ? 'doing' : ''}" data-a="through" data-v="${k}" title="${label}" aria-label="${label}"
    ${linked ? 'data-linked' : ''} ${linked || V.busy ? 'disabled' : ''}>
    ${V.busy === k ? spin : `<img src="${LOGO[k]}" alt="">`}
  </button>
`;
const others = () => Object.keys(PLACES).filter((k) => ways.includes(k));

const roster = () =>
  [
    { id: link.me, name: named(), hid: G.player?.hid, me: 1 },
    ...[...link.peers.values()].map((p) => {
      const f = net.friends.get(p.id);
      return { id: p.id, name: p.name, hid: f?.hid, coming: !f };
    }),
  ]
    .map((p) => {
      const what = [p.id === link.host && tr('online.room.host'), p.me && tr('online.room.you')].filter(Boolean);
      return markup`
        <li>
          ${pic('h_' + (p.hid || 'maren'))}
          <b>${esc(p.name)}</b>
          <small>${p.coming ? spin + tr('online.room.connecting') : what.join(', ')}</small>
          ${link.isHost && !p.me ? `<button class="btn sm warn" data-a="kick" data-v="${p.id}">${tr('online.room.remove')}</button>` : ''}
        </li>
      `;
    })
    .join('');

// ------------------------------------------------------------ who you are
const state = () => {
  if (cloud.coming && !cloud.user) return [tr('online.who.coming'), tr('online.who.comingSub')];
  if (!cloud.user) {
    return cloud.state === 'offline'
      ? [tr('online.who.offline'), tr('online.who.offlineSub')]
      : [tr('online.who.nobody'), tr('online.who.nobodySub')];
  }
  const saved = tr(`online.who.${cloud.state}`);
  return [esc(cloud.user.name), cloud.user.guest ? `${tr('online.who.guest')}. ${saved}` : saved];
};

/** the player's name and how their save stands; it leads to the account */
const chip = (to) => {
  if (!cloud.ready) return '';
  const [a, b] = state();
  return markup`
    <button class="idchip" ${to}>
      ${cloud.user ? pic('h_' + G.save.hero) : img('lantern')}
      <span><b>${a}</b><small>${b}</small></span>
    </button>
  `;
};

/** the same on the title screen */
export const titleChip = () => chip('data-a="me"');

// ------------------------------------------------------------ signing in
function form() {
  const mail = ways.includes('email');
  const plain = ways.includes('name');
  if (!mail && !plain) return '';
  const k = V.form || (cloud.user?.guest ? 'up' : 'in');
  const up = k === 'up';
  const lost = k === 'lost';
  const label = plain ? (mail ? tr('online.door.nameOrEmail') : tr('online.door.name')) : tr('online.door.email');
  const terms = [
    plain && tr('online.door.keepSafe'),
    plain && others().length && tr('online.door.linkLater'),
    tr('online.door.weStore'),
  ];
  return markup`
    <form class="acct" data-form="${k}">
      ${
        lost
          ? `<h3>${tr('online.door.lost')}</h3>`
          : seg(
              'form',
              [
                ['in', tr('online.door.in')],
                ['up', tr('online.door.up')],
              ],
              k,
            )
      }
      ${field('login', label, {
        type: plain ? 'text' : 'email',
        auto: plain ? 'username' : 'email',
        max: mail ? 100 : 16,
        more: 'required autocapitalize="none"',
      })}
      ${
        lost
          ? ''
          : field('password', tr('online.door.password'), {
              type: 'password',
              auto: up ? 'new-password' : 'current-password',
              max: 72,
              more: `required minlength="${up ? 8 : 1}"`,
            })
      }
      ${note('in', 'up', 'lost')}
      <div class="line2">
        ${btn(k, up ? tr('online.door.up') : lost ? tr('online.door.sendLetter') : tr('online.door.in'), { a: 'send', type: 'submit' })}
        ${lost ? `<button type="button" class="lnk" data-a="form" data-v="in">${tr('online.door.back')}</button>` : ''}
        ${mail && k === 'in' ? `<button type="button" class="lnk" data-a="form" data-v="lost">${tr('online.door.forgot')}</button>` : ''}
      </div>
      ${up ? `<p class="d">${terms.filter(Boolean).join(' ')}</p>` : ''}
    </form>
  `;
}

const logos = () =>
  others().length
    ? markup`
      <div class="line2">
        ${others()
          .map((k) => logo(k, tr('online.door.with', { place: PLACES[k] })))
          .join('')}
      </div>
    `
    : '';

/** everybody who is not signed in sees this, whatever they came for. Then they get what they came for */
function door(what) {
  if (cloud.coming) return `<p class="lead">${spin}${tr('online.who.coming')}</p>`;
  const why = barred();
  if (why && why !== 'browser') return notice(why);
  const quick = ways.includes('guest');
  const lead = what === 'room' && invite ? tr('online.door.invited', { code: invite }) : tr(`online.door.for.${what}`);
  return markup`
    <p class="lead">${lead}</p>
    <div class="halves">
      ${form()}
      ${
        quick || others().length
          ? markup`
            <section>
              ${
                quick
                  ? markup`
                    <h3>${tr('online.door.quick')}</h3>
                    <p class="d">${tr('online.door.guestIs')}</p>
                    ${btn('guest', tr('online.door.guest'))}
                  `
                  : ''
              }
              ${logos()}${note('guest', ...others())}
            </section>
          `
          : ''
      }
    </div>
  `;
}

// ------------------------------------------------------------ the three pages
const PAGE = {
  room() {
    if (link.on) {
      const n = link.peers.size + 1;
      return markup`
        <div class="code">
          <span>${tr('online.room.code')}</span>
          <b>${link.code}</b>
          <button class="btn sm" data-a="copy">${V.copied ? img('check') + tr('online.room.copied') : tr('online.room.copy')}</button>
        </div>
        ${note('copy')}
        <h3>${tr('online.room.here', { n, max: MAX })}</h3>
        <ul class="crew">${roster()}</ul>
        <p class="d">${link.isHost ? tr('online.room.youLead') : tr('online.room.hostLeads')} ${tr('online.room.raising')}</p>
        <div class="line2">${btn('leave', tr('online.room.leave'), { cls: 'sm warn' })}</div>
        ${note('leave')}
      `;
    }
    if (!signed()) return door('room');
    const why = barred();
    const off = !!why;
    return markup`
      ${why ? notice(why) : ''}
      <div class="halves ${off ? 'shut2' : ''}">
        <section>
          <h3>${tr('online.room.open')}</h3>
          <p class="d">${tr('online.room.openIs', { n: MAX - 1 })}</p>
          ${btn('create', tr('online.room.create'), { off })}
          ${note('create')}
        </section>
        <form data-form="join">
          <h3>${tr('online.room.join')}</h3>
          ${field('code', tr('online.room.code'), { off, max: 8, value: invite, more: 'required class="codein" autocapitalize="characters"' })}
          <div class="line2">
            ${btn('join', tr('online.room.joinIt'), { a: 'send', type: 'submit', off })}
            ${V.busy === 'join' ? `<button type="button" class="lnk" data-a="cancel">${tr('online.room.cancel')}</button>` : ''}
          </div>
          ${note('join')}
        </form>
      </div>
      <p class="d">${tr('online.room.address')}</p>
    `;
  },

  board() {
    if (!cloud.ready) return `<p class="lead">${tr('online.board.none')}</p>`;
    if (!cloud.user) return door('board');
    const kinds = ['run', 'climb_short', 'climb_full', 'endless', 'wins', 'kills'];
    const timed = !['endless', 'wins', 'kills'].includes(V.board);
    const own = ['wins', 'kills'].includes(V.board);
    const show = (v) => (timed ? time(v / 10) : num(v));
    const D = V.list;
    const list = () =>
      markup`
        <ol class="top ${V.reading ? 'stale' : ''}" aria-busy="${V.reading}">
          ${D.top
            .map(
              (s, i) =>
                markup`
                  <li class="${s.me ? 'mine' : ''}">
                    <i>${i + 1}</i>${pic('h_' + (Object.hasOwn(HEROES, s.hero) ? s.hero : 'maren'))}
                    <b>${esc(s.name)}</b><span>${show(s.value)}</span>
                  </li>
                `,
            )
            .join('')}
        </ol>
        ${D.mine && D.mine.place > 50 ? `<p class="d">${tr('online.board.youAre', { place: D.mine.place, value: show(D.mine.value) })}</p>` : ''}
      `;
    return markup`
      <div class="filters">
        ${seg(
          'board',
          kinds.map((k) => [k, tr(`online.board.kind.${k}`)]),
          V.board,
        )}
        ${
          timed
            ? seg(
                'level',
                Object.entries(DIFF).map(([k, d]) => [k, d.name]),
                V.level,
              )
            : ''
        }
        ${
          own
            ? ''
            : seg(
                'coop',
                [
                  [false, tr('online.board.alone')],
                  [true, tr('online.board.together')],
                ],
                V.coop,
              )
        }
      </div>
      ${
        D?.error
          ? markup`
            <div class="notice" role="alert">
              <div><b>${tr('online.board.failed')}</b><p>${tr(`errors.${D.error}`)}</p></div>
              <button class="btn sm" data-a="again">${tr('online.board.again')}</button>
            </div>
          `
          : D?.top.length
            ? list()
            : `<p class="lead">${D && !V.reading ? tr('online.board.empty') : spin + tr('online.board.reading')}</p>`
      }
    `;
  },

  me() {
    if (!cloud.ready) return `<p class="lead">${tr('online.me.none')}</p>`;
    if (V.form === 'new') {
      return markup`
        <form class="acct" data-form="new">
          <h3>${tr('online.me.newPassword')}</h3>
          ${field('password', tr('online.me.newPasswordIs'), { type: 'password', auto: 'new-password', max: 72, more: 'required minlength="8"' })}
          ${note('new')}
          <div class="line2">
            ${btn('new', tr('online.me.savePassword'), { a: 'send', type: 'submit', cls: 'sm' })}
            <button type="button" class="lnk" data-a="form" data-v="">${tr('online.me.back')}</button>
          </div>
        </form>
      `;
    }
    const u = cloud.user;
    if (!u) return door('me');
    const s = G.save;
    const n = (i, v, t) => `<span>${img(i)}<b>${v}</b>${t}</span>`;
    const floor = s.rush?.best?.endless || Math.max(0, ...Object.values(s.rush?.best || {}));
    const keep = u.guest && G.mode !== 'run';
    return markup`
      <div class="own">
        ${pic('h_' + s.hero)}
        <div>
          <p><b>${u.guest ? tr('online.me.guest') : u.login ? tr('online.me.signInAs', { login: esc(u.login) }) : esc(u.name)}</b></p>
          <p class="d ${cloud.state === 'offline' ? 'bad' : ''}">${tr(`online.me.state.${cloud.state}`)}</p>
        </div>
        <div class="line2">
          ${u.guest ? '' : btn('out', tr('online.me.out'), { cls: 'sm' })}
        </div>
      </div>
      ${note('out')}
      ${
        keep
          ? `<section class="keep"><h3>${tr('online.me.keep')}</h3><p class="d">${tr('online.me.keepIs')}</p>${form()}${logos()}${note(...others())}</section>`
          : ''
      }
      <form class="acct row1" data-form="name">
        ${field('name', tr('online.me.name'), { value: u.name, max: 16, more: 'required minlength="2"' })}
        ${btn('name', tr('online.me.change'), { a: 'send', type: 'submit', cls: 'sm' })}
      </form>
      ${note('name', keep ? '' : 'up')}
      <div class="nums you">
        ${n('dawn', s.wins, tr('online.me.dawns'))}${n('chamber', s.runs, tr('online.me.descents'))}${n(
          'skull',
          s.kills,
          tr('online.me.foes'),
        )}${n('clock', s.bestTime ? time(s.bestTime) : '-', tr('online.me.bestTime'))}${n(
          'spire',
          floor,
          tr('online.me.bestFloor'),
        )}${n('crowns', s.crowns, tr('online.me.crowned'))}
      </div>
      ${
        !u.guest && others().length
          ? markup`
            <div class="line2">
              <p class="d">${tr('online.me.alsoWith')}</p>
              ${others()
                .map((k) => {
                  const has = u.links.includes(k);
                  return logo(
                    k,
                    has ? tr('online.me.linked', { place: PLACES[k] }) : tr('online.me.link', { place: PLACES[k] }),
                    has,
                  );
                })
                .join('')}
            </div>
            ${note(...others())}
          `
          : ''
      }
      <div class="line2">
        ${u.login ? `<button class="btn sm" data-a="form" data-v="new">${tr('online.me.changePassword')}</button>` : ''}
        ${btn('erase', V.sure === 'erase' ? tr('online.me.reallyErase') : tr('online.me.erase'), { cls: 'sm warn' })}
      </div>
      ${note('erase')}
    `;
  },
};

const view = () =>
  markup`
    <div class="panel wide net">
      <header class="row">
        <h2>${tr('online.title')}</h2>
        ${chip('data-a="tab" data-v="me"')}
      </header>
      <nav class="tabs" aria-label="${tr('online.title')}">
        ${TABS.map(
          (k) =>
            `<button data-a="tab" data-v="${k}" class="${V.tab === k ? 'on' : ''}" ${V.tab === k ? 'aria-current="page"' : ''}>${tr(`online.tab.${k}`)}</button>`,
        ).join('')}
      </nav>
      <div class="body scroll">
        ${note('top')}
        ${cloud.ready || LOCAL ? PAGE[V.tab]() : `<p class="lead">${tr('online.notSetUp')}</p>`}
      </div>
      <footer><button class="btn sm" data-a="close">${tr('online.close')}</button></footer>
    </div>
  `;

/** the game calls this whenever something online has changed */
export const redraw = () => {
  if (box) ui.redraw(view(), { on: box });
  for (const e of document.querySelectorAll('.idchip[data-a=me]')) e.replaceWith(el(titleChip()));
};

// ------------------------------------------------------------ doing things
const good = (text, at) => ({ text, at });
const bad = (code, at) => ({ text: tr(`errors.${code}`), bad: true, at });
/** an answer of src/net/cloud.js, in words */
const from = (r, text) => (r.ok ? text && good(text) : bad(r.why));

async function act(id, f) {
  if (V.busy) return;
  const was = document.activeElement;
  V.busy = id;
  V.note = null;
  V.sure = '';
  redraw();
  let r = null;
  try {
    r = await f();
  } catch (e) {
    const code = codeOf(e);
    if (import.meta.env.DEV && code === 'unknown') console.warn(e);
    if (code !== 'left') r = bad(code);
  }
  V.busy = '';
  V.note = r ? { ...r, at: r.at || id } : null;
  redraw();
  if (V.note) box?.e.querySelector('.note2')?.scrollIntoView({ block: 'nearest' }); // on a phone it may be further down
  // a button that was switched off for a moment has lost the focus
  if (box && was?.isConnected && document.activeElement === document.body) was.focus({ preventScroll: true });
}

const read = () => {
  const k = V.board === 'run' || V.board.startsWith('climb') ? `${V.board}_${V.level}` : V.board;
  const coop = ['wins', 'kills'].includes(V.board) ? false : V.coop;
  if (!cloud.user) {
    redraw();
    return;
  }
  const at = (V.asked = k + coop);
  V.reading = true;
  if (V.list?.error) V.list = null;
  redraw();
  board(k, coop)
    .catch((e) => ({ error: codeOf(e) }))
    .then((d) => {
      if (V.asked !== at) return;
      V.reading = false;
      V.list = d;
      redraw();
    });
};

const arrived = (r, text) => {
  if (r.ok) V.form = '';
  if (r.ok && V.tab === 'board') read();
  return from(r, text);
};

const forms = {
  in: async (f) => arrived(await signIn(f.login, f.password)),
  up: async (f) => {
    const r = await signUp(f.login, f.password);
    return arrived(r, r.in && !cloud.user?.guest ? tr('online.said.welcome') : tr('online.said.letterSent'));
  },
  lost: async (f) => from(await forgot(f.login), tr('online.said.letterComing')),
  new: async (f) => {
    const r = await newPassword(f.password);
    if (r.ok) V.form = '';
    return r.ok ? good(tr('online.said.passwordSet'), 'top') : bad(r.why);
  },
  name: async (f) => from(await setName(f.name), tr('online.said.named')),
  join: async (f) => {
    const c = tidyCode(f.code);
    if (!isCode(c)) throw new Fault('roomCode');
    invite = c;
    await enterRoom(c);
    invite = '';
    enterRoomView();
  },
};

const show = (tab) => {
  V.tab = tab;
  V.note = null;
  V.sure = '';
  if (tab === 'board') read();
  else redraw();
  const b = box?.e.querySelector('.body');
  if (b) b.scrollTop = 0;
};

const away = () => {
  ui.close(true);
  leaveRun(() => {
    open('room');
    V.note = { ...good(tr('online.said.runKept')), at: 'top' };
    redraw();
  });
};

export function open(tab) {
  if (tab) V.tab = tab;
  if (!V.busy) V.note = null;
  V.sure = '';
  box = ui.open(
    view(),
    {
      tab: show,
      form: (k) => {
        V.form = k;
        V.note = null;
        redraw();
      },
      send: () => {}, // the form's own submit does the work
      guest: () => act('guest', async () => arrived(await guest())),
      through: (k) =>
        act(k, async () => {
          const r = await through(k);
          if (r.leaving) await pause(8000); // the browser is on its way to their page
          return from(r);
        }),
      retry: () =>
        act('retry', async () => {
          const trouble = await resume();
          if (trouble || cloud.state === 'offline') return bad(trouble || 'serverSilent', 'top');
          return null;
        }),
      away,
      create: () =>
        act('create', async () => {
          await openRoom();
          enterRoomView();
        }),
      cancel: () => leave(),
      copy: async () => {
        const u = `${location.origin}${location.pathname}?room=${link.code}`;
        try {
          await navigator.clipboard.writeText(u);
          V.copied = true;
          V.note = { ...good(tr('online.said.copied')), at: 'copy' };
          setTimeout(() => {
            V.copied = false;
            redraw();
          }, 2500);
        } catch {
          V.note = { ...good(u), at: 'copy' };
        }
        redraw();
      },
      leave: () => act('leave', goodbye),
      kick: (k) => kick(k),
      board: (k) => {
        V.board = k;
        V.list = null; // another kind of number: the old rows would be read wrong
        read();
      },
      level: (k) => {
        V.level = k;
        read();
      },
      coop: (k) => {
        V.coop = k === 'true';
        read();
      },
      again: read,
      out: () => act('out', signOut),
      drop: () => {
        if (V.sure === 'drop') {
          V.sure = '';
          V.note = null;
          forget();
        } else {
          V.sure = 'drop';
          redraw();
        }
      },
      erase: () => {
        if (V.sure !== 'erase') {
          V.sure = 'erase';
          redraw();
          return;
        }
        act('erase', async () => {
          const r = await deleteMe();
          return r.ok ? good(tr('online.said.erased'), 'top') : bad(r.why);
        });
      },
    },
    {
      cls: 'netm',
      onClose: () => {
        box = null;
        V.form = '';
        if (V.busy === 'join' && !link.on) leave(); // nobody is waiting for the answer any more
      },
    },
  );
  box.turn = (d) => {
    if (!V.busy) show(TABS[(TABS.indexOf(V.tab) + d + TABS.length) % TABS.length]);
  };
  box.e.addEventListener('submit', (e) => {
    e.preventDefault();
    const k = e.target.dataset.form;
    const f = Object.fromEntries(new FormData(e.target));
    if (forms[k]) act(k, () => forms[k](f));
  });
  if (V.tab === 'board') read();
}

/** from the title straight into the house, where friends can see each other */
export function enterRoomView() {
  if (G.mode !== 'title') return;
  ui.close(true);
  transition(() => enterHub());
}

export function choose(theirs, take, keep) {
  const line = (s, at) => {
    const last = at
      ? tr('online.two.lastAt', { when: new Date(at).toLocaleString(lang) })
      : tr('online.two.lastLongAgo');
    return `${tr('ui.title.descents', { n: s.runs || 0 })}, ${tr('ui.title.dawns', { n: s.wins || 0 })}, ${tr('online.two.ash', { n: s.ash || 0 })}. ${last}`;
  };
  ui.open(
    markup`
      <div class="panel net">
        <header><h2>${tr('online.two.title')}</h2><p>${tr('online.two.which')}</p></header>
        <div class="body pair">
          <button class="btn" data-a="take">${tr('online.two.take')}</button>
          <p class="d">${esc(line(theirs.data, theirs.at))}</p>
          <button class="btn" data-a="keep">${tr('online.two.keep')}</button>
          <p class="d">${esc(line(G.save, G.save.at))}</p>
        </div>
      </div>
    `,
    {
      take: () => {
        ui.close(true);
        take();
      },
      keep: () => {
        ui.close();
        keep();
      },
    },
    { close: false },
  );
}

/** back from the letter about a forgotten password */
export function recover() {
  V.form = 'new';
  if (box) show('me');
  else open('me');
}

/** opened from a friend's invite link */
export function invited(code) {
  invite = code;
  if (!link.on && !box && !comeback()) open('room');
}

addEventListener('online', redraw);
addEventListener('offline', redraw);
