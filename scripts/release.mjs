#!/usr/bin/env node
// Y14 Release 自動化：bump 版本（三處）→ build → zip →（可選）打包桌面版 → commit → tag → push → gh release
// 用法：
//   node scripts/release.mjs 9.8 "release notes 檔路徑"            # 真的發佈（userscript＋擴充）
//   node scripts/release.mjs 9.8 "notes.md" --app                 # 同時本機打包 Electron 桌面版並上傳
//   node scripts/release.mjs 9.8 "notes.md" --dry                 # 只印出將做的事
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const withApp = args.includes('--app');
const ver = args.find(a => /^\d+\.\d+$/.test(a));
const notes = args.find(a => a.endsWith('.md'));
if (!ver) { console.error('用法：node scripts/release.mjs <版本，如 9.8> [notes.md] [--app] [--dry]'); process.exit(1); }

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

// 2b) --app：本機打包 Electron 桌面版（NSIS + portable）到 dist-app/
const appFiles = [];
if (withApp) {
  console.log('▶ 打包桌面版（electron-builder）…');
  if (!dry) {
    execFileSync(process.execPath, ['scripts/build-app.mjs'], {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false' },
    });
    const appVer = ver.split('.').length === 2 ? ver + '.0' : ver;
    for (const f of ['Claim Country Helper Setup ' + appVer + '.exe', 'Claim Country Helper ' + appVer + '.exe', 'latest.yml', 'Claim Country Helper Setup ' + appVer + '.exe.blockmap']) {
      const full = p(path.join('dist-app', f));
      if (fs.existsSync(full)) appFiles.push(full);
      else console.warn('⚠ 找不到 ' + full);
    }
    console.log('📦 桌面版：' + appFiles.map(f => path.basename(f)).join('、'));
  }
}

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
// AG8：pull --rebase 若在 STATS.md 衝突（每日統計自動提交）→ 取遠端版本後續跑
try {
  run('git', ['pull', '--rebase']);
} catch (e) {
  console.log('⚠ git pull --rebase 衝突 → 以遠端 STATS.md 為準後 continue');
  try { run('git', ['checkout', '--ours', 'STATS.md']); } catch (x) {}
  try { run('git', ['add', 'STATS.md']); } catch (x) {}
  try { execFileSync('git', ['rebase', '--continue'], { cwd: root, env: { ...process.env, GIT_EDITOR: 'true' }, stdio: 'ignore' }); } catch (x) {}
}
run('git', ['push']);
run('git', ['push', '--tags']);

// 5) gh release（AG3：若 CI 的 App workflow 已先建立同名 release → 改成上傳附件；AG5：先建 release 再逐一上傳，失敗會重試）
const notesArgs = notes ? ['--notes-file', notes] : ['--notes', 'v' + ver];
const uploadOne = (file) => {
  for (let i = 1; i <= 3; i++) {
    try { run('gh', ['release', 'upload', 'v' + ver, file, '--clobber']); return true; }
    catch (e) { console.log('⚠ 上傳失敗（第 ' + i + ' 次）：' + path.basename(file) + ' → ' + String(e.message || '').split('\n')[0]); if (i < 3) { try { execFileSync('powershell', ['-NoProfile', '-Command', 'Start-Sleep -Seconds 6']); } catch (x) {} } }
  }
  return false;
};
if (!dry) {
  let exists = false;
  try { execFileSync('gh', ['release', 'view', 'v' + ver], { cwd: root, stdio: 'ignore' }); exists = true; } catch (e) {}
  if (exists) {
    console.log('▶ release v' + ver + ' 已存在（可能 CI 先建立）→ 只上傳附件');
  } else {
    try { run('gh', ['release', 'create', 'v' + ver, '--title', 'v' + ver, ...notesArgs]); }
    catch (e) { console.log('⚠ gh release create 失敗（' + String(e.message || '').split('\n')[0] + '）→ 直接嘗試上傳'); }
  }
  const all = [zip, 'cc-helper.user.js', ...appFiles];
  for (const f of all) uploadOne(f);
}

console.log(dry ? '\n(dry-run 結束，沒有實際改動)' : '\n🚀 已發佈 v' + ver + (withApp ? '（含桌面版）' : ''));
