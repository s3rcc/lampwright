// What shows over the game while friends are here: their list, name tags, who is ready, and the call for help.
import { G } from '../../core/state.js';
import { R } from '../../render/renderer.js';
import { clamp, css } from '../../core/utils.js';
import { link } from '../../net/link.js';
import { net } from '../../net/coop/index.js';
import { tr } from '../../lang/index.js';
import { ui } from '../ui.js';
import { $, el, markup } from '../parts.js';
import { panel } from '../panel.js';
import { free, box } from '../room.js';
import { input } from '../../core/input.js';
import { hearFrom, mix } from './voice.js';

const SAY = 5000; // ms a line stays over somebody's head
const TAG = [52, 17]; // half the width and height of a name tag

const rows = new Map(); // player id -> { tag, row, and what they show }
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
  L.mates = panel('mates', { icon: 'twins', title: tr('online.hud.friends') });
  $('#hud .dock').prepend(L.mates.el);
  L.chat = panel('chat', { icon: 'bell', title: tr('online.hud.chat'), small: true });
  L.chat.rows(markup`
    <div class="log" role="log" aria-live="polite"></div>
    <form><input type="text" maxlength="160" placeholder="${tr('online.hud.say')}" aria-label="${tr('online.hud.chat')}" autocomplete="off"></form>
    <div class="tools">
      <button type="button" data-n="talk">${tr('online.hud.write')} <kbd>Enter</kbd></button>
      <button type="button" data-n="mic" aria-pressed="false">${tr('online.hud.voiceOff')} <kbd>V</kbd></button>
      <span class="tip">${tr('online.hud.point')} <kbd>G</kbd></span>
    </div>
  `);
  root.append(L.chat.el);
  return L.chat;
}

/** write to the page only when something has changed */
const set = (e, k, v, f) => {
  if (e[k] === v) return;
  e[k] = v;
  f(v);
};

const rowOf = (f) => {
  let t = rows.get(f.id);
  if (t) return t;
  t = {
    tag: el('<div class="tag2"><b></b><i><u></u></i><span hidden></span></div>'),
    row: el('<div class="pn-r mate"><span></span><b></b><i><u></u></i></div>'),
  };
  rows.set(f.id, t);
  L.tags.append(t.tag);
  L.mates.body.append(t.row);
  return t;
};

const doing = (f) => {
  if (f.dead) return tr('online.hud.down');
  if (!f.seen) return f.place < 0 ? tr('online.hud.onTheWay') : tr('online.hud.elsewhere');
  if (net.live && net.gate.votes.has(f.id)) return tr('online.hud.ready');
  return f.busy ? tr('online.hud.choosing') : '';
};

function mate(f, put) {
  const t = rowOf(f);
  const both = [t.tag, t.row];
  set(t, 'name', f.name, (v) => {
    $('b', t.tag).textContent = v;
    $('span', t.row).textContent = v;
  });
  set(t, 'col', css(f.asp?.c ?? 0xffc65a), (v) => both.forEach((e) => e.style.setProperty('--c', v)));
  set(t, 'hp', Math.round(clamp(f.hp / f.maxHp, 0, 1) * 50), (v) =>
    both.forEach((e) => ($('u', e).style.transform = `scaleX(${v / 50})`)),
  );
  set(t, 'doing', doing(f), (v) => {
    $('b', t.row).textContent = v;
  });
  set(t, 'dead', f.dead, (v) => both.forEach((e) => e.classList.toggle('down', v)));
  set(t, 'loud', !!hearFrom(f), (v) => both.forEach((e) => e.classList.toggle('loud', v)));
  set(t, 'seen', f.seen && !G.cine, (v) => {
    t.tag.hidden = !v;
  });
  if (!f.seen) return;
  // the interface is drawn larger on big screens, and a tag waits at the edge for a friend who is out of sight
  const z = ui.zoom || 1;
  const q = R.toScreen(f.x, (f.vy || 0) + 2.7, f.z);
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
    return left === null ? tr('online.hud.readyOf', { n, of }) : tr('online.hud.leavingIn', { n, of, left });
  }
  // a direct link takes a few seconds: say so, or the room looks empty
  const near = [...link.peers.values()].find((p) => !p.open);
  return near && !net.live ? tr('online.hud.connecting', { name: near.name }) : '';
};

function plea() {
  const p = net.plea();
  set(L.plea, '_k', p ? `${p.mine}${p.helped}${p.name || ''}` : '', (k) => {
    L.plea.hidden = !k;
    if (!k) return;
    $('b', L.plea).textContent = p.mine
      ? p.helped
        ? tr('online.hud.raisedBy')
        : tr('online.hud.youAreDown')
      : tr('online.hud.raising', { name: p.name });
    $('small', L.plea).textContent = p.mine ? (p.helped ? '' : tr('online.hud.canRaise')) : tr('online.hud.stayClose');
  });
  if (p) set(L.plea, '_d', Math.round(p.done * 100), (v) => ($('i', L.plea).style.transform = `scaleX(${v / 100})`));
}

export function tick() {
  const on = link.on && (G.mode === 'hub' || G.mode === 'run');
  set(root, '_on', on, (v) => {
    root.hidden = !v;
    L.chat.show(v);
    if (!v) L.mates.show(false);
    document.body.classList.toggle('together', v);
  });
  mix();
  if (!on) return;
  const put = [...(ui.badges || [])];
  for (const f of net.friends.values()) mate(f, put);
  L.mates.show(net.friends.size > 0);
  const up = [...net.friends.values()].filter((f) => !f.dead).length;
  L.mates.count(`${up}/${net.friends.size}`);
  // no room for a chat of its own over the thumbs or in a low window: it stands with the other panels there
  const place = input.touch || innerHeight / (ui.zoom || 1) < 540 ? $('#hud .dock') : root;
  if (L.chat.el.parentNode !== place) place.append(L.chat.el);
  set(L.ready, '_v', gateText(), (v) => {
    L.ready.hidden = !v;
    L.ready.textContent = v;
  });
  plea();
}

/** a line over a friend's head */
export function bubble(f, text) {
  const e = rows.get(f.id)?.tag;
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
  const t = rows.get(id);
  t?.tag.remove();
  t?.row.remove();
  rows.delete(id);
}
