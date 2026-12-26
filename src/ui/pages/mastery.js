// The Brazier: what your Lampwright has learned for good, the Nova they carry, and what else a descent may teach them.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { css } from '../../core/utils.js';
import { HEROES, NODES, inWords, mine, movesOf, nodeState, novaOf, novasOf } from '../../game/heroes.js';
import { tr } from '../../lang/index.js';
import { bold, chip, chips, img, markup, pic, price } from '../parts.js';
import { become } from './heroes.js';

const no = () => audio.play('uiNo', { v: 0.4 });

export function masteryPage(draw) {
  const s = G.save;
  const id = s.hero;
  const h = HEROES[id];
  const M = mine(id);
  const m = movesOf(id);
  const all = h.mastery.flatMap((b) => b.nodes);
  const node = (k) => all.find((n) => n.id === k);
  let sel = (all.find((n) => nodeState(id, n) === 'next') || all[0]).id;
  let tab = 'learn';
  const st = (n) => {
    const q = nodeState(id, n);
    return q === 'next' && s.ash < n.ash ? 'poor' : q;
  };

  /** what can be done with the one that is chosen */
  const deed = (n) => {
    const q = st(n);
    if (q === 'have') return `<span class="done">${img('check')}${tr('heroPages.masteryPage.learnedForGood')}</span>`;
    return `<button class="btn" data-a="learn" ${q === 'next' ? '' : 'disabled'}>${tr('heroPages.masteryPage.learn')} ${price('ash', n.ash, s.ash)}</button>`;
  };
  /** a Nova is chosen by its own id; any other id is a node */
  const novaDeed = (n) =>
    n.id === novaOf(id).id
      ? `<span class="done">${img('check')}${tr('heroPages.masteryPage.lit')}</span>`
      : `<button class="btn" data-a="nova" data-v="${n.id}" disabled>${img('lock')}${tr('heroPages.masteryPage.lightIt')}</button>`;
  const detail = () => {
    const nova = h.novas[sel];
    const n = nova || node(sel);
    return markup`
      ${img(n.icon, '', 'xl')}
      <div>
        <h3 class="run">${n.name}</h3>
        <div class="tells runy">
          <p>${bold(nova ? n.d : inWords(m, n.d))}</p>
          ${nova ? `<span class="chs">${n.chips.map((t) => chip(...t)).join('')}</span>` : ''}
        </div>
      </div>
      <div class="deed0">${nova ? novaDeed(n) : deed(n)}</div>
    `;
  };

  const one = (n) => {
    const q = st(n);
    const what =
      n.id === 'c3'
        ? `<small class="run">${tr('heroPages.masteryPage.newNova')}</small>`
        : chips(n)
          ? `<span class="chs run">${chips(n)}</span>`
          : `<small class="dd run">${bold(inWords(m, n.d))}</small>`;
    return markup`
      <button class="nd s-${q} ${sel === n.id ? 'on' : ''}" data-a="n" data-v="${n.id}" data-snd="ui" aria-pressed="${sel === n.id}">
        <i>${img(q === 'far' ? 'lock' : n.icon)}</i>
        <span><b class="run">${n.name}</b>${what}</span>
        <em>${q === 'have' ? img('check') : price('ash', n.ash, s.ash)}</em>
      </button>
    `;
  };

  /** both Novas in small: which one is lit */
  const pinnacle = () => {
    const own = novasOf(id);
    const cur = novaOf(id).id;
    return markup`
      <aside class="well pinna">
        <h4 class="part"><span>${tr('heroPages.masteryPage.nova')}</span></h4>
        ${Object.values(h.novas)
          .map((n) => {
            const o = own.includes(n.id);
            const say =
              cur === n.id
                ? `${img('check')}${tr('heroPages.masteryPage.lit')}`
                : o
                  ? tr('heroPages.masteryPage.lightIt')
                  : tr('heroPages.masteryPage.comesWith', { name: node('c3').name });
            return markup`
              <button class="nv ${cur === n.id ? 'on' : ''} ${o ? '' : 'lk'} ${sel === n.id ? 'sel' : ''}" data-a="nova" data-v="${n.id}">
                ${img(n.icon)}
                <span><b class="run">${n.name}</b><small class="run">${say}</small></span>
              </button>
            `;
          })
          .join('')}
      </aside>
    `;
  };

  const learn = () =>
    markup`
      <div class="learn">
        <div class="well tree scroll">
          <div class="tiers">
            <span></span>${[1, 2, 3].map((n) => `<b>${tr('heroPages.masteryPage.tier', { n })}</b>`).join('')}
          </div>
          ${h.mastery
            .map(
              (b) =>
                `<section class="br"><h4>${img(b.icon)}<span>${b.name}</span></h4>${b.nodes.map(one).join('')}</section>`,
            )
            .join('')}
        </div>
        ${pinnacle()}
        <div class="detail">${detail()}</div>
      </div>
    `;
  const below = () =>
    markup`
      <div class="below scroll">
        <section>
          <h4>${img('wick')}${tr('heroPages.masteryPage.callings')} <small>${tr('heroPages.masteryPage.chooseOneAtWick')}</small></h4>
          <div class="calls">
            ${Object.values(h.callings)
              .map((c) => {
                const l = Object.values(c.steps);
                const cap = l.find((q) => q.cap);
                return markup`
                  <div style="--c:${css(c.c)}">
                    ${img(c.icon)}
                    <span>
                      <b>${c.name}</b>
                      <p>${inWords(m, l[0].d)}</p>
                      <p>${tr('heroPages.masteryPage.atWick12', { d: inWords(m, cap.d) })}</p>
                    </span>
                  </div>
                `;
              })
              .join('')}
          </div>
        </section>
        <section>
          <h4>${img('temper')}${tr('heroPages.masteryPage.techniques')} <small>${tr('heroPages.masteryPage.upToThreeA')}</small></h4>
          <div class="techs">
            ${m.techs
              .map(
                (t) => `<div>${img(t.icon)}<span><b>${t.name}</b><small>${bold(inWords(m, t.d))}</small></span></div>`,
              )
              .join('')}
          </div>
        </section>
      </div>
    `;
  const TAB = {
    learn: ['dawn', tr('heroPages.masteryPage.mastery'), learn],
    below: ['gate', tr('heroPages.masteryPage.onADescent'), below],
  };
  const view = () =>
    markup`
      <div class="pg mast">
        <div class="well mh">
          ${pic('h_' + id)}
          <div class="whose"><h3>${h.name}</h3><small>${h.title}</small></div>
          <nav class="seg">
            ${Object.entries(TAB)
              .map(
                ([k, t], i) =>
                  `<button data-a="tab" data-v="${k}" data-key="${i + 1}" class="sg ${tab === k ? 'on' : ''}">${img(t[0])}<b>${t[1]}</b></button>`,
              )
              .join('')}
          </nav>
          <span class="spent">${tr('heroPages.masteryPage.learnedOf', { n: M.learned.length, all: NODES })}</span>
        </div>
        ${TAB[tab][2]()}
      </div>
    `;
  return {
    view,
    on: {
      tab: (t) => {
        tab = t;
        draw(true);
      },

      n: (k) => {
        sel = k;
        draw();
      },

      learn: () => {
        const n = node(sel);
        if (st(n) !== 'next') return;
        s.ash -= n.ash;
        M.learned.push(sel);
        if (sel === 'c3') M.nova = Object.keys(h.novas)[1];
        const nx = all[all.indexOf(n) + 1];
        if (nx && nodeState(id, nx) === 'next') sel = nx.id;
        become(id);
        audio.play('ready', { v: 0.6 });
        draw();
      },

      nova: (k) => {
        sel = k;
        if (!novasOf(id).includes(k)) {
          no();
          draw();
          return;
        }
        M.nova = k;
        become(id);
        audio.play('ready', { v: 0.5 });
        draw();
      },
    },
  };
}
