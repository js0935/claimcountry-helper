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

const atVer = (user.match(/\/\/ @version\s+([\d.]+)/) || [])[1];
const constVer = (user.match(/const VERSION = '([\d.]+)';/) || [])[1];
if (!atVer || atVer !== constVer) { console.error('❌ userscript 版本不一致:', atVer, constVer); process.exit(1); }
if (manifest.version !== atVer) { console.error('❌ manifest 版本不一致:', manifest.version, atVer); process.exit(1); }

fs.copyFileSync(path.join(root, 'cc-helper.user.js'), path.join(root, 'extension/content.js'));
console.log('✅ content.js 已同步 (v' + atVer + ')');

const run = (args) => { console.log('▶ node ' + args.join(' ')); execFileSync(process.execPath, args, { cwd: root, stdio: 'inherit' }); };
run(['--check', 'cc-helper.user.js']);
run(['--check', 'extension/content.js']);
run(['--check', 'extension/background.js']);
run(['--check', 'extension/options.js']);
run(['--check', 'extension/popup.js']);
run(['tests/static-check.js']);
run(['tests/lint-ids.js']);
if (!noTest) run(['tests/dom-test.js']);

const zip = path.join(process.env.TEMP || '/tmp', 'claimcountry-helper-extension-v' + atVer + '.zip');
console.log('\n📦 打包指令：');
console.log('powershell -NoProfile -Command "Compress-Archive -Path extension\\* -DestinationPath \\"' + zip + '\\" -Force"');
console.log('🏷️ 發佈： git tag v' + atVer + ' && git push --tags && gh release create v' + atVer + ' "' + zip + '" cc-helper.user.js --title "v' + atVer + '"');
