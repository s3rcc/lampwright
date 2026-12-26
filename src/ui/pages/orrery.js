// The Orrery: stones that make every Lampwright stronger for good. Each fills sockets of one great mechanism, which stands
// on the left with everything in its place; the same stones lie in a list on the right.
import { G } from '../../core/state.js';
import { store } from '../../core/save.js';
import { audio } from '../../core/audio.js';
import { CARDS } from '../../game/meta.js';
import { tr } from '../../lang/index.js';
import { part, seg } from '../frame.js';
import { FIGURE } from './figure.js';
import { bold, chip, chips, img, markup, price } from '../parts.js';

const WIDEST = 24;
const MORE = '+'; // stands for one more socket, among the names of the stones
const INNER = 5; // so many stones run on the inner ring

/** where every stone stands, in % of the mechanism, and to which side its name goes */
const PLACES = (() => {
  const ids = [...Object.keys(CARDS), MORE];
  const ring = (l, r, turn) =>
    l.map((id, i) => {
      const a = ((i + turn) / l.length) * Math.PI * 2;
      const x = Math.sin(a);
      return [id, { x: 50 + x * r, y: 50 - Math.cos(a) * r, side: x > 0 ? 'r' : 'l', in: r < 40 }];
    });
  return Object.fromEntries([...ring(ids.slice(0, INNER), 25, 0.5), ...ring(ids.slice(INNER), 46, 0.5)]);
})();

const effect = (c) =>
  chips(c) +
  (c.wick ? chip('wick', '1', tr('menus.cards.revive'), 'good') : '') +
  (c.gold ? chip('gold', '+' + c.gold, tr('menus.cards.toStart'), 'good') : '');

const dots = (n) => `<span class="dots">${'<i></i>'.repeat(n)}</span>`;

export function orreryPage(draw) {
  const s = G.save;
  const used = () => s.equipped.reduce((a, c) => a + CARDS[c].cost, 0);
  const widened = () => s.capacity >= WIDEST;
  const upc = () => 1 + ((s.capacity - 10) >> 1);
  let sel = s.equipped[0] || 'hearth';
  let kind = 'all';

  /** set: in the mechanism, own: could be set, full: no room for it, buy: can be paid, poor: cannot */
  const state = (k) => {
    if (k === MORE) return widened() ? 'set' : s.shards >= upc() ? 'buy' : 'poor';
    const c = CARDS[k];
    if (s.equipped.includes(k)) return 'set';
    if (s.cards.includes(k)) return used() + c.cost <= s.capacity ? 'own' : 'full';
    return s.ash >= c.ash ? 'buy' : 'poor';
  };
  const cost = (k) => (k === MORE ? price('shard', upc(), s.shards) : price('ash', CARDS[k].ash, s.ash));
  const KIND = {
    all: [tr('menus.cards.all'), () => true],
    set: [tr('menus.cards.set'), (k) => state(k) === 'set'],
    free: [tr('menus.cards.available'), (k) => ['own', 'buy'].includes(state(k))],
  };
  const stones = Object.keys(CARDS);

  const sockets = () => markup`
    <div class="sockets">
      <b>${tr('menus.cards.ofSockets', { n: used(), capacity: s.capacity })}</b>
      <span>${Array.from({ length: s.capacity }, (_, i) => `<i class="${i < used() ? 'y' : ''}"></i>`).join('')}</span>
    </div>
  `;

  /** the drawing behind the stones: rings, the square and the circle of a figure, and a spoke to every stone that is set */
  const drawing = () => {
    const ticks = Array.from({ length: 72 }, (_, i) => {
      const a = (i / 72) * Math.PI * 2;
      const r = i % 6 ? 48.4 : 47.4;
      const at = (q) => `${(50 + Math.sin(a) * q).toFixed(2)} ${(50 - Math.cos(a) * q).toFixed(2)}`;
      return `M${at(r)}L${at(49.4)}`;
    }).join('');
    const spokes = Object.entries(PLACES)
      .map(([k, p]) => {
        const on = k === sel ? 'sel' : k !== MORE && s.equipped.includes(k) ? 'y' : '';
        return on ? `<path class="${on}" d="M50 50L${p.x.toFixed(2)} ${p.y.toFixed(2)}"/>` : '';
      })
      .join('');
    return markup`
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <g class="turns"><path d="${ticks}"/><circle cx="50" cy="50" r="49.4"/></g>
        <circle cx="50" cy="50" r="46"/>
        <circle cx="50" cy="50" r="25"/>
        <path class="fig" d="M12 14.6H88V90.6H12ZM50 4V96M4 50H96M50 25L71.7 62.5H28.3ZM50 75L71.7 37.5H28.3Z"/>
        ${FIGURE}${spokes}
      </svg>
    `;
  };

  const say = (k) => {
    const st = state(k);
    if (k === MORE) return st === 'set' ? tr('menus.cards.fullyWidened') : cost(k);
    if (st === 'set') return tr('menus.cards.set');
    if (st === 'own') return tr('menus.cards.setIt');
    return st === 'full' ? tr('menus.cards.noRoom') : cost(k);
  };
  const nameOf = (k) => (k === MORE ? tr('menus.cards.oneMoreSocket') : CARDS[k].name);
  const iconOf = (k) => (k === MORE ? 'orrery' : CARDS[k].ic);

  const mechanism = () => markup`
      <div class="mech">
        ${drawing()}
        ${Object.entries(PLACES)
          .map(
            ([k, p]) =>
              markup`
                <button class="node s-${state(k)} ${p.side} ${p.in ? 'in' : ''} ${sel === k ? 'on' : ''}" data-a="see" data-v="${k}" data-snd="ui" style="left:${p.x.toFixed(2)}%;top:${p.y.toFixed(2)}%" aria-label="${nameOf(k)}" aria-pressed="${sel === k}">
                  ${img(iconOf(k))}
                  <span><b>${nameOf(k)}</b><small>${say(k)}</small></span>
                </button>
              `,
          )
          .join('')}
      </div>
    `;

  const row = (k) => {
    const st = state(k);
    const no = st === 'poor' || st === 'full' || (k === MORE && st === 'set');
    return markup`
      <div class="stone s-${st} ${sel === k ? 'on' : ''}" ${k === MORE || KIND[kind][1](k) ? '' : 'hidden'}>
        <button class="what" data-a="see" data-v="${k}" data-snd="ui" aria-pressed="${sel === k}">
          ${img(iconOf(k))}
          <span>
            <b>${nameOf(k)}${k === MORE ? '' : dots(CARDS[k].cost)}</b>
            <span class="chs">${k === MORE ? tr('menus.cards.upTo', { n: WIDEST }) : effect(CARDS[k])}</span>
          </span>
        </button>
        <button class="do" data-a="c" data-v="${k}" ${no ? 'aria-disabled="true"' : ''} aria-label="${nameOf(k)}: ${st}">
          ${st === 'set' && k !== MORE ? img('check') : ''}${say(k)}
        </button>
      </div>
    `;
  };

  const detail = () => {
    const st = state(sel);
    const words = {
      set: tr('menus.cards.takeDown'),
      own: tr('menus.cards.setIt'),
      full: tr('menus.cards.noRoom'),
      buy: `${tr('menus.cards.unlock')} ${cost(sel)}`,
      poor: `${tr('menus.cards.unlock')} ${cost(sel)}`,
    };
    const more = sel === MORE;
    const c = CARDS[sel];
    const deed =
      more && st === 'set'
        ? `<span class="done">${img('check')}${tr('menus.cards.fullyWidened')}</span>`
        : markup`
          <button class="btn" data-a="c" data-v="${sel}" ${st === 'poor' || st === 'full' ? 'disabled' : ''}>${words[st]}</button>
          ${st === 'poor' || st === 'full' ? `<small>${st === 'full' ? tr('menus.cards.yoursButThereAre') : more ? tr('menus.cards.needShards') : tr('menus.cards.fallAndBringHome')}</small>` : ''}
        `;
    return markup`
      ${img(iconOf(sel), '', 'xl')}
      <div>
        <small>${more ? '' : tr('menus.cards.fills', { n: c.cost, capacity: s.capacity })}</small>
        <h3>${more ? tr('menus.cards.widenTheOrrery') : c.name}</h3>
        <p>${more ? tr('menus.cards.oneMoreSocketFor') : bold(c.d)}</p>
      </div>
      <div class="deed0">${deed}</div>
    `;
  };

  const view = () => markup`
    <div class="pg orr">
      <div class="join scroll">
        <section class="sky">${sockets()}${mechanism()}</section>
        <section class="well vault">
          ${part(0, tr('menus.cards.vault'))}
          ${seg(
            'kind',
            Object.entries(KIND).map(([k, [name, test]]) => [k, name, stones.filter(test).length]),
            kind,
          )}
          <div class="stones scroll">${[...stones, MORE].map(row).join('')}</div>
        </section>
      </div>
      <div class="detail">${detail()}</div>
    </div>
  `;

  const done = () => {
    G.player.recalc();
    G.player.hp = G.player.maxHp;
    store();
  };
  const widen = () => {
    s.shards -= upc();
    s.capacity++;
  };
  return {
    view,
    on: {
      see: (k) => {
        sel = k;
        draw();
      },
      kind: (k) => {
        kind = k;
        draw();
      },
      /** the stone's own button: set it, take it down, or pay for it */
      c: (k) => {
        const st = state(k);
        sel = k;
        if (st === 'poor' || st === 'full' || (k === MORE && st === 'set')) {
          audio.play('uiNo', { v: 0.4 });
        } else {
          if (k === MORE) {
            widen();
          } else if (st === 'set') {
            s.equipped = s.equipped.filter((q) => q !== k);
          } else {
            if (st === 'buy') {
              s.ash -= CARDS[k].ash;
              s.cards.push(k);
            }
            if (used() + CARDS[k].cost <= s.capacity) s.equipped.push(k);
          }
          done();
        }
        draw();
      },
    },
  };
}
