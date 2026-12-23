// Where a boss's words sit while it fights: the speech must clear the hero and the middle of the screen.
// TH=chapel node tests/cdp.mjs tests/bark.mjs --url "http://localhost:5199/?debug"
import { BOSS_ROOMS } from './bossrooms.mjs';
const H = 'const {G,R,ui,room}=window.__THREE_GAME_TEST_HOOKS__;';

export default async (p) => {
  const out = {};
  for (const th of (process.env.TH || 'chapel').split(',')) {
    await p.eval(
      `
        ${H}
        while (ui.busy) ui.close(true);
        G.mode = 'hub';
        room(${BOSS_ROOMS[th]}, 8, 'boss', undefined, { theme: '${th}' });
        G.player.god = true;
      `,
    );
    for (let i = 0; i < 60 && !(await p.eval(`${H} return !!G.bosses && !G.cine && G.run.state==='fight'`)); i++) {
      await p.wait(300);
    }
    await p.wait(2600);
    out[th] = await p.eval(
      `
        ${H}
        const t = [];
        for (const l of ['HUNGRY.', 'She still answers the bell. Fire. Look at it! LOOK at what you came for!']) {
          ui.bark(G.bosses[0].def.name, l);
          const b = document.querySelector('#fx .bark').getBoundingClientRect(),
            n = document.querySelector('.boss').getBoundingClientRect(),
            s = R.toScreen(G.player.x, 2.2, G.player.z);
          t.push({ speech: [b.top | 0, b.bottom | 0], bar: n.bottom | 0, hero: s.y | 0, H: innerHeight });
        }
        return t;
      `,
    );
    await p.wait(300);
    await p.shot('bark-' + th);
  }
  return out;
};
