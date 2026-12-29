#!/usr/bin/env node
// O19 建置腳本：同步 content.js、檢查版本一致、跑測試、印出打包指令
//   node scripts/build.mjs            # 同步 + 檢查 + 跑測試
//   node scripts/build.mjs --no-test  # 只同步 + 檢查
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const noTest = process.argv.includes('--no-test');

const user = read('cc-helper.user.js');
const manifest = JSON.parse(read('extension/manifest.json'));

// Y13：從 src/*.js 合併出 cc-helper.user.js（模組化；單檔 userscript 仍是最終產物）
const srcDir = path.join(root, 'src');
if (fs.existsSync(srcDir)) {
  const parts = fs.readdirSync(srcDir).filter(f => f.endsWith('.js')).sort();
  const joined = parts.map(f => fs.readFileSync(path.join(srcDir, f), 'utf8')).join('');
  fs.writeFileSync(path.join(root, 'cc-helper.user.js'), joined, 'utf8');
  console.log('✅ 由 src/ 合併 ' + parts.length + ' 檔 → cc-helper.user.js (' + joined.length + ' chars)');
}
const user2 = read('cc-helper.user.js');

const atVer = (user2.match(/\/\/ @version\s+([\d.]+)/) || [])[1];
const constVer = (user2.match(/const VERSION = '([\d.]+)';/) || [])[1];
if (!atVer || atVer !== constVer) { console.error('❌ userscript 版本不一致:', atVer, constVer); process.exit(1); }
if (manifest.version !== atVer) { console.error('❌ manifest 版本不一致:', manifest.version, atVer); process.exit(1); }

fs.copyFileSync(path.join(root, 'cc-helper.user.js'), path.join(root, 'extension/content.js'));
console.log('✅ content.js 已同步 (v' + atVer + ')');

// Y23：桌面應用版（app/）也同步同一份腳本與版本
const appPkgPath = path.join(root, 'app/package.json');
if (fs.existsSync(appPkgPath)) {
  fs.copyFileSync(path.join(root, 'cc-helper.user.js'), path.join(root, 'app/cc-helper.user.js'));
  let ap = fs.readFileSync(appPkgPath, 'utf8');
  const appVer = atVer.split('.').length === 2 ? atVer + '.0' : atVer;   // electron-builder 要 semver
  ap = ap.replace(/"version":\s*"[\d.]+"/, '"version": "' + appVer + '"');
  fs.writeFileSync(appPkgPath, ap, 'utf8');
  console.log('✅ app/cc-helper.user.js 與 app/package.json 已同步 (v' + atVer + ')');
}

const run = (args) => { console.log('▶ node ' + args.join(' ')); execFileSync(process.execPath, args, { cwd: root, stdio: 'inherit' }); };
run(['--check', 'cc-helper.user.js']);
run(['--check', 'extension/content.js']);
run(['--check', 'extension/background.js']);
run(['--check', 'extension/options.js']);
run(['--check', 'extension/popup.js']);
run(['--check', 'app/main.js']);
run(['--check', 'app/preload.js']);
run(['tests/static-check.js']);
run(['tests/lint-ids.js']);
if (!noTest) run(['tests/dom-test.js']);
if (!noTest) run(['tests/nq-test.js']);

const zip = path.join(process.env.TEMP || '/tmp', 'claimcountry-helper-extension-v' + atVer + '.zip');
console.log('\n📦 打包指令：');
console.log('powershell -NoProfile -Command "Compress-Archive -Path extension\\* -DestinationPath \\"' + zip + '\\" -Force"');
console.log('🏷️ 發佈： git tag v' + atVer + ' && git push --tags && gh release create v' + atVer + ' "' + zip + '" cc-helper.user.js --title "v' + atVer + '"');
