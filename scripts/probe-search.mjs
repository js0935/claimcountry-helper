// AG7：探針 — 測「搜尋」清單能不能讀到列（AF11 巡邏用）
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exe = path.join(root, 'dist-app', 'win-unpacked', 'Claim Country Helper.exe');
const port = 9341;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const child = spawn(exe, ['--remote-debugging-port=' + port], { stdio: 'ignore' });
process.on('exit', () => { try { child.kill(); } catch (e) {} });

let pages = [];
for (let i = 0; i < 40 && !pages.length; i++) {
  try {
    const j = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    pages = j.filter(t => t.type === 'page' && /claimcountry/.test(t.url || ''));
  } catch (e) {}
  if (!pages.length) await sleep(1000);
}
const ws = new WebSocket(pages[0].webSocketDebuggerUrl);
let id = 0; const pend = new Map();
const send = (method, params = {}) => new Promise(res => { const my = ++id; pend.set(my, res); ws.send(JSON.stringify({ id: my, method, params })); });
ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result || m.error); pend.delete(m.id); } });
await new Promise(r => ws.addEventListener('open', r));
await send('Runtime.enable');
const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.value;

await sleep(3000);
console.log('1) 停助手');
console.log(await ev(`(()=>{const b=document.getElementById('cc-h-go'); if(b && /停止|Stop/.test(b.textContent)) b.click(); return b?b.textContent:'no'})()`));
await sleep(600);

console.log('2) 有哪些 aria-label 的按鈕');
console.log(await ev(`JSON.stringify([...document.querySelectorAll('button[aria-label]')].map(b=>b.getAttribute('aria-label')).slice(0,20))`));

console.log('3) 按搜尋');
console.log(await ev(`(()=>{const b=[...document.querySelectorAll('button[aria-label]')].find(x=>/搜尋|search/i.test(x.getAttribute('aria-label')||'')); if(!b) return 'no btn'; b.click(); return 'clicked '+b.getAttribute('aria-label')})()`));

for (let i = 0; i < 10; i++) {
  await sleep(400);
  const n = await ev(`document.querySelectorAll('div.lrow').length`);
  const inp = await ev(`!!document.querySelector('input[type=search]')`);
  console.log('  +' + ((i + 1) * 400) + 'ms rows=' + n + ' searchInput=' + inp);
  if (n > 0) break;
}
console.log('4) 前 5 列：');
console.log(await ev(`JSON.stringify([...document.querySelectorAll('div.lrow')].slice(0,5).map(r=>(r.textContent||'').replace(/\\s+/g,' ').trim().slice(0,60)))`));
console.log('6) 第一列 HTML：');
console.log(await ev(`(document.querySelector('div.lrow')||{}).outerHTML ? document.querySelector('div.lrow').outerHTML.slice(0,400) : 'none'`));
ws.close();
child.kill();
process.exit(0);
