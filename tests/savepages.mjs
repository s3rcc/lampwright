// The pages that saving added, as pictures: title, pause, gate, settings
const T = '__THREE_GAME_TEST_HOOKS__';

export default async (p) => {
  for (
    let i = 0;
    i < 60 && !(await p.eval(`return !!window.${T}?.G.arena && !document.querySelector('#load')`).catch(() => 0));
    i++
  ) {
    await p.wait(300);
  }
  await p.eval(
    `
      const { G, ui, start } = ${T};
      while (ui.busy) ui.close(true);
      G.mode = 'hub';
      G.save.awake.push('nerys');
      G.save.hero = 'nerys';
      start('med');
    `,
  );
  await p.wait(1500);
  await p.eval(`const {G,ui}=${T}; G.player.god=true; ui.pause()`);
  await p.wait(500);
  await p.shot('sv-pause');
  await p.eval(`const {leaveRun,ui}=${T}; ui.close(true); leaveRun()`);
  await p.wait(1700);
  await p.shot('sv-title');
  await p.eval(`${T}.ui.settings(); const s=document.querySelector('.modal:last-of-type .scroll'); s.scrollTop=9999`);
  await p.wait(400);
  await p.shot('sv-set');
  await p.eval(`const {ui,G}=${T}; ui.close(true); G.mode='hub'; ui.descend(()=>{})`);
  await p.wait(400);
  await p.shot('sv-gate');
  return p.eval(
    `
      const over = [...document.querySelectorAll('.modal *')]
        .filter((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible')
        .map((e) => e.className)
        .slice(0, 5);
      return { over };
    `,
  );
};
