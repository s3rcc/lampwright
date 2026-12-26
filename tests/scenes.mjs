// Every scene a run begins and ends with, played from its first frame to its last: none may throw, move the hero, touch
// the chance of the rules, leave anything behind, or sound like a fight. And each as a strip of pictures in artifacts/shots.
//   ONLY=plunge,lift HERO=bram HEADS=4 REALM=2 SHOTS=0 node tests/cdp.mjs tests/scenes.mjs --size 1280x720 --max 400
//   --url "http://localhost:5199/?debug"
import { writeFileSync, mkdirSync } from 'node:fs';

const { ONLY = '', HERO = 'maren', HEADS = '3', REALM = '', SHOTS = '1' } = process.env;
const TILES = 12;

export default async (p) => {
  mkdirSync('artifacts/shots', { recursive: true });
  const ids = await p.eval(`
    const g = __THREE_GAME_TEST_HOOKS__, G = g.G;
    while (g.ui.busy) g.ui.close(true);
    g.hold(true);
    G.settings.scenes = true;
    G.save.hero = '${HERO}';
    if (!G.save.awake.includes('${HERO}')) G.save.awake.push('${HERO}');
    for (const id of ['wherry', 'hobb', 'selka', 'pip', 'elder', 'quill']) ((G.save.folk ||= {})[id] ||= { n: 0 }).met = 1;
    return Object.entries(g.SCENES).map(([id, s]) => ({ id, at: s.at, party: !!s.party }));
  `);
  const out = {};
  const bad = [];
  for (const s of ids.filter((q) => !ONLY || ONLY.split(',').includes(q.id))) {
    const r = await p.eval(play(s)).catch((e) => ({ error: String(e.message || e) }));
    if (r.strip) writeFileSync(`artifacts/shots/scene-${s.id}.jpg`, Buffer.from(r.strip.split(',')[1], 'base64'));
    delete r.strip;
    out[s.id] = r.t ? `${r.t} s: ${r.heard}` : r;
    if (r.error || r.wrong?.length) bad.push({ id: s.id, ...r });
  }
  if (bad.length) throw new Error(JSON.stringify(bad, null, 1));
  return out;
};

/** the place a scene belongs to, the scene, and what must be the same after it */
const play = ({ id, at, party }) => `
  const g = __THREE_GAME_TEST_HOOKS__, G = g.G, R = g.R;
  const { playScene, HEROES, enterHub } = g;
  const { rnd, seedRandom, rgb } = await import('/src/core/utils.js');
  const id = '${id}', at = '${at[0]}';
  const sim = (n, f) => { for (let i = 0; i < n; i++) { f?.(); g.sim(1 / 60); } };
  while (g.ui.busy) g.ui.close(true);
  G.swap = null;
  g.R.fade = g.R.fadeT = 0;
  G.settings.scenes = false; // the place itself, without the scene that belongs to it
  const spire = /shut|skyHole|nineFloors|letOut|darkStair|howHigh|unimpressed|walkedOut|spatOut|doorstep/.test(id);
  const isle = /leave|home|prologue/.test(at);
  if (isle) { enterHub(/walkedOut|spatOut|doorstep|howHigh|unimpressed/.test(id) ? 'spire' : 0); sim(20); }
  else if (spire && at === 'start') { G.mode = 'hub'; g.climb({ len: 'full', level: 'med' }); sim(60); }
  else if (spire) { G.mode = 'hub'; g.climb({ len: 'full', level: 'med' }); sim(40); g.climbTo('floor'); sim(at === 'lost' ? 150 : 40); while (G.cine) { g.input.pressed.attack = 1; sim(1); } }
  else {
    const realm = ${REALM || `at === 'won' ? 2 : id === 'sinking' || id === 'conquered' ? 2 : at === 'realm' ? 1 : ${id.length % 3}`};
    if (G.run?.rush) { G.mode = 'hub'; g.start(); sim(4); }
    g.room(realm, at === 'won' || id === 'conquered' ? 8 : 1, at === 'won' || id === 'conquered' ? 'boss' : 'combat');
    sim(id === 'conquered' ? 70 : 10);
    if (id === 'conquered') while (G.cine) { g.input.pressed.attack = 1; sim(1); }
  }
  if (at === 'won') G.run.state = 'won';
  if (at === 'lost') { G.player.dead = true; G.player.deadT = 1; }
  G.settings.scenes = true;
  while (G.swap) sim(1);
  R.fade = R.fadeT = 0;
  const p = G.player;
  const crew = ${party} ? ['tove', 'ligeia', 'nerys', 'bram', 'ilse', 'odo'].filter((h) => h !== p.hid).slice(0, ${HEADS} - 1).map((h, i) => ({
    hid: h, hero: HEROES[h], aspect: HEROES[h].aspects[0], col: rgb(HEROES[h].aspects[0].c), name: ['Ada', 'Ben', 'Cleo'][i],
    x: p.x + 1.6 * (i + 1), z: p.z - 1.4 * (i + 1), yaw: 4, dead: at === 'lost', kills: 30 + i * 9, dealt: 9000 - i * 2000, assists: i * 7, streak: 12, downs: i,
  })) : [];
  const own = G.net.crew;
  G.net.crew = () => crew;
  const was = { x: p.x, z: p.z, hp: p.hp, rigs: R.scene.children.filter((c) => c.visible).length };
  seedRandom(5);
  const wanted = rnd();
  let ended = 0;
  const { FOLEY } = await import('/src/game/scenes/foley.js');
  const heard = {};
  const speaker = g.audio.play;
  g.audio.play = function (n, o) { if (!ended && (!this.only || this.only.has(n))) (heard[n] ||= []).push(o?.v ?? 1); return speaker.call(this, n, o); };
  seedRandom(5);
  const wrong = [];
  const facts = { from: 'won', first: id === 'firstMorning', floor: 9, spire, length: spire ? 'full' : null };
  if (playScene(at, () => ended++, { id, facts }) !== id) wrong.push('not shown');
  if (rnd() !== wanted) wrong.push('asked the chance of the rules');
  const strip = document.createElement('canvas');
  const W = 480, H = 270, cols = 4;
  strip.width = W * cols; strip.height = H * ${TILES / 4};
  const x = strip.getContext('2d');
  const pics = [];
  let n = 0;
  const every = 24;
  while (!ended && n < 60 * 40) {
    if (${SHOTS} && n % every === 0) {
      R.render(1 / 60);
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      c.getContext('2d').drawImage(document.querySelector('#c'), 0, 0, W, H);
      pics.push(c);
    }
    g.sim(1 / 60);
    n++;
    if (n % 8 === 0 && globalThis.scheduler?.yield) await scheduler.yield();
  }
  g.audio.play = speaker;
  const loud = Object.keys(heard).filter((n) => !FOLEY.includes(n));
  if (loud.length) wrong.push('not the sound of a scene: ' + loud);
  if (!Object.keys(heard).length) wrong.push('silent');
  if (!ended) wrong.push('never ends');
  if (g.audio.only) wrong.push('the world is still silent');
  sim(60);
  if (G.cine || G.shot && !isle || G.cutscene) wrong.push('did not let go: ' + [G.cine?.id, G.cine?.moment, G.run?.state, G.bosses?.length].join());
  if (!p.rig.visible) wrong.push('the hero is still gone');
  if (Math.hypot(p.x - was.x, p.z - was.z) > 0.01) wrong.push('moved the hero');
  if (p.hp !== was.hp && at !== 'lost') wrong.push('hurt the hero');
  if (document.querySelector('#fx').classList.contains('cine')) wrong.push('bars left behind');
  if (document.body.classList.contains('filming')) wrong.push('the chat is still hidden');
  if (document.querySelector('#film .on')) wrong.push('words left behind');
  const T = ${TILES};
  for (let i = 0; i < T && pics.length; i++) {
    const q = pics[Math.min(pics.length - 1, Math.floor((i / T) * pics.length))];
    x.drawImage(q, (i % cols) * W, Math.floor(i / cols) * H);
  }
  G.net.crew = own;
  return { t: +(n / 60).toFixed(1), heard: Object.entries(heard).map(([n, l]) => n + ' ' + l.length).join(', '), wrong, strip: ${SHOTS} ? strip.toDataURL('image/jpeg', 0.8) : null };
`;
