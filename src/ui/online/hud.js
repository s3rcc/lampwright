// What shows over the game while friends are here: the players' cards, name tags, who is ready, and the call for help.
import { G } from '../../core/state.js';
import { R } from '../../render/renderer.js';
import { clamp, css } from '../../core/utils.js';
import { tallOf } from '../../game/spare/spares.js';
import { READY } from '../../constants/rooms.js';
import { ROOM_TYPES } from '../../game/run/room-types.js';
import { link } from '../../net/link.js';
import { net } from '../../net/coop/index.js';
import { tr } from '../../lang/index.js';
import { ui } from '../ui.js';
import { $, el, markup } from '../parts.js';
import { change } from '../page.js';
import { panel } from '../panel.js';
import { drawEmoji } from '../hud/emoji.js';
import { free, box } from '../room.js';
import { input } from '../../core/input.js';
import { buildCards, drawCards, forgetCard } from './cards.js';
import { hearFrom, mix } from './voice.js';

const SAY = 5000; // ms a line stays over somebody's head
const SHALLOW = 820; // height of a window in which the cards stand closer and the chat keeps to two lines
const TAG = [52, 17]; // half the width and height of a name tag

/** what the two buttons show on a phone, where words would take the screen */
const SIGN = {
  write: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v12h-9l-5 4.5V16H4Z"/></svg>',
  voice:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v10H9ZM6 10v2a6 6 0 0 0 12 0v-2M12 18v3M8 21h8"/></svg>',
};

const tags = new Map(); // player id -> { tag, and what it shows }
const L = {};
let root = null;

export function build() {
  root = el(markup`
    <div id="net" hidden>
      <div class="ready" role="status" hidden></div>
      <div class="plea" hidden><b></b><div><i></i></div><small></small></div>
      <div class="tags"></div>
    </div>
  `);
  $('#ui').insertBefore(root, $('#modals'));
  for (const k of ['ready', 'plea', 'tags']) L[k] = $('.' + k, root);
  buildCards($('#hud .dock'));
  L.chat = panel('chat', { icon: 'bell', title: tr('online.hud.chat'), fixed: true });
  L.chat.rows(markup`
    <div class="log" role="log" aria-live="polite"></div>
    <form><input type="text" maxlength="160" placeholder="${tr('online.hud.say')}" aria-label="${tr('online.hud.chat')}" autocomplete="off"></form>
    <div class="tools">
      <button type="button" data-n="talk"><span>${tr('online.hud.write')} </span>${SIGN.write}<kbd>Enter</kbd></button>
      <button type="button" data-n="mic" aria-pressed="false"><span>${tr('online.hud.voiceOff')} </span>${SIGN.voice}<kbd>V</kbd></button>
      <span class="tip">${tr('online.hud.point')} <kbd>G</kbd></span>
    </div>
  `);
  root.append(L.chat.el);
  return L.chat;
}

const tagOf = (f) => {
  let t = tags.get(f.id);
  if (t) return t;
  t = { tag: el('<div class="tag2"><b></b><i><u></u></i><span hidden></span></div>') };
  tags.set(f.id, t);
  L.tags.append(t.tag);
  return t;
};

/** the name over a friend's head */
function nameTag(f, put) {
  const t = tagOf(f);
  change(t, 'name', f.name, (v) => ($('b', t.tag).textContent = v));
  change(t, 'col', css(f.asp?.c ?? 0xffc65a), (v) => t.tag.style.setProperty('--c', v));
  change(t, 'hp', Math.round(clamp(f.hp / f.maxHp, 0, 1) * 50), (v) => {
    $('u', t.tag).style.transform = `scaleX(${v / 50})`;
  });
  change(t, 'dead', f.dead, (v) => t.tag.classList.toggle('down', v));
  change(t, 'loud', !!hearFrom(f), (v) => t.tag.classList.toggle('loud', v));
  change(t, 'seen', f.seen && !G.cine, (v) => (t.tag.hidden = !v));
  drawEmoji(t, t.tag, f);
  if (!f.seen) return;
  // the interface is drawn larger on big screens, and a tag waits at the edge for a friend who is out of sight
  const z = ui.zoom || 1;
  const q = R.toScreen(f.x, (f.vy || 0) + tallOf(f) + 0.5, f.z);
  const [w, h] = TAG;
  const [x, m] = free(q.x / z, q.y / z - h, w, h, 8, z, put);
  put.push(box(x, m, w, h));
  const y = m + h;
  t.tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
}

const gateText = () => {
  const { votes, of, left } = net.gate;
  if (net.live && votes.size && of) {
    const n = votes.size;
    if ([...votes.values()].includes(READY)) {
      const { ready, soon } = ROOM_TYPES[G.run.type].start;
      return left === null ? ready({ n, of }) : soon({ n, of, left });
    }
    return left === null ? tr('online.hud.readyOf', { n, of }) : tr('online.hud.leavingIn', { n, of, left });
  }
  // a direct link takes a few seconds: say so, or the room looks empty
  const near = [...link.peers.values()].find((p) => !p.open);
  return near && !net.live ? tr('online.hud.connecting', { name: near.name }) : '';
};

/** a heading and a line below it: somebody is held by a foe, or has fallen */
const pleaText = (p) => {
  if (p.held) {
    return p.mine
      ? [tr('online.hud.youAreHeld', { foe: p.foe }), tr('online.hud.canFree')]
      : [tr('online.hud.isHeld', { name: p.name }), tr('online.hud.strikeIt', { foe: p.foe })];
  }
  if (!p.mine) return [tr('online.hud.raising', { name: p.name }), tr('online.hud.stayClose')];
  return p.helped ? [tr('online.hud.raisedBy'), ''] : [tr('online.hud.youAreDown'), tr('online.hud.canRaise')];
};

function plea() {
  const p = net.plea();
  change(L.plea, '_k', p ? pleaText(p).join('|') : '', (k) => {
    L.plea.hidden = !k;
    if (!k) return;
    [$('b', L.plea).textContent, $('small', L.plea).textContent] = pleaText(p);
  });
  if (p) change(L.plea, '_d', Math.round(p.done * 100), (v) => ($('i', L.plea).style.transform = `scaleX(${v / 100})`));
}

export function tick() {
  const on = link.on && (G.mode === 'hub' || G.mode === 'run');
  change(root, '_on', on, (v) => {
    root.hidden = !v;
    L.chat.show(v);
    document.body.classList.toggle('together', v);
  });
  mix();
  drawCards(on);
  if (!on) return;
  const put = [...(ui.badges || [])];
  for (const f of net.friends.values()) nameTag(f, put);
  const height = innerHeight / (ui.zoom || 1);
  change(root, '_low', height < SHALLOW, (v) => document.body.classList.toggle('shallow', v));
  // in a low window it stands with the other panels. For fingers it has a corner of its own on the right (online.css)
  const place = !input.touch && height < 540 ? $('#hud .dock') : root;
  if (L.chat.el.parentNode !== place) place.append(L.chat.el);
  change(L.ready, '_v', gateText(), (v) => {
    L.ready.hidden = !v;
    L.ready.textContent = v;
  });
  plea();
}

/** a line over a friend's head */
export function bubble(f, text) {
  const e = tags.get(f.id)?.tag;
  if (!e) return;
  const s = $('span', e);
  s.textContent = text;
  s.hidden = false;
  clearTimeout(e._t);
  e._t = setTimeout(() => {
    s.hidden = true;
  }, SAY);
}

export function forget(id) {
  tags.get(id)?.tag.remove();
  tags.delete(id);
  forgetCard(id);
}
