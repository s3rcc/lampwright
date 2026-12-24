// How two browsers may reach each other. First they try a direct line, for which a STUN server only tells them their own
// address. Many phone networks allow none; then the game goes through a relay, for which the server hands out a pass
// (supabase/functions/relay). Without a relay everything else works as before.
import { client } from './cloud.js';

const DIRECT = { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] };
const PATIENCE = 4000; // ms a room waits for a pass
const SPARE = 6 * 3600e3; // ms a pass has to be good for when a room opens

let pass = null; // { servers, until }
let asking = null;

/**
 * Two ways to the relay are enough: the quickest, and the one that looks like any web page and gets through nearly
 * everywhere. Each further one makes every player send more addresses through the room's channel.
 */
export function pickRelay(servers) {
  const relay = (Array.isArray(servers) ? servers : []).find((s) => s?.username && s.credential);
  if (!relay) return [];
  const all = [relay.urls].flat().filter((a) => /^turns?:/.test(a));
  const quick = all.find((a) => a.startsWith('turn:') && !/transport=tcp/.test(a));
  const sure = all.find((a) => /^turns:.*:443\b/.test(a));
  const urls = [quick, sure].filter(Boolean);
  if (!urls.length) urls.push(...all.slice(0, 2));
  return urls.length ? [{ urls, username: relay.username, credential: relay.credential }] : [];
}

async function askPass() {
  const { data, error } = await (await client()).functions.invoke('relay');
  if (error) throw error;
  const servers = pickRelay(data?.iceServers);
  if (servers.length) pass = { servers, until: Date.now() + data.lasts * 1000 };
}

/** what a new connection needs to find its way. Never fails: a room without a relay is better than no room */
export async function routes() {
  if (!pass || pass.until - Date.now() < SPARE) {
    // an answer that comes too late still serves the next try
    asking ||= askPass()
      .catch(() => {})
      .finally(() => (asking = null));
    await Promise.race([asking, new Promise((r) => setTimeout(r, PATIENCE))]);
  }
  return [DIRECT, ...(pass && pass.until > Date.now() ? pass.servers : [])];
}
