#!/usr/bin/env node
// 桌面應用版打包：同步 cc-helper.user.js → app/ → electron-builder 產出 Windows 安裝檔與免安裝版
// 用法：
//   node scripts/build-app.mjs            # 完整打包（NSIS + portable）
//   node scripts/build-app.mjs --dir      # 只產出未封裝目錄（較快，測試用）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const appDir = path.join(root, 'app');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

// 1) 同步腳本與版本
const user = read('cc-helper.user.js');
fs.writeFileSync(path.join(appDir, 'cc-helper.user.js'), user, 'utf8');
const ver = (user.match(/\/\/ @version\s+([\d.]+)/) || [])[1];
const semver = ver && ver.split('.').length === 2 ? ver + '.0' : ver;   // electron-builder 要 semver
const pkgPath = path.join(appDir, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
if (semver && pkg.version !== semver) {
  pkg.version = semver;
  fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');
  console.log('✅ app/package.json 版本 → ' + semver);
}
if (!fs.existsSync(path.join(appDir, 'icon.png'))) {
  await import('./make-icon.mjs');
}

// AG6：打包前先清掉 dist-app 裡舊版本的 exe／blockmap（只留目前版本）
try {
  const outDir = path.join(root, 'dist-app');
  if (fs.existsSync(outDir)) {
    for (const f of fs.readdirSync(outDir)) {
      const m = f.match(/(\d+\.\d+\.\d+)/);
      if (m && semver && m[1] !== semver) {
        fs.rmSync(path.join(outDir, f), { force: true });
        console.log('🧹 清掉舊版：' + f);
      }
    }
  }
} catch (e) {}

const dirOnly = process.argv.includes('--dir');
const { build, Platform } = await import('electron-builder');

const targets = Platform.WINDOWS.createTarget(dirOnly ? ['dir'] : ['nsis', 'portable']);
console.log('▶ electron-builder (' + (dirOnly ? 'dir' : 'nsis+portable') + ') v' + pkg.version);
await build({
  projectDir: appDir,
  targets,
  publish: 'never',
  config: {
    electronVersion: pkg.build.electronVersion,
    productName: pkg.build.productName,
    appId: pkg.build.appId,
    files: pkg.build.files,
    directories: pkg.build.directories,
    win: pkg.build.win,
    nsis: pkg.build.nsis,
    portable: pkg.build.portable,
  },
});
// AG6：清掉 electron-builder 的中間檔（*.nsis.7z）
try {
  const outDir = path.join(root, 'dist-app');
  for (const f of fs.readdirSync(outDir)) {
    if (/\.nsis\.7z$/.test(f)) fs.rmSync(path.join(outDir, f), { force: true });
  }
} catch (e) {}

// AG7：檢查 latest.yml 的檔案名和 dist-app 裡的實際檔名一致（GitHub 會把空白換成點，會讓自動更新 404）
try {
  const outDir = path.join(root, 'dist-app');
  const ymlPath = path.join(outDir, 'latest.yml');
  if (!dirOnly && fs.existsSync(ymlPath)) {
    const yml = fs.readFileSync(ymlPath, 'utf8');
    const urls = [...yml.matchAll(/^\s*-\s*url:\s*(.+)$/gm)].map(m => m[1].trim());
    const bad = urls.filter(u => !fs.existsSync(path.join(outDir, u)) || /\s/.test(u));
    if (bad.length) {
      console.error('❌ latest.yml 裡的檔名對不上：' + bad.join(', '));
      process.exitCode = 1;
    } else {
      console.log('✅ latest.yml 檔名一致：' + urls.join(', '));
    }
  }
} catch (e) { console.error('AG7 檢查失敗', e && e.message); }

console.log('\n✅ 桌面版打包完成 → ' + path.join(root, 'dist-app'));
