// Contact sheet of PixelFX effects, one row each:  node tools/fxsheet.mjs out.png melee/scythe-reap ice/frost-nova ...
import { createFx, createFrame, clearFrame, composite } from 'pixelfx';
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
const [out, ...ids] = process.argv.slice(2);
const N = 9;
const CW = 150;
const CH = 110;
const cols = 1;
const W = CW * N * cols;
const H = CH * ids.length;
const img = Buffer.alloc(W * H * 3, 20);
for (const [r, id] of ids.entries()) {
  const m = await import(`pixelfx/fx/${id}`);
  const [w, h] = m.meta.size;
  const x = createFx(m, { x: m.meta.origin[0], y: m.meta.origin[1] });
  const d = m.meta.duration || 1.2;
  x.update(1 / 60);
  const z = Math.max(w / CW, h / CH, 1);
  for (let i = 0; i < N; i++) {
    const f = createFrame(w, h);
    clearFrame(f);
    x.draw(f);
    const px = new Uint8ClampedArray(w * h * 4);
    composite(f, px, 0xff2a2420);
    for (let Y = 0; Y < CH - 2; Y++)
      for (let X = 0; X < CW - 2; X++) {
        const a = Math.floor(X * z);
        const b = Math.floor(Y * z);
        if (a >= w || b >= h) continue;
        const o = ((r * CH + Y) * W + i * CW + X) * 3;
        const s = (b * w + a) * 4;
        img[o] = px[s];
        img[o + 1] = px[s + 1];
        img[o + 2] = px[s + 2];
      }
    x.update(d / N);
  }
  console.log(
    r,
    id,
    `${w}x${h}`,
    'origin',
    m.meta.origin.join(),
    'dur',
    m.meta.duration,
    m.meta.loop ? 'loop' : '',
    Object.keys(m.meta.options || {}).join(),
  );
}
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) img.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
const ch = (t, d) => {
  const b = Buffer.concat([Buffer.from(t, 'latin1'), d]);
  const o = Buffer.alloc(8 + b.length);
  o.writeUInt32BE(d.length);
  b.copy(o, 4);
  o.writeUInt32BE(crc32(b) >>> 0, 4 + b.length);
  return o;
};
const hd = Buffer.alloc(13);
hd.writeUInt32BE(W);
hd.writeUInt32BE(H, 4);
hd[8] = 8;
hd[9] = 2;
writeFileSync(
  out,
  Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    ch('IHDR', hd),
    ch('IDAT', deflateSync(raw)),
    ch('IEND', Buffer.alloc(0)),
  ]),
);
