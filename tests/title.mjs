// the title screen, as a visitor first sees it
export default async (p) => {
  await p.wait(4200);
  await p.shot('title');
  return p.eval(`return __THREE_GAME_DIAGNOSTICS__.state`);
};
