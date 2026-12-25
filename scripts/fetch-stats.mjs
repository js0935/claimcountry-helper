#!/usr/bin/env node
// 抓取發佈統計：Greasy Fork 安裝數／檢查更新數 + GitHub Release 附件下載次數 → 寫入 STATS.md
// 用法：node scripts/fetch-stats.mjs
// 環境變數：GITHUB_TOKEN（選用，Actions 會自動提供；可避免 API 速率限制）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GF_ID = '612153';
const REPO = 'js0935/claimcountry-helper';
const TOKEN = process.env.GITHUB_TOKEN || '';

async function getJson(url, headers) {
  const r = await fetch(url, {
    redirect: 'follow',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
      'Accept': 'application/json,text/plain,*/*',
      ...(headers || {}),
    },
  });
  if (!r.ok) throw new Error(url + ' → ' + r.status);
  return r.json();
}

(async () => {
  // 1) Greasy Fork 每日統計（失敗時沿用 STATS.md 上次的數字）
  let gf = {};
  let gfOk = true;
  try {
    gf = await getJson(`https://greasyfork.org/zh-TW/scripts/${GF_ID}/stats.json`);
  } catch (e) { gfOk = false; console.error('Greasy Fork 失敗:', e.message); }

  const days = Object.keys(gf).sort();
  let installs = 0, checks = 0;
  for (const d of days) { installs += gf[d].installs || 0; checks += gf[d].update_checks || 0; }
  if (!gfOk) {
    try {
      const prev = fs.readFileSync(path.join(ROOT, 'STATS.md'), 'utf8');
      const mi = prev.match(/安裝總數：\*\*(\d+)\*\*/);
      const mc = prev.match(/檢查更新次數：\*\*(\d+)\*\*/);
      if (mi) installs = +mi[1];
      if (mc) checks = +mc[1];
      console.error('（沿用上次數字：安裝 ' + installs + '、檢查更新 ' + checks + '）');
    } catch (e) {}
  }

  // 2) GitHub releases 附件下載
  let releases = [];
  try {
    releases = await getJson(`https://api.github.com/repos/${REPO}/releases?per_page=100`, {
      'User-Agent': 'cc-helper-stats',
      ...(TOKEN ? { Authorization: 'Bearer ' + TOKEN } : {}),
    });
  } catch (e) { console.error('GitHub API 失敗:', e.message); }

  let totalDl = 0;
  const relRows = [];
  for (const r of releases) {
    const assets = (r.assets || []).map(a => ({ name: a.name, dl: a.download_count || 0 }));
    const sum = assets.reduce((s, a) => s + a.dl, 0);
    totalDl += sum;
    relRows.push({ tag: r.tag_name, sum, assets, published: (r.published_at || '').slice(0, 10) });
  }

  // 3) 寫入 STATS.md
  const now = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const lines = [];
  lines.push('# 發佈統計');
  lines.push('');
  lines.push('> 由 `scripts/fetch-stats.mjs` 自動產生（GitHub Actions 每日執行），最後更新：' + now);
  lines.push('');
  lines.push('## Greasy Fork（腳本 ' + GF_ID + '）');
  lines.push('');
  lines.push('- 頁面：https://greasyfork.org/zh-TW/scripts/' + GF_ID);
  lines.push('- 安裝總數：**' + installs + '**');
  lines.push('- 檢查更新次數：**' + checks + '**');
  lines.push('');
  if (days.length) {
    lines.push('| 日期 | 安裝 | 檢查更新 |');
    lines.push('|---|---|---|');
    for (const d of days.slice(-14)) lines.push('| ' + d + ' | ' + (gf[d].installs || 0) + ' | ' + (gf[d].update_checks || 0) + ' |');
    lines.push('');
  }
  lines.push('## GitHub Releases（附件下載次數）');
  lines.push('');
  lines.push('- 合計：**' + totalDl + '**');
  lines.push('');
  lines.push('| 版本 | 發佈日 | userscript | extension zip | 合計 |');
  lines.push('|---|---|---|---|---|');
  for (const r of relRows) {
    const u = r.assets.find(a => a.name === 'cc-helper.user.js');
    const z = r.assets.find(a => a.name.endsWith('.zip'));
    lines.push('| ' + r.tag + ' | ' + r.published + ' | ' + (u ? u.dl : '-') + ' | ' + (z ? z.dl : '-') + ' | ' + r.sum + ' |');
  }
  lines.push('');
  lines.push('_注意：GitHub raw（`cc-helper.user.js`）的下載不會計數；Tampermonkey 自動更新檢查也不計入 GitHub。_');
  lines.push('');

  fs.writeFileSync(path.join(ROOT, 'STATS.md'), lines.join('\n'), 'utf8');
  console.log('✅ STATS.md 已更新：Greasy Fork 安裝 ' + installs + '、檢查更新 ' + checks + '、GitHub 附件下載 ' + totalDl + '（' + relRows.length + ' 個 release）');

  // 4) 同步更新 README 的下載次數區塊（<!-- STATS:START --> … <!-- STATS:END -->）
  try {
    const readmePath = path.join(ROOT, 'README.md');
    let rd = fs.readFileSync(readmePath, 'utf8');
    const block = [
      '<!-- STATS:START -->',
      '> 📊 **下載次數**（每日自動更新，最後更新 ' + now + '）',
      '>',
      '> - **GitHub Releases 附件下載：' + totalDl + '**（' + relRows.length + ' 個 release）',
      '> - **Greasy Fork 安裝：' + installs + '** · 檢查更新：' + checks,
      '> - 版本明細：[`STATS.md`](STATS.md)',
      '<!-- STATS:END -->',
    ].join('\n');
    if (rd.includes('<!-- STATS:START -->') && rd.includes('<!-- STATS:END -->')) {
      rd = rd.replace(/<!-- STATS:START -->[\s\S]*?<!-- STATS:END -->/, block);
      fs.writeFileSync(readmePath, rd, 'utf8');
      console.log('✅ README.md 下載次數區塊已更新');
    } else {
      console.log('（README.md 沒有 STATS 標記，略過）');
    }
  } catch (e) { console.error('README 更新失敗:', e.message); }
})().catch(e => { console.error(e); process.exit(1); });
