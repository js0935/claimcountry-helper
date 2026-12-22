#!/usr/bin/env node
// AA16：真站煙霧測試（Playwright，可選）。沒安裝 playwright 會自動略過。
// 用法：npm i -D playwright && npx playwright install chromium && node tests/e2e-live.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = fs.readFileSync(path.join(root, 'cc-helper.user.js'), 'utf8');

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch (e) {
  console.log('SKIP e2e-live：未安裝 playwright（npm i -D playwright && npx playwright install chromium）');
  process.exit(0);
}

const R = [];
const ok = (name, cond) => { R.push((cond ? 'PASS ' : 'FAIL ') + name); };

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  locale: 'zh-TW',
  viewport: { width: 1280, height: 860 },
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e && e.message || e)));

await page.goto('https://claimcountry.world/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(4000);
await page.addScriptTag({ content: src });
await page.waitForTimeout(3000);

const st = await page.evaluate(() => ({
  on: !!window.__CC_HELPER_ON,
  ui: !!document.getElementById('cc-helper-ui'),
  ver: (document.querySelector('#cc-h-head b') || {}).textContent || '',
  title: document.title,
}));
ok('頁面載入成功（' + st.title.slice(0, 40) + '）', /Claim Your Country/i.test(st.title));
ok('助手已注入（__CC_HELPER_ON）', st.on);
ok('面板已建立（#cc-helper-ui）', st.ui);
ok('標題顯示版本（' + st.ver.trim() + '）', /v\d+\.\d+/.test(st.ver));
ok('沒有頁面 JS 例外（' + errors.length + '）', errors.length === 0);
if (errors.length) console.log(errors.slice(0, 5).join('\n'));

await browser.close();
const pass = R.filter(x => x.startsWith('PASS')).length;
R.push('---- ' + pass + '/' + R.length + ' PASS ----');
console.log(R.join('\n'));
process.exit(pass === R.length ? 0 : 1);
