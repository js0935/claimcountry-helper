#!/usr/bin/env node
// Y14 Release 自動化：bump 版本（三處）→ build → zip → commit → tag → push → gh release
// 用法：
//   node scripts/release.mjs 9.8 "release notes 檔路徑"      # 真的發佈
//   node scripts/release.mjs 9.8 "notes.md" --dry            # 只印出將做的事
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const ver = args.find(a => /^\d+\.\d+$/.test(a));
const notes = args.find(a => a.endsWith('.md'));
if (!ver) { console.error('用法：node scripts/release.mjs <版本，如 9.8> [notes.md] [--dry]'); process.exit(1); }

const p = f => path.join(root, f);
const read = f => fs.readFileSync(p(f), 'utf8');
const write = (f, s) => fs.writeFileSync(p(f), s, 'utf8');
const run = (cmd, a, opts = {}) => {
  console.log('▶ ' + cmd + ' ' + a.join(' '));
  if (dry) return '';
  return execFileSync(cmd, a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });
};

// 1) bump 版本（三處；Y13 後原始碼在 src/*.js，cc-helper.user.js 由 build 產生）
const srcDir = p('src');
const targets = fs.existsSync(srcDir) ? fs.readdirSync(srcDir).filter(f => f.endsWith('.js')).map(f => 'src/' + f) : ['cc-helper.user.js'];
let old = '';
for (const f of targets) {
  let t = read(f);
  const m = t.match(/\/\/ @version\s+([\d.]+)/) || t.match(/const VERSION = '([\d.]+)';/);
  if (m) old = old || m[1];
  t = t.replace(/\/\/ @version\s+[\d.]+/, '// @version      ' + ver)
       .replace(/const VERSION = '[\d.]+';/, "const VERSION = '" + ver + "';");
  write(f, t);
}

let m = read('extension/manifest.json');
m = m.replace(/"version":\s*"[\d.]+"/, '"version": "' + ver + '"');
write('extension/manifest.json', m);
console.log('✅ 版本 ' + old + ' → ' + ver);

// 2) build（會同步 content.js 並跑全部測試）
run(process.execPath, ['scripts/build.mjs']);

// 3) zip
const zip = path.join(process.env.TEMP || '/tmp', 'claimcountry-helper-extension-v' + ver + '.zip');
if (!dry) {
  try { fs.rmSync(zip, { force: true }); } catch {}
  execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path "${p('extension')}\\*" -DestinationPath "${zip}" -Force`], { stdio: 'inherit' });
  console.log('📦 ' + zip);
}

// 4) git commit / tag / push
run('git', ['add', '-A']);
run('git', ['commit', '-q', '-m', 'release: v' + ver]);
run('git', ['tag', 'v' + ver]);
run('git', ['pull', '--rebase']);   // 先接上遠端（例如每日統計自動提交的 STATS.md）
run('git', ['push']);
run('git', ['push', '--tags']);

// 5) gh release
const relArgs = ['release', 'create', 'v' + ver, zip, 'cc-helper.user.js', '--title', 'v' + ver];
if (notes) relArgs.push('--notes-file', notes); else relArgs.push('--notes', 'v' + ver);
run('gh', relArgs);

console.log(dry ? '\n(dry-run 結束，沒有實際改動)' : '\n🚀 已發佈 v' + ver);
