#!/usr/bin/env node
// 產生 app/icon.png（256×256，純 Node，無外部依賴）：深色底 + 橘色靶心
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = 256;
const px = Buffer.alloc(S * S * 4);

const put = (x, y, r, g, b, a = 255) => {
  if (x < 0 || y < 0 || x >= S || y >= S) return;
  const i = (y * S + x) * 4;
  px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
};

for (let y = 0; y < S; y++) {
  for (let x = 0; x < S; x++) {
    const dx = x - S / 2, dy = y - S / 2;
    const d = Math.hypot(dx, dy);
    if (d > S / 2 - 4) { put(x, y, 0, 0, 0, 0); continue; }        // 圓角外透明
    let c = [17, 24, 33];                                          // #111821 底
    if (d > 96 && d < 112) c = [229, 161, 58];                     // 外環橘
    else if (d < 44) c = [229, 161, 58];                           // 靶心
    else if (d < 56) c = [17, 24, 33];                             // 靶心內黑圈
    else if (d < 64) c = [240, 246, 252];                          // 白圈
    put(x, y, c[0], c[1], c[2], 255);
  }
}

// PNG 編碼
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

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4);
ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

const raw = Buffer.alloc(S * (S * 4 + 1));
for (let y = 0; y < S; y++) {
  raw[y * (S * 4 + 1)] = 0;
  px.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4);
}
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const out = path.join(root, 'app', 'icon.png');
fs.writeFileSync(out, png);
console.log('✅ ' + out + ' (' + png.length + ' bytes, ' + S + 'x' + S + ')');
