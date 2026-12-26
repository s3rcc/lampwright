// Co-op in several tabs of one browser, joined over ?localnet (no server needed; works on the dev server only).
// PART=meet,emote,scenes,fight,seize,roads,alone,gate,quiet,saint,late,boss,win,home,climb,vigil,voyage,star,fall,back,part  PLAYERS=3  node tests/together.mjs [url]
import { enterHall } from './bossrooms.mjs';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const url = process.argv[2] || 'http://localhost:5199/?debug&localnet';
const PARTS = (process.env.PART || 'fight,fall').split(',');
const N = +(process.env.PLAYERS || 3);
const LAG = +(process.env.LAG || 0); // milliseconds every message is on its way, as over a real line
const out = 'artifacts/shots';
mkdirSync(out, { recursive: true });
const exe = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find(existsSync);
const dir = mkdtempSync(join(tmpdir(), 'lamp-'));
const port = 9400 + (process.pid % 4999);
const proc = spawn(
  exe,
  [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${dir}`,
    '--headless=new',
    '--no-first-run',
    '--disable-extensions',
    '--disable-sync',
    '--mute-audio',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--use-fake-ui-for-media-stream',
    '--use-fake-device-for-media-stream',
    '--autoplay-policy=no-user-gesture-required',
    '--window-size=1280,720',
    'about:blank',
  ],
  { stdio: 'ignore' },
);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const base = `http://127.0.0.1:${port}`;
const problems = [];
const checks = [];
let bad = 0;

const check = (what, ok, more = '') => {
  if (!ok) bad++;
  checks.push(`${ok ? 'ok  ' : 'BAD '} ${what} ${typeof more === 'string' ? more : JSON.stringify(more)}`);
  console.log(checks.at(-1));
};

/** what one friend sends reaches the others so much later, still in order */
const onItsWay = (ms) => `{ const send = RTCDataChannel.prototype.send;
  RTCDataChannel.prototype.send = function (m) { setTimeout(() => this.readyState === 'open' && send.call(this, m), ${ms}); }; }`;

async function tab(n) {
  let t;
  for (let i = 0; i < 60 && !t; i++) {
    t = await fetch(`${base}/json/new?about:blank`, { method: 'PUT' })
      .then((r) => r.json())
      .catch(() => wait(150));
  }
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pend = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) {
      pend.get(d.id)?.(d);
      pend.delete(d.id);
    } else if (d.method === 'Runtime.exceptionThrown') {
      problems.push(`${n} ` + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
    } else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') {
      problems.push(
        `${n} ` +
          d.params.args
            .map((a) => a.value || a.description)
            .join(' ')
            .slice(0, 500),
      );
    }
  };
  const send = (method, params = {}) =>
    new Promise((r) => {
      pend.set(++id, r);
      ws.send(JSON.stringify({ id, method, params }));
    });
  const p = {
    n,
    send,
    async eval(e) {
      const r = await send('Runtime.evaluate', {
        expression: `(async()=>{const g=window.__THREE_GAME_TEST_HOOKS__,G=g?.G,net=g?.net,u=g?.ui;${e}})()`,
        awaitPromise: true,
        returnByValue: true,
      });
      if (r.result?.exceptionDetails) {
        throw new Error(
          `${n}: ` + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text),
        );
      }
      return r.result?.result?.value;
    },
    async until(e, ms = 12000) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        if (await p.eval(`return !!(${e})`).catch(() => 0)) return true;
        await wait(120);
      }
      return false;
    },
    async shot(name) {
      const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      writeFileSync(`${out}/${name}.jpg`, Buffer.from(r.result.data, 'base64'));
    },
    click: (s) =>
      p.eval(
        `u.guard=0; const b=document.querySelector(${JSON.stringify(s)}); if(!b) throw Error('no ${s.replace(/'/g, '')}'); b.click()`,
      ),
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  if (LAG) await send('Page.addScriptToEvaluateOnNewDocument', { source: onItsWay(LAG) });
  await send('Page.navigate', { url });
  if (!(await p.until('window.__THREE_GAME_DIAGNOSTICS__?.state.frame > 5', 60000)))
    throw new Error('no start ' + problems);
  // only the part about them sits through the scenes, and it has them without asking, as a new player does
  if (!PARTS.includes('scenes')) await p.eval('G.settings.scenes = false');
  return p;
}

// a blow has to land while the game is being worked out, as real ones do
const blow = (n) =>
  `g.later(0, () => { for (const e of G.enemies.filter((e) => !e.dead && !e.ghost && e.net)) g.hit(e, ${n}, { src: 'attack' }); });`;
// in the house with the light on; one figure that stands nowhere would turn the whole picture black
const atHome = `G.mode==='hub' && !net.live && !G.swap && g.R.fade<0.05 && G.enemies.length
  && G.enemies.every((e) => !e.net && [e.x, e.z, e.rig.x, e.rig.z].every(Number.isFinite))`;
const HEROES = ['morrow', 'ligeia', 'odo', 'ilse'];
const state = `({ mode: G.mode, s: net.serial, here: net.here, live: net.live, st: G.run?.state, type: G.run?.type,
  foes: G.enemies.filter(e=>!e.dead).map(e=>e.uid+e.id).sort(), hp: G.enemies.filter(e=>!e.dead).reduce((a,e)=>a+e.hp,0),
  obs: G.arena.obs.length + ':' + G.arena.obs.slice(0,6).map(o=>o.x.toFixed(1)).join(), doors: G.run?.doors?.length,
  fr: [...net.friends.values()].map(f=>[f.peer.name,f.hid,f.place,f.seen,+f.x.toFixed(1),+f.z.toFixed(1),f.dead]),
  me: [+G.player.x.toFixed(1), +G.player.z.toFixed(1), G.player.hp, G.player.dead], fps: window.__THREE_GAME_DIAGNOSTICS__.state.fps })`;

setTimeout(
  () => {
    console.log('test ran out of time');
    spawn('taskkill', ['/PID', String(proc.pid), '/T', '/F']).on('close', () => process.exit(2));
  },
  PARTS.includes('scenes') ? 150e3 : 115e3,
).unref(); // the scenes run at their own pace

try {
  const P = await Promise.all(Array.from({ length: N }, (_, i) => tab(i)));
  const [host, ...guests] = P;
  const late = PARTS.includes('late') ? guests.pop() : null;
  if (late) P.pop();
  const states = () => Promise.all(P.map((p) => p.eval('return ' + state)));
  const every = async (what, e, ms) => check(what, (await Promise.all(P.map((p) => p.until(e, ms)))).every(Boolean));

  await Promise.all(
    P.map((p, i) =>
      p.eval(
        `u.guard=0; G.save.hero='${HEROES[i]}'; if(!G.save.awake.includes('${HEROES[i]}')) G.save.awake.push('${HEROES[i]}');`,
      ),
    ),
  );
  await host.click('[data-a=net]');
  await wait(300);
  if (PARTS.includes('meet')) await host.shot('t-panel');
  await host.click('[data-a=create]');
  check('host in the house', await host.until("net.on && G.mode==='hub' && !G.swap"));
  const code = await host.eval("u.online('room'); const c=document.querySelector('.code b').textContent; return c");
  check('code', /^[A-HJ-NP-Z2-9]{6}$/.test(code), code);
  await wait(200);
  await host.eval('u.close(true)');
  const enter = async (p) => {
    await p.click('[data-a=net]');
    await p.eval(`document.querySelector('[name=code]').value='${code.toLowerCase()}'`);
    await p.click('[data-form=join] [data-a=send]');
  };
  for (const p of guests) await enter(p);
  await every(
    'everybody sees everybody',
    `net.friends.size===${P.length - 1} && G.mode==='hub' && !G.swap && [...net.friends.values()].every(f=>f.seen)`,
  );
  await wait(500);
  console.log(JSON.stringify(await states()));

  if (PARTS.includes('meet')) {
    await host.eval('G.player.x+=2; G.player.z+=1;');
    await guests[0].eval('G.player.x-=2;');
    await wait(300);
    await host.eval(
      "dispatchEvent(new KeyboardEvent('keydown',{code:'Enter',bubbles:true})); const i=document.querySelector('.chat input'); i.value='Hello <b>there</b> & welcome'; i.form.requestSubmit();",
    );
    await wait(500);
    const c = await guests[0].eval(
      "return [document.querySelector('.chat .log').textContent, document.querySelector('.chat .log').querySelectorAll('p b').length, document.querySelector('.tag2 span:not([hidden])')?.textContent]",
    );
    check('chat arrives as plain text', c[0].includes('Hello <b>there</b> & welcome') && c[2]?.includes('<b>'), c);
    await host.eval("u.online('room')");
    await wait(300);
    await host.shot('t-room');
    await host.eval("u.close(true); document.querySelector('[data-n=mic]').click()");
    await wait(1500);
    check('voice is heard', await guests[0].until("document.querySelector('.tag2.loud')", 5000));
    await host.shot('t-hub');
    await guests[0].shot('t-hub-guest');
    // a fifth wheel, a stranger's junk
    await host.eval(
      "net.friends.forEach(f=>{ f.peer.r.send('{bad'); f.peer.r.send(JSON.stringify({t:'over'})); f.peer.u.send(new Uint8Array([8,255,255]).buffer); })",
    );
    await wait(300);
  }

  // what the host picks on the wheel, seen by everybody else
  const signs = async (where) => {
    const pick = (i) =>
      host.eval(`G.settings.wheel=[]; u.guard=0; u.openWheel(); const e=document.querySelectorAll('#wheel .sign')[${i}], r=e.getBoundingClientRect();
        const o={clientX:r.x+r.width/2, clientY:r.y+r.height/2, bubbles:true};
        for (const k of ['pointerdown','pointerup']) document.querySelector('#wheel').dispatchEvent(new PointerEvent(k,o)); return [G.player.emote?.id, G.player.emoji?.id]`);
    const friend = `[...net.friends.values()].find(f=>f.hid==='${HEROES[0]}')`;
    const all = async (e) => (await Promise.all(guests.map((p) => p.until(e, 2300)))).every(Boolean);
    await wait(700);
    check(`${where}: the host shows an emoji`, (await pick(1))[1] === 'grin');
    check(`${where}: friends see it on the name tag`, await all("document.querySelector('.tag2 .emo .ic')"));
    if (where === 'house') await guests[0].shot('t-emoji');
    check(`${where}: the host waves`, (await pick(0))[0] === 'wave');
    check(
      `${where}: friends see the arm go up and the weapon put away`,
      await all(
        `(()=>{ const f=${friend}, b=f?.rig?.bones, x=f?.rig?.ix; return b && b[x.armR].r[2] < -1.8 && b[x.wR].s < 0.2 })()`,
      ),
    );
    if (where === 'house') await guests[0].shot('t-emote');
    await host.eval("G.player.stop?.(); dispatchEvent(new KeyboardEvent('keydown',{code:'KeyD',bubbles:true}))");
    await wait(250);
    await host.eval("dispatchEvent(new KeyboardEvent('keyup',{code:'KeyD',bubbles:true}))");
    check(`${where}: walking ends it for friends too`, await all(`${friend}?.rig?.bones[${friend}.rig.ix.wR].s > 0.9`));
    check(`${where}: the emoji goes away`, await guests[0].until("!document.querySelector('.tag2 .emo')", 4000));
    // a stranger's junk
    const before = problems.length;
    await host.eval(
      "for (const e of ['__proto__','wave',7,null,{a:1}]) net.friends.forEach(f=>f.peer.r.send(JSON.stringify({t:'emoji',e})))",
    );
    await wait(400);
    check(
      `${where}: junk shows nothing`,
      problems.length === before && !(await guests[0].eval("return !!document.querySelector('.tag2 .emo')")),
    );
  };
  if (PARTS.includes('emote')) await signs('house');

  const watch = `const seen=new Set(); const look=()=>{ requestAnimationFrame(look);
    const l=[...G.enemies.map(e=>[e.id,e,e.rig]), ...[...net.friends.values()].map(f=>['friend',f,f.rig]), ['me',G.player,G.player.rig]];
    for (const [n,e,r] of l) if (r && !seen.has(r)) { const a=r.u.uBones.value; let i=0; while(i<r.bones.length*16 && a[i]===a[i]) i++; if (i<r.bones.length*16) { seen.add(r);
      console.error('NaN bones', n, i, JSON.stringify({x:r.x,y:r.y,z:r.z,yaw:r.yaw,p:r.pitch,ro:r.roll,b:r.base,s:r.scale,rate:r.rate,sq:r.sqT,ty:e.ty,tvy:e.tvy,smooth:!!r.smooth, bones:r.bones.map((b,j)=>[j,b.name,...b.r,...b.pc,b.s,b.sp?.p?.x]).filter(q=>q.slice(2,9).some(v=>v!==v)).slice(0,3)})); } } }; look();`;
  await Promise.all(P.map((p) => p.eval(watch)));

  /** all of them see one scene, with everybody in it */
  const theSame = async (what, picture, ms) => {
    await every(`everybody sees a ${what}`, 'G.cine?.whole && !G.swap', 20000);
    await wait(ms);
    const seen = await Promise.all(P.map((p) => p.eval('return [G.cine?.id, G.cine?.cast.length]')));
    check(`it is the same ${what}`, new Set(seen.map(String)).size === 1 && seen[0][1] === P.length, seen);
    await Promise.all([host.shot(picture), guests[0].shot(picture + '-guest')]);
  };

  if (PARTS.some((k) => !['meet', 'climb', 'vigil', 'voyage', 'star'].includes(k))) {
    await host.eval("g.start('med')");
    if (PARTS.includes('scenes')) await theSame('way in', 't-scene-in', 1500);
    await every('all in the first room', "G.mode==='run' && net.serial===1 && !G.swap && net.here===1", 15000);
    if (PARTS.includes('scenes')) {
      await every('the fight begins after it', "G.run.state==='fight' && !G.cine && G.player.rig.visible", 15000);
      await Promise.all(P.map((p) => p.eval('G.save.wins ||= 1'))); // the First Morning is long, and tests/scenes.mjs has it
      await host.eval("g.room(2,12,'boss')");
      await every('the last boss', 'G.bosses?.length && G.enemies.some(e=>e.boss)', 25000);
      for (let i = 0; i < 60; i++) {
        await guests[0].eval('G.player.hp=G.player.maxHp;' + blow(4000));
        await wait(250);
        if ((await host.eval('return G.run.state')) !== 'fight') break;
      }
      await theSame('ending', 't-scene-won', 2600);
      // one has seen enough: the others go on watching
      await host.eval('g.input.pressed.attack = 1');
      check('whoever skips has the summary', await host.until("document.querySelector('.end.won')", 3000));
      check('the others are still watching', await guests[0].eval('return !!G.cine?.whole && !G.cine.held'));
      await every('and have it in the end', "document.querySelector('.end.won')", 15000);
      for (const p of P) await p.click('.modal [data-a=ok]');
      await every('everybody is shown their own way home', "G.mode==='hub' && G.cine?.cast.length===1", 9000);
      await every('and is home', "G.mode==='hub' && !G.cine && !G.swap && G.player.rig.visible", 30000);
    }
    if (PARTS.includes('emote')) {
      await Promise.all(P.map((p) => p.eval('u.close(true)')));
      await signs('run');
    }
    if (PARTS.includes('fight')) {
      const heal =
        'if(!window.__h) window.__h=setInterval(()=>{ if(!window.__mortal && !G.player.dead) G.player.hp=G.player.maxHp },100);';
      await Promise.all(P.map((p) => p.eval(heal)));
      await host.eval("g.room(0,2,'combat')");
      await every('second room', 'net.serial===2 && !G.swap && net.here===2', 15000);
      await Promise.all(P.map((p) => p.eval('u.close(true)')));
      await every('fight starts', "G.run.state==='fight'", 15000);
      await every('foes on every screen', 'G.enemies.filter(e=>!e.dead).length>0', 15000);
      await wait(1500);
      const s = await states();
      console.log(JSON.stringify(s));
      check(
        'same floor',
        s.every((q) => q.obs === s[0].obs),
      );
      check(
        'same foes',
        s.every((q) => q.foes.join() === s[0].foes.join()),
        s.map((q) => q.foes),
      );
      const keen = await host.eval(
        "const e=g.spawnFoe('husk', G.player.x+4, G.player.z, {quick:true}); return [G.run.diff, net.heads, e.sharp]",
      );
      check('foes know their tricks together, also on Medium', keen[0] === 'med' && keen[2] === true, keen);
      // a boss or guardian is held by nobody, whatever a guest's machine says; an ordinary foe still is
      const pair = await host.eval(
        "const p=G.player; return ['rootmother','brute'].map((id,i)=>{ const e=g.spawnFoe(id,p.x+3+i*2,p.z+3,{quick:true}); e.def=Object.assign(Object.create(e.def),{ai:null}); e.armor=0; return e.uid })",
      );
      // one that is still coming up cannot be hurt, and on a slow machine that takes a while
      await host.until(`${JSON.stringify(pair)}.every(u=>G.enemies.find(q=>q.uid===u)?.ghost===false)`, 15000);
      await wait(1200);
      await guests[0].eval(
        `const {tellHost}=await import('/src/net/coop/messages.js'); tellHost('hit',{l:${JSON.stringify(pair)}.map(u=>[u,0,0,0,0,0,4,0,0,0,0,0,0])})`,
      );
      await wait(400);
      const held = await host.eval(
        `return ${JSON.stringify(pair)}.map(u=>{ const e=G.enemies.find(q=>q.uid===u); return [e.unbowed, e.stun>0] })`,
      );
      check('a friend can stun a foe but no guardian', held.join() === 'true,false,false,true', held);
      const firm = await guests[0].until(`G.enemies.find(q=>q.uid===${pair[1]})?.firm`, 4000);
      check('a guest sees which foes keep their feet', !!firm);
      await host.eval(`for (const e of G.enemies) if (${JSON.stringify(pair)}.includes(e.uid)) e.hp = e.maxHp = 1`);
      // the dead of one are seen by all, and are as many
      await host.eval(
        "const p=G.player; const {raiseThrall}=await import('/src/game/thralls/thralls.js'); for (let i=0;i<3;i++) raiseThrall(p,'walker',{x:p.x+i-1,z:p.z+1})",
      );
      const up = await host.eval('return G.thralls.length');
      // building the first of them takes a machine about a second
      await Promise.all(
        guests.map((p) =>
          p.eval(`const {shownThralls}=await import('/src/net/coop/thralls.js');
        for (let i=0;i<40 && shownThralls()!==${up};i++) await new Promise((r)=>setTimeout(r,100))`),
        ),
      );
      const shown = await Promise.all(
        guests.map((p) => p.eval("return (await import('/src/net/coop/thralls.js')).shownThralls()")),
      );
      check('thralls of a friend are shown', up > 0 && shown.every((n) => n === up), [up, shown]);
      // stand by a foe and swing
      await Promise.all(
        P.map((p) =>
          p.eval(`window.__f=setInterval(()=>{ const e=G.enemies.find(e=>!e.dead&&!e.ghost); const me=G.player; if(!e||me.dead) return;
            const d=Math.hypot(e.x-me.x,e.z-me.z); if(d>2.2){ me.x+=(e.x-me.x)/d*.35; me.z+=(e.z-me.z)/d*.35; }
            g.input.touch=true; g.input.aimAt?.(e.x,e.z); me.aim=Math.atan2(e.x-me.x,e.z-me.z); g.input.press?.('attack'); },33)`),
        ),
      );
      await wait(1200);
      await Promise.all(P.map((p, i) => p.shot('t-fight' + i)));
      await host.eval('window.__was = G.enemies.filter(e=>!e.dead&&!e.ghost).map(e=>[e,e.hp])');
      await guests[0].eval(blow(12));
      await wait(600);
      check('a guest hurts foes', await host.eval('return window.__was.some(([e,h])=>e.dead||e.hp<=h-10)'));
      await Promise.all(P.map((p) => p.eval('clearInterval(window.__f)')));
      // the host wounds them all, a guest fells them: that is an assist
      await host.eval(
        "g.later(0, () => { for (const e of G.enemies.filter((e) => !e.dead && !e.ghost)) g.hit(e, 1, 'attack'); })",
      );
      await wait(200);
      for (let i = 0; i < 60; i++) {
        await guests[0].eval(blow(60));
        await wait(250);
        if ((await host.eval('return G.run.state')) === 'clear') break;
      }
      await every('room is cleared for all', "G.run.state==='clear'", 5000);
      await every('gifts and doors', 'G.run.doors?.length>0', 6000);
      console.log(JSON.stringify(await states()));
      console.log(
        JSON.stringify(
          await Promise.all(P.map((p) => p.eval('return [G.runStats.kills, G.gold, G.interactables.map(i=>i.label)]'))),
        ),
      );
      await wait(300);
      const KEYS = "['dealt','kills','downs','assists']";
      const own = await Promise.all(
        P.map((p) =>
          p.eval(
            `const { TALLY } = await import('/src/game/tally.js'); return [${KEYS}.map((k) => TALLY[k]()), document.querySelectorAll('.mate').length]`,
          ),
        ),
      );
      const told = await Promise.all(
        P.map((p) => p.eval(`return [...net.friends.values()].map((f) => ${KEYS}.map((k) => f[k]).join()).sort()`)),
      );
      check(
        'a card for everybody, this player too',
        own.every((q) => q[1] === P.length),
      );
      check(
        'everybody is told the numbers of the others',
        told.every(
          (l, i) =>
            l.join('|') ===
            own
              .flatMap((q, k) => (k === i ? [] : [q[0].join()]))
              .sort()
              .join('|'),
        ),
        [own, told],
      );
      check('a guest has kills, and whoever wounded them assists', own[1][0][1] > 0 && own[0][0][3] > 0, own);
      // everybody takes the gift and picks a door
      await wait(2500);
      await Promise.all(P.map((p) => p.shot('t-clear' + p.n)));
      for (const p of P) {
        const ok = await p.eval(`
          const go = async (f) => { const i=G.interactables.find(f); if(!i) return 0; i.act(); return i.label||1; };
          const l=[];
          for (let k=0;k<16;k++) {
            if (u.busy) { u.guard=0; (document.querySelector('.modal:last-child [data-a=pick], .modal:last-child .card button, .modal:last-child button'))?.click(); await new Promise(r=>setTimeout(r,500)); l.push('ui'); continue; }
            const d=G.run.doors.findIndex(q=>q.open);
            if (d>=0) { net.vote(d); l.push('vote'+d); break; }
            l.push(await go(i=>!i.done)); await new Promise(r=>setTimeout(r,700));
          }
          return l;`);
        console.log(p.n, JSON.stringify(ok));
      }
      await every('the vote moves everybody on', 'net.serial===3 && !G.swap && net.here===3', 15000);
      console.log(JSON.stringify(await states()));
    }
    if (PARTS.includes('seize')) {
      const n = (await host.eval('return net.serial')) + 1;
      await host.eval("g.room(0,2,'combat')");
      await every('a room for snatchers', `net.serial===${n} && !G.swap && net.here===${n}`, 15000);
      await every('and its fight', "G.run.state==='fight'", 15000);
      // only the one that seizes is left, and it lets nobody go by accident
      await host.eval(`G.run.plan.length = G.run.wave; G.run.pend++;
        window.__only=setInterval(()=>{ for (const e of G.enemies) if (!e.def.grip && e.def.grip!==0 && !e.dead) { e.dead=true; e.deadT=9; net.fell(e); } },50)`);
      await Promise.all(
        P.map((p) =>
          p.eval(
            'window.__h=setInterval(()=>{ if(!window.__mortal && !G.player.dead) G.player.hp=G.player.maxHp },100)',
          ),
        ),
      );
      const spots = await Promise.all(P.map((p) => p.eval('return [G.player.x, G.player.z]')));
      const [x, z] = spots[1];
      const hold = 'const e=G.enemies.find(e=>e.captive && !e.dead)';
      const strike = `g.later(0, () => { ${hold}; if (e) g.hit(e, 3, 'attack'); });`;
      for (const [i, id] of ['bindweed', 'gaoler', 'swallower'].entries()) {
        const [prey, helper] = i % 2 ? [host, guests[0]] : [guests[0], host]; // both sides are seized once at least
        const [px, pz] = i % 2 ? spots[0] : spots[1];
        // the others stand a little way off and cannot be taken, so it is clear who will be
        await Promise.all(P.map((p) => p.eval(`G.player.x=${px}+${p === prey ? 0 : 6}; G.player.z=${pz}`)));
        await wait(300);
        const who = await prey.eval("return (await import('/src/net/link.js')).link.me");
        await host.eval(`const { link } = await import('/src/net/link.js');
          for (const h of net.heroes) h.sparedUntil = (h.id ?? link.me)==='${who}' ? 0 : 1e9;
          const e=g.spawnFoe('${id}', ${px + 3}, ${pz}, {hpm:9, quick:true});
          e.tgt=net.heroes.find(h=>!h.sparedUntil); e.tgtT=1e9;`);
        check(
          `${id} seizes a hero`,
          await prey.until('G.player.captor', 14000),
          await host.eval(
            'return G.enemies.map(e=>[e.id,e.pn,e.tgt?.remote,e.captive?.name,+e.x.toFixed(1),+e.z.toFixed(1),e.dead])',
          ),
        );
        await every(`everybody sees who is held by ${id}`, 'G.enemies.some(e=>e.captive)', 2000);
        check('they are told what to do', await helper.until("!document.querySelector('.plea').hidden", 1500));
        await wait(500);
        await Promise.all([prey.shot('t-held-' + id), helper.shot('t-help-' + id)]);
        await prey.eval(strike);
        await wait(400);
        check('the one who is held cannot free themself', await prey.eval('return !!G.player.captor'));
        const before = await prey.eval(
          "g.input.press?.('dash'); const p=G.player; return [p.captor.uid, p.act===null]",
        );
        check('nor act', before[1], before);
        await helper.eval(strike);
        check('one blow of a friend frees them', await prey.until('!G.player.captor', 1500));
        await every('for all', '!G.enemies.some(e=>e.captive)', 1500);
        await host.eval("for (const e of G.enemies) if (!e.dead) g.hit(e, 1e6, 'attack')");
        await every('gone', 'G.enemies.every(e=>e.dead || !e.def.name)', 3000);
      }
      // nobody frees them: it lets go by itself
      await host.eval(
        `for (const f of net.friends.values()) f.sparedUntil=0; G.player.sparedUntil=0; g.spawnFoe('gaoler', ${x + 3}, ${z}, {hpm:9, quick:true})`,
      );
      check('seized once more', await host.until('G.enemies.some(e=>e.captive)', 14000));
      // counted in the game's own time, which runs slower on a busy computer
      const from = await host.eval('return G.time');
      await host.until('!G.enemies.some(e=>e.captive)', 25000);
      const took = await host.eval(`return G.enemies.some(e=>e.captive) ? 99 : G.time - ${from}`);
      check('it lets go by itself', took > 5 && took < 8.5, took);
      await every('and everybody can move', '!G.player.captor && !(G.player.locked>0.2)', 1500);
      await host.eval(
        "clearInterval(window.__only); G.run.pend--; for (const e of G.enemies) if (!e.dead) g.hit(e, 1e6, 'attack')",
      );
    }
    if (PARTS.includes('roads')) {
      await Promise.all(
        P.map((p) =>
          p.eval('window.__h=setInterval(()=>{ if(!G.player.dead) G.player.hp=G.player.maxHp; u.guard=0 },100)'),
        ),
      );
      // the gates of the place before it lead there, and tell so
      const before = (await host.eval('return net.serial')) + 1;
      await host.eval("g.room(0,4,'guardian',{kind:'gold'},{theme:'hollow'})");
      await every(
        'the place before',
        `net.serial===${before} && !G.swap && net.here===${before} && G.run.doors`,
        15000,
      );
      const types = await Promise.all(P.map((p) => p.eval('return G.run.doors.map(q=>q.t.type+(q.t.sub?1:0))')));
      check('its gates lead to two roads', types.flat().length && types.flat().every((t) => t === 'roads1'), types);
      const n = before + 1;
      await host.eval(
        "const t=G.run.doors[0].t; const {enterRoom}=await import('/src/game/run/descent.js'); const {transition}=await import('/src/game/scene.js'); transition(()=>enterRoom(t))",
      );
      await every('two roads', `net.serial===${n} && !G.swap && net.here===${n} && !!G.run.roads`, 15000);
      const place = await Promise.all(P.map((p) => p.eval('return JSON.stringify([G.arena.roads, G.arena.court])')));
      check(
        'the same for all',
        place.every((q) => q === place[0]),
      );
      await every('its fight', "G.run.state==='fight'", 15000);
      await wait(1500);
      check('nobody comes until a road is walked', (await host.eval('return G.enemies.length')) === 0);
      await guests[0].shot('t-roads-start');
      const lamps = await host.eval('return G.arena.roads.map(r=>r.lamp)');
      const stand = (p, { x, z }, dx = 0, dz = 0) => p.eval(`G.player.x=${x + dx}; G.player.z=${z + dz}`);
      const use = (p, i) => p.eval(`G.arena.roads[${i}].use.act()`);
      // the gates hold: a hero who dashes against one again and again stays outside
      const inside = 'const c=G.arena.court, p=G.player; return p.x<c.x1 && p.z<c.z1';
      const push = await host.eval(`const g0=G.arena.roads[0].gate, p=G.player; const w=g0.hx<g0.hz;
        p.x=g0.x+(w?2:0); p.z=g0.z+(w?0:2); const t=G.time;
        window.__push=setInterval(()=>{ g.input.touch=true; g.input.aimAt?.(g0.x-(w?9:0), g0.z-(w?0:9)); p.aim=p.face=Math.atan2(w?-1:0,w?0:-1); g.input.press?.('dash') },60);
        return [p.x,p.z,w]`);
      await wait(2500);
      const after = await host.eval(`clearInterval(window.__push); return [G.player.x, G.player.z]`);
      check('a shut gate holds', !(await host.eval(inside)), [push, after]);
      // one hero on each road
      await Promise.all(P.map((p, i) => stand(p, lamps[i % 2], 1.6 * (i ? 1 : -1), i > 1 ? 2 : 0)));
      await host.until('G.enemies.some(e=>e.road===0) && G.enemies.some(e=>e.road===1)', 6000);
      const by = await host.eval('return [0,1].map(i=>G.enemies.filter(e=>!e.dead && e.road===i).length)');
      check('foes on both roads', by[0] > 0 && by[1] > 0, by);
      await wait(900);
      await Promise.all([host.shot('t-roads-high'), guests[0].shot('t-roads-low')]);
      await use(guests[0], 1);
      await wait(300);
      check('no lamp is lit while foes are there', !(await host.eval('return G.run.roads.some(r=>r.lit)')));
      const beat = async (i, until, ms = 12000) => {
        const t0 = Date.now();
        while (Date.now() - t0 < ms && !(await host.eval(`return !!(${until})`))) {
          await host.eval(
            `g.later(0,()=>{ for (const e of G.enemies) if(!e.dead && ${i === null ? 'true' : `e.road===${i}`}) g.hit(e,1e6,'attack') })`,
          );
          await wait(200);
        }
      };
      await beat(1, 'G.run.roads[1].clear');
      await every('one road is clear for all', 'G.run.roads[1].clear && !G.run.roads[0].clear', 2500);
      await use(guests[0], 1);
      await every('a guest lights its lamp for all', 'G.run.roads[1].lit && !G.run.roads[0].lit', 2500);
      check('one lamp opens nothing', await host.eval('return G.arena.roads.every(r=>r.shut)'));
      await wait(500);
      await guests[0].shot('t-roads-lit');
      await beat(0, 'G.run.roads[0].clear');
      await every('the other road too', 'G.run.roads[0].clear', 2500);
      await use(host, 0);
      await every('both lamps open the way', 'G.run.roads.every(r=>r.lit) && G.arena.roads.every(r=>!r.shut)', 2500);
      await wait(300);
      await host.shot('t-roads-open');
      check('the court waits for somebody', !(await host.eval('return G.run.court || G.enemies.some(e=>!e.dead)')));
      const c = await host.eval('const c=G.arena.court; return {x:c.x1-3, z:c.z1-3}');
      await Promise.all(P.map((p, i) => stand(p, c, -i, i)));
      await every('the last fight is shared', 'G.enemies.filter(e=>!e.dead).length>2', 6000);
      await wait(1200);
      await guests[0].shot('t-roads-court');
      check('it is not won too soon', (await host.eval('return G.run.state')) === 'fight');
      await beat(null, "G.run.state==='clear'");
      await every('won for all', "G.run.state==='clear'", 3000);
    }
    if (PARTS.includes('alone')) {
      // a friend goes home: whoever is left can do both roads, one after the other
      const n = (await host.eval('return net.serial')) + 1;
      await host.eval(
        "window.__h=setInterval(()=>{ G.player.hp=G.player.maxHp; u.guard=0 },100); g.room(1,5,'roads',{kind:'gold'},{theme:'foundry'})",
      );
      await every('two roads', `net.serial===${n} && !G.swap && !!G.run.roads && G.run.state==='fight'`, 15000);
      await guests[0].send('Page.navigate', { url: 'about:blank' });
      await host.send('Page.bringToFront'); // alone, the game no longer runs in a tab nobody looks at
      check('the friend is gone', await host.until('(net.heroes?.length ?? 1)===1', 20000));
      const kill = "g.later(0,()=>{ for (const e of G.enemies) if(!e.dead) g.hit(e,1e6,'attack') })";
      const go = ({ x, z }) => host.eval(`u.close?.(true); G.player.x=${x}; G.player.z=${z}`);
      const until = async (e) => {
        for (let i = 0; i < 50 && !(await host.eval(`return !!(${e})`)); i++) {
          await host.eval(kill);
          await wait(200);
        }
        return host.eval(`return !!(${e})`);
      };
      for (const i of [0, 1]) {
        await go(await host.eval(`const l=G.arena.roads[${i}].lamp; return {x:l.x+1.6, z:l.z}`));
        check(`road ${i} is cleared alone`, await until(`G.run.roads[${i}].clear`));
        await host.eval(`G.arena.roads[${i}].use.act()`);
      }
      await go(await host.eval('const c=G.arena.court; return {x:c.x1-3, z:c.z1-3}'));
      check('and the last fight won', await until("G.run.court && G.run.state==='clear'"));
    }
    if (PARTS.includes('gate')) {
      const heads = await Promise.all(P.map((p) => p.eval('return [net.heads, g.party().boss]')));
      check(
        'everybody plays the same difficulty',
        heads.every((h) => h[0] === N && h[1] > 1),
        heads,
      );
      await host.eval("g.room(0,2,'combat')");
      await every('a fight', "net.serial===2 && G.run.state==='fight'", 20000);
      for (let i = 0; i < 40; i++) {
        await guests[0].eval(blow(90));
        await wait(200);
        if ((await host.eval('return G.run.state')) === 'clear') break;
      }
      // levels gained are chosen first; the gift itself stays where it is
      for (const p of P) {
        for (let i = 0; i < 30 && !(await p.eval('return G.interactables.some(i=>i.gift)')); i++) {
          await p.eval(
            "u.guard=0; if (u.busy) (document.querySelector('.modal:last-child [data-a=pick], .modal:last-child .card button, .modal:last-child button'))?.click()",
          );
          await wait(250);
        }
      }
      await every('a gift for everybody', 'G.interactables.some(i=>i.gift) && !u.busy', 3000);
      await host.eval('net.vote(0)');
      check('the others see who is ready', await guests[0].until('net.gate.votes.size===1', 2000));
      await host.eval('net.vote(0)');
      check('it can be taken back', await guests[0].until('net.gate.votes.size===0', 2000));
      await Promise.all(P.filter((p) => p !== guests[0]).map((p) => p.eval('net.vote(0)')));
      check('a countdown starts', await guests[0].until('net.gate.left>0 && net.gate.left<30', 3000));
      await guests[0].shot('t-gate');
      await every('nobody is waited for for ever', 'net.serial===3 && !G.swap && net.here===3', 38000);
      check('the gift not taken comes along', (await guests[0].eval('return G.run.carry.length')) === 1);
    }
    if (PARTS.includes('saint')) {
      const s = (await host.eval('return net.serial')) + 1;
      await host.eval(`g.room(0,4,'fortune')`);
      await every('the Saint for all', `net.here===${s} && !G.swap && G.run.type==='fortune'`, 12000);
      const both = `G.interactables.some(i=>i.mark==='saint') && G.folk.some(n=>n.id==='brian')`;
      await every('it stands there, and its keeper beside it', both, 4000);
      // one pulls: only their own arm comes down
      const [one] = guests;
      await one.eval(
        `const i=G.interactables.find(i=>i.mark==='saint'); G.player.x=i.x+0.5; G.player.z=i.z+0.5; G.player.gy=G.arena.hAt(i.x,i.z); i.act()`,
      );
      check('the arm is pulled', await one.until(`!G.interactables.some(i=>i.mark==='saint')`, 2000));
      check('the host may pull as well', await host.eval(`return ${both}`));
      check('it can be pulled again', await one.until(`G.interactables.some(i=>i.mark==='saint')`, 9000));
      // what falls out for one of them is seen by all. It is theirs alone for five seconds, and goes into one hand only
      // the arm was pulled as well and may have dropped something of its own, but that is never half used up
      const laid = 'i.key&&i.spare.left===7';
      const lies = (p, more = '') => p.until(`G.interactables.some(i=>${laid}${more})`, 4000);
      await one.eval(`g.P0 = [G.player.x, G.player.z]; const { lay } = await import('/src/game/saint/floor.js');
        const { SPARES, fresh } = await import('/src/game/spare/spares.js'); const i = G.interactables.find(i=>i.mark==='saint');
        const at = { x: i.x + 2.5, z: i.z + 3 }; lay({ ...fresh(SPARES.maul), left: 7 }, { x: i.x, y: 1, z: i.z, yaw: 0 }, at.x, at.z)`);
      check('their own has no owner but them', await lies(one, `&&!i.who&&i.mark`));
      const others = P.filter((p) => p !== one);
      check(
        'friends see it',
        (await Promise.all(others.map((p) => lies(p, `&&i.who&&i.id==='maul'&&!i.mark`)))).every(Boolean),
      );
      const grab = `const i=G.interactables.find(i=>${laid}); G.player.x=i.x; G.player.z=i.z; i.act(); return i.sub`;
      const early = await host.eval(grab);
      await wait(700);
      check('it is not theirs yet', !(await host.eval('return G.player.spare')) && /5|4/.test(early), early);
      await host.shot('t-saint-theirs');
      await one.shot('t-saint-mine');
      check(
        'after five seconds it says so',
        await host.until(`!/\\d s$/.test(G.interactables.find(i=>${laid}).sub)`, 7000),
      );
      await Promise.all(others.map((p) => p.eval(grab)));
      const gone = await Promise.all(P.map((p) => p.until(`!G.interactables.some(i=>${laid})`, 4000)));
      check('it is gone for everybody', gone.every(Boolean), gone);
      const hands = await Promise.all(
        P.map((p) => p.eval('return G.player.spare && [G.player.spare.id, G.player.spare.left]')),
      );
      check('and in one hand, as it was', hands.filter(Boolean).join() === 'maul,7' && !hands[P.indexOf(one)], hands);
      await Promise.all(P.map((p) => p.eval('G.player.spare = null')));
      // a guest in the engine: the host sees the same body, sees it jump and sees it taken off
      await one.eval(`g.giveSpare(G.player,'pilgrim'); g.input.down('swap'); setTimeout(()=>g.input.up('swap'),60)`);
      const him = `[...net.friends.values()].find(f=>f.held==='pilgrim')`;
      check('a friend is seen in the engine', await host.until(`${him}?.rig.names.includes('footL')`, 5000));
      await host.shot('t-saint');
      check('it closes round them', await one.until('G.player.spare.don === 1', 3000));
      await one.eval(`g.input.down('dash'); setTimeout(()=>g.input.up('dash'),60)`);
      check('and seen to jump', await host.until(`${him}?.y > 1.2`, 3000));
      await host.shot('t-saint-jump');
      await wait(900);
      await one.eval(`g.input.down('swap'); setTimeout(()=>g.input.up('swap'),60)`);
      check('and out of it again', await host.until(`!${him}`, 5000));
      // what the Saint lays on one of them is theirs alone
      await one.eval(`const { strike } = await import('/src/game/saint/curse.js'); strike(G.player, 'lead')`);
      check('a doom lies on one', (await one.eval('return G.run.dooms.length')) === 1);
      check('and on nobody else', (await host.eval('return G.run.dooms.length')) === 0);
    }
    if (PARTS.includes('quiet')) {
      let s = await host.eval('return net.serial');
      for (const type of ['shop', 'event']) {
        s++;
        await host.eval(`g.room(0,${type === 'shop' ? 4 : 5},'${type}')`); // a room opens its gates once, so not the same one twice
        await every(`${type} for all`, `net.here===${s} && !G.swap && G.run.type==='${type}'`, 12000);
        // the doors are told a moment after the place stands
        const t0 = Date.now();
        const offers = () => Promise.all(P.map((p) => p.eval('return G.interactables.map(i=>i.label)')));
        await wait(900);
        let l = await offers();
        while (l.some((q) => q.length !== l[0].length) && Date.now() - t0 < 6000) {
          await wait(200);
          l = await offers();
        }
        console.log(type, Date.now() - t0, 'ms');
        check(
          `${type} has its offers for all`,
          l.every((q) => q.length > 0 && q.length === l[0].length),
          l,
        );
        await Promise.all(P.map((p) => p.eval('net.vote(0)')));
        s++;
        await every(`on from the ${type}`, `net.here===${s} && !G.swap`, 12000);
      }
    }
    if (late) {
      await enter(late);
      check('a late friend is told', await late.until("document.body.textContent.includes('already below')", 9000));
      await late.shot('t-late');
      await host.eval("G.run.lvl = 7; g.room(0,5,'shop')");
      check('and joins at the next gate', await late.until('net.live && net.here===2 && !G.swap', 15000));
      check('for one more', (await host.eval('return net.heads')) === N);
      check(
        'with something to begin with',
        await late.eval('return G.run.carry.length + G.run.owed.length >= 0 && G.run.lvl>0'),
      );
      const grown = await late.eval('return [G.run.lvl, G.player.st.all, G.player.hp===G.player.maxHp, G.run.owed]');
      check(
        'as strong as the Wicks of the others, with only a Calling and a lesson to choose',
        grown[0] === 7 && grown[1] >= 0.119 && grown[2] && grown[3].join() === '3,6',
        grown,
      );
      // a lost line: the page is loaded again and the same hero comes back
      await late.eval('G.player.bonusHp += 37; G.player.recalc(); G.gold = 0;');
      await host.eval("g.room(0,6,'shop')");
      await late.until('net.here===3 && !G.swap', 12000);
      await late.send('Page.reload');
      await wait(1500);
      await late.until('window.__THREE_GAME_DIAGNOSTICS__?.state.frame > 5', 20000);
      check('the others play on', await host.eval('return net.live && net.serial===3'));
      check('back in the room by itself', await late.until("net.on && net.comeback?.kind==='queue'", 15000));
      await late.shot('t-queue');
      await host.eval("g.room(0,7,'shop')");
      check('back in the run', await late.until('net.live && net.here===4 && !G.swap', 15000));
      check('with the same hero', (await late.eval('return G.player.bonusHp')) >= 37);
    }
    const numbersOfAll = async () => {
      const l = await Promise.all(
        P.map((p) =>
          p.eval(`const st = G.runStats; document.querySelector('.end [data-v=all]')?.click(); return {
            me: [Math.round(st.dmg), st.kills, Math.round(st.taken)].join(),
            told: G.net.accounts().map((a) => [a.dealt, a.kills, a.taken].join()),
            columns: document.querySelectorAll('.beside thead th').length }`),
        ),
      );
      const right = l.every(
        (q, i) =>
          q.columns === P.length && [...q.told].sort().join('|') === l.filter((_, k) => k !== i).map((o) => o.me).sort().join('|'), // prettier-ignore
      );
      check('at the end everybody can read what the others really did', right, l);
    };
    if (PARTS.includes('win') || PARTS.includes('home')) {
      await host.eval("g.room(2,12,'boss')");
      await every('the last boss', 'G.bosses?.length && G.enemies.some(e=>e.boss)', 25000);
      for (let i = 0; i < 60; i++) {
        await guests[0].eval('G.player.hp=G.player.maxHp;' + blow(4000));
        await wait(250);
        if ((await host.eval('return G.run.state')) !== 'fight') break;
      }
      await every('won by all', "G.run.state==='won' && G.runStats.won", 12000);
      await wait(1500);
      await numbersOfAll();
      await guests[0].shot('t-won');
    }
    if (PARTS.includes('win')) {
      await host.click('.modal [data-a=ok]');
      check('the host goes home', await host.until("G.mode==='hub' && !net.live", 9000));
      await wait(600);
      check(
        'a friend may still read their summary',
        await guests[0].eval("return !net.live && u.busy && !!document.querySelector('.end.won')"),
      );
      for (const p of guests) await p.click('.modal [data-a=ok]');
      await every('and then goes home too', atHome, 9000);
    } else if (PARTS.includes('home')) {
      // friends do not wait for the host: their house is their own from the first moment
      for (const p of [...guests, host]) {
        await p.click('.modal [data-a=ok]');
        check(`${p.n} goes home, friends first`, await p.until(atHome, 9000));
      }
      await wait(600);
      await guests[0].shot('t-home');
      await every('and everybody still sees their house', atHome, 3000);
    }
    if (PARTS.includes('boss')) {
      await Promise.all(
        P.map((p) =>
          p.eval(
            'window.__h=setInterval(()=>{ if(!window.__mortal && !G.player.dead) G.player.hp=G.player.maxHp },100)',
          ),
        ),
      );
      const s0 = await host.eval('return net.serial');
      // BOSS=ewald: a hall, or the second boss of one (tests/bossrooms.mjs)
      const who = process.env.BOSS;
      await host.eval(who ? enterHall(who) : `g.room(${process.env.REALM || 0},12,'boss')`);
      await every('boss room', `net.serial===${s0 + 1} && !G.swap && net.here===${s0 + 1}`, 15000);
      await every('boss stands', 'G.bosses?.length && G.enemies.some(e=>e.boss)', 20000);
      // BOSS=harrowRelit: it falls, and somebody else gets up on every screen
      if (who?.endsWith('Relit')) {
        await host.eval('g.fell()');
        await every('it falls', '!!G.rising', 5000);
        await wait(2000);
        await host.shot('t-rise-h');
        await guests[0].shot('t-rise-g');
        await every(
          'the second form stands',
          `G.bosses?.[0]?.id==='${who}' && !G.rising && G.enemies.filter(e=>e.boss&&!e.dead).length===1`,
          15000,
        );
        await every('its hall has turned', '!!G.arena.turned', 3000);
      }
      for (let i = 0; i < 4; i++) {
        await wait(1800);
        await host.shot('t-boss-h' + i);
        await guests[0].shot('t-boss-g' + i);
      }
      console.log(JSON.stringify(await states()));
      for (let i = 0; i < 70; i++) {
        await guests[0].eval(blow(900));
        await wait(250);
        if ((await host.eval('return G.run.state')) !== 'fight') break;
      }
      await every('boss is down for all', "G.run.state!=='fight'", 9000);
      await wait(2500);
      console.log(JSON.stringify(await states()));
      await guests[0].shot('t-bossdown-g');
    }
    if (PARTS.includes('fall')) {
      const die =
        'window.__mortal=1; G.player.inv=0; G.player.hp=1; G.player.barrier=0; G.player.revives=0; __THREE_GAME_TEST_HOOKS__.hurt(999); return [G.player.dead,G.player.hp]';
      const alive = guests[0];
      // the others wait a little way off
      await Promise.all(P.filter((p) => p !== alive).map((p) => p.eval('G.player.x-=6;')));
      await wait(200);
      console.log(JSON.stringify(await alive.eval(die)));
      check(
        'a guest can fall without ending the run',
        await alive.until('G.player.dead && net.live && G.mode==="run"', 5000),
      );
      await wait(1800);
      await alive.shot('t-down');
      check('the others see it', await host.until('[...net.friends.values()].some(f=>f.dead && f.downs===1)', 3000));
      check('also on their card', await host.until("document.querySelector('.mate.down canvas:not([hidden])')", 2000));
      await host.shot('t-down-host');
      const [x, z] = await alive.eval('return [G.player.x,G.player.z]');
      await host.eval(`window.__s=setInterval(()=>{G.player.x=${x}+1;G.player.z=${z};G.player.hp=G.player.maxHp},30)`);
      check('a friend raises them', await alive.until('!G.player.dead && G.player.hp>0', 7000));
      // the second fall takes longer, and blows from afar help
      await host.eval('clearInterval(window.__s); G.player.x-=6;');
      await wait(3000);
      await alive.eval(die);
      await alive.until('G.player.dead', 3000);
      await wait(400);
      const mend = (n) =>
        `const { tell } = await import('/src/net/coop/messages.js'); for (let i=0;i<${n};i++) tell([...net.friends.values()].find(f=>f.dead), 'mend');`;
      await host.eval(mend(5));
      await wait(150);
      const part = await alive.eval('return G.player.raised');
      check('a second fall takes longer', part > 0.2 && part < 0.42, part);
      await host.eval(mend(12));
      check('blows alone raise a friend', await alive.until('!G.player.dead', 2000));
      await wait(3000);
      await Promise.all(P.map((p) => p.eval(die)));
      await every('all down ends the run for all', '!net.live', 9000);
      await wait(2500);
      await numbersOfAll();
      await guests[0].shot('t-over');
      console.log(JSON.stringify(await states()));
    }
  }
  if (PARTS.includes('climb')) {
    await Promise.all(P.map((p) => p.eval("u.close(true); if (G.mode!=='hub') g.hub()")));
    const gifts = async (at) =>
      console.log(
        at,
        JSON.stringify(
          await Promise.all(
            P.map((p) =>
              p.eval(
                'return [G.run.carry.map(q=>q.kind+(q.star||"")), G.run.due, G.run.taking, G.run.owed, G.interactables.filter(i=>i.gift).length, u.busy, G.player.dead]',
              ),
            ),
          ),
        ),
      );
    await every(
      'home again',
      "G.mode==='hub' && !G.swap && !net.live && net.friends.size && [...net.friends.values()].every(f=>f.place===0)",
    );
    await host.eval("g.climb({len:'short',level:'med'})");
    await every('the climb takes everybody', 'G.run?.rush && net.live && !G.swap && net.here===1', 15000);
    const on = (n, what) => every(what, `net.here===${n} && !G.swap`, 12000);
    const go = () => Promise.all(P.map((p) => p.eval('net.vote(0)')));
    await host.until('G.run.doors?.length', 5000);
    await wait(900);
    await gifts('gatehall');
    await go();
    await on(2, 'the first floor');
    await gifts('floor');
    await every('its keeper stands', 'G.bosses?.length && G.enemies.some(e=>e.boss)', 20000);
    for (let i = 0; i < 60; i++) {
      await guests[0].eval('G.player.hp=G.player.maxHp;' + blow(4000));
      await wait(200);
      if ((await host.eval('return G.run.state')) !== 'fight') break;
    }
    await every('it falls for all', "G.run.state==='down' && G.run.doors?.length", 9000);
    await wait(+(process.env.SLOW || 600)); // SLOW=4500: the gift is already open, SLOW=2000: it opens while the screen goes dark
    await gifts('down');
    await go(); // before anybody could take a gift
    await on(3, 'the landing');
    await gifts('landing');
    await wait(900);
    const c = await Promise.all(P.map((p) => p.eval('return [G.run.carry.length, G.interactables.length]')));
    check(
      'gifts left behind come along',
      c.every((q) => q[0] === 4 && q[1] > 1),
      c,
    );
    await host.shot('t-landing');
    await go();
    await on(4, 'the second floor');
  }
  if (PARTS.includes('vigil')) {
    await Promise.all(P.map((p) => p.eval("u.close(true); if (G.mode!=='hub') g.hub()")));
    await every(
      'home before the night',
      "G.mode==='hub' && !G.swap && !net.live && net.friends.size && [...net.friends.values()].every(f=>f.place===0)",
    );
    // somebody with a version from before the Vigil would wait for ever for a place it does not know
    await host.eval(
      "const f=[...net.friends.values()][0]; window.__ways=f.ways; f.ways=undefined; g.vigil({level:'med'})",
    );
    await wait(1200);
    check('an older version is not taken along', await host.eval("return G.mode==='hub' && !net.live"));
    await host.eval('[...net.friends.values()][0].ways=window.__ways');
    await Promise.all(
      P.map((p) =>
        p.eval('window.__h=setInterval(()=>{ if(G.run && !G.player.dead) G.player.hp=G.player.maxHp; u.guard=0 },100)'),
      ),
    );
    await host.eval("g.vigil({level:'med'})");
    await every(
      'the ferry takes everybody',
      "G.run?.type==='vigil' && G.run.watch===1 && net.live && !G.swap && net.here===1",
      15000,
    );
    const ground = await Promise.all(
      P.map((p) =>
        p.eval(
          'return JSON.stringify([G.run.soil, G.run.ground, G.arena.opt.theme, G.arena.obs.length, G.arena.doors])',
        ),
      ),
    );
    check(
      'the same ground for all',
      ground.every((q) => q === ground[0]),
      ground.map((q) => q.slice(0, 60)),
    );
    await every('gifts for everybody', "G.run.state==='quiet' && G.interactables.filter(i=>i.gift).length===3", 4000);
    const lamp = "G.interactables.find(i=>i.mark==='lantern')";
    await Promise.all(P.map((p, i) => p.eval(`const l=${lamp}; G.player.x=l.x+${2 - i}; G.player.z=l.z+${2 + i}`)));
    await guests[0].eval(`${lamp}.act()`);
    await wait(1500);
    check('one alone does not light it', (await host.eval('return G.run.state')) === 'quiet');
    await every('everybody sees who is ready', 'net.gate.votes.size===1', 1500);
    await guests[0].shot('t-vigil-ready');
    await Promise.all(P.filter((p) => p !== guests[0]).map((p) => p.eval(`${lamp}.act()`)));
    await every('all ready, and it burns', "G.run.state==='fight' && G.run.lamp.lit && net.gate.votes.size===0", 5000);
    await every('gifts are kept for later', 'G.run.carry.length===3 && !G.interactables.some(i=>i.gift)', 1500);
    await every('foes come for all', 'G.enemies.filter(e=>!e.dead).length>2 && G.run.wave===1', 6000);
    await host.eval('G.run.lamp.oil = 40');
    await host.until('G.run.lamp.oil < 39.5', 3000);
    const beat = async (until, ms = 25000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < ms && !(await host.eval(`return !!(${until})`))) {
        await host.eval(
          "g.later(0,()=>{ for (const e of G.enemies) if(!e.dead) { e.armor=0; g.hit(e, e.mini ? e.maxHp/5 : 1e6,'attack') } })",
        );
        await wait(250);
      }
    };
    await host.eval(
      "g.later(0,()=>{ const e=G.enemies.find(e=>!e.dead && e.oil), had=G.run.lamp.oil; e.armor=0; g.hit(e,1e6,'attack'); window.__fed=G.run.lamp.oil-had })",
    );
    await wait(900);
    const oils = await Promise.all(P.map((p) => p.eval('return G.run.lamp.oil')));
    const more = await host.eval('return window.__fed');
    check(
      'a fallen foe feeds the lamp for all',
      more > 0.5 && oils.every((o) => Math.abs(o - oils[0]) < 0.5 + more / 3),
      [more, ...oils],
    );
    await guests[0].shot('t-vigil-fight');
    // the dark goes only for the one who walks into it
    await guests[0].eval(
      'clearInterval(window.__h); u.guard=0; const a=G.arena, k=[...a.cells].sort((q,w)=>Math.hypot(a.X(w),a.Z(w))-Math.hypot(a.X(q),a.Z(q))).find(k=>a.free(a.X(k),a.Z(k),0.8)); G.player.x=a.X(k); G.player.z=a.Z(k); G.player.gy=a.hAt(G.player.x,G.player.z)',
    );
    await wait(3200);
    const strayed = await Promise.all(P.map((p) => p.eval('return G.run.lamp.strayed')));
    check("the dark is everybody's own", strayed[1] > 1.5 && strayed[0] < 1.5, strayed);
    await guests[0].eval(
      `window.__h=setInterval(()=>{ if(G.run && !G.player.dead) G.player.hp=G.player.maxHp; u.guard=0 },100); const [x,z]=G.arena.spots.lamp; G.player.x=x+2; G.player.z=z+2`,
    );
    await beat('G.run.lamp.guardian');
    await every('the guardian comes for all', "G.run.lamp.guardian?.id==='rootmother' && G.bosses?.length===1", 3000);
    await guests[0].shot('t-vigil-guardian');
    const stay = 'G.run.wave===5';
    await every('and everybody knows the wave', stay, 1500);
    await beat("G.run.state==='clear'");
    await every(
      'the watch is kept for all',
      "G.run.state==='clear' && G.run.lamp.oil===100 && !G.enemies.some(e=>!e.dead)",
      3000,
    );
    const paid = await Promise.all(P.map((p) => p.eval('return G.runStats.shards')));
    check(
      'everybody is paid',
      paid.every((n) => n >= 1),
      paid,
    );
    // on through the door of the stall, and the last watch at once
    const go = () => Promise.all(P.map((p) => p.eval('u.close(true); net.vote(0)')));
    await wait(1500);
    await go();
    await every('the stall between two watches', "G.run.type==='shop' && !G.swap && net.here===2", 15000);
    const stalls = await Promise.all(P.map((p) => p.eval('return G.arena.opt.seed')));
    check(
      'the same stall for all',
      stalls.every((s) => s === stalls[0]),
      stalls,
    );
    await host.eval('G.run.watch = 2');
    await wait(1200);
    await go();
    await every('the last watch', 'G.run.watch===3 && G.run.lamp && !G.swap && net.here===3', 15000);
    await every('its gifts', "G.run.state==='quiet'", 4000);
    const again = await Promise.all(
      P.map((p) =>
        p.eval(
          'return JSON.stringify([G.run.soil, G.run.ground, G.arena.opt.theme, G.arena.obs.length, G.arena.doors])',
        ),
      ),
    );
    check(
      'it is the same ground',
      again.every((q) => q === ground[0]),
    );
    await Promise.all(P.map((p) => p.eval('net.vote(7)')));
    await every('lit again', "G.run.state==='fight'", 5000);
    await beat('G.run.lamp.guardian');
    await beat('G.run.done');
    await every('the morning comes for all', 'G.run.done', 3000);
    await every('and its window', "!!document.querySelector('.end.won')", 12000);
    await wait(1500);
    await guests[0].shot('t-vigil-dawn');
    const books = await Promise.all(
      P.map((p) => p.eval('return [G.save.vigil.clears.med, G.save.vigil.runs, G.runStats.kept]')),
    );
    check(
      "it is in everybody's book",
      books.every((b) => b[0] === 1 && b[1] === 1 && b[2] === 3),
      books,
    );
    await Promise.all(
      P.map((p) => p.eval("clearInterval(window.__h); document.querySelector('.end [data-a=ok]').click()")),
    );
    await wait(400);
    await Promise.all(P.map((p) => p.eval("document.querySelector('.end [data-a=ok]')?.click()")));
    await every('home, all of them', "G.mode==='hub' && !G.swap && !net.live", 15000);
  }
  if (PARTS.includes('voyage')) {
    await Promise.all(P.map((p) => p.eval("u.close(true); if (G.mode!=='hub') g.hub()")));
    await every(
      'home before the voyage',
      "G.mode==='hub' && !G.swap && !net.live && net.friends.size && [...net.friends.values()].every(f=>f.place===0)",
    );
    await Promise.all(
      P.map((p) =>
        p.eval('window.__h=setInterval(()=>{ if(G.run && !G.player.dead) G.player.hp=G.player.maxHp; u.guard=0 },100)'),
      ),
    );
    await host.eval("g.voyage({level:'med'})");
    await every(
      'the ferry waits for everybody',
      "G.run?.type==='voyage' && G.run.leg===1 && net.live && !G.swap && net.here===1",
      15000,
    );
    const roads = await Promise.all(
      P.map((p) =>
        p.eval(
          'return JSON.stringify([G.run.chart, G.arena.opt.theme, G.arena.opt.size, G.arena.river.to, G.arena.obs.length, G.run.ferry.casks.length])',
        ),
      ),
    );
    check(
      'the same chart and road for all',
      roads.every((q) => q === roads[0]),
      roads.map((q) => q.slice(-60)),
    );
    await every('gifts for everybody', "G.run.state==='quiet' && G.interactables.filter(i=>i.gift).length===3", 4000);
    const bell = "G.interactables.find(i=>i.mark==='anchor')";
    const board = (p, i) =>
      p.eval(
        `const d=G.arena.deck, q=G.player; q.x=d.x+${i % 2 ? -0.8 : 0.8}; q.z=d.z+${(i >> 1) * 0.8}; q.gy=G.arena.hAt(q.x,q.z)`,
      );
    await Promise.all(P.map(board));
    await wait(300);
    await guests[0].eval(`${bell}.act()`);
    await wait(1200);
    check('one alone does not ring it', (await host.eval('return G.run.state')) === 'quiet');
    await guests[0].shot('t-voyage-ready');
    await Promise.all(P.filter((p) => p !== guests[0]).map((p) => p.eval(`${bell}.act()`)));
    await every('all ready, and it sails', "G.run.state==='fight' && G.run.ferry.going==='sail'", 5000);
    await every('foes come for all', 'G.enemies.filter(e=>!e.dead).length>1 && G.run.wave>=1', 9000);
    check(
      'some of them for the ferry, by the word of the host alone',
      (await host.eval('return G.enemies.some(e=>e.boards!==undefined)')) &&
        !(await guests[0].eval('return G.enemies.some(e=>e.boards)')),
    );
    await wait(1500);
    const at = await Promise.all(
      P.map((p) =>
        p.eval(
          'const d=G.arena.deck,q=G.player; return [G.run.ferry.s, Math.hypot(d.x-q.x,d.z-q.z), G.run.hull.join()]',
        ),
      ),
    );
    check(
      'it is where the host says, on every screen',
      at.every((q) => Math.abs(q[0] - at[0][0]) < 0.7) && at[0][0] > 7,
      at,
    );
    await guests[0].shot('t-voyage-sail');
    // a guest stops it, and mends it
    await guests[0].eval(`${bell}.act()`);
    await every('a guest can stop it', "G.run.ferry.going==='moored'", 2500);
    await host.eval('G.run.hull=[0.3,1,1]');
    await every('everybody knows how the hull is', 'G.run.hull[0]<0.6 && G.run.hull[1]===1', 2500);
    // the place to do it appears with the next frame
    await guests[0].until("G.interactables.some(i=>i.label==='Mend the hull' && i.r>0)", 2500);
    const healing = await guests[0].eval(
      "const it=G.interactables.find(i=>i.label==='Mend the hull' && i.r>0); if(!it) return null; G.player.x=it.x; G.player.z=it.z; window.__m=setInterval(()=>{ g.input.held.interact=1; G.player.x=it.x; G.player.z=it.z },20); return G.run.hull[0]",
    );
    await host.until('G.run.ferry.hands===1', 3000);
    check('a guest mends it', (await host.eval('return G.run.ferry.hands')) === 1, healing);
    await wait(1200);
    await guests[0].eval('clearInterval(window.__m); g.input.held.interact=0');
    await every('and has stopped', '!net.guest && G.run.ferry.hands===0 || net.guest', 3000);
    // the landing: one fetches oil, another pours it
    await host.eval("G.run.ferry.going='sail'; G.run.ferry.s=G.arena.river.stops[0].s-0.2; for(const e of G.enemies) if(!e.dead) g.hit(e,1e6,'attack')"); // prettier-ignore
    await Promise.all(P.map(board));
    await every('it runs dry for all', "G.run.ferry.going==='dry'", 6000);
    const calm = setInterval(
      () => host.eval("for(const e of G.enemies) if(!e.dead&&e.spawnT<=0) g.hit(e,1e6,'attack')").catch(() => {}),
      400,
    );
    const casks = (await guests[0].eval('return G.run.ferry.casks.length')) || 0;
    for (let i = 0; i < casks; i++) {
      const p = P[(i + 1) % P.length];
      const use = async (mark) => {
        await p.until(`G.interactables.some(i=>i.mark==='${mark}' && i.r>0)`, 4000);
        await p.eval(
          `const it=G.interactables.find(i=>i.mark==='${mark}' && i.r>0), q=G.player; q.x=it.x; q.z=it.z; it.act()`,
        );
      };
      await use('anchor');
      await p.until("G.run.ferry.casks.some(c=>c.at==='hand' && c.by===G.player)", 2500);
      await use('tide');
      if (!i) {
        await every('a cask at the seep, on every screen', "G.run.ferry.casks.some(c=>c.at==='seep')", 2500);
        await p.shot('t-voyage-oil');
      }
      await p.until("G.run.ferry.casks.some(c=>c.at==='seep' && c.full>=1)", 12000);
      await use('tide');
      await p.until("G.run.ferry.casks.some(c=>c.at==='hand' && c.by===G.player && c.full>=1)", 2500);
      await use('anchor');
      await p.until(`G.run.ferry.casks.filter(c=>c.at==='in').length===${i + 1}`, 2500);
    }
    await every(
      'oil enough, and everybody knows',
      "G.run.ferry.going==='moored' && G.run.ferry.casks.every(c=>c.at==='in')",
      3000,
    );
    await host.eval(`${bell}.act(); G.run.ferry.s=G.arena.river.to-1`);
    await every('it is through', "G.run.state==='clear'", 15000);
    clearInterval(calm);
    const paid = await Promise.all(P.map((p) => p.eval('return [G.runStats.shards, G.run.hull.join()]')));
    check(
      'everybody is paid, and the yard has mended it',
      paid.every((q) => q[0] >= 1 && q[1] === '1,1,1'),
      paid,
    );
    const go = (i = 0) => Promise.all(P.map((p) => p.eval(`u.close(true); net.vote(${i})`)));
    await wait(1500);
    await go(1);
    await every(
      'the other course, for all',
      "G.run.leg===2 && G.run.type==='voyage' && !G.swap && net.here===2",
      15000,
    );
    const second = await Promise.all(P.map((p) => p.eval('return JSON.stringify([G.run.course, G.arena.obs.length])')));
    check(
      'and the same one',
      second.every((q) => q === second[0]),
      second,
    );
    await Promise.all(P.map((p) => p.eval('clearInterval(window.__h); g.hub()')));
  }
  // the end of a voyage: the star, and a ferry that is lost
  if (PARTS.includes('star')) {
    await Promise.all(P.map((p) => p.eval("u.close(true); if (G.mode!=='hub') g.hub()")));
    await every(
      'home before the voyage',
      "G.mode==='hub' && !G.swap && !net.live && net.friends.size && [...net.friends.values()].every(f=>f.place===0)",
    );
    await Promise.all(
      P.map((p) =>
        p.eval('window.__h=setInterval(()=>{ if(G.run && !G.player.dead) G.player.hp=G.player.maxHp; u.guard=0 },100)'),
      ),
    );
    await host.eval("g.voyage({level:'med'})");
    await every('a ferry for everybody', "G.run?.type==='voyage' && G.run.ferry && !G.swap && net.here===1", 15000);
    await wait(900);
    // straight to the star
    await Promise.all(
      P.map((p) =>
        p.eval(
          "G.run.leg=3; G.run.state='clear'; Object.assign(G.run.doors[0],{t:{type:'star',reward:null,icon:'star',c:0xffd060,label:'star'},open:true})",
        ),
      ),
    );
    await Promise.all(P.map((p) => p.eval('u.close(true); net.vote(0)')));
    await every('the star', "G.run.type==='star' && !G.swap && G.run.star && net.here===net.serial", 15000);
    await wait(1200);
    await Promise.all(P.map((p) => p.eval('net.vote(7)')));
    await every('all ready again', "G.run.state==='fight'", 6000);
    await host.eval('G.run.ferry.s=G.arena.river.to-0.3');
    await every('the ram is at the shell', "G.run.ferry.going==='there'", 6000);
    await host.eval('G.run.star.turn=1; G.run.star.done=0.1; G.run.star.answerT=0');
    await wait(2500);
    const turns = await Promise.all(P.map((p) => p.eval('return [G.run.star.turn, +G.run.star.done.toFixed(2)]')));
    check(
      'the same turn for all',
      turns.every((q) => q[0] === turns[0][0] && Math.abs(q[1] - turns[0][1]) < 0.05),
      turns,
    );
    await guests[0].shot('t-voyage-star');
    await host.eval('G.run.star.turn=3; G.run.star.done=0.995');
    await every('the star is free for all', 'G.run.done', 8000);
    await every('and its window', "!!document.querySelector('.end.won')", 15000);
    await wait(1200);
    await guests[0].shot('t-voyage-end');
    const books = await Promise.all(P.map((p) => p.eval('return [G.save.voyage.clears.med, G.save.voyage.runs]')));
    check(
      "it is in everybody's book",
      books.every((b) => b[0] === 1 && b[1] === 1),
      books,
    );
    const home = async (name) => {
      await Promise.all(P.map((p) => p.eval("document.querySelector('.end [data-a=ok]')?.click()")));
      await wait(400);
      await Promise.all(P.map((p) => p.eval("document.querySelector('.end [data-a=ok]')?.click()")));
      await every(name, "G.mode==='hub' && !G.swap && !net.live", 15000);
    };
    await home('home, all of them');
    // and once more, to lose it
    await wait(800);
    await host.eval("g.voyage({level:'med'})");
    await every('a second voyage', "G.run?.type==='voyage' && G.run.ferry && !G.swap && net.here===net.serial", 15000);
    await wait(900);
    await Promise.all(P.map((p) => p.eval('net.vote(7)')));
    await every('under way', "G.run.state==='fight'", 6000);
    await host.eval('G.run.hull=[0,0,0]');
    await every(
      'a lost ferry is lost for all',
      "!!document.querySelector('.end') && !document.querySelector('.end.won')",
      15000,
    );
    await guests[0].shot('t-voyage-lost');
    await Promise.all(P.map((p) => p.eval('clearInterval(window.__h)')));
    await home('and all are home');
  }
  if (PARTS.includes('back')) {
    const at = (n) => `net.live && net.here===${n} && !G.swap && !net.comeback && !G.paused`;
    await every('a run is on', "G.mode==='run' && net.live && !G.swap && net.here===1", 15000);
    await guests[0].eval('G.save.run={v:1,solo:1}; G.player.bonusHp += 37; G.player.recalc();');
    await host.eval('G.player.bonusHp += 11; G.player.recalc();');
    await host.eval("g.room(0,6,'shop')");
    await every('the second gate', at(2), 15000);

    await host.send('Page.reload');
    const held = await Promise.all(
      guests.map((p) => p.until("net.comeback?.held && G.mode==='run' && G.paused", 9000)),
    );
    check('the host reloads: friends hold their run', held.every(Boolean));
    await guests[0].shot('t-seek');
    await host.until("net?.comeback?.kind==='wait'", 20000);
    await host.shot('t-wait');
    check('the same room is open again', await host.until(`net?.on && net.live && G.mode==='run'`, 25000));
    await every('all go on from the last gate', at(1), 20000);
    check(
      'at the same place',
      (await host.eval('return G.run.room+G.run.type')) === '7shop' ||
        (await host.eval('return G.run.type')) === 'shop',
      await host.eval('return [G.run.room, G.run.type]'),
    );
    check('the host has the same hero', (await host.eval('return G.player.bonusHp')) >= 11);
    check('and so has a friend', (await guests[0].eval('return G.player.bonusHp')) >= 37);
    check('for as many as before', (await host.eval('return net.heads')) === P.length);
    check('a run waiting from before is untouched', await guests[0].eval('return G.save.run?.solo===1'));

    // the friend's line breaks without a word, and the host falls alone
    await guests[0].eval("g.line.leave('host')");
    if (P.length === 2) {
      await host.until('net.friends.size===0', 9000);
      await host.eval(
        'window.__mortal=1; G.player.inv=0; G.player.hp=1; G.player.barrier=0; G.player.revives=0; __THREE_GAME_TEST_HOOKS__.hurt(999)',
      );
      check(
        'a host left alone does not lose the run',
        await host.until("net.comeback?.kind==='wait' || (net.live && !G.player.dead)", 12000),
      );
      await every('and all go on again', at(1), 25000);
    } else {
      check('a friend is back by themself', await guests[0].until("net.comeback?.kind==='queue'", 15000));
      await host.eval("g.room(0,7,'shop')");
      await every('and in at the next gate', at(2), 15000);
    }
    await host.eval("u.online('room')");
    await host.click('.modal [data-a=leave]');
    check('leaving on purpose: nobody waits', await guests[0].until('!net.on && !net.live && !net.comeback', 9000));
    check('and the solo run is still there', await guests[0].eval('return G.save.run?.solo===1'));
  }
  if (PARTS.includes('part')) {
    if (await host.eval('return !net.live')) {
      await Promise.all(P.map((p) => p.eval("u.close(true); if (G.mode!=='hub') g.hub()")));
      await wait(1500);
      await host.eval("g.climb({len:'short',level:'med'})");
      await every(
        'the climb takes everybody',
        'G.run?.rush && net.live && !G.swap && net.here===net.serial && net.serial>0',
        15000,
      );
    }
    await host.send('Page.navigate', { url: 'about:blank' });
    const l = await Promise.all(guests.map((p) => p.until('!net.on && !net.live', 15000)));
    check('host gone: friends hold their run', l.every(Boolean), l);
    check(
      'and look for the host',
      await guests[0].until("net.comeback?.kind==='seek' && net.comeback.held && G.mode==='run' && G.paused"),
    );
    await guests[0].click('.modal [data-a=no]');
    check(
      'until they give up',
      await guests[0].until("!net.comeback && !!document.querySelector('.modal .end, .modal .panel h2')", 9000),
    );
    await wait(2000);
    await guests[0].shot('t-hostgone');
    console.log(await guests[0].eval('return G.mode+" "+net.heroes+" "+u.busy'));
  }
} catch (e) {
  bad++;
  console.log('FAILED', e.stack);
}
console.log('problems:', problems.length ? [...new Set(problems)].slice(0, 12).join('\n') : 'none');
console.log(bad ? `${bad} BAD` : 'all good');
const kill = spawn('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
await new Promise((r) => kill.on('close', r));
await wait(500);
try {
  rmSync(dir, { recursive: true, force: true, maxRetries: 4, retryDelay: 200 });
} catch {}
process.exit(bad ? 1 : 0);
