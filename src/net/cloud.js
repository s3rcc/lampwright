// The account: who is playing, their save, their best scores. The only file that talks to the database.
// The game never waits for it. The browser's own save stays the first copy, and the cloud follows it.
import { G } from '../core/state.js';
import { on } from '../core/events.js';
import { saving, pack, unpack } from '../core/save.js';
import { clamp } from '../core/utils.js';
import { Fault, codeOf } from './fault.js';

const env = import.meta.env;
const URL_ = env.VITE_SUPABASE_URL;
const KEY = env.VITE_SUPABASE_KEY;
const MARK = 'lampwright.cloud'; // { user, rev: cloud revision this browser last matched, local: our own rev then }
const EVERY = 60e3; // under way, about one small write a minute
const SOON = 10e3; // at rest, where somebody may be about to leave. The server takes no more than one in 8 s

/** name: a username and password. email: the same with an address, which needs a mail sender. guest, google, discord */
export const ways = (env.VITE_SIGN_IN || 'name,guest').split(',').map((s) => s.trim());

let sb = null;
let loading = null;
let timer = 0;
let sentAt = 0;
let busy = false;
let token = ''; // for the last save of a page that is closing
let held = false; // two saves disagree: nothing is sent until the player has chosen

export const cloud = {
  ready: !!(URL_ && KEY),
  user: null, // { id, name, guest, login: what they sign in with, links: ['discord', ...] }
  state: 'off', // off | saved | waiting | choose | offline
  coming: false, // somebody who was here before is being signed in
  onChange: null,
  onChoose: null, // (theirs, take, keep)
  onTaken: null,
  onRecover: null, // back from the "forgot password" letter
};

const tell = (s) => {
  if (s) cloud.state = s;
  cloud.onChange?.();
};

const mark = () => {
  try {
    return JSON.parse(localStorage.getItem(MARK)) || {};
  } catch {
    return {};
  }
};

const setMark = (rev) => {
  try {
    localStorage.setItem(MARK, JSON.stringify({ user: cloud.user.id, rev, local: G.save.rev }));
  } catch {
    /* a private window: the next visit asks again */
  }
};

/** the library is only fetched by those who play online */
export function client() {
  loading ||= import('@supabase/supabase-js').then(({ createClient }) => {
    sb = createClient(URL_, KEY, {
      auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
    sb.auth.onAuthStateChange((ev, s) => {
      token = s?.access_token || '';
      // never call the library from inside its own callback
      setTimeout(() => {
        if (ev === 'PASSWORD_RECOVERY') cloud.onRecover?.();
        if (!s) gone();
      }, 0);
    });
    return sb;
  });
  loading.catch(() => {
    loading = null;
  });
  return loading;
}

const call = async (fn, args, again = true) => {
  const { data, error, status } = await (await client()).rpc(fn, args);
  if (status === 401 && again) {
    await renew();
    return call(fn, args, false);
  }
  if (error) throw error;
  return data;
};

/**
 * The server no longer takes this sign-in. The library renews one when it runs out by the clock of this device; where
 * that clock is slow, it goes on sending an old one. The server's word counts, so a new one is asked for right away.
 */
async function renew() {
  const { auth } = await client();
  const had = (await auth.getSession()).data.session?.refresh_token;
  const { error } = await auth.refreshSession();
  if (!error) return;
  const now = (await auth.getSession()).data.session?.refresh_token;
  if (now && now !== had) return; // another tab was quicker
  if (!NO_MORE.includes(error.status)) throw error; // busy or silent: the sign-in may still be good
  forget();
  throw new Fault('signedOut');
}
const NO_MORE = [400, 403, 404]; // run out for good, or the account is gone. 401 would be our own key

/** a sign-in the server takes. A room asks for it first: its channel only says no, and not why */
export const awake = () => call('hello');

const SIGN_IN = /^sb-.*-auth-token$/; // where the library keeps it
/** this browser no longer knows who is playing. Needs no server */
export function forget() {
  try {
    for (const k of Object.keys(localStorage)) if (SIGN_IN.test(k)) localStorage.removeItem(k);
  } catch {
    /* no storage, nothing kept */
  }
  token = '';
  held = false;
  cloud.user = null;
  tell('off');
}

const gone = () => {
  if (!cloud.user) return;
  cloud.user = null;
  held = false;
  tell('off');
};

async function enter() {
  const c = await client();
  const { data } = await c.auth.getSession();
  if (!data.session) return false;
  const u = data.session.user;
  const me = await call('hello');
  const by = u.app_metadata?.providers || [];
  const mail = u.email || '';
  cloud.user = {
    id: u.id,
    name: me.name,
    guest: !!u.is_anonymous,
    login: mail.endsWith(NOBODY) ? mail.slice(0, -NOBODY.length) : by.includes('email') ? mail : '',
    links: by.filter((k) => k !== 'email'),
  };
  await match();
  return true;
}

/** at start: only somebody who has signed in before costs a request. Gives back a code of what went wrong on the way */
export async function resume() {
  if (!cloud.ready) return '';
  const back = /[?&](code|error_description)=/.test(location.search);
  let known = back;
  try {
    known ||= Object.keys(localStorage).some((k) => SIGN_IN.test(k));
  } catch {
    /* no storage, nobody known */
  }
  if (!known) {
    if (!cloud.user) tell('off'); // it may have gone while the server was silent: then the door is open again
    return '';
  }
  const trouble = new URLSearchParams(location.search).get('error_description');
  let lost = '';
  cloud.coming = true;
  tell();
  try {
    if (!(await enter())) tell('off');
  } catch (e) {
    if (e.code === 'signedOut') lost = e.code;
    else tell('offline');
  }
  cloud.coming = false;
  tell();
  if (back) history.replaceState(null, '', location.pathname);
  return trouble ? codeOf({ message: trouble }) : lost;
}

// ------------------------------------------------------------ signing in
const home = () => location.origin + location.pathname;

/**
 * Accounts on the server are kept under an address. A username becomes one that no letter can ever reach, so nobody
 * has to give a real one. Never change it: everybody registered so far signs in through it.
 */
const NOBODY = '@players.lampwright.invalid';
const NAME = /^[a-z0-9_]{3,16}$/;

const address = (login) => {
  const l = login.trim();
  if (l.includes('@') && ways.includes('email')) return l;
  if (!NAME.test(l.toLowerCase())) throw new Fault('badUsername');
  return l.toLowerCase() + NOBODY;
};

const attempt = async (f) => {
  try {
    const { data, error } = await f(await client());
    if (error) return { ok: false, why: codeOf(error) };
    if (data?.url) return { ok: true, leaving: true };
    return { ok: true, in: await enter() };
  } catch (e) {
    return { ok: false, why: codeOf(e) };
  }
};

export const signIn = (login, password) =>
  attempt((c) => c.auth.signInWithPassword({ email: address(login), password }));

/** a guest who registers keeps the same account, and with it their scores */
export async function signUp(login, password) {
  const r = await attempt((c) => {
    const email = address(login);
    return cloud.user?.guest
      ? c.auth.updateUser({ email, password }, { emailRedirectTo: home() })
      : c.auth.signUp({ email, password, options: { emailRedirectTo: home() } });
  });
  // others see the username too, until the player chooses something else
  if (r.in && !login.includes('@') && /^Lamp [0-9A-F]{5}$/.test(cloud.user.name)) await setName(login.trim());
  return r;
}

export const guest = () => attempt((c) => c.auth.signInAnonymously());

/** Google or Discord: a way in, or for somebody who is in already a second key to the same account */
export const through = (provider) =>
  attempt((c) => {
    const o = { provider, options: { redirectTo: home() } };
    return cloud.user ? c.auth.linkIdentity(o) : c.auth.signInWithOAuth(o);
  });

export const forgot = (email) => attempt((c) => c.auth.resetPasswordForEmail(email, { redirectTo: home() }));
export const newPassword = (password) => attempt((c) => c.auth.updateUser({ password }));

export async function signOut() {
  await push(true);
  await (await client()).auth.signOut({ scope: 'local' });
  gone();
}

export async function setName(name) {
  try {
    const r = await call('set_name', { p_name: name });
    if (r.ok) cloud.user.name = r.name;
    tell();
    return r.ok ? { ok: true } : { ok: false, why: r.why === 'wait' ? 'nameWait' : 'badName' };
  } catch (e) {
    return { ok: false, why: codeOf(e) };
  }
}

export async function deleteMe() {
  try {
    await call('delete_me');
  } catch (e) {
    return { ok: false, why: codeOf(e) };
  }
  localStorage.removeItem(MARK);
  await (await client()).auth.signOut({ scope: 'local' }).catch(() => {});
  gone();
  return { ok: true };
}

// ------------------------------------------------------------ the save
/** compare the two copies, once, on arrival */
async function match() {
  const theirs = await call('load_save');
  const m = mark();
  const same = m.user === cloud.user.id;
  held = false;
  if (!theirs) {
    setMark(0);
    await push(true);
    return;
  }
  const changed = !same || G.save.rev !== m.local;
  if (same && theirs.rev === m.rev) {
    tell(changed ? 'waiting' : 'saved');
    if (changed) later();
    return;
  }
  const take = () => {
    held = false;
    if (!unpack(JSON.stringify(theirs.data))) return;
    setMark(theirs.rev);
    tell('saved');
    cloud.onTaken?.();
  };
  // nothing here worth keeping: a first visit, or an older copy that has not been played since
  if (!G.save.runs || (same && !changed)) {
    take();
    return;
  }
  held = true;
  tell('choose');
  cloud.onChoose?.(theirs, take, async () => {
    held = false;
    setMark(theirs.rev);
    await push(true, true);
  });
}

const due = () => sentAt + (G.mode === 'run' ? EVERY : SOON);

/** send the save when its time has come; coming home from a run brings that time forward */
const later = () => {
  if (timer || !cloud.user || held) return;
  timer = setTimeout(
    () => {
      timer = 0;
      if (Date.now() < due()) later();
      else push();
    },
    clamp(due() - Date.now(), 1000, 5000),
  );
};

/** a call that still arrives when the page is being closed: sent at once, and not dropped with the page */
const parting = async (fn, args) => {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    keepalive: true,
    headers: { apikey: KEY, authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(args),
  });
  if (!r.ok) throw new Fault('offline');
  return r.json();
};

/** send the save if it has changed since last time */
export async function push(now, force = false) {
  if (!cloud.user || held || busy) return;
  const m = mark();
  if (!force && m.user === cloud.user.id && m.rev && m.local === G.save.rev) {
    tell('saved');
    return;
  }
  if (!now && Date.now() - sentAt < 9000) {
    later();
    return;
  }
  busy = true;
  const rev = G.save.rev;
  sentAt = Date.now();
  try {
    const send = document.hidden && token ? parting : call;
    const r = await send('put_save', { p_base: m.rev || 0, p_data: JSON.parse(pack()), p_force: force });
    if (r.ok) {
      setMark(r.rev);
      if (G.save.rev !== rev) {
        const k = mark();
        localStorage.setItem(MARK, JSON.stringify({ ...k, local: rev }));
        busy = false;
        later();
      }
      tell(G.save.rev === rev ? 'saved' : 'waiting');
    } else if (r.why === 'newer') {
      busy = false;
      await match();
    } else {
      busy = false;
      tell('waiting');
      if (r.why === 'wait') later();
    }
  } catch {
    busy = false;
    if (cloud.user) tell('offline');
    later();
  }
  busy = false;
}

saving.onStore = () => {
  if (cloud.user && !held) {
    if (cloud.state === 'saved') tell('waiting');
    later();
  }
};

document.addEventListener('visibilitychange', () => {
  if (document.hidden) push();
});

// ------------------------------------------------------------ scores
/** the end of a run: only results that beat this player's own best are written, and the database checks again */
on('runEnded', (st) => {
  push();
  if (!cloud.user) return;
  const s = G.save;
  const coop = !!st.coop;
  const hero = G.player.hid;
  const l = [];
  // a Vigil and a voyage have no board of their own, and their time must not land on that of a descent
  if (st.won && !st.vigil && !st.voyage)
    l.push([st.climb ? `climb_${st.climb}_${st.diff}` : `run_${st.diff}`, Math.round(st.time * 10)]);
  if (st.climb === 'endless' && st.down > 0) l.push(['endless', st.down]);
  if (!coop) {
    if (s.kills) l.push(['kills', s.kills]);
    if (s.wins) l.push(['wins', s.wins]);
  }
  for (const [b, v] of l) {
    if (b.startsWith('climb_endless')) continue;
    call('put_score', { p_board: b, p_coop: coop, p_value: v, p_hero: hero }).catch(() => {});
  }
});

const boards = new Map();

/** a board is asked for at most twice a minute, however often its page is opened */
/** fresh: ask, however short ago it was read */
export async function board(key, coop, fresh = false) {
  const k = key + coop;
  const had = !fresh && boards.get(k);
  if (had && Date.now() - had.at < 30e3) return had.data;
  const data = await call('top_scores', { p_board: key, p_coop: coop });
  boards.set(k, { at: Date.now(), data });
  return data;
}
