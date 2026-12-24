// How long the start takes with nothing in the cache, on a line of MBIT megabits a second (30) with PING ms (60), and what
// has arrived AFTER seconds later (10). For the built game: npm run build, npm run preview -- --port 5198, then
//   node tests/cdp.mjs tests/load.mjs --size 1280x720 --url "http://localhost:5198/?debug"      CPU=4 is a slow phone
export default async (p) => {
  const rate = (+(process.env.MBIT || 30) * 1e6) / 8;
  await p.send('Network.enable');
  // the page that is open already would go on filling the cache
  const url = await p.eval('return location.href');
  await p.send('Page.navigate', { url: 'about:blank' });
  await p.wait(500);
  await p.send('Network.clearBrowserCache');
  await p.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: +(process.env.PING || 60),
    downloadThroughput: rate,
    uploadThroughput: rate / 4,
  });
  if (process.env.CPU) await p.send('Emulation.setCPUThrottlingRate', { rate: +process.env.CPU });
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `performance.setResourceTimingBufferSize(3000); window.__long = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => __long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
      const look = () => { const l = document.querySelector('#load'); if (l) { const w = l.querySelector('i').style.width; if (window.__w !== w) { window.__w = w; (window.__steps ||= []).push([w, Math.round(performance.now())]); } }
        if (l?.classList.contains('done')) window.__lit = Math.round(performance.now()); else requestAnimationFrame(look); }; look();`,
  });
  await p.send('Page.navigate', { url });
  for (let i = 0; i < 300; i++) {
    await p.wait(100);
    if (await p.eval('return window.__lit').catch(() => 0)) break;
  }
  const sum = `const l = performance.getEntriesByType('resource'); const mb = (f) => +(l.filter(f).reduce((a, e) => a + e.encodedBodySize, 0) / 1e6).toFixed(2);`;
  const start = await p.eval(`${sum} const lit = window.__lit;
    return { lit, steps: window.__steps, blocked: window.__long.filter(([t]) => t < lit),
      before: { files: l.filter((e) => e.responseEnd < lit).length, mb: mb((e) => e.responseEnd < lit) },
      big: l.filter((e) => e.encodedBodySize > 1e5 && e.startTime < lit).map((e) => [e.name.split('/').pop(), Math.round(e.startTime), Math.round(e.responseEnd)]) }`);
  await p.wait(1000 * +(process.env.AFTER || 10));
  const later =
    await p.eval(`${sum} return { files: l.length, mb: mb(() => true), audio: l.filter((e) => e.name.includes('/audio/')).length,
      blocked: window.__long.filter(([t]) => t > window.__lit) }`);
  return JSON.stringify({ start, later });
};
