// Settings, and the save file.
import { G } from '../../core/state.js';
import { store, wipe, pack, unpack, defaults } from '../../core/save.js';
import { audio } from '../../core/audio.js';
import { R } from '../../render/renderer.js';
import { enterHub } from '../../game/hub.js';
import { transition } from '../../game/scene.js';
import { warm, markup, ART, usePack } from '../parts.js';
import { tr, lang, LANGS, speakLanguage } from '../../lang/index.js';
import { screenWay } from '../device.js';
import { folio, part, sure } from '../frame.js';
import { slider, toggle, doing, choice, line, touchRows, slides } from '../rows.js';

const TABS = {
  all: [tr('ui.settings.tabs.all'), 'settings'],
  audio: [tr('ui.settings.tabs.audio'), 'bell'],
  display: [tr('ui.settings.tabs.display'), 'eye'],
  gameplay: [tr('ui.settings.tabs.gameplay'), 'attack'],
  controls: [tr('ui.settings.tabs.controls'), 'controls'],
};
/** what a player made or arranged is not a setting to put back */
const OWN = ['wheel', 'layout', 'folds'];

const qualities = (l) => l.map((q) => [q, tr(`ui.settings.qualities.${q}`)]);

/** a part of the settings; what: its rows */
const group = (cls, title, what) =>
  markup`<section class="well setg ${cls}">${part('', title)}<div class="sets">${what}</div></section>`;

const PARTS = {
  audio: () =>
    group(
      'g-audio',
      tr('ui.settings.tabs.audio'),
      slider('master', tr('ui.settings.masterVolume')) +
        slider('music', tr('ui.settings.music')) +
        slider('sfx', tr('ui.settings.effects')) +
        slider('voice', tr('ui.settings.friendsVoices')),
    ),

  display: () =>
    group(
      'g-display',
      tr('ui.settings.display'),
      choice(
        'q',
        qualities(['auto', 'low', 'medium', 'high']),
        G.settings.quality,
        tr('ui.settings.quality'),
        tr('ui.settings.qualityIs'),
      ) +
        choice(
          'fx',
          qualities(['minimal', 'low', 'medium', 'high']),
          G.settings.effects,
          tr('ui.settings.effectQuality'),
          tr('ui.settings.effectQualityIs'),
        ) +
        choice(
          'art',
          ART.map((k) => [k, tr(`ui.settings.art.${k}`)]),
          G.settings.art,
          tr('ui.settings.artwork'),
          tr('ui.settings.artworkIs'),
        ) +
        (Object.keys(LANGS).length > 1 ? choice('l', Object.entries(LANGS), lang, tr('ui.settings.language')) : '') +
        slider('shake', tr('ui.settings.screenShake')) +
        `<div class="pairs">${
          screenWay() ? doing('full', screenWay() === 'on', tr('ui.screen.full'), tr('ui.screen.hides')) : ''
        }${toggle('pixelfx', tr('ui.settings.pixelEffects'), tr('ui.settings.pixelArtBurstsOn'))}${toggle(
          'numbers',
          tr('ui.settings.damageNumbers'),
          tr('ui.settings.showDamageDealt'),
        )}${toggle('fps', tr('ui.settings.frameRate'), tr('ui.settings.showFpsAndDraw'))}</div>`,
    ),

  gameplay: () =>
    group(
      'g-gameplay',
      tr('ui.settings.gameplay'),
      toggle('scenes', tr('ui.settings.scenes'), tr('ui.settings.scenesAre')) +
        toggle('reduced', tr('ui.settings.reducedMotion'), tr('ui.settings.noShakeFlashesOr')) +
        toggle('holdOmega', tr('ui.settings.holdToCharge'), tr('ui.settings.holdingAButtonCharges')) +
        toggle('aimAssist', tr('ui.settings.aimAssist'), tr('ui.settings.nudgesAttacksTowardClose')),
    ),

  controls: () =>
    group(
      'g-controls',
      tr('ui.settings.tabs.controls'),
      touchRows() +
        line([['emotes', tr('ui.settings.choose')]], tr('ui.emotes.title'), tr('ui.settings.emotesAre')) +
        line([['how', tr('ui.settings.show')]], tr('ui.settings.keys'), tr('ui.settings.keysAre')),
    ),

  save: (renew) =>
    G.mode === 'run'
      ? renew && group('g-save', tr('ui.settings.yourSave'), renew)
      : group(
          'g-save',
          tr('ui.settings.yourSave'),
          line(
            [
              ['out', tr('ui.settings.saveToAFile')],
              ['in', tr('ui.settings.loadAFile')],
            ],
            tr('ui.settings.saveFile'),
            tr('ui.settings.itLivesInThis'),
          ) + renew,
        ),

  danger: () =>
    G.mode === 'run'
      ? ''
      : markup`
        <section class="danger">
          ${part('', tr('ui.settings.danger'))}
          <p>${tr('ui.settings.eraseIs')}</p>
          <button class="btn sm warn" data-a="wipe">${tr('ui.settings.eraseSave')}</button>
        </section>
      `,
};

/** which parts each tab shows, in columns */
const SHOWS = {
  all: [['audio', 'controls', 'danger'], ['display'], ['gameplay', 'save']],
  audio: [['audio']],
  display: [['display']],
  gameplay: [['gameplay', 'save', 'danger']],
  controls: [['controls']],
};

const view = (tab, renew) =>
  folio({
    cls: 'setf',
    title: tr('ui.title.settings'),
    tabs: TABS,
    on: tab,
    act: 'tab',
    body: markup`
      <div class="pg setp ${tab === 'all' ? 'whole' : ''} scroll">
        ${SHOWS[tab].map((l) => `<div class="col">${l.map((k) => PARTS[k](renew)).join('')}</div>`).join('')}
      </div>
    `,
    foot: markup`
      <button class="btn sm" data-a="defaults">${tr('ui.settings.resetDefaults')}</button>
      <button class="btn sm big" data-a="close">${tr('ui.settings.done')}</button>
    `,
  });

/** everything the settings steer is told of them again */
function apply(ui) {
  audio.volumes();
  R.setTier(G.settings.quality);
  R.programs();
  usePack(G.settings.art);
  warm();
  ui.layOut();
}

export const SETTINGS = {
  settings(tab = 'all') {
    const S = G.settings;
    let m;
    const draw = () => m.e.isConnected && this.redraw(view(tab, this.renewRow()), { on: m });
    const set = (k, f) => (v) => {
      S[k] = v;
      f?.(v);
      store();
      draw();
    };
    const show = (k) => {
      tab = k;
      draw();
      m.e.querySelector('.setp').scrollTop = 0;
    };
    m = this.open(
      view(tab, this.renewRow()),
      {
        tab: show,
        t: (k) => set(k)(!S[k]),
        q: set('quality', (q) => R.setTier(q)),
        fx: set('effects', () => R.programs()),
        art: set('art', (k) => {
          usePack(k);
          warm();
        }),
        l: speakLanguage,
        arrange: () => this.arrange(),
        emotes: () => this.emotes(),
        how: () => this.controls(),
        renew: (v, b) => this.renew(v, b),
        full: () => this.fullScreen(),

        defaults: (v, b) => {
          if (!sure(b, tr('ui.settings.resetSure'))) return;
          for (const [k, was] of Object.entries(defaults())) if (!OWN.includes(k)) S[k] = was;
          apply(this);
          store();
          draw();
        },

        out: () => {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([pack()], { type: 'application/json' }));
          a.download = `lampwright-${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        },

        in: (v, b) => {
          if (!sure(b, tr('ui.settings.replaceThisSave'))) return;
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
          if (!sure(b, tr('ui.settings.eraseEverything'))) return;
          wipe();
          this.close(true);
          transition(() => enterHub(true));
        },
      },
      { cls: 'setm', onClose: store },
    );
    m.turn = (d) => {
      const l = Object.keys(TABS);
      show(l[(l.indexOf(tab) + d + l.length) % l.length]);
    };
    this.sets = draw;
    slides(m.e, () => audio.volumes());
  },
};
