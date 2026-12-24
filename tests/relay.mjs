// The real server and the real relay: two guests whose browsers may not use a direct line, as on many phone networks,
// meet in a room and play. Uses the project in .env and deletes both accounts again.  node tests/relay.mjs [url]
import { browser, check, finish } from './browsers.mjs';

// the browser itself then refuses every way but a relay
const ONLY_RELAY = `{
  const Real = window.RTCPeerConnection;
  window.lines = [];
  window.RTCPeerConnection = class extends Real {
    constructor(o) {
      super({ ...o, iceTransportPolicy: 'relay' });
      window.lines.push(this);
    }
  };
}`;
const PATH = `const all = [...(await window.lines.at(-1).getStats()).values()];
  const pair = all.find((s) => s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded');
  const mine = all.find((s) => s.id === pair?.localCandidateId);
  return { kind: mine?.candidateType, by: mine?.relayProtocol, ms: Math.round(pair?.currentRoundTripTime * 1000) };`;

let P = [];
try {
  P = await Promise.all([browser(0, ONLY_RELAY), browser(1, ONLY_RELAY)]);
  const [host, guest] = P;
  for (const p of P) {
    await p.click('[data-a=net]');
    await p.click('[data-a=guest]');
  }
  const inside = await Promise.all(P.map((p) => p.until("document.querySelector('[data-a=create]:not([disabled])')")));
  check('two guests are signed in', inside.every(Boolean));
  await host.click('[data-a=create]');
  check('a room opens', await host.until("net.on && G.mode==='hub' && !G.swap"));
  const code = await host.eval("u.online('room'); return document.querySelector('.code b').textContent");
  await host.eval('u.close(true)');
  await guest.eval(`document.querySelector('[name=code]').value='${code}'`);
  await guest.click('[data-form=join] [data-a=send]');
  const both = "net.friends.size===1 && G.mode==='hub' && !G.swap && [...net.friends.values()][0].seen";
  check('they meet without a direct line', (await Promise.all(P.map((p) => p.until(both, 25000)))).every(Boolean));
  const paths = await Promise.all(P.map((p) => p.eval(PATH)));
  check(
    'through the relay',
    paths.every((w) => w.kind === 'relay'),
    paths,
  );
  await host.eval("g.start('med')");
  const run = "G.mode==='run' && net.serial===1 && !G.swap && net.here===1";
  check('and go down together', (await Promise.all(P.map((p) => p.until(run)))).every(Boolean));
} catch (e) {
  check('no error', false, String(e?.stack || e));
}
for (const p of P) {
  const gone = await p
    .eval('const r = await g.account.deleteMe(); return r.ok && !g.account.cloud.user')
    .catch((e) => e.message);
  check('the guest account is deleted again', gone === true, String(gone));
}
await finish();
