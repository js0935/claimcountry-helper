#!/usr/bin/env node
// 產生 app/icon.png（256×256）與系統匣圖示（32×32，AA5 依狀態變色）
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

function makePng(S, ring, dot) {
  const px = Buffer.alloc(S * S * 4);
  const put = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= S || y >= S) return;
    const i = (y * S + x) * 4;
    px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
  };
  const bg = [17, 24, 33];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const d = Math.hypot(x - S / 2, y - S / 2);
      if (d > S / 2 - Math.max(2, S / 64)) { put(x, y, 0, 0, 0, 0); continue; }
      let c = bg;
      if (d > S * 0.375 && d < S * 0.4375) c = ring;         // 外環
      else if (d < S * 0.172) c = dot;                        // 靶心
      else if (d < S * 0.219) c = bg;                         // 靶心內黑圈
      else if (d < S * 0.25) c = [240, 246, 252];             // 白圈
      put(x, y, c[0], c[1], c[2], 255);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc(S * (S * 4 + 1));
  for (let y = 0; y < S; y++) {
    raw[y * (S * 4 + 1)] = 0;
    px.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const ORANGE = [229, 161, 58];
const GREEN = [63, 185, 80];
const GREY = [110, 118, 129];
const RED = [248, 81, 73];

const out = [
  ['icon.png', 256, ORANGE, ORANGE],
  ['tray-run.png', 32, GREEN, GREEN],
  ['tray-stop.png', 32, GREY, GREY],
  ['tray-ts.png', 32, RED, RED],
];
for (const [name, size, ring, dot] of out) {
  const png = makePng(size, ring, dot);
  fs.writeFileSync(path.join(root, 'app', name), png);
  console.log('✅ app/' + name + ' (' + png.length + ' bytes, ' + size + '×' + size + ')');
}
