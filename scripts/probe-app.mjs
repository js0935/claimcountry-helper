// AG2：桌面版探針（用 CDP 直接操作頁面，檢查被攻擊清單與切換行為）
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exe = path.join(root, 'dist-app', 'win-unpacked', 'Claim Country Helper.exe');
const port = 9333;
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
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result || m.error); pend.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') console.log('[例外] ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text || '').slice(0, 300));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') console.log('[console.error] ' + (m.params.args || []).map(a => a.value || a.description || '').join(' ').slice(0, 200));
});
await new Promise(r => ws.addEventListener('open', r));
await send('Runtime.enable');
const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.value;

await sleep(3000);
console.log('1) 停掉助手（避免它搶著操作）');
console.log(await ev(`(()=>{const b=document.getElementById('cc-h-go'); if(b && /停止|Stop/.test(b.textContent)) b.click(); return b?b.textContent:'no'})()`));
await sleep(800);

console.log('2) 開「被攻擊中」清單');
console.log(await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(x=>/被攻擊中|Under attack/i.test(x.textContent||'')); if(!b) return 'no btn'; b.click(); return b.textContent.trim()})()`));
let found = null;
for (let i = 0; i < 20; i++) {
  await sleep(200);
  const r = await ev(`JSON.stringify([...document.querySelectorAll('div.lrow')].slice(0,10).map(r=>({t:(r.textContent||'').replace(/\\s+/g,' ').trim().slice(0,50), vis: r.offsetParent!==null})))`);
  const arr = JSON.parse(r || '[]');
  if (arr.length) { found = arr; console.log('3) 清單列（' + (i * 200 + 200) + 'ms）: ' + r); break; }
}
if (!found) console.log('3) 清單列：一直沒出現');
console.log('4) 點一個非本國的列');
console.log(await ev(`(()=>{const rs=[...document.querySelectorAll('div.lrow')]; const r=rs.find(x=>!/台灣/.test(x.textContent||''))||rs[0]; if(!r) return 'no row'; r.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})); return 'clicked ' + (r.textContent||'').slice(0,30)})()`));
await sleep(2500);
console.log('5) 之後的畫面：');
console.log(await ev(`JSON.stringify({url:location.href, claim:(document.querySelector('button.claim')||{}).textContent||'', hold:(document.querySelector('.hold-txt')||{}).textContent||'', sheets:[...document.querySelectorAll('section.sheet h2')].map(x=>x.textContent), rows:document.querySelectorAll('div.lrow').length, targetMark:document.querySelectorAll('.target-mark').length, tmRect:(()=>{const e=document.querySelector('.target-mark'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),vis:e.offsetParent!==null}})(), navBtns:[...document.querySelectorAll('button.qbtn')].map(b=>(b.textContent||'').trim().slice(0,12))})`));
ws.close();
child.kill();
process.exit(0);
