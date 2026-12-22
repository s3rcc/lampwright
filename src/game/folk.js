// Who lives down here, what they say, and where they go once you have met them.
// Rules: one voice at a time, one line per meeting, a story that moves on each time, never the same small talk twice running.
import { G } from '../core/state.js';
import { store } from '../core/save.js';
import { audio } from '../core/audio.js';
import { fx } from '../render/fx.js';
import { R } from '../render/renderer.js';
import { Rig } from '../render/rig.js';
import { FOLK } from '../models/folk.js';
import { rgb, pick, hypot, damp } from '../core/utils.js';

const warm = rgb(0xffc87a), hurt = () => G.player.hp < G.player.maxHp * 0.35;
/** h height of the head, r how much room they take, home: [x, z, yaw] in the Lamphouse, by which station */
export const CAST = {
  wherry: { name: 'Old Wherry', title: 'Ferryman', s: 1.22, h: 3.6, r: 1, p: 0.55,
    story: ['Coin first. Then the river.', 'Sit, if you like. The dark is not going anywhere.', 'Two hundred went down on the Mercy. I was late that night. I have been on time since.', 'The King paid me once, in salt water. I kept the bucket.', 'When the Sun comes back I shall need a hat.', 'I have a hat.'],
    idle: ['Mm.', 'Mind the edge.', 'You again. Good.', 'The river asked after you.', 'Still burning, then.'],
    when: [[() => hurt(), ['You are leaking light. The well is free. I am not.', 'Broth. Before you go out.']], [() => G.run?.gold > 320, ['That purse is loud. Let us quieten it.']], [() => G.run?.gold < 60, ['Look all you like. Looking is free.']]],
    buy: ['Done.', 'Good coin.', 'Mm. Yours.', 'Carry it well.'], poor: ['Short.', 'Count again.', 'No.'], bye: ['Go on, then.', 'Mind the edge.'] },
  hobb: { name: 'Hobb', title: 'Smith', s: 1.3, h: 2.7, r: 1.1, p: 0.8, home: [-1.7, -6.0, 0.7, 'the Armoury'],
    story: ['Hah? I was not asleep. I was listening to the metal.', 'Nice and dry here. I shall have you sharp in no time.', 'My anvil hums when you fight. Drives me mad. Keep at it.', 'I made the King a crown once. Too heavy, he said. For him!', 'Bring that edge back chipped. A clean blade tells me nothing.'],
    idle: ['Swing from the hip.', 'Mind the sparks.', 'That will hold. Probably.', 'Dash, then hit. Not the other way about.'], bye: ['Do not tell anyone I was asleep.'] },
  selka: { name: 'Selka', title: 'Astronomer', s: 1.36, h: 2.75, r: 0.7, p: 1.35, home: [2.5, -6.0, 0.7, 'the Orrery'],
    story: ['Shh. If I stand very still I can see last summer.', 'You have a roof! With a hole in it! Perfect.', 'I counted the stars that fell. Seven. Then I counted who came looking. One.', 'The helmet? I drowned once. I did not care for it.', 'Orrhal was in my charts, you know. He used to be a tide like any other.'],
    idle: ['The sky is that way. Under us.', 'Set the cards, not the odds.', 'You twinkle less when you are tired.'], bye: ['Write to me if you see a sunrise.'] },
  pip: { name: 'Pip', title: 'A moth. In a jar.', s: 1.25, h: 2.6, r: 0.95, p: 1.8, home: [6.7, 0.1, 0.8, 'the Nova Brazier'],
    story: ['You! Lamp person! You took your TIME.', 'You put me next to the FIRE. I love it. I hate you.', 'I was a prince. No I was not. Shut up.', 'Everyone says do not fly at the light. Nobody asks the light.', 'You are my least worst visitor.'],
    idle: ['What are YOU looking at?', 'Your lamp is crooked.', 'Die less. It is embarrassing.', 'Ugh. Heroes.'], bye: ['Finally. Go away. Come back.'] },
  elder: { name: 'The Other Lampwright', title: 'You, if you had stopped', s: 1.35, h: 2.1, r: 0.85, p: 0.9, home: [-8.8, 1.7, 1.2, 'the Vow Altar'],
    story: ['I got this far. I sat down to rest. Do not do that.', 'I know this floor. I know this draught. Hello, house.', 'You hold your lamp too high. So did I.', 'I forget the word for morning. You will tell me when you see it.', 'Swear small vows. The big ones notice.'],
    idle: ['Up you get.', 'It hurts less if you hum.', 'I remember that scar.'], bye: ['Do not sit down. Not even here.'] },
  quill: { name: 'Quill', title: 'Archivist', s: 1.36, h: 2.35, r: 0.7, p: 1.15, home: [8.8, -4.1, 0.5, 'the Ledger'],
    story: ['Welcome back. I had just written “the end”. I shall cross it out.', 'I write down all of it. Even the falling over.', 'Know a foe and it is half beaten. The other half is hitting it.', 'There is a blank page at the back. It is for the Sun.'],
    idle: ['Spell your last words for me?', 'Page four hundred. You, again.', 'New monsters? Go on, describe the teeth.', 'Ink is low. Try to be brief.'],
    when: [[() => G.save.wins > 0 && Math.random() < 0.3, ['I wrote “Dawn” yesterday. My hand shook.']]] },
};
const said = (id) => ((G.save.folk ||= {})[id] ||= { n: 0, met: 0 }), last = {};
const other = (id, l) => { const o = l.filter((t) => t !== last[id]); return (last[id] = pick(o.length ? o : l)); };
/** the next thing this person has to say: what they notice about you, then their story, then small talk */
export function lineOf(id) {
  const c = CAST[id], m = said(id); if (m.n) for (const [f, l] of c.when || []) if (f() && !l.includes(last[id])) return other(id, l);
  if (m.n < c.story.length && !(G.mode === 'hub' && m.told === G.save.runs)) { if (G.mode === 'hub') m.told = G.save.runs; const t = c.story[m.n++]; store(); return t; } return other(id, c.idle);
}
export const known = (id) => id === 'quill' || said(id).met > 0;
export const meet = (id) => { const m = said(id), first = !m.met; m.met++; store(); return first; };

/** say it out loud, above their head */
export function speak(n, t) { if (!n || !t) return; n.talk = Math.min(2.2, 0.5 + t.length * 0.032); G.ui.say(n, t); const p = n.c.p; for (let i = 0; i < Math.min(5, 1 + (t.length / 16 | 0)); i++) setTimeout(() => audio.play('ui', { v: 0.16, p: p * (0.9 + Math.random() * 0.25), x: n.x, z: n.z }), i * 85); }
export const react = (n, k) => { if (!n) return; if (k === 'poor') n.shake = 0.5; else n.nod = 0.7; if (n.c[k]) speak(n, other(n.id, n.c[k])); };

G.folk = [];
export function addFolk(id, x, z, yaw, o = {}) {
  const c = CAST[id], a = G.arena, rig = Rig.get('folk_' + id, FOLK[id]), n = { id, c, x, z, yaw, h: c.h, rig, t: Math.random() * 6, near: 0, look: 0, nod: 0, shake: 0, talk: 0, ...o };
  a.obs.push({ x, z, r: c.r, y: a.hAt(x, z), h: 3 }); a.nav(); rig.scale = c.s; rig.u.uGlow.value = 0.45; rig.x = x; rig.z = z; rig.yaw = yaw; rig.base = a.hAt(x, z) + (o.lift || 0); rig.zero(); FOLK[id].pose(rig, n); for (const b of rig.names) rig.snap(b); rig.update(0.001); G.folk.push(n); return n;
}
export function clearFolk() { if (G.folk.length) R.zoomT = 1; for (const n of G.folk) n.rig.free(); G.folk.length = 0; G.ui?.hush?.(); }
export function tickFolk(dt) {
  const p = G.player, still = G.swap || G.cutscene || G.mode === 'title';
  // lean the camera toward whoever is waiting, and a little closer once you stand together
  if (G.folk.length && !still) { const n = G.folk[0], d = hypot(p.x - n.x, p.z - n.z); if (G.mode === 'run') { G.camTarget ||= { x: n.x, z: n.z, w: 0 }; G.camTarget.w = damp(G.camTarget.w, d < 11 ? 0.45 : 0.2, 3, dt); R.zoomT = d < 4.2 ? 0.8 : 0.96; } }
  for (const n of G.folk) {
    const dx = p.x - n.x, dz = p.z - n.z, d = hypot(dx, dz); n.t += dt; n.nod = Math.max(0, n.nod - dt); n.shake = Math.max(0, n.shake - dt); n.talk = Math.max(0, n.talk - dt);
    if (G.ui.sp?.n === n && d > 9) G.ui.hush(); n.near = damp(n.near, d < (n.see || 5.5) ? 1 : 0, 5, dt); let a = Math.atan2(dx, dz) - n.yaw; a = Math.atan2(Math.sin(a), Math.cos(a)); n.look = damp(n.look, a, 6, dt);
    if (!still && !n.hi && d < (n.see || 5.5) * 0.8) { n.hi = 1; speak(n, n.hail || lineOf(n.id)); }
    n.rig.rate = 14; n.rig.zero(); FOLK[n.id].pose(n.rig, n); n.rig.update(dt); fx.pool(n.x, n.z, 2.6, warm, 0.14);
  }
}
/** everyone you have met keeps their own corner of the Lamphouse */
export function settleFolk() { for (const id in CAST) { const h = CAST[id].home; if (h && known(id)) addFolk(id, h[0], h[1], h[2], { see: 4.2, work: id === 'hobb', hail: id === 'quill' && !G.save.runs ? 'Ah. You lit. The Descent is that way. The rest can wait.' : '' }); } }
/** the first night somebody new is home, say so once */
export function newcomer() { for (const id in CAST) { const m = said(id), c = CAST[id]; if (c.home && m.met && !m.home) { m.home = 1; store(); return c; } } return null; }
