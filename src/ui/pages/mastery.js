// The Brazier: what your Lampwright has learned for good, the Nova they carry, and what else a descent may teach them.
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { css } from '../../core/utils.js';
import { HEROES, NODES, inWords, mine, movesOf, nodeState, novaOf, novasOf } from '../../game/heroes.js';
import { tr } from '../../lang/index.js';
import { bold, chip, chips, img, key, markup, pic, price } from '../parts.js';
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
  const branch = (n) => h.mastery.find((b) => b.nodes.includes(n));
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
    const l = branch(n).nodes;
    const why =
      q === 'poor'
        ? tr('heroPages.masteryPage.fallAndBringHome')
        : q === 'far'
          ? tr('heroPages.masteryPage.learnFirst', { name: l[l.indexOf(n) - 1].name })
          : tr('heroPages.masteryPage.staysForGood');
    return markup`
      <button class="btn" data-a="learn" ${q === 'next' ? '' : 'disabled'}>
        ${tr('heroPages.masteryPage.learn')} ${price('ash', n.ash, s.ash)}
      </button>
      <small>${why}</small>
    `;
  };
  const detail = () => {
    const n = node(sel);
    const b = branch(n);
    return markup`
      ${img(n.icon, '', 'xl')}
      <div>
        <small>${tr('heroPages.masteryPage.place', { name: b.name, n: b.nodes.indexOf(n) + 1 })}</small>
        <h3>${n.name}</h3>
        <p>${bold(inWords(m, n.d))}</p>
      </div>
      <div class="deed0">${deed(n)}</div>
    `;
  };

  const one = (n) => {
    const q = st(n);
    const what =
      n.id === 'c3'
        ? `<small>${tr('heroPages.masteryPage.newNova')}</small>`
        : chips(n)
          ? `<span class="chs">${chips(n)}</span>`
          : `<small class="dd">${bold(inWords(m, n.d))}</small>`;
    return markup`
      <button class="nd s-${q} ${sel === n.id ? 'on' : ''}" data-a="n" data-v="${n.id}" data-snd="ui" aria-pressed="${sel === n.id}">
        <i>${img(q === 'far' ? 'lock' : n.icon)}</i>
        <span><b>${n.name}</b>${what}</span>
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
              <button class="nv ${cur === n.id ? 'on' : ''} ${o ? '' : 'lk'}" data-a="nova" data-v="${n.id}" ${o ? '' : 'aria-disabled="true"'}>
                ${img(n.icon)}
                <span><b>${n.name}</b><small>${say}</small></span>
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
  const nova = () => {
    const own = novasOf(id);
    const cur = novaOf(id).id;
    return markup`
      <div class="nov two">
        ${Object.values(h.novas)
          .map((n) => {
            const o = own.includes(n.id);
            return markup`
              <button class="ncard ${cur === n.id ? 'on' : ''} ${o ? '' : 'lk'}" data-a="nova" data-v="${n.id}" ${o ? '' : 'aria-disabled="true"'}>
                ${img(n.icon)}
                <div>
                  <h3>${n.name}</h3>
                  <span class="chs">${n.chips.map((t) => chip(...t)).join('')}</span>
                  <p>${bold(n.d)}</p>
                  <em>
                    ${
                      cur === n.id
                        ? `${img('check')}${tr('heroPages.masteryPage.lit')}`
                        : o
                          ? tr('heroPages.masteryPage.lightIt')
                          : `${img('lock')}${tr('heroPages.masteryPage.comesWith', { name: node('c3').name })}`
                    }
                  </em>
                </div>
              </button>
            `;
          })
          .join('')}
      </div>
      <p class="how">
        ${img('attack')}
        <span>${tr('heroPages.masteryPage.hitFoes')}</span>
        <i></i>
        ${img('nova')}
        <span>${tr('heroPages.masteryPage.theRingFills')}</span>
        <i></i>
        ${key('nova')}
        <span>${tr('heroPages.masteryPage.spendItAll')}</span>
      </p>
    `;
  };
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
                      <small>“${c.line}”</small>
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
    nova: ['nova', tr('heroPages.masteryPage.nova'), nova],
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
        if (!novasOf(id).includes(k)) {
          no();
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
