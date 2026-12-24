// Up to four browsers joined directly to each other. A room code names a private channel that is used only to
// find one another; after that nothing passes through a server, except where a network allows no direct line: then the
// relay passes it on, sealed (relay.js).
// Each pair has two lanes: 'r' (every message, in order) and 'u' (newest wins, may be lost), and one voice line.
import { awake, client, cloud } from './cloud.js';
import { Fault } from './fault.js';
import { routes } from './relay.js';
import { tr } from '../lang/index.js';

export const MAX = 4;
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LOCAL = import.meta.env.DEV && /[?&]localnet\b/.test(location.search); // tabs of one browser, for tests
const RATE = 160; // messages a second one friend may send before the rest are dropped
const BIG = 65536;

const id = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
const makeCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => ABC[b % 32]).join('');
export const tidyCode = (s) =>
  String(s || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
export const isCode = (s) => /^[A-HJ-NP-Z2-9]{6}$/.test(s);
const cleanName = (s) =>
  String(s || '')
    .replace(/[^\p{L}\p{N}_ -]/gu, '')
    .slice(0, 16) || tr('online.friend');

export const link = {
  me: null,
  code: '',
  host: null, // id of whoever opened the room
  peers: new Map(),
  mic: null,
  onMsg: null, // (peer, message)
  onFast: null, // (peer, bytes)
  onJoin: null,
  onLeave: null,
  onEnd: null, // (reason)
  get on() {
    return !!this.code;
  },
  get isHost() {
    return this.on && this.host === this.me;
  },
};

let chan = null; // { send(o), close() }
let wanted = new Set(); // whom the host has let in
let banned = new Set();
let myName = '';
let joining = null;
let ways = []; // how new connections find their way

/**
 * Every room starts on a new line to the server. After a change of network the old one is dead and does not know it,
 * and the library would hand back the channel of a try that failed, which never answers again.
 */
async function clearLine(sb) {
  await sb.realtime.disconnect();
  await sb.removeAllChannels();
}

async function openChannel(code, hear) {
  if (LOCAL) {
    const b = new BroadcastChannel('room:' + code);
    b.onmessage = (e) => hear(e.data);
    return { send: (o) => b.postMessage(o), close: () => b.close() };
  }
  await awake();
  const found = routes();
  const sb = await client();
  await clearLine(sb);
  await sb.realtime.setAuth();
  const c = sb.channel('room:' + code, { config: { private: true, broadcast: { self: false, ack: false } } });
  c.on('broadcast', { event: 's' }, (m) => hear(m.payload));
  await new Promise((yes, no) => {
    const t = setTimeout(() => no(new Fault('serverSilent')), 9000);
    c.subscribe((s) => {
      if (s === 'SUBSCRIBED') {
        clearTimeout(t);
        yes();
      } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') {
        clearTimeout(t);
        no(new Fault('roomRefused'));
      }
    });
  });
  ways = await found;
  return {
    send: (o) => c.send({ type: 'broadcast', event: 's', payload: o }),
    close: () => sb.removeChannel(c),
  };
}

// ------------------------------------------------------------ finding each other
let heard = [];

function hear(m) {
  if (!m || typeof m !== 'object' || typeof m.from !== 'string' || m.from.length !== 16 || m.from === link.me) return;
  // somebody shouting in the doorway is not worth listening to
  const now = Date.now();
  heard = heard.filter((t) => now - t < 5000);
  if (heard.length > 150) return;
  heard.push(now);
  if (m.t === 'hi' && link.isHost) {
    if (banned.has(m.from)) return;
    const had = link.peers.get(m.from);
    if (!had && link.peers.size >= MAX - 1) {
      chan.send({ t: 'full', from: link.me, to: m.from });
      return;
    }
    wanted.add(m.from);
    if (!had) peer(m.from, cleanName(m.name));
    chan.send({
      t: 'ok',
      from: link.me,
      to: m.from,
      name: myName,
      all: [...link.peers.keys()].filter((k) => k !== m.from),
    });
  } else if (m.t === 'ok' && (!link.host || m.from === link.host)) {
    if (m.to === link.me) {
      if (!joining) return;
      link.host = m.from;
      wanted.add(m.from);
      const all = Array.isArray(m.all) ? m.all.slice(0, MAX - 2) : [];
      for (const k of all) if (typeof k === 'string' && k.length === 16) wanted.add(k);
      joining.yes();
      for (const k of [m.from, ...all])
        if (wanted.has(k)) call(peer(k, k === m.from ? cleanName(m.name) : tr('online.friend')));
    } else if (typeof m.to === 'string') {
      wanted.add(m.to); // the newcomer will call us
    }
  } else if (m.t === 'full' && m.to === link.me) {
    joining?.no(new Fault('roomFull'));
  } else if (m.to === link.me && wanted.has(m.from)) {
    if (m.t === 'sdp') sdp(m).catch(() => drop(m.from));
    else if (m.t === 'ice') ice1(m).catch(() => {});
  }
}

function peer(k, name) {
  if (link.peers.has(k)) return link.peers.get(k);
  const pc = new RTCPeerConnection({ iceServers: ways });
  const p = { id: k, name, pc, r: null, u: null, open: false, wait: [], n: 0, nt: 0, bad: 0, line: null, stream: null };
  link.peers.set(k, p);
  pc.onicecandidate = (e) => {
    if (e.candidate) chan?.send({ t: 'ice', from: link.me, to: k, c: e.candidate.toJSON() });
  };
  pc.ontrack = (e) => {
    p.stream = e.streams[0] || new MediaStream([e.track]);
  };
  pc.ondatachannel = (e) => lane(p, e.channel);
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed') drop(k);
    if (pc.connectionState === 'disconnected') {
      clearTimeout(p.away);
      p.away = setTimeout(() => pc.connectionState === 'disconnected' && drop(k), 8000);
    }
  };
  p.late = setTimeout(() => {
    if (!p.open) drop(k, 'far');
  }, 20000);
  return p;
}

function lane(p, c) {
  if (c.label !== 'r' && c.label !== 'u') {
    c.close();
    return;
  }
  p[c.label] = c;
  c.binaryType = 'arraybuffer';
  const ready = () => {
    if (p.open || p.r?.readyState !== 'open' || p.u?.readyState !== 'open') return;
    p.open = true;
    clearTimeout(p.late);
    send(p, { t: 'name', name: myName });
    link.onJoin?.(p);
  };
  c.onopen = ready;
  if (c.readyState === 'open') ready();
  c.onclose = () => drop(p.id);
  c.onmessage = (e) => {
    const now = performance.now();
    if (now - p.nt > 1000) {
      p.nt = now;
      p.n = 0;
    }
    const size = e.data.length ?? e.data.byteLength;
    if (++p.n > RATE || size > BIG) {
      if (++p.bad > 2000) drop(p.id);
      return;
    }
    try {
      if (c.label === 'u') {
        if (e.data instanceof ArrayBuffer) link.onFast?.(p, e.data);
        return;
      }
      const m = JSON.parse(e.data);
      if (!m || typeof m.t !== 'string') return;
      if (m.t === 'name') {
        p.name = cleanName(m.name);
        link.onJoin?.(p, true);
      } else {
        link.onMsg?.(p, m);
      }
    } catch (err) {
      if (import.meta.env.DEV) console.error(err);
      if (++p.bad > 200) drop(p.id); // garbage: not a friend, or not this version of the game
    }
  };
}

async function call(p) {
  const { pc } = p;
  lane(p, pc.createDataChannel('r'));
  lane(p, pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 }));
  p.line = pc.addTransceiver('audio', { direction: 'sendrecv' });
  voice(p);
  await pc.setLocalDescription();
  chan?.send({
    t: 'sdp',
    from: link.me,
    to: p.id,
    name: myName,
    d: { type: pc.localDescription.type, sdp: pc.localDescription.sdp },
  });
}

async function sdp(m) {
  if (!m.d || (m.d.type !== 'offer' && m.d.type !== 'answer') || typeof m.d.sdp !== 'string' || m.d.sdp.length > 20000)
    return;
  const p = peer(m.from, cleanName(m.name));
  await p.pc.setRemoteDescription(m.d);
  for (const c of p.wait.splice(0)) await p.pc.addIceCandidate(c).catch(() => {});
  if (m.d.type === 'offer') {
    p.line = p.pc.getTransceivers()[0];
    if (p.line) p.line.direction = 'sendrecv';
    voice(p);
    await p.pc.setLocalDescription();
    chan?.send({
      t: 'sdp',
      from: link.me,
      to: p.id,
      name: myName,
      d: { type: 'answer', sdp: p.pc.localDescription.sdp },
    });
  }
}

async function ice1(m) {
  const p = link.peers.get(m.from) || peer(m.from, tr('online.friend'));
  if (p.pc.remoteDescription) await p.pc.addIceCandidate(m.c);
  else if (p.wait.length < 40) p.wait.push(m.c);
}

function drop(k, reason) {
  const p = link.peers.get(k);
  if (!p) return;
  link.peers.delete(k);
  wanted.delete(k);
  clearTimeout(p.late);
  clearTimeout(p.away);
  p.pc.onconnectionstatechange = null;
  p.pc.close();
  link.onLeave?.(p, reason);
  if (link.on && k === link.host) leave(reason === 'far' ? 'far' : 'host');
}

// ------------------------------------------------------------ what the game uses
/** code: open this very room again */
export async function create(name, code = makeCode()) {
  leave();
  myName = cleanName(name);
  link.me = id();
  chan = await openChannel(code, hear);
  link.host = link.me;
  link.code = code;
  return code;
}

export async function join(code, name) {
  leave();
  myName = cleanName(name);
  link.me = id();
  link.host = null;
  let mine = null;
  const got = new Promise((yes, no) => {
    mine = joining = { yes, no };
  });
  got.catch(() => {});
  let knock = 0;
  let t = 0;
  const door = openChannel(code, hear);
  try {
    // whoever stops joining does not wait for the server
    chan = await Promise.race([door, got.then(() => door)]);
    const hi = () => chan?.send({ t: 'hi', from: link.me, name: myName });
    hi();
    knock = setInterval(hi, 2000);
    t = setTimeout(() => mine.no(new Fault('roomNone')), 7000);
    await got;
    link.code = code;
  } catch (e) {
    door.then((c) => c.close()).catch(() => {});
    if (joining === mine) {
      chan?.close();
      chan = null;
    }
    throw e;
  } finally {
    clearInterval(knock);
    clearTimeout(t);
    if (joining === mine) joining = null;
  }
}

export function leave(reason) {
  joining?.no(new Fault('left'));
  joining = null;
  if (!chan && !link.on) return;
  const was = link.on;
  link.code = '';
  link.host = null;
  chan?.close();
  chan = null;
  for (const k of [...link.peers.keys()]) drop(k);
  wanted = new Set();
  banned = new Set();
  hush();
  if (was) link.onEnd?.(reason);
}

export const kick = (k) => {
  if (!link.isHost) return;
  banned.add(k);
  const p = link.peers.get(k);
  if (p) send(p, { t: 'kick' });
  setTimeout(() => drop(k), 200);
};

export const send = (p, o) => {
  if (p.r?.readyState === 'open') p.r.send(JSON.stringify(o));
};

export const all = (o) => {
  const s = JSON.stringify(o);
  for (const p of link.peers.values()) if (p.r?.readyState === 'open') p.r.send(s);
};

/** a slow line skips a beat instead of falling behind */
export const fast = (b, to) => {
  for (const p of to ? [to] : link.peers.values()) {
    if (p.open && p.u.readyState === 'open' && p.u.bufferedAmount < 48000) p.u.send(b);
  }
};

// ------------------------------------------------------------ voice
const voice = (p) => p.line?.sender.replaceTrack(link.mic?.getAudioTracks()[0] || null).catch(() => {});

export async function speak(on) {
  if (on && !link.mic) {
    link.mic = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
  }
  if (!on) hush();
  for (const p of link.peers.values()) voice(p);
}

function hush() {
  for (const t of link.mic?.getTracks() || []) t.stop();
  link.mic = null;
}

export const named = () => cloud.user?.name || tr('online.guestName');
export { LOCAL };
