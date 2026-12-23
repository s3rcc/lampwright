// Small binary messages for what is sent many times a second. Numbers keep two decimals, which is a centimetre.
// Reading never trusts the sender: anything cut short or too deep throws, and the caller drops the message.
import { rgb } from '../core/utils.js';

let buf = new DataView(new ArrayBuffer(65536));
let n = 0;
const text = new TextEncoder();
const untext = new TextDecoder();
const names = new Map(); // colour array -> hex, so a colour arrives as the very same array the game uses

export const nameColour = (hex) => names.set(rgb(hex), hex);

/** three floats that are a colour */
export class Tint {
  constructor(c) {
    this.c = c;
  }
}

function put(v, depth) {
  if (n > 60000) throw new RangeError('message too long');
  if (v === undefined || v === null) {
    buf.setUint8(n++, 0);
  } else if (v === true || v === false) {
    buf.setUint8(n++, v ? 1 : 2);
  } else if (typeof v === 'number') {
    if (Number.isInteger(v) && v >= -128 && v < 128) {
      buf.setUint8(n++, 3);
      buf.setInt8(n++, v);
    } else if (Number.isInteger(v) && v >= -32768 && v < 32768) {
      buf.setUint8(n++, 4);
      buf.setInt16(n, v);
      n += 2;
    } else if (Math.abs(v) < 327) {
      buf.setUint8(n++, 5);
      buf.setInt16(n, Math.round(v * 100));
      n += 2;
    } else {
      buf.setUint8(n++, 6);
      buf.setFloat32(n, Number.isFinite(v) ? v : 0);
      n += 4;
    }
  } else if (typeof v === 'string') {
    const b = text.encode(v).subarray(0, 255);
    buf.setUint8(n++, 7);
    buf.setUint8(n++, b.length);
    new Uint8Array(buf.buffer).set(b, n);
    n += b.length;
  } else if (v instanceof Tint) {
    const hex = names.get(v.c);
    buf.setUint8(n++, hex === undefined ? 11 : 10);
    for (let i = 0; i < 3; i++) {
      buf.setUint8(n++, hex === undefined ? Math.min(255, Math.max(0, v.c[i] * 64)) : (hex >> (16 - i * 8)) & 255);
    }
  } else if (v instanceof Uint8Array) {
    buf.setUint8(n++, 9);
    buf.setUint16(n, v.length);
    n += 2;
    new Uint8Array(buf.buffer).set(v, n);
    n += v.length;
  } else if (Array.isArray(v)) {
    if (depth > 6) throw new RangeError('message too deep');
    buf.setUint8(n++, 8);
    buf.setUint16(n, v.length);
    n += 2;
    for (const q of v) put(q, depth + 1);
  } else {
    throw new TypeError('cannot send ' + typeof v);
  }
}

export function encode(v) {
  n = 0;
  put(v, 0);
  return buf.buffer.slice(0, n);
}

let d = null;
let at = 0;

function get(depth) {
  const k = d.getUint8(at++);
  switch (k) {
    case 0:
      return undefined;
    case 1:
      return true;
    case 2:
      return false;
    case 3:
      return d.getInt8(at++);
    case 4:
      at += 2;
      return d.getInt16(at - 2);
    case 5:
      at += 2;
      return d.getInt16(at - 2) / 100;
    case 6: {
      at += 4;
      const v = d.getFloat32(at - 4);
      if (!Number.isFinite(v)) throw new RangeError('not a number');
      return v;
    }
    case 7: {
      const l = d.getUint8(at++);
      if (at + l > d.byteLength) throw new RangeError('cut short');
      at += l;
      return untext.decode(new Uint8Array(d.buffer, d.byteOffset + at - l, l));
    }
    case 8: {
      const l = d.getUint16(at);
      at += 2;
      if (depth > 6 || at + l > d.byteLength) throw new RangeError('bad list');
      const a = new Array(l);
      for (let i = 0; i < l; i++) a[i] = get(depth + 1);
      return a;
    }
    case 9: {
      const l = d.getUint16(at);
      at += 2 + l;
      if (at > d.byteLength) throw new RangeError('cut short');
      return new Uint8Array(d.buffer.slice(d.byteOffset + at - l, d.byteOffset + at));
    }
    case 10:
      at += 3;
      return rgb((d.getUint8(at - 3) << 16) | (d.getUint8(at - 2) << 8) | d.getUint8(at - 1));
    case 11:
      at += 3;
      return [d.getUint8(at - 3) / 64, d.getUint8(at - 2) / 64, d.getUint8(at - 1) / 64];
    default:
      throw new RangeError('unknown kind');
  }
}

export function decode(b) {
  d = new DataView(b);
  at = 0;
  return get(0);
}
