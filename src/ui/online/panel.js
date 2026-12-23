// The Online panel: rooms, boards and the account.
import { G } from '../../core/state.js';
import { transition, enterHub } from '../../game/run.js';
import { HEROES } from '../../game/heroes.js';
import { DIFF } from '../../game/rules.js';
import {
  cloud,
  ways,
  signIn,
  signUp,
  guest,
  through,
  forgot,
  newPassword,
  signOut,
  setName,
  deleteMe,
  board,
} from '../../net/cloud.js';
import { link, kick, named, tidyCode, isCode, MAX, LOCAL } from '../../net/link.js';
import { net } from '../../net/coop/index.js';
import google from '../../assets/logo/google.svg';
import discord from '../../assets/logo/discord.svg';
import { comeback, openRoom, enterRoom, goodbye } from '../../net/coop/comeback.js';
import { ui } from '../ui.js';
import { $, img, pic, time, markup } from '../parts.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const V = { tab: 'room', note: '', busy: false, form: '', board: 'run', level: 'med', coop: false, list: null };
let box = null; // the panel while it is open
let invite = '';

const STATE = {
  off: '',
  saved: 'Your progress is saved to your account.',
  waiting: 'Saving to your account shortly.',
  choose: 'This browser and your account hold different saves.',
  offline: 'The server cannot be reached. Your progress is kept in this browser until it can.',
};

const FIRST = 'Finish this run first, or save and leave it. Then you can play together.';
const online = () => cloud.ready || LOCAL;
const signed = () => !!cloud.user || LOCAL;

// ------------------------------------------------------------ the panel
const field = (n, label, o = {}) =>
  markup`
    <label class="fld">
      <span>${label}</span>
      <input type="${o.type || 'text'}" name="${n}" value="${esc(o.value)}" maxlength="${o.max || 100}" autocomplete="${
        o.auto || 'off'
      }" spellcheck="false" ${o.more || ''}>
    </label>
  `;

const OTHER = { google: 'Google', discord: 'Discord' };
const LOGO = { google, discord };
/** their own marks, in their own colours: people look for these, not for the words */
const logo = (k, label, linked) => markup`
  <button class="logo ${k}" data-a="through" data-v="${k}" title="${label}" aria-label="${label}" ${linked ? 'disabled' : ''}>
    <img src="${LOGO[k]}" alt="">
  </button>
`;
const others = () => Object.keys(OTHER).filter((k) => ways.includes(k));

/** said before anybody registers */
const terms = (plain) =>
  [
    plain && 'There is no email to send a forgotten password to, so keep it safe.',
    plain && others().length && 'Link Google or Discord later as a second way in.',
    'We store only your sign-in name, the name others see, your save and your best scores.',
  ]
    .filter(Boolean)
    .join(' ');

function door() {
  const mail = ways.includes('email');
  const plain = ways.includes('name');
  const form = V.form || (cloud.user?.guest ? 'up' : 'in');
  const up = form === 'up';
  const lost = form === 'lost';
  const guest =
    ways.includes('guest') && !cloud.user
      ? '<button type="button" class="btn sm" data-a="guest">Play as a guest</button>'
      : '';
  return markup`
    ${
      mail || plain
        ? markup`
          <form class="acct" data-form="${form}">
            <h3>${up ? 'Create an account' : lost ? 'Forgotten password' : 'Sign in'}</h3>
            ${field('login', plain ? (mail ? 'Username or email' : 'Username') : 'Email', {
              type: plain ? 'text' : 'email',
              auto: plain ? 'username' : 'email',
              max: mail ? 100 : 16,
              more: 'required autocapitalize="none"',
            })}
            ${
              lost
                ? ''
                : field('password', 'Password', {
                    type: 'password',
                    auto: up ? 'new-password' : 'current-password',
                    max: 72,
                    more: `required minlength="${up ? 8 : 1}"`,
                  })
            }
            ${up ? `<p class="d">${terms(plain)}</p>` : ''}
            <div class="alt">
              <button class="btn sm" data-a="send">${up ? 'Create account' : lost ? 'Send me a letter' : 'Sign in'}</button>
              ${up || lost ? '' : '<button type="button" class="btn sm" data-a="form" data-v="up">Create an account</button>'}
              ${guest}
              ${up || lost ? '<button type="button" class="lnk" data-a="form" data-v="in">Back to signing in</button>' : ''}
              ${mail && !up && !lost ? '<button type="button" class="lnk" data-a="form" data-v="lost">Forgot password</button>' : ''}
            </div>
          </form>
        `
        : ''
    }
    <div class="alt">
      ${others()
        .map((k) => logo(k, `Continue with ${OTHER[k]}`))
        .join('')}
      ${mail || plain ? '' : guest}
    </div>
    ${guest ? '<p class="d">A guest account lives in this browser only. You can make it a full account later and keep everything.</p>' : ''}
  `;
}

/** a second key to the same account, for those who want one */
const keys = (u) =>
  others().length
    ? markup`
      <div class="alt">
        <p class="d">Also sign in with</p>
        ${others()
          .map((k) => logo(k, u.links.includes(k) ? `${OTHER[k]} is linked` : `Link ${OTHER[k]}`, u.links.includes(k)))
          .join('')}
      </div>
    `
    : '';

const roster = () =>
  [
    { id: link.me, name: named(), hid: G.player?.hid, me: 1 },
    ...[...net.friends.values()].map((f) => ({ id: f.id, name: f.peer.name, hid: f.hid })),
  ]
    .map(
      (p) =>
        markup`
          <li>
            ${pic('h_' + (p.hid || 'maren'))}
            <b>${esc(p.name)}</b>
            <small>${p.id === link.host ? 'Host' : ''}${p.me ? ' You' : ''}</small>
            ${link.isHost && !p.me ? `<button class="btn sm warn" data-a="kick" data-v="${p.id}">Remove</button>` : ''}
          </li>
        `,
    )
    .join('');

const PAGE = {
  room() {
    if (link.on) {
      return markup`
        <div class="code">
          <span>Room code</span>
          <b>${link.code}</b>
          <button class="btn sm" data-a="copy">Copy invite</button>
        </div>
        <ul class="crew">${roster()}</ul>
        <p class="d">
          ${
            link.isHost
              ? 'Start a Descent or a Climb when everybody is here, and they come with you. There are more foes for every friend, and they have more life and hit harder. Bosses most of all.'
              : 'The host starts the run. You will be taken along.'
          }${' '}A fallen friend is raised by staying beside them, and faster by striking at them.
        </p>
        <div class="acts2"><button class="btn sm warn" data-a="leave">Leave the room</button></div>
      `;
    }
    if (!signed()) return `<p class="d">Sign in to open a room or join one.</p>${door()}`;
    return markup`
      <div class="two">
        <div>
          <h3>Open a room</h3>
          <p class="d">You get a code to send to up to ${MAX - 1} friends.</p>
          <button class="btn" data-a="create" ${V.busy ? 'disabled' : ''}>Create room</button>
        </div>
        <form data-form="join">
          <h3>Join a room</h3>
          ${field('code', 'Room code', { max: 8, value: invite, more: 'required class="codein" autocapitalize="characters"' })}
          <button class="btn" data-a="send" ${V.busy ? 'disabled' : ''}>Join</button>
        </form>
      </div>
      <p class="d">
        You play over a direct link between your computers, so friends in a room could learn each other's internet${' '}
        address. Only share the code with people you know.
      </p>
    `;
  },

  board() {
    if (!cloud.ready) return '<p class="d">The boards need the server, which is not set up here.</p>';
    if (!cloud.user) return `<p class="d">Sign in to see the boards and to be on them.</p>${door()}`;
    const kinds = {
      run: 'The Descent',
      climb_short: 'Three Floors',
      climb_full: 'All Nine',
      endless: 'No Roof',
      wins: 'Dawns',
      kills: 'Foes felled',
    };
    const timed = !['endless', 'wins', 'kills'].includes(V.board);
    const own = ['wins', 'kills'].includes(V.board);
    const seg = (a, l, v) =>
      `<span class="seg">${Object.entries(l)
        .map(([k, n]) => `<button data-a="${a}" data-v="${k}" class="${String(v) === k ? 'on' : ''}">${n}</button>`)
        .join('')}</span>`;
    const show = (v) => (timed ? time(v / 10) : v.toLocaleString('en-GB'));
    const D = V.list;
    return markup`
      <div class="pick">
        ${seg('board', kinds, V.board)}
        ${timed ? seg('level', Object.fromEntries(Object.entries(DIFF).map(([k, d]) => [k, d.name])), V.level) : ''}
        ${own ? '' : seg('coop', { false: 'Alone', true: 'With friends' }, V.coop)}
      </div>
      ${
        !D
          ? '<p class="d">Reading the board.</p>'
          : D.error
            ? '<p class="d">The board could not be read. Try again in a moment.</p>'
            : D.top.length
              ? markup`
                <ol class="top">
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
                ${D.mine && D.mine.place > 50 ? `<p class="d">You are number ${D.mine.place} with ${show(D.mine.value)}.</p>` : ''}
              `
              : '<p class="d">Nobody is on this board yet.</p>'
      }
    `;
  },

  me() {
    if (!cloud.ready) return '<p class="d">Accounts need the server, which is not set up here.</p>';
    if (V.form === 'new') {
      return markup`
        <form class="acct" data-form="new">
          <h3>Choose a new password</h3>
          ${field('password', 'New password', { type: 'password', auto: 'new-password', max: 72, more: 'required minlength="8"' })}
          <button class="btn sm" data-a="send">Save password</button>
          <p class="d"><button type="button" class="lnk" data-a="form" data-v="">Back</button></p>
        </form>
      `;
    }
    const u = cloud.user;
    if (!u) return door();
    const s = G.save;
    const n = (i, v, t) => `<span>${img(i)}<b>${v}</b>${t}</span>`;
    return markup`
      <form class="acct row1" data-form="name">
        ${field('name', 'Your name, as others see it', { value: u.name, max: 16, more: 'required minlength="2"' })}
        <button class="btn sm" data-a="send">Change</button>
      </form>
      <p class="d">${u.guest ? 'Guest account, kept in this browser.' : u.login ? `You sign in as ${esc(u.login)}.` : ''} ${STATE[cloud.state]}</p>
      <div class="nums you">
        ${n('dawn', s.wins, 'Dawns')}${n('chamber', s.runs, 'Descents')}${n('skull', s.kills, 'Foes')}${n(
          'clock',
          s.bestTime ? time(s.bestTime) : '-',
          'Best time',
        )}${n('spire', s.rush?.best?.endless || Math.max(0, ...Object.values(s.rush?.best || {})), 'Best floor')}${n(
          'crowns',
          s.crowns,
          'Crowned foes',
        )}
      </div>
      ${u.guest ? `<h3>Keep this account</h3>${door()}` : keys(u)}
      <div class="acts2">
        ${u.guest ? '' : '<button class="btn sm" data-a="out">Sign out</button>'}
        ${u.login ? '<button class="btn sm" data-a="form" data-v="new">Change password</button>' : ''}
        <button class="btn sm warn" data-a="erase">Delete account</button>
      </div>
    `;
  },
};

const view = () =>
  markup`
    <div class="panel wide net">
      <header class="row">
        <h2>Online</h2>
        <span class="seg">
          ${[
            ['room', 'Play together'],
            ['board', 'Leaderboard'],
            ['me', 'Account'],
          ]
            .map(([k, n]) => `<button data-a="tab" data-v="${k}" class="${V.tab === k ? 'on' : ''}">${n}</button>`)
            .join('')}
        </span>
      </header>
      <div class="body scroll">
        ${online() ? PAGE[V.tab]() : '<p class="d">Online play is not set up in this copy of the game.</p>'}
        <p class="note2" role="status">${esc(V.note)}</p>
      </div>
      <footer><button class="btn sm" data-a="close">Close</button></footer>
    </div>
  `;

export const redraw = () => {
  if (!box) return;
  // what is half typed survives a redraw
  const old = [...box.e.querySelectorAll('input[name]')]
    .filter((i) => i.value !== i.defaultValue || i === document.activeElement)
    .map((i) => [i.name, i.value, i === document.activeElement]);
  ui.redraw(view());
  for (const [n, v, f] of old) {
    const i = $(`input[name="${n}"]`, box.e);
    if (!i) continue;
    i.value = v;
    if (f) i.focus({ preventScroll: true });
  }
};

const tell = (t) => {
  V.note = t || '';
  redraw();
};

async function busy(f) {
  if (V.busy) return;
  V.busy = true;
  tell('One moment.');
  let t = '';
  try {
    t = await f();
  } catch (e) {
    t = e.message || 'That did not work.';
  }
  V.busy = false;
  tell(t);
}

const read = () => {
  const k = V.board === 'run' || V.board.startsWith('climb') ? `${V.board}_${V.level}` : V.board;
  const coop = ['wins', 'kills'].includes(V.board) ? false : V.coop;
  V.list = null;
  redraw();
  if (!cloud.user) return;
  const at = (V.asked = k + coop);
  board(k, coop)
    .catch(() => ({ error: 1 }))
    .then((d) => {
      if (V.asked !== at) return;
      V.list = d;
      redraw();
    });
};

const forms = {
  in: async (f) => {
    const r = await signIn(f.login, f.password);
    return r.ok ? '' : r.why;
  },
  up: async (f) => {
    const r = await signUp(f.login, f.password);
    if (!r.ok) return r.why;
    V.form = '';
    return r.in && !cloud.user?.guest
      ? 'Your account is ready.'
      : 'Nearly there: open the letter we sent to your email to confirm it.';
  },
  lost: async (f) => {
    const r = await forgot(f.login);
    return r.ok ? 'If there is an account with that email, a letter is on its way.' : r.why;
  },
  new: async (f) => {
    const r = await newPassword(f.password);
    if (r.ok) V.form = '';
    return r.ok ? 'Your new password is set.' : r.why;
  },
  name: async (f) => {
    const r = await setName(f.name);
    return r.ok ? 'Your name is changed.' : r.why;
  },
  join: async (f) => {
    if (G.mode === 'run') return FIRST;
    const c = tidyCode(f.code);
    if (!isCode(c)) return 'A room code has six letters and numbers.';
    await enterRoom(c);
    invite = '';
    enterRoomView();
    return '';
  },
};

export function open(tab) {
  if (tab) V.tab = tab;
  V.note = '';
  box = ui.open(
    view(),
    {
      tab: (k) => {
        V.tab = k;
        V.note = '';
        if (k === 'board') read();
        else redraw();
      },
      form: (k) => {
        V.form = k;
        tell('');
      },
      send: () => {}, // the form's own submit does the work
      guest: () => busy(async () => (await guest()).why),
      through: (k) => busy(async () => (await through(k)).why),
      create: () =>
        busy(async () => {
          if (G.mode === 'run') return FIRST;
          await openRoom();
          enterRoomView();
          return '';
        }),
      copy: async () => {
        const u = `${location.origin}${location.pathname}?room=${link.code}`;
        try {
          await navigator.clipboard.writeText(u);
          tell('The invite link is copied. Paste it to a friend.');
        } catch {
          tell(u);
        }
      },
      leave: () =>
        busy(async () => {
          await goodbye();
          return '';
        }),
      kick: (k) => kick(k),
      board: (k) => {
        V.board = k;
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
      out: () => busy(async () => void (await signOut())),
      erase: (v, b) => {
        if (!b.dataset.sure) {
          b.dataset.sure = 1;
          b.textContent = 'Delete it all for good?';
          return;
        }
        busy(async () => {
          const r = await deleteMe();
          return r.ok ? 'Your account is deleted. The save in this browser stays.' : r.why;
        });
      },
    },
    {
      cls: 'netm',
      onClose: () => {
        box = null;
        V.form = '';
      },
    },
  );
  box.e.addEventListener('submit', (e) => {
    e.preventDefault();
    const k = e.target.dataset.form;
    const f = Object.fromEntries(new FormData(e.target));
    if (forms[k]) busy(() => forms[k](f));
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
  const line = (s, at) =>
    `${s.runs || 0} descents, ${s.wins || 0} dawns, ${s.ash || 0} Ash. Last played ${at ? new Date(at).toLocaleString() : 'some time ago'}.`;
  ui.open(
    markup`
      <div class="panel">
        <header>
          <h2>Two saves</h2>
          <p>Your account and this browser hold different progress. Which one do you want to go on with? The other is replaced.</p>
        </header>
        <div class="body pair">
          <button class="btn" data-a="take">Use my account's save</button>
          <p class="d">${esc(line(theirs.data, theirs.at))}</p>
          <button class="btn" data-a="keep">Use this browser's save</button>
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
  if (box) redraw();
  else open('me');
}

/** opened from a friend's invite link */
export function invited(code) {
  invite = code;
  if (!link.on && !box && !comeback()) open('room');
}
