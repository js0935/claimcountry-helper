#!/usr/bin/env node
// Y13 一次性：把 cc-helper.user.js 依區段切成 src/*.js，並驗證「合併後與原檔逐位元相同」
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcPath = path.join(root, 'cc-helper.user.js');
const orig = fs.readFileSync(srcPath, 'utf8');

const MARKERS = [
  ['01-i18n.js', '  // ── N14 多語系'],
  ['02-runtime.js', '  // ── P6 背景計時'],
  ['03-ui.js', '  // ── N15 手機友善 CSS'],
  ['04-settings.js', '  // ── 設定持久化'],
  ['05-dom.js', '  // ── N1 選擇器備援'],
  ['06-loop.js', '  // ── U8 自動加入求助'],
  ['07-alien.js', '  // ── P18 外星人入侵模式'],
  ['08-tick.js', '  // ── P7 計時器合併'],
];

// 檢查每個 marker 唯一
for (const [name, m] of MARKERS) {
  const n = orig.split(m).length - 1;
  if (n !== 1) { console.error('❌ marker 不唯一或不存在:', name, m, 'count=' + n); process.exit(1); }
}

const cuts = MARKERS.map(([name, m]) => ({ name, idx: orig.indexOf(m) }));
cuts.sort((a, b) => a.idx - b.idx);

const dir = path.join(root, 'src');
fs.mkdirSync(dir, { recursive: true });

const parts = [];
let prev = 0;
for (let i = 0; i < cuts.length; i++) {
  const end = cuts[i].idx;
  const name = i === 0 ? '00-header.js' : cuts[i - 1].name;
  // 區段內容：從 prev 到 end
  parts.push({ name, text: orig.slice(prev, end) });
  prev = end;
}
parts.push({ name: cuts[cuts.length - 1].name, text: orig.slice(prev) });

for (const p of parts) fs.writeFileSync(path.join(dir, p.name), p.text, 'utf8');

// 驗證：依檔名排序合併 === 原檔
const joined = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('');
if (joined !== orig) {
  console.error('❌ 合併結果與原檔不同！length', joined.length, 'vs', orig.length);
  process.exit(1);
}
console.log('✅ 切成', parts.length, '個檔（src/），合併結果與原檔逐位元相同（' + orig.length + ' chars）');
for (const p of parts) console.log('  ' + p.name + '  ' + p.text.length);
