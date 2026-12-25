// Settings, and the save file.
import { G } from '../../core/state.js';
import { store, wipe, pack, unpack } from '../../core/save.js';
import { input } from '../../core/input.js';
import { audio } from '../../core/audio.js';
import { R } from '../../render/renderer.js';
import { enterHub } from '../../game/hub.js';
import { transition } from '../../game/scene.js';
import { warm, markup, ART, usePack } from '../parts.js';
import { tr, lang, LANGS, speakLanguage } from '../../lang/index.js';
import { screenWay } from '../device.js';

export const SETTINGS = {
  settings() {
    const S = G.settings;
    const sl = (k, n) =>
      markup`
        <label class="set">
          <span>${n}</span>
          <input type="range" min="0" max="1" step="0.05" value="${S[k]}" data-k="${k}">
          <output>${Math.round(S[k] * 100)}%</output>
        </label>
      `;
    const tg = (k, n, d) =>
      markup`
        <button class="set tog ${S[k] ? 'on' : ''}" data-a="t" data-v="${k}" role="switch" aria-checked="${!!S[k]}">
          <span>${n}<small>${d}</small></span>
          <i></i>
        </button>
      `;
    const view = () =>
      markup`
        <div class="panel">
          <header><h2>${tr('ui.title.settings')}</h2></header>
          <div class="body scroll sets">
            ${sl('master', tr('ui.settings.masterVolume'))}${sl('music', tr('ui.settings.music'))}${sl('sfx', tr('ui.settings.effects'))}${sl('voice', tr('ui.settings.friendsVoices'))}${sl('shake', tr('ui.settings.screenShake'))}${input.touch ? sl('pads', tr('ui.settings.touchButtons')) : ''}
            ${
              input.touch
                ? markup`
                  <div class="set">
                    <span>${tr('ui.settings.buttonLayout')}<small>${tr('ui.settings.buttonLayoutIs')}</small></span>
                    <span class="seg"><button data-a="arrange">${tr('ui.settings.arrange')}</button></span>
                  </div>
                `
                : ''
            }
            <div class="set">
              <span>${tr('ui.settings.quality')}</span>
              <span class="seg">
                ${['auto', 'low', 'medium', 'high']
                  .map(
                    (q) =>
                      markup`
                        <button data-a="q" data-v="${q}" class="${S.quality === q ? 'on' : ''}">
                          ${tr(`ui.settings.qualities.${q}`)}
                        </button>
                      `,
                  )
                  .join('')}
              </span>
            </div>
            <div class="set">
              <span>${tr('ui.settings.effectQuality')}<small>${tr('ui.settings.effectQualityIs')}</small></span>
              <span class="seg">
                ${['minimal', 'low', 'medium', 'high'].map((q) => `<button data-a="fx" data-v="${q}" class="${S.effects === q ? 'on' : ''}">${tr(`ui.settings.qualities.${q}`)}</button>`).join('')}
              </span>
            </div>
            <div class="set">
              <span>${tr('ui.settings.artwork')}<small>${tr('ui.settings.artworkIs')}</small></span>
              <span class="seg">
                ${ART.map((k) => `<button data-a="art" data-v="${k}" class="${S.art === k ? 'on' : ''}">${tr(`ui.settings.art.${k}`)}</button>`).join('')}
              </span>
            </div>
            ${
              Object.keys(LANGS).length > 1
                ? markup`
                  <div class="set">
                    <span>${tr('ui.settings.language')}</span>
                    <span class="seg">
                      ${Object.entries(LANGS)
                        .map(
                          ([k, n]) =>
                            `<button data-a="l" data-v="${k}" class="${k === lang ? 'on' : ''}">${n}</button>`,
                        )
                        .join('')}
                    </span>
                  </div>
                `
                : ''
            }
            ${
              screenWay()
                ? markup`
                  <button class="set tog ${screenWay() === 'on' ? 'on' : ''}" data-a="full" role="switch" aria-checked="${screenWay() === 'on'}">
                    <span>${tr('ui.screen.full')}<small>${tr('ui.screen.hides')}</small></span>
                    <i></i>
                  </button>
                `
                : ''
            }
            ${tg('scenes', tr('ui.settings.scenes'), tr('ui.settings.scenesAre'))}${tg('reduced', tr('ui.settings.reducedMotion'), tr('ui.settings.noShakeFlashesOr'))}${tg(
              'holdOmega',
              tr('ui.settings.holdToCharge'),
              tr('ui.settings.holdingAButtonCharges'),
            )}${tg('aimAssist', tr('ui.settings.aimAssist'), tr('ui.settings.nudgesAttacksTowardClose'))}${tg(
              'pixelfx',
              tr('ui.settings.pixelEffects'),
              tr('ui.settings.pixelArtBurstsOn'),
            )}${tg('numbers', tr('ui.settings.damageNumbers'), tr('ui.settings.showDamageDealt'))}${tg(
              'fps',
              tr('ui.settings.frameRate'),
              tr('ui.settings.showFpsAndDraw'),
            )}
            ${this.renewRow()}
            ${
              G.mode !== 'run'
                ? markup`
                  <div class="set">
                    <span>
                      ${tr('ui.settings.yourSave')}
                      <small>${tr('ui.settings.itLivesInThis')}</small>
                    </span>
                    <span class="seg">
                      <button data-a="out">${tr('ui.settings.saveToAFile')}</button>
                      <button data-a="in">${tr('ui.settings.loadAFile')}</button>
                    </span>
                  </div>
                `
                : ''
            }
          </div>
          <footer>
            ${G.mode !== 'run' ? `<button class="btn sm warn" data-a="wipe">${tr('ui.settings.eraseSave')}</button>` : ''}
            <button class="btn sm" data-a="close">${tr('ui.settings.done')}</button>
          </footer>
        </div>
      `;
    const m = this.open(
      view(),
      {
        t: (k) => {
          S[k] = !S[k];
          store();
          this.redraw(view());
        },

        q: (q) => {
          S.quality = q;
          R.setTier(q);
          store();
          this.redraw(view());
        },

        fx: (q) => {
          S.effects = q;
          R.programs();
          store();
          this.redraw(view());
        },

        art: (k) => {
          S.art = k;
          usePack(k);
          warm();
          store();
          this.redraw(view());
        },

        l: speakLanguage,
        arrange: () => this.arrange(),
        renew: (v, b) => this.renew(v, b),
        full: () => this.fullScreen(),

        out: () => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([pack()], { type: 'application/json' }));
          a.download = `lampwright-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        },

        in: (v, b) => {
          if (!b.dataset.sure) {
            b.dataset.sure = 1;
            b.textContent = tr('ui.settings.replaceThisSave');
            return;
          }
          const f = document.createElement('input');
          f.type = 'file';
          f.accept = '.json,application/json';
          f.onchange = async () => {
            const ok = f.files[0]?.size < 2e6 && unpack(await f.files[0].text());
            if (!ok) {
              b.textContent = tr('ui.settings.notALampwrightSave');
              delete b.dataset.sure;
              return;
            }
            audio.volumes();
            R.setTier(G.settings.quality);
            this.close(true);
            transition(() => enterHub(true));
          };
          f.click();
        },

        wipe: (v, b) => {
          if (!b.dataset.sure) {
            b.dataset.sure = 1;
            b.textContent = tr('ui.settings.eraseEverything');
            return;
          }
          wipe();
          this.close(true);
          transition(() => enterHub(true));
        },
      },
      { onClose: store },
    );
    this.sets = () => m.e.isConnected && this.redraw(view(), { on: m });
    m.e.addEventListener('input', (e) => {
      const k = e.target.dataset.k;
      if (!k) return;
      S[k] = +e.target.value;
      e.target.nextElementSibling.textContent = Math.round(S[k] * 100) + '%';
      audio.volumes();
    });
  },
};
