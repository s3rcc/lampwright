// The interface as the rest of the game knows it: G.ui. It is put together here from groups of methods, one file each.
// A new screen: a file in screens/ that exports an object with one method, and its name in the list below.
import { G } from '../core/state.js';
import { $, el, warm } from './parts.js';
import { screenWay, onScreenChange, holdStill } from './device.js';
import { page, combine } from './page.js';
import { listen } from './listen.js';
import { readFingers } from './finger.js';
import { runTexts } from './running.js';
import { buildHud, HUD } from './hud/hud.js';
import { buildBanners, BANNERS } from './hud/banners.js';
import { buildCaptions, CAPTIONS } from './hud/captions.js';
import { HOME_UI } from './screens/home.js';
import { WINDOWS } from './windows.js';
import { TOUCH } from './touch.js';
import { EMOTE_WHEEL } from './wheel.js';
import { MARKS } from './hud/marks.js';
import { ERRANDS } from './hud/errands.js';
import { SPEECH } from './hud/speech.js';
import { EMOJI_MARK } from './hud/emoji.js';
import { CHOICES } from './screens/choices.js';
import { GROWTH } from './screens/growth.js';
import { MEETINGS } from './screens/meetings.js';
import { TITLE } from './screens/title.js';
import { STATION } from './screens/station.js';
import { PAUSE } from './screens/pause.js';
import { SETTINGS } from './screens/settings.js';
import { CONTROLS_SCREEN } from './screens/controls.js';
import { ARRANGE } from './screens/arrange.js';
import { EMOTE_SCREEN } from './screens/emotes.js';
import { SUMMARY } from './screens/summary.js';
import { VERSION } from './version.js';

export const ui = (G.ui = combine(
  {
    /** a window takes no clicks for this long, so that nobody chooses by accident. ms */
    guard: 260,

    init() {
      page.root = $('#ui');
      buildHud();
      buildBanners();
      buildCaptions();
      page.root.append(el('<div id="modals"></div>'));
      warm();
      holdStill();
      onScreenChange(() => {
        $('.titlem [data-a=full]')?.toggleAttribute('hidden', screenWay() === 'on');
        this.sets?.();
      });
      listen(this);
      readFingers();
      runTexts();
      this.touch();
      this.buildWheel();
      this.watchVersion();
    },
  },
  WINDOWS,
  TOUCH,
  HUD,
  MARKS,
  ERRANDS,
  SPEECH,
  EMOJI_MARK,
  EMOTE_WHEEL,
  BANNERS,
  CAPTIONS,
  CHOICES,
  GROWTH,
  MEETINGS,
  TITLE,
  STATION,
  PAUSE,
  SETTINGS,
  CONTROLS_SCREEN,
  ARRANGE,
  EMOTE_SCREEN,
  SUMMARY,
  HOME_UI,
  VERSION,
));
