// Hands a signed-in player a pass for the relay (Cloudflare Realtime TURN). Two players whose networks allow no direct
// line, as on many phones, send their game through it.
// The key stays here, in the secrets TURN_KEY_ID and TURN_KEY_API_TOKEN; a pass stops working by itself.
// It is plain JavaScript: paste it as it is into the editor under Edge Functions, as a function named "relay".

const LASTS = 12 * 3600; // seconds; longer than an evening, so nobody is cut off in a run

const answer = (q, status, body) =>
  new Response(body && JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      // any page may ask, for a caller is known by their token and not by a cookie
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': q.headers.get('Access-Control-Request-Headers') || '*',
    },
  });

/** the project's public key passes Supabase's own check too, so the player is looked up here */
async function isPlayer(q) {
  const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { Authorization: q.headers.get('Authorization') || '', apikey: q.headers.get('apikey') || '' },
  });
  return r.ok;
}

Deno.serve(async (q) => {
  if (q.method === 'OPTIONS') return answer(q, 204);
  if (q.method !== 'POST') return answer(q, 405, { error: 'post only' });
  const id = Deno.env.get('TURN_KEY_ID');
  const key = Deno.env.get('TURN_KEY_API_TOKEN');
  if (!id || !key) return answer(q, 503, { error: 'no relay is set up' });
  try {
    if (!(await isPlayer(q))) return answer(q, 401, { error: 'players only' });
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: LASTS }),
    });
    if (!r.ok) {
      console.error('Cloudflare said', r.status);
      return answer(q, 502, { error: 'the relay gave no pass' });
    }
    const { iceServers } = await r.json();
    return answer(q, 200, { iceServers, lasts: LASTS });
  } catch (e) {
    console.error(e);
    return answer(q, 502, { error: 'the relay gave no pass' });
  }
});
