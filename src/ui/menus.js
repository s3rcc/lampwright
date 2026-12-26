// The stations of the Lamphouse that share one frame, with tabs to walk between them. Each page is a file in pages/.
import { tr } from '../lang/index.js';
import { folio } from './frame.js';
import { heroPage } from './pages/heroes.js';
import { ledgerPage } from './pages/ledger.js';
import { masteryPage } from './pages/mastery.js';
import { orreryPage } from './pages/orrery.js';
import { errandPage } from './screens/home.js';

/** name on the tab, its icon, title */
export const HUB = {
  armoury: [tr('menus.hub.armoury.0'), 'armoury', tr('menus.hub.armoury.2')],
  cards: [tr('menus.hub.cards.0'), 'orrery', tr('menus.hub.cards.2')],
  novas: [tr('menus.hub.novas.0'), 'brazier', tr('menus.hub.novas.2')],
  ledger: [tr('menus.hub.ledger.0'), 'ledger', tr('menus.hub.ledger.2')],
  errands: [tr('menus.hub.errands.0'), 'quest', tr('menus.hub.errands.2')],
};

/** (draw, ui) => ({ view(), on: what its buttons do, detail?(id), show?(id, window) }) */
export const PAGES = {
  armoury: heroPage,
  cards: orreryPage,
  novas: masteryPage,
  ledger: ledgerPage,
  errands: errandPage,
};

export const frame = (id, page) =>
  folio({
    cls: `hub h-${id}`,
    tabs: HUB,
    on: id,
    title: HUB[id][2],
    money: true,
    body: page.view(),
  });
