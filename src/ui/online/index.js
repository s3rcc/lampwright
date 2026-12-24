// Everything online that can be seen. This file only joins the pieces to the events of src/net.
//   panel.js  rooms, boards, account     hud.js    friends over the game, gates, the call for help
//   chat.js   the chat box               voice.js  voices by distance
import { G } from '../../core/state.js';
import { audio } from '../../core/audio.js';
import { R } from '../../render/renderer.js';
import { enterHub } from '../../game/hub.js';
import { transition } from '../../game/scene.js';
import { cloud, resume } from '../../net/cloud.js';
import { link, leave, tidyCode, isCode, LOCAL } from '../../net/link.js';
import { comeBack } from '../../net/coop/comeback.js';
import { net } from '../../net/coop/index.js';
import { tr } from '../../lang/index.js';
import { ui } from '../ui.js';
import * as panel from './panel.js';
import * as hud from './hud.js';
import * as chat from './chat.js';
import * as voice from './voice.js';
import * as waiting from './waiting.js';

export function tickOnline() {
  hud.tick();
  waiting.tick();
}

const ENDED = { bye: tr('online.event.bye'), far: tr('online.event.far') };

const forget = (id) => {
  hud.forget(id);
  voice.forget(id);
};

const ROSTER = {
  join(p) {
    if (p.greeted) return;
    p.greeted = true;
    chat.add('', tr('online.event.isHere', { name: p.name }));
    audio.play('bell', { v: 0.4, p: 1.4 });
  },
  leave(p) {
    forget(p.id);
    chat.add('', tr('online.event.hasLeft', { name: p.name }));
  },
  far(p) {
    chat.add('', tr('online.event.noLink', { name: p.name }));
  },
  end(_, reason) {
    voice.label();
    if (reason === 'back') return;
    chat.clear();
    if (ENDED[reason]) ui.toast(tr('online.event.closed'), ENDED[reason]);
  },
};

function connect() {
  net.onRoster = (what, p, reason) => {
    ROSTER[what](p, reason);
    panel.redraw();
  };
  net.onChat = (f, text) => {
    chat.add(f.name, text);
    hud.bubble(f, text);
  };
  net.onKick = () => {
    leave('kick');
    ui.toast(tr('online.event.removed'), tr('online.event.removedIs'));
  };
  cloud.onChange = panel.redraw;
  cloud.onChoose = panel.choose;
  cloud.onRecover = panel.recover;
  cloud.onTaken = () => {
    if (G.mode === 'run') return;
    audio.volumes();
    R.setTier(G.settings.quality);
    const title = G.mode === 'title';
    ui.close(true);
    transition(() => enterHub(title));
  };
}

export function initOnline() {
  const box = hud.build();
  chat.init(box);
  voice.init(box.el);
  chat.onKey('KeyG', net.ping);
  ui.online = panel.open;
  ui.chip = panel.titleChip;
  connect();
  const code = tidyCode(new URLSearchParams(location.search).get('room'));
  if (isCode(code)) setTimeout(() => panel.invited(code), 1200);
  resume().then(async (trouble) => {
    if (trouble) ui.toast(tr('online.event.trouble'), tr(`errors.${trouble}`));
    // the page was loaded again in the middle of an evening with friends
    const back = (cloud.user || LOCAL) && (await comeBack().catch(() => false));
    if (back) panel.enterRoomView();
  });
}

/** the page's own copies, for a test that puts friends on the screen without a line to anybody */
export const forTests = { hud, chat, link, net };
