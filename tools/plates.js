// The block-cutter's tracing: runs a drawing of the forges again, but keeps only its bare shapes. No light, no bevel, no gradient:
// every shape is a flat patch with a number of its own. tools/print/cut.py cuts the woodcut from that.   npm run bake:plates
// Used while window.PLATES is set; otherwise the forges draw as always.
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });

const probe = mk(1, 1).getContext('2d', { willReadFrequently: true });
/** any CSS colour as [r, g, b, a] */
const seen = new Map();
const rgba = (c) => {
  if (seen.has(c)) return seen.get(c);
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = '#000';
  probe.fillStyle = c;
  probe.fillRect(0, 0, 1, 1);
  const v = [...probe.getImageData(0, 0, 1, 1).data];
  seen.set(c, v);
  return v;
};

const dark = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 < 34;
const code = (n) => `rgb(${n & 255},${n >> 8},${(n * 37 + 11) & 255})`;

/** a sheet that writes down what is drawn on it. k: how much larger than the drawing */
export class Tracing {
  constructor(w, h, k) {
    this.k = k;
    this.c = mk(w * k, h * k);
    this.id = this.c.getContext('2d');
    this.id.scale(k, k);
    this.list = [{ kind: 'ink' }];
    this.pics = mk(w * k, h * k);
    this.pc = this.pics.getContext('2d');
    this.pc.scale(k, k);
    this.one = null; // while set, everything drawn belongs to this one shape
    this.fill = '#000';
    this.line = '#000';
    this.alpha = 1;
    this.old = [];
    const me = this;
    this.x = new Proxy(this.id, {
      set(t, p, v) {
        if (p === 'fillStyle') me.fill = v;
        else if (p === 'strokeStyle') me.line = v;
        else if (p === 'globalAlpha') me.alpha = v;
        else if (!/^(shadow|filter|globalComp|imageSm)/.test(p)) me.id[p] = me.pc[p] = v;
        return true;
      },
      get(t, p) {
        if (p === 'fillStyle') return me.fill;
        if (p === 'strokeStyle') return me.line;
        if (p === 'globalAlpha') return me.alpha;
        const v = t[p];
        if (typeof v !== 'function') return v;
        if (me[`do_${p}`]) return (...a) => me[`do_${p}`](...a);
        return (...a) => {
          me.pc[p](...a);
          return v.apply(t, a);
        };
      },
    });
  }

  do_save() {
    this.old.push([this.fill, this.line, this.alpha]);
    this.id.save();
    this.pc.save();
  }

  do_restore() {
    if (this.old.length) [this.fill, this.line, this.alpha] = this.old.pop();
    this.id.restore();
    this.pc.restore();
  }

  gradient(...a) {
    const s = [];
    return { s, r: a.length === 6 ? a[5] : 0, addColorStop: (at, c) => s.push([at, c]) };
  }

  do_createRadialGradient(...a) {
    return this.gradient(...a);
  }

  do_createLinearGradient(...a) {
    return this.gradient(...a);
  }

  /** the number for a shape in this colour; null for what a woodcut has not got: glows and glass */
  num(c, kind) {
    if (this.one) return this.one;
    if (c.s) {
      if (c.s.some(([, v]) => rgba(v)[3] < 200)) return null;
      c = c.s.toSorted((a, b) => Math.abs(a[0] - 0.55) - Math.abs(b[0] - 0.55))[0][1];
    }
    const v = rgba(c);
    const a = (v[3] / 255) * this.alpha;
    if (a < 0.98 && Math.min(v[0], v[1], v[2]) > 165) return null; // shine
    if (a < 0.16) return null;
    if (dark(v) && a > 0.6) return 'ink';
    this.list.push({ kind, col: v.slice(0, 3), a });
    return this.list.length - 1;
  }

  do_fill(...a) {
    const n = this.num(this.fill, 'fill');
    if (n === null) return;
    this.id.fillStyle = code(n === 'ink' ? 0 : n);
    this.id.fill(...a);
  }

  do_stroke(...a) {
    const n = this.num(this.line, 'line');
    if (n === null) return;
    this.id.strokeStyle = code(n === 'ink' ? 0 : n);
    this.id.stroke(...a);
  }

  do_fillText(...a) {
    const n = this.num(this.fill, 'fill');
    if (n === null) return;
    this.id.fillStyle = code(n === 'ink' ? 0 : n);
    this.id.fillText(...a);
  }

  do_strokeText(...a) {
    const n = this.num(this.line, 'line');
    if (n === null) return;
    this.id.strokeStyle = code(n === 'ink' ? 0 : n);
    this.id.strokeText(...a);
  }

  do_fillRect(...a) {
    const n = this.num(this.fill, 'ground');
    if (n === null) return;
    this.id.fillStyle = code(n === 'ink' ? 0 : n);
    this.id.fillRect(...a);
  }

  /** a finished picture set into this one: kept as it is */
  do_drawImage(m, ...a) {
    this.pc.drawImage(m, ...a);
    this.list.push({ kind: 'pic' });
    const s = mk(m.width, m.height);
    const y = s.getContext('2d');
    y.drawImage(m, 0, 0);
    y.globalCompositeOperation = 'source-in';
    y.fillStyle = code(this.list.length - 1);
    y.fillRect(0, 0, s.width, s.height);
    this.id.drawImage(s, ...a);
  }

  /** one part of the forge: a material, its shape and what is carved into it */
  part(mat, col, shape, { carve, bevel = 3, ink = 1.3 }) {
    this.list.push({ kind: 'part', mat, col, bevel, ink });
    this.one = this.list.length - 1;
    const x = this.x;
    x.save();
    x.lineCap = x.lineJoin = 'round';
    x.lineWidth = 1;
    shape(x);
    x.restore();
    this.one = null;
    if (carve) {
      this.list.push({ kind: 'cut', on: this.list.length - 1 });
      this.one = this.list.length - 1;
      x.save();
      x.lineCap = x.lineJoin = 'round';
      x.lineWidth = 1;
      carve(x);
      x.restore();
      this.one = null;
    }
  }

  /** a shape given point by point, as torn sheets are */
  dots(f, w, h) {
    const q = 2;
    const s = mk(w * q, h * q);
    const y = s.getContext('2d');
    let n = 0;
    const c = [0, 0, 0];
    this.list.push({ kind: 'sheet', a: 1 });
    y.fillStyle = code(this.list.length - 1);
    for (let b = 0; b < s.height; b++) {
      for (let a = 0; a < s.width; a++) {
        const v = f((a + 0.5) / q, (b + 0.5) / q);
        if (!v || (v[3] ?? 1) < 0.5) continue;
        y.fillRect(a, b, 1, 1);
        for (let i = 0; i < 3; i++) c[i] += v[i];
        n++;
      }
    }
    this.list.at(-1).col = c.map((v) => v / Math.max(1, n));
    this.id.imageSmoothingEnabled = false;
    this.id.drawImage(s, 0, 0, w, h);
    this.id.imageSmoothingEnabled = true;
  }

  out() {
    return {
      k: this.k,
      list: this.list,
      ids: this.c.toDataURL('image/png'),
      pics: this.list.some((l) => l.kind === 'pic') ? this.pics.toDataURL('image/png') : null,
    };
  }
}
