// The game at rest: how the hero stands.
import { G } from '../../core/state.js';
import { RARITY_CSS } from '../../constants/rarity.js';
import { STARS, RAR, BOONS, SLOTS, boonText } from '../../game/boons.js';
import { quitRun, leaveRun } from '../../game/run/leaving.js';
import { img, pic, time, bold, markup } from '../parts.js';
import { folio } from '../frame.js';
import { css, clamp } from '../../core/utils.js';
import { DIFF } from '../../game/rules.js';
import { CALLINGS, STEP, inWords } from '../../game/heroes.js';
import { gainText, wickGain } from '../../game/growth.js';
import { tr } from '../../lang/index.js';
import { ROOM_STATE, ROOM_TYPE } from '../../constants/rooms.js';

/** how far this run has come, in words */
const whereIn = (r) => {
  if (r.watch) return tr(`vigil.watch.${r.watch}.name`);
  if (r.leg) return tr(`voyage.stage.${r.leg}.name`);
  if (!r.rush) return tr('ui.pause.chamberOf24', { depth: r.depth });
  const { n } = r.rush;
  return n > 9 ? tr('ui.pause.floor', { floor: r.floor }) : tr('ui.pause.floorOf', { floor: r.floor, n });
};

/** and what is kept if somebody leaves now */
const savedAt = (r) => {
  if (r.watch) return tr('vigil.saved');
  if (r.leg) return tr('voyage.saved');
  const place = r.rush ? (r.type === ROOM_TYPE.BOSS ? 'floor' : 'landing') : 'chamber';
  return tr(`ui.pause.savedAt.${place}`);
};

export const PAUSE = {
  pause() {
    const p = G.player;
    const r = G.run;
    const bl =
      p.boons
        .map((b) => {
          const d = BOONS[b.id];
          const S = STARS[d.star];
          return markup`
            <li style="--c:${RARITY_CSS[b.rar]}">
              ${img(d.slot || d.star || 'dust', css(S.hex))}
              <span>
                <b>${d.name}</b> <em>${RAR[b.rar]}${b.lvl > 1 ? ` ${tr('ui.boonCard.level', { lvl: b.lvl })}` : ''}</em>
                <span class="d">${boonText(b)}</span>
              </span>
            </li>
          `;
        })
        .join('') +
      [...p.tmp]
        .map((id) => p.moves.techs.find((t) => t.id === id))
        .filter(Boolean)
        .map(
          (t) =>
            markup`
              <li style="--c:#ff9a5a">
                ${img(t.icon, '#ff9a5a')}
                <span>${tr('ui.pause.technique', { name: t.name })}<span class="d">${inWords(p.moves, t.d)}</span></span>
              </li>
            `,
        )
        .join('');
    const gl = p.steps
      .map((k) => [k, CALLINGS[STEP[k].path]])
      .map(
        ([k, P]) =>
          markup`
            <li style="--c:${css(P.c)}">
              ${img(STEP[k].icon)}
              <span><b>${STEP[k].name}</b> <em>${P.name}</em><span class="d">${inWords(p.moves, STEP[k].d)}</span></span>
            </li>
          `,
      )
      .join('');
    const wicks =
      r?.lvl > 1
        ? markup`
            <div class="spl">
              ${img('wick')}
              <p>${bold(tr('ui.pause.wicksGave', { lvl: r.lvl, gain: gainText(wickGain(r.lvl)) }))}</p>
            </div>
          `
        : '';
    this.open(
      markup`
        ${folio({
          cls: 'restf',
          title: r ? tr('ui.pause.theLanternGutters') : tr('ui.hubEnter.theLamphouse'),
          sub: r
            ? `${tr('ui.pause.wick', { time: time(G.runStats.time), what: whereIn(r), lvl: r.lvl })} <b class="dusk" style="--c:${css(DIFF[r.diff].c)}">${DIFF[r.diff].name}</b>`
            : '',
          money: !r,
          body: markup`
          <div class="pg cols rest">
            <nav class="menu">
              <button class="btn" data-a="close" autofocus>${img('play')}${tr('ui.pause.resume')}</button>
              <button class="btn" data-a="net">${img('twins')}${G.net.on ? tr('ui.pause.yourRoom') : tr('ui.title.playOnline')}</button>
              <button class="btn" data-a="set">${img('settings')}${tr('ui.title.settings')}</button>
              <button class="btn" data-a="emotes">${img('emo-grin')}${tr('ui.emotes.title')}</button>
              <button class="btn" data-a="how">${img('controls')}${tr('ui.title.controls')}</button>
              ${
                r && r.state !== ROOM_STATE.WON && G.save.run && !G.net.live
                  ? `<button class="btn" data-a="leave">${img('gate')}${tr('ui.pause.saveAndLeave')}</button>`
                  : ''
              }
              ${
                r
                  ? `<button class="btn warn" data-a="quit">${img('quit')}${r.rush ? tr('ui.pause.abandonClimb') : tr('ui.pause.abandonRun')}</button>`
                  : `<button class="btn" data-a="err">${img('quest')}${tr('ui.pause.errandsAndMap')}</button>`
              }
              ${G.net.shared ? `<p class="d note">${tr('ui.pause.yourFriendsPlayOn')}</p>` : ''}
              ${
                r && G.save.run && !G.net.live
                  ? markup`
                    <p class="d note">
                      ${savedAt(r)}
                    </p>
                  `
                  : ''
              }
            </nav>
            <div class="body scroll">
              <div class="held">
                ${pic('h_' + p.hid)}
                <div>
                  <h3>${p.hero.name}, ${p.hero.title}</h3>
                  <p class="d"><b>${p.aspect.name}.</b> ${bold(p.aspect.d)}</p>
                  <p class="d"><b>${p.hero.trait.name}.</b> ${bold(p.hero.trait.d)}</p>
                </div>
              </div>
              <div class="nums you">
                ${[
                  ['heart', p.maxHp, tr('ui.pause.life')],
                  ['shield', Math.round(clamp(p.st.armor, 0, 0.6) * 100) + '%', tr('ui.pause.defense')],
                  ['cloak', Math.round(p.st.dodge * 100) + '%', tr('ui.pause.dodge')],
                  ['lumen', p.maxLumen, tr('ui.pause.lumen')],
                  ['speed', (p.hero.base.speed * (1 + p.st.speed)).toFixed(1), tr('ui.pause.speed')],
                  ['eye', Math.round(p.st.crit * 100) + '%', tr('ui.pause.critical')],
                ]
                  .map(([i, v, n]) => `<span>${img(i)}<b>${v}</b>${n}</span>`)
                  .join('')}
              </div>
              ${
                r
                  ? markup`
                    <div class="five">
                      ${Object.keys(SLOTS)
                        .map((k) => {
                          const b = p.boons.find((q) => BOONS[q.id].slot === k);
                          const S = b && STARS[BOONS[b.id].star];
                          return markup`
                            <span class="${b ? 'on' : ''}" style="--c:${S ? css(S.hex) : '#6b5a4c'}">
                              <i class="medal">${img(k)}${S ? `<i class="bdg">${img(S.id)}</i>` : ''}</i>
                              <b>${SLOTS[k]}</b>
                              <small>${b ? BOONS[b.id].name : tr('ui.pause.noKindling')}</small>
                            </span>
                          `;
                        })
                        .join('')}
                    </div>
                  `
                  : ''
              }${gl ? `<ul class="build">${gl}</ul>` : ''}${wicks}
              ${
                bl
                  ? `<ul class="build">${bl}</ul>`
                  : markup`
                    <p class="d">
                      ${r ? tr('ui.pause.noKindlingsYetClear') : tr('ui.pause.kindlingsYouGatherOn')}
                    </p>
                  `
              }
            </div>
          </div>
          `,
        })}
      `,
      {
        set: () => this.settings(),
        emotes: () => this.emotes(),
        how: () => this.controls(),
        net: () => this.online('room'),

        err: () => {
          this.close();
          this.errands();
        },

        leave: () => {
          this.close(true);
          leaveRun();
        },

        quit: (v, b) => {
          if (!b.dataset.sure) {
            b.dataset.sure = 1;
            b.textContent = tr('ui.pause.reallyAbandon');
            return;
          }
          this.close(true);
          quitRun();
        },
      },
    );
  },
};
