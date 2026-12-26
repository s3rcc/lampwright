// How a run ended. A victory is a wide window with the Sun over it, a defeat a dark one with the way you came; the lines of
// both are told one after another, and in a shared run everybody can look at everybody's. screens/summary.js opens them.
import { css } from '../../core/utils.js';
import { REALM_ORDER, ROOMS_PER_REALM } from '../../constants/rooms.js';
import { BOONS, SLOTS, STARS } from '../../game/boons.js';
import { DEF } from '../../game/foes/registry.js';
import { HEROES } from '../../game/heroes.js';
import { DIFF } from '../../game/rules.js';
import { num, tr } from '../../lang/index.js';
import { REALMS } from '../../world/realms.js';
import { img, markup, pic, scene, time } from '../parts.js';

/**
 * every line there is. says: how its number is written, if not plainly. shared: the same for all of a party, so nobody
 * is compared by it. most: having the most of it is an honour
 */
export const LINES = {
  time: { icon: 'clock', name: tr('ui.summary.time'), says: time, shared: true },
  rooms: { icon: 'chamber', name: tr('ui.summary.chambers'), shared: true },
  floors: { icon: 'spire', name: tr('ui.summary.floorsCleared'), shared: true },
  watches: { icon: 'lantern', name: tr('vigil.end.watches'), shared: true },
  legs: { icon: 'anchor', name: tr('voyage.end.legs'), shared: true },
  lvl: { icon: 'wick', name: tr('ui.summary.wicksGained'), shared: true },
  kills: { icon: 'skull', name: tr('ui.summary.foesFelled'), most: true },
  dealt: { icon: 'might', name: tr('ui.summary.damageDealt'), most: true },
  taken: { icon: 'claw', name: tr('ui.summary.damageTaken') },
  streak: { icon: 'ember', name: tr('ui.summary.longestBlaze'), most: true },
  flawless: { icon: 'shield', name: tr('ui.summary.chambersUnhurt'), most: true },
  gold: { icon: 'gold', name: tr('ui.summary.glintsFound') },
  assists: { icon: 'twins', name: tr('ui.summary.assists'), most: true },
  downs: { icon: 'still', name: tr('ui.summary.timesFallen') },
};
export const ALL = 'all'; // the page where everybody stands side by side

const says = (k, v) => (v === undefined ? '–' : (LINES[k].says || num)(v));

/** the ids of those who have the most of something; nobody, if nobody has any or all have the same */
export function topOf(k, people) {
  if (!LINES[k].most || people.length < 2) return [];
  const l = people.map((a) => a[k] ?? 0);
  const best = Math.max(...l);
  return best > 0 && l.some((v) => v < best) ? people.filter((a) => a[k] === best).map((a) => a.id) : [];
}

// ------------------------------------------------------------ when each piece comes, in seconds
const FIRST = 0.55;
const SLOW = 0.36; // between the three that count most
const QUICK = 0.21;

/** hands out the moments one after another */
function clock() {
  let at = FIRST;
  return (gap) => {
    const t = at;
    at += gap;
    return `--t:${t.toFixed(2)}s`;
  };
}

// ------------------------------------------------------------ the pieces
const figure = (a) => pic(`f_${a.hid}_${a.asp}`, 'fig');

const crown = (best) => (best ? img('crown', '', 'best') : '');

const line = (k, a, o) => markup`
  <div class="ln rv ${o.lead ? 'lead' : ''} ${o.best ? 'top' : ''}" data-k="${k}" style="${o.at}">
    ${img(LINES[k].icon)}
    <span>${o.name || LINES[k].name}</span>
    ${crown(o.best)}
    <b>${says(k, a[k])}</b>
  </div>
`;

const kindling = (a) => {
  const of = Object.keys(SLOTS).map((k) => [k, a.boons.find((id) => BOONS[id].slot === k)]);
  if (!of.some(([, id]) => id)) return '';
  return markup`
    <div class="five">
      ${of
        .map(([k, id]) => {
          const S = id && STARS[BOONS[id].star];
          return markup`
            <span class="${id ? 'on' : ''}" style="--c:${S ? css(S.hex) : '#6b5a4c'}">
              <i class="medal">${img(k)}${S ? `<i class="bdg">${img(S.id)}</i>` : ''}</i>
              <small>${id ? BOONS[id].name : '–'}</small>
            </span>
          `;
        })
        .join('')}
    </div>
  `;
};

/** the way down as it was walked: a light for every chamber, red where it ended */
export const wayDown = (depth, at) => markup`
  <div class="trail rv" style="${at}" role="img" aria-label="${tr('ui.pause.chamberOf24', { depth })}">
    ${REALM_ORDER.map((id, r) => {
      const from = r * ROOMS_PER_REALM;
      return markup`
        <div class="${depth > from ? 'on' : ''}">
          <span>
            ${Array.from({ length: ROOMS_PER_REALM }, (_, i) => {
              const n = from + i + 1;
              return `<i class="${n < depth ? 'y' : n === depth ? 'now' : ''}" style="--i:${n}"></i>`;
            }).join('')}
          </span>
          <small>${REALMS[id].name}</small>
        </div>
      `;
    }).join('')}
  </div>
`;

/** the bosses of a climb, those that are down in light */
export const stair = (order, down, at) => markup`
  <div class="faces rv" style="${at}">
    ${order
      .map(
        (id, i) =>
          `<span class="${i < down ? 'ok' : 'no'}">${pic(id === 'twins' ? 'cinder' : id)}<i>${i + 1}</i></span>`,
      )
      .join('')}
  </div>
`;

/** the face of whoever ended it. Only a name is written down */
export const slayer = (name) => {
  const id = name && Object.keys(DEF).find((k) => DEF[k].name === name);
  return id ? pic(id, 'by') : '';
};

const whose = (people, who) => markup`
  <nav class="lookat" aria-label="${tr('ui.summary.whose')}">
    ${people
      .map(
        (a) =>
          markup`
            <button class="fellow ${a.id === who ? 'on' : ''}" data-a="who" data-v="${a.id}" data-snd="ui" aria-pressed="${a.id === who}">
              ${pic('h_' + a.hid)}<span>${a.name}</span>
            </button>
          `,
      )
      .join('')}
    <button class="fellow ${who === ALL ? 'on' : ''}" data-a="who" data-v="${ALL}" data-snd="ui" aria-pressed="${who === ALL}">
      ${img('ledger')}<span>${tr('ui.summary.sideBySide')}</span>
    </button>
  </nav>
`;

const sideBySide = (people, lines) => markup`
  <table class="beside" style="--n:${people.length}">
    <thead>
      <tr>
        <td></td>
        ${people.map((a) => `<th scope="col">${pic('h_' + a.hid)}<span>${a.name}</span></th>`).join('')}
      </tr>
    </thead>
    <tbody>
      ${lines
        .filter((k) => !LINES[k].shared)
        .map((k) => {
          const best = topOf(k, people);
          return markup`
            <tr>
              <th scope="row">${img(LINES[k].icon)}<span>${LINES[k].name}</span></th>
              ${people
                .map((a) => `<td class="${best.includes(a.id) ? 'top' : ''}"><b>${says(k, a[k])}</b></td>`)
                .join('')}
            </tr>
          `;
        })
        .join('')}
    </tbody>
  </table>
`;

/** the numbers of one hero */
function oneHero(run, a, people, next) {
  const row = (k, lead) =>
    line(k, LINES[k].shared ? run : a, {
      lead,
      at: next(lead ? SLOW : QUICK),
      best: topOf(k, people).includes(a.id),
      name: run.names?.[k],
    });
  const way = run.way ? run.way(next(SLOW * 2)) : '';
  const lead = run.lead.map((k) => row(k, true)).join('');
  const rest = run.rest.map((k) => row(k)).join('');
  const who =
    people.length > 1
      ? markup`
          <p class="as">
            <b>${HEROES[a.hid].name}</b> ${HEROES[a.hid].aspects.find((q) => q.id === a.asp)?.name || ''}
          </p>
        `
      : '';
  return `${way}${who}<div class="lns first">${lead}</div><div class="lns">${rest}</div>${kindling(a)}`;
}

/**
 * run: { won, diff, title, text, by a face, best, way(at), left a tall picture that stands for the hero where there is room, lead, rest and names of the
 * lines, the numbers all share, ash, shards, go }. S: { who, done }
 */
export function endView(run, people, S) {
  const next = clock();
  const a = people.find((q) => q.id === S.who);
  const party = people.length > 1;
  const page = a ? oneHero(run, a, people, next) : sideBySide(people, [...run.lead, ...run.rest]);
  const D = DIFF[run.diff];
  return markup`
    <div class="end panel ${run.won ? 'won' : 'lost'} ${party ? 'party' : ''} ${S.done ? 'done' : ''}" tabindex="-1" autofocus>
      <div class="sky ${run.left ? 'tall' : ''}" aria-hidden="true">
        ${run.left || ''}${scene(run.won ? 'dawn' : 'night')}
        <div class="figs">${(run.won ? people : [a || people[0]]).map((q) => `<span class="${q === a || !a ? 'on' : ''}">${figure(q)}</span>`).join('')}</div>
      </div>
      <header>
        <h1>${run.title}</h1>
        <p>${run.by || ''}<span>${run.text} <em style="--c:${css(D.c)}">${D.name}</em></span></p>
      </header>
      ${party ? whose(people, S.who) : ''}
      <div class="told scroll">${page}</div>
      <footer>
        <div class="gain rv" style="${next(QUICK)}">
          <span>${img('ash')}${tr('ui.summary.ash', { ash: run.ash })}</span>
          <span>${img('shard')}${tr('ui.summary.starshard', { n: run.shards })}</span>
        </div>
        <button class="btn big" data-a="ok">${run.go}</button>
      </footer>
    </div>
  `;
}
