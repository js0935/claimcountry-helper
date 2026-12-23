#!/usr/bin/env node
// AG1：桌面版自動監測（用 Chrome DevTools Protocol 連進去讀 console／狀態）
// 用法：node scripts/monitor-app.mjs [秒數] [exe 路徑]
//   例：node scripts/monitor-app.mjs 60
//       node scripts/monitor-app.mjs 60 dist-app/win-unpacked/Claim Country Helper.exe
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const secs = Number(process.argv[2] || 45);
const exe = process.argv[3] || path.join(root, 'dist-app', 'win-unpacked', 'Claim Country Helper.exe');
const port = 9222 + Math.floor(Math.random() * 300);
const sleep = ms => new Promise(r => setTimeout(r, ms));

if (!fs.existsSync(exe)) { console.error('找不到 exe：' + exe); process.exit(1); }

console.log('▶ 啟動 ' + exe + '（remote debugging ' + port + '）');
const child = spawn(exe, ['--remote-debugging-port=' + port], { stdio: ['ignore', 'pipe', 'pipe'], detached: false });
let out = '';
child.stdout.on('data', d => { out += d.toString(); });
child.stderr.on('data', d => { out += d.toString(); });
let exited = false;
child.on('exit', (code) => { exited = true; console.log('[monitor] 進程結束 code=' + code); });

const cleanup = () => { try { if (!exited) child.kill(); } catch (e) {} };
process.on('exit', cleanup);

async function targets() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch('http://127.0.0.1:' + port + '/json/list');
      const j = await r.json();
      const pages = j.filter(t => t.type === 'page' && /claimcountry\.world/.test(t.url || ''));
      if (pages.length) return pages;
    } catch (e) {}
    await sleep(1000);
  }
  return [];
}

const pages = await targets();
if (!pages.length) {
  console.log('❌ 連不到頁面（可能被 Cloudflare 擋或還沒載入）');
  console.log(out.slice(-2000));
  cleanup();
  process.exit(2);
}

const ws = new WebSocket(pages[0].webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
const consoleLogs = [];
const exceptions = [];
const logs = [];

const send = (method, params = {}) => new Promise((resolve) => {
  const myId = ++id;
  pending.set(myId, resolve);
  ws.send(JSON.stringify({ id: myId, method, params }));
});

ws.addEventListener('message', ev => {
  let msg;
  try { msg = JSON.parse(ev.data); } catch (e) { return; }
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result || msg.error); pending.delete(msg.id); return; }
  if (msg.method === 'Runtime.consoleAPICalled') {
    const text = (msg.params.args || []).map(a => a.value !== undefined ? String(a.value) : (a.description || a.type)).join(' ');
    consoleLogs.push({ level: msg.params.type, text });
  } else if (msg.method === 'Runtime.exceptionThrown') {
    exceptions.push(String(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text || ''));
  } else if (msg.method === 'Log.entryAdded') {
    logs.push({ level: msg.params.entry.level, text: msg.params.entry.text });
  }
});

await new Promise(r => ws.addEventListener('open', r));
await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');

const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  return r && r.result ? r.result.value : undefined;
};

console.log('▶ 監測 ' + secs + ' 秒…');
const snapshots = [];
const t0 = Date.now();
while (Date.now() - t0 < secs * 1000) {
  await sleep(5000);
  const snap = await evalJs(`JSON.stringify((()=>{try{
    const g=k=>{try{return JSON.parse(localStorage.getItem('c c h:'+k))}catch(e){return null}};
    const ui=document.getElementById('cc-helper-ui');
    return {
      title: document.title,
      url: location.href,
      helperOn: !!window.__CC_HELPER_ON,
      panel: !!ui,
      status: (document.getElementById('cc-h-status')||{}).textContent||'',
      quota: (document.getElementById('cc-h-quota')||{}).textContent||'',
      run: localStorage.getItem('c c h:wasRunning')==='true',
      hourly: (g('hourly')||{}).n||0,
      hold: g('hold'),
      me: g('myName')||'',
      bounty: g('bounty'),
      logTail: ((document.getElementById('cc-h-log')||{}).textContent||'').split('\\n').slice(-5),
      sheetName: (document.querySelector('.sheet .name')||{}).textContent||'',
      holdTxt: (document.querySelector('.sheet .hold-txt')||{}).textContent||'',
      claimBtn: (document.querySelector('button.claim')||{}).textContent||'',
      path: location.pathname,
    };
  }catch(e){return {err:String(e)}}})())`);
  try { const s = JSON.parse(snap); snapshots.push(s); console.log('t+' + Math.round((Date.now() - t0) / 1000) + 's ' + (s.status || '').slice(0, 50) + ' | ' + (s.logTail || []).join(' ; ').slice(-160)); } catch (e) {}
}
const last = snapshots[snapshots.length - 1] || {};
console.log('\n=== 最後狀態 ===');
console.log(JSON.stringify(last, null, 1));

console.log('\n=== console（' + consoleLogs.length + ' 筆）===');
for (const c of consoleLogs.slice(-25)) console.log('[' + c.level + '] ' + c.text.slice(0, 300));

console.log('\n=== 未捕捉例外（' + exceptions.length + '）===');
for (const e of exceptions.slice(-10)) console.log(e.slice(0, 500));

console.log('\n=== 瀏覽器 log（' + logs.length + '）===');
for (const l of logs.filter(x => x.level !== 'verbose').slice(-15)) console.log('[' + l.level + '] ' + l.text.slice(0, 300));

console.log('\n=== 進程 stdout/stderr（最後 15 行）===');
console.log(out.split('\n').filter(Boolean).slice(-15).join('\n'));

// 遊戲頁自己的 CSP 訊息（Cloudflare beacon）不算我們的錯
const isPageOwn = t => /cloudflareinsights|Content Security Policy/i.test(String(t || ''));
const errCount =
  consoleLogs.filter(c => c.level === 'error' && !isPageOwn(c.text)).length +
  exceptions.length +
  logs.filter(l => l.level === 'error' && !isPageOwn(l.text)).length;
const pageOwn = logs.filter(l => l.level === 'error' && isPageOwn(l.text)).length;
console.log('\n摘要：我們的錯誤 ' + errCount + '、例外 ' + exceptions.length + '、遊戲頁自身 CSP 訊息 ' + pageOwn + '、頁面 ' + (last.helperOn ? '助手已注入' : '助手未注入') + '、面板 ' + (last.panel ? '有' : '無'));

ws.close();
cleanup();
await sleep(1500);
process.exit(errCount ? 1 : 0);
