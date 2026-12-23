// Contact sheet from artifacts/shots: FILES=a,b COLS=3 NAME=_x node tests/cdp.mjs tests/sheet.mjs --url
// http://localhost:5199/artifacts/sheet.html --size 1920x1080
export default async (p) => {
  const f = process.env.FILES.split(',');
  const c = process.env.COLS || 3;
  await p.eval(
    `
      document.body.style.cssText =
        'margin:0;background:#000;display:grid;grid-template-columns:repeat(${c},1fr);gap:2px';
      document.body.innerHTML = ${JSON.stringify(f.map((n) => `<img src="/artifacts/shots/${n}.jpg?${Date.now()}" style="width:100%;display:block">`).join(''))};
      await Promise.all([...document.images].map((i) => i.decode().catch(() => 0)));
    `,
  );
  await p.wait(100);
  await p.shot(process.env.NAME || '_sheet');
  return f.length;
};
