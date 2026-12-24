// The cards of everybody in a shared run, this player's first: face, life, damage dealt, kills, deaths and assists,
// and what is happening to them. What burns or freezes on a card is painted in card-fx.js.
import { G } from '../../core/state.js';
import { clamp, css } from '../../core/utils.js';
import { AFF } from '../../game/afflict.js';
import { tier } from '../../game/growth.js';
import { TALLY, ailsOf } from '../../game/tally.js';
import { link, named } from '../../net/link.js';
import { net } from '../../net/coop/index.js';
import { compact, num, tr } from '../../lang/index.js';
import { $, el, img, markup, pic } from '../parts.js';
import { change, pop } from '../page.js';
import { panel } from '../panel.js';
import { createCardFx } from './card-fx.js';
import { hearFrom } from './voice.js';

const LOW = 0.3; // share of life under which the bar beats, as on the big one
const COMBO = 3; // foes in a row from which the number shows, as beside the fight

const cards = new Map(); // player id -> { row, fx, and what it shows }
let party = null;

export function buildCards(dock) {
  party = panel('mates', { icon: 'twins', title: tr('online.hud.party') });
  dock.prepend(party.el);
}

const createCard = () => {
  const row = el(markup`
    <div class="pn-r mate">
      <span class="bust"></span>
      <canvas></canvas>
      <span class="nm"></span><small class="now"><b class="combo" hidden></b><span class="ails"></span><span class="st"></span></small>
      <div class="score" role="img" hidden>
        ${img('might')}<b class="dealt"></b><em>${tr('online.hud.kda')}</em><b class="kda"></b>
      </div>
      <i class="hp"><u></u></i>
    </div>
  `);
  party.body.append(row);
  return { row, fx: createCardFx($('canvas', row), $('.bust', row)) };
};

const cardOf = (id) => {
  if (!cards.has(id)) cards.set(id, createCard());
  return cards.get(id);
};

/** the hero of this screen, told the way friends are */
function myself() {
  const p = G.player;
  const me = {
    id: link.me,
    me: true,
    name: named(),
    hid: p.hid,
    asp: p.aspect,
    hp: p.hp,
    maxHp: p.maxHp,
    dead: p.dead,
    raised: p.raised || 0,
    seen: true,
    place: net.here,
  };
  for (const k in TALLY) me[k] = TALLY[k]();
  return me;
}

const doing = (f) => {
  if (f.dead) return tr('online.hud.down');
  if (!f.seen) return f.place < 0 ? tr('online.hud.onTheWay') : tr('online.hud.elsewhere');
  if (net.live && net.gate.votes.has(f.id)) return tr('online.hud.ready');
  if (f.busy) return tr('online.hud.choosing');
  return f.me ? tr('online.room.you') : '';
};

/** who it is */
function face(c, f) {
  change(c, 'name', f.name, (v) => ($('.nm', c.row).textContent = v));
  change(c, 'hid', f.hid, (v) => ($('.bust', c.row).innerHTML = v ? pic('h_' + v) : ''));
  change(c, 'col', css(f.asp?.c ?? 0xffc65a), (v) => c.row.style.setProperty('--c', v));
  change(c, 'doing', doing(f), (v) => ($('.st', c.row).textContent = v));
  change(c, 'loud', !f.me && !!hearFrom(f), (v) => c.row.classList.toggle('loud', v));
}

/** a lost blow of life shakes the card for a moment */
const flinch = (row) =>
  row.animate(
    [
      { transform: 'translateX(-4px)', backgroundColor: '#ff405880' },
      { transform: 'translateX(3px)' },
      { transform: 'none' },
    ],
    { duration: 220, easing: 'ease-out' },
  );

function life(c, f) {
  const share = clamp(f.hp / f.maxHp, 0, 1);
  const was = c.hp;
  change(c, 'hp', Math.round(share * 50), (v) => {
    $('.hp u', c.row).style.transform = `scaleX(${v / 50})`;
    if (v < was && !G.settings.reduced) flinch(c.row);
  });
  change(c, 'dead', !!f.dead, (v) => c.row.classList.toggle('down', v));
  change(c, 'low', !f.dead && share < LOW, (v) => c.row.classList.toggle('low', v));
}

/** what they have done in this run; in the house there is nothing to tell */
function tally(c, f) {
  const on = G.mode === 'run' && f.place !== 0;
  const { dealt, kills, downs, assists } = f;
  change(c, 'on', on, (v) => ($('.score', c.row).hidden = !v));
  if (!on) return;
  change(c, 'dealt', compact(dealt), (v) => ($('.dealt', c.row).textContent = v));
  change(c, 'kda', `${kills}/${downs}/${assists}`, (v) => ($('.kda', c.row).textContent = v));
  change(c, 'said', `${c.dealt} ${c.kda}`, () => {
    $('.score', c.row).setAttribute('aria-label', tr('online.hud.tally', { dealt: num(dealt), kills, downs, assists }));
  });
}

function combo(c, f) {
  const n = f.dead || f.streak < COMBO ? 0 : f.streak;
  change(c, 'streak', n, (v) => {
    const e = $('.combo', c.row);
    e.hidden = !v;
    e.textContent = v;
    c.row.dataset.t = tier({ streak: v });
    if (v && !G.settings.reduced) pop(e);
  });
}

function ails(c, f) {
  change(c, 'ails', f.dead ? 0 : f.ails, (v) => {
    $('.ails', c.row).innerHTML = ailsOf(v)
      .map((id) => img(AFF[id].icon, css(AFF[id].c)))
      .join('');
  });
}

function drawCard(f) {
  const c = cardOf(f.id);
  face(c, f);
  life(c, f);
  tally(c, f);
  combo(c, f);
  ails(c, f);
  c.fx.draw({
    dead: c.dead,
    raised: f.raised,
    ails: ailsOf(c.ails),
    heat: tier({ streak: c.streak }),
    still: G.settings.reduced,
    hidden: party.folded,
  });
}

/** once a frame; on: in a room, and not on the title */
export function drawCards(on) {
  const friends = on ? [...net.friends.values()] : [];
  const all = friends.length ? [myself(), ...friends] : [];
  for (const id of cards.keys()) if (!all.some((f) => f.id === id)) forgetCard(id);
  party.show(all.length > 0);
  if (!all.length) return;
  all.forEach(drawCard);
  party.count(`${all.filter((f) => !f.dead).length}/${all.length}`);
}

export function forgetCard(id) {
  cards.get(id)?.row.remove();
  cards.delete(id);
}
