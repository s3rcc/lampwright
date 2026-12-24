// Is the picture as sharp as the screen can show? Desktops at every scaling of the system, and phones, upright and on
// their side: the canvas must have the screen's own pixels, and at full resolution the scene must be drawn with all.
//   node tests/cdp.mjs tests/sharp.mjs --url http://localhost:5199/?debug

const SCREENS = [
  ['desktop 100', 1920, 1080, 1],
  ['desktop 125', 1536, 864, 1.25],
  ['desktop 150', 1706, 960, 1.5],
  ['4k 200', 1920, 1080, 2, 'high'],
  ['iphone', 390, 844, 3, 'medium', true],
  ['iphone side', 844, 390, 3, 'medium', true],
  ['android', 412, 915, 2.625, 'medium', true],
  ['android side', 915, 412, 2.625, 'medium', true],
];

export default async (p) => {
  const out = {};
  const bad = [];
  await p.eval('__THREE_GAME_TEST_HOOKS__.R.adapt = () => {}; localStorage.removeItem("lampwright.pixels")');
  for (const [name, width, height, deviceScaleFactor, tier = 'medium', mobile = false] of SCREENS) {
    await p.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile });
    await p.wait(500);
    const m = await p.eval(`
      const { R } = __THREE_GAME_TEST_HOOKS__;
      const c = document.querySelector('#c');
      R.setTier('${tier}');
      const first = R.main.width / c.width;
      R.scale = R.most;
      R.targets();
      await new Promise((r) => setTimeout(r, 300));
      return {
        screen: [innerWidth * devicePixelRatio, innerHeight * devicePixelRatio],
        canvas: [c.width, c.height],
        drawn: [R.main.width, R.main.height],
        first: +first.toFixed(2),
      }`);
    const same = m.canvas.every((v, i) => Math.abs(v - m.screen[i]) < 2 && v === m.drawn[i]);
    if (!same) bad.push(name);
    out[name] = `${same ? 'ok' : 'BAD'} screen ${m.screen} canvas ${m.canvas} drawn ${m.drawn}, begins at ${m.first}`;
  }
  if (bad.length) throw new Error(`not sharp: ${bad.join(', ')}\n${JSON.stringify(out, null, 1)}`);
  return out;
};
