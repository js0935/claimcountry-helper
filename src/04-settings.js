  // ── 設定持久化 ─────────────────────────────────────
  function bindToggle(id, key) {
    const el = $(id);
    el.onchange = () => { S[key] = el.checked; store.set(key, el.checked); if (key === 'notify' && el.checked) notify('Claim Your Country', '通知已開啟'); };
  }
  bindToggle('cc-h-join', 'autoJoin'); bindToggle('cc-h-switch', 'autoSwitch'); bindToggle('cc-h-next', 'autoNext');
  bindToggle('cc-h-rest', 'humanRest'); bindToggle('cc-h-vote', 'autoVote'); bindToggle('cc-h-notify', 'notify');
  bindToggle('cc-h-rotate', 'rotate'); bindToggle('cc-h-attack', 'attackMode'); bindToggle('cc-h-ally', 'autoAlly');
  bindToggle('cc-h-chat', 'autoChat'); bindToggle('cc-h-allyapply', 'autoAllyApply'); bindToggle('cc-h-allyassist', 'allyAssist');
  bindToggle('cc-h-alien', 'alienMode'); bindToggle('cc-h-alienpause', 'alienPause');
  bindToggle('cc-h-score', 'scoreMode');
  bindToggle('cc-h-stealth', 'stealth');
  bindToggle('cc-h-autorun', 'autoRun');
  bindToggle('cc-h-guard', 'guard');
  bindToggle('cc-h-anti', 'antiDetect');
  bindToggle('cc-h-votesmart', 'voteSmart');
  bindToggle('cc-h-smartdef', 'smartDefend');
  bindToggle('cc-h-adaptive', 'adaptiveDefend');
  bindToggle('cc-h-defonly', 'defendOnly');
  bindToggle('cc-h-autodefend', 'autoDefend');
  bindToggle('cc-h-keepawake', 'keepAwake');
  bindToggle('cc-h-callhelp', 'autoCallHelp');
  bindToggle('cc-h-bounty', 'autoBounty');
  bindToggle('cc-h-defendfirst', 'defendFirst');
  bindToggle('cc-h-patrol', 'patrol');
  bindToggle('cc-h-smartsched', 'smartSchedule');
  bindToggle('cc-h-nq', 'nativeQueue');
  bindToggle('cc-h-gap', 'gapAlloc');
  $('cc-h-keepawake').onchange = () => {
    S.keepAwake = $('cc-h-keepawake').checked; store.set('keepAwake', S.keepAwake);
    if (S.keepAwake && S.running) acquireWake(); else releaseWake();
  };
  function applyStealth() { try { ui.style.opacity = S.stealth ? '0.35' : '1'; mini.style.opacity = S.stealth ? '0.5' : '1'; } catch (e) {} }
  $('cc-h-stealth').onchange = () => { S.stealth = $('cc-h-stealth').checked; store.set('stealth', S.stealth); applyStealth(); };
  applyStealth();
  $('cc-h-cps').oninput = e => { S.cps = +e.target.value; $('cc-h-cpsv').textContent = S.cps; store.set('cps', S.cps); };

  // ── N6 設定匯出/匯入 ───────────────────────────────
  function exportSettings() {
    const o = { cps: S.cps, autoJoin: S.autoJoin, autoSwitch: S.autoSwitch, autoNext: S.autoNext, humanRest: S.humanRest, autoVote: S.autoVote, notify: S.notify, rotate: S.rotate, attackMode: S.attackMode, autoAlly: S.autoAlly, autoChat: S.autoChat, autoAllyApply: S.autoAllyApply, allyAssist: S.allyAssist, alienMode: S.alienMode, alienPause: S.alienPause, scoreMode: S.scoreMode, stealth: S.stealth, autoRun: S.autoRun, guard: S.guard, antiDetect: S.antiDetect, voteSmart: S.voteSmart, smartDefend: S.smartDefend, adaptiveDefend: S.adaptiveDefend, defendOnly: S.defendOnly, autoDefend: S.autoDefend, keepAwake: S.keepAwake, autoCallHelp: S.autoCallHelp, smartSchedule: S.smartSchedule, countryAllow: S.countryAllow, countryDeny: S.countryDeny, webhookFilter: S.webhookFilter, hourlyCap: S.hourlyCap, dailyCap: S.dailyCap, webhook: S.webhook, schedule: S.schedule };
    const s = JSON.stringify(o);
    try { navigator.clipboard.writeText(s); } catch (e) {}
    log('N6 匯出: ' + s);
    try { prompt('設定 JSON（已複製到剪貼簿）', s); } catch (e) {}
  }
  function importSettings() {
    let s = null;
    try { s = prompt('貼上設定 JSON（支援備份檔）'); } catch (e) {}
    if (!s) return;
    try {
      try { store.flushNow(); } catch (e) {}
      const raw = JSON.parse(s);
      // Q4：支援 P9 備份檔（{version, settings, stats, hist}）與 N6 純設定
      const o = raw.settings || raw;
      for (const k of ['cps', 'autoJoin', 'autoSwitch', 'autoNext', 'humanRest', 'autoVote', 'notify', 'rotate', 'attackMode', 'autoAlly', 'autoChat', 'autoAllyApply', 'allyAssist', 'alienMode', 'alienPause', 'scoreMode', 'stealth', 'autoRun', 'guard', 'antiDetect', 'voteSmart', 'smartDefend', 'adaptiveDefend', 'defendOnly', 'autoDefend', 'keepAwake', 'autoCallHelp', 'smartSchedule', 'countryAllow', 'countryDeny', 'webhookFilter', 'hourlyCap', 'dailyCap', 'webhook', 'schedule']) {
        if (k in o) { S[k] = o[k]; store.set(k, o[k]); }
      }
      if (raw.stats) {
        S.sent = raw.stats.sent || 0; S.accepted = raw.stats.accepted || 0;
        if (raw.stats.hourly) S.hourly = raw.stats.hourly;
        if (raw.stats.daily) S.daily = raw.stats.daily;
        store.set('stats', { sent: S.sent, accepted: S.accepted });
        store.set('hourly', S.hourly); store.set('daily', S.daily);
      }
      if (Array.isArray(raw.hist)) store.set('hist', raw.hist);
      $('cc-h-cps').value = S.cps; $('cc-h-cpsv').textContent = S.cps;
      const map = { 'cc-h-join': 'autoJoin', 'cc-h-switch': 'autoSwitch', 'cc-h-next': 'autoNext', 'cc-h-rest': 'humanRest', 'cc-h-vote': 'autoVote', 'cc-h-notify': 'notify', 'cc-h-rotate': 'rotate', 'cc-h-attack': 'attackMode', 'cc-h-ally': 'autoAlly', 'cc-h-chat': 'autoChat', 'cc-h-allyapply': 'autoAllyApply', 'cc-h-allyassist': 'allyAssist', 'cc-h-alien': 'alienMode', 'cc-h-alienpause': 'alienPause' };
      for (const id in map) { const el = $(id); if (el) el.checked = !!S[map[id]]; }
      refreshBars(); renderHist(); stat();
      log('N6 已匯入' + (raw.stats ? '（含統計/歷史）' : '設定'));
    } catch (e) { log('N6 匯入失敗'); }
  }
  $('cc-h-exp').onclick = exportSettings;
  $('cc-h-imp').onclick = importSettings;

  // ── AB3 多設定檔（存／讀整組設定，含國家名單、排程）────
  const PROFILE_KEYS = ['cps', 'autoJoin', 'autoSwitch', 'autoNext', 'humanRest', 'autoVote', 'notify', 'rotate', 'attackMode', 'autoAlly', 'autoChat', 'autoAllyApply', 'allyAssist', 'alienMode', 'alienPause', 'scoreMode', 'stealth', 'autoRun', 'guard', 'antiDetect', 'voteSmart', 'smartDefend', 'adaptiveDefend', 'defendOnly', 'autoDefend', 'keepAwake', 'autoCallHelp', 'autoBounty', 'defendFirst', 'patrol', 'smartSchedule', 'nativeQueue', 'gapAlloc', 'countryAllow', 'countryDeny', 'webhookFilter', 'hourlyCap', 'dailyCap', 'webhook', 'schedule'];
  const PROFILE_UI = { 'cc-h-join': 'autoJoin', 'cc-h-switch': 'autoSwitch', 'cc-h-next': 'autoNext', 'cc-h-rest': 'humanRest', 'cc-h-vote': 'autoVote', 'cc-h-notify': 'notify', 'cc-h-rotate': 'rotate', 'cc-h-attack': 'attackMode', 'cc-h-ally': 'autoAlly', 'cc-h-chat': 'autoChat', 'cc-h-allyapply': 'autoAllyApply', 'cc-h-allyassist': 'allyAssist', 'cc-h-alien': 'alienMode', 'cc-h-alienpause': 'alienPause', 'cc-h-score': 'scoreMode', 'cc-h-stealth': 'stealth', 'cc-h-autorun': 'autoRun', 'cc-h-guard': 'guard', 'cc-h-anti': 'antiDetect', 'cc-h-votesmart': 'voteSmart', 'cc-h-smartdef': 'smartDefend', 'cc-h-adaptive': 'adaptiveDefend', 'cc-h-defonly': 'defendOnly', 'cc-h-autodefend': 'autoDefend', 'cc-h-keepawake': 'keepAwake', 'cc-h-callhelp': 'autoCallHelp', 'cc-h-bounty': 'autoBounty', 'cc-h-defendfirst': 'defendFirst', 'cc-h-patrol': 'patrol', 'cc-h-smartsched': 'smartSchedule', 'cc-h-nq': 'nativeQueue', 'cc-h-gap': 'gapAlloc' };
  function snapshotSettings() { const o = {}; for (const k of PROFILE_KEYS) o[k] = S[k]; return o; }
  function applySnapshot(o) {
    for (const k of PROFILE_KEYS) if (k in o) { S[k] = o[k]; store.set(k, o[k]); }
    try { $('cc-h-cps').value = S.cps; $('cc-h-cpsv').textContent = S.cps; } catch (e) {}
    for (const id in PROFILE_UI) { const el = $(id); if (el) el.checked = !!S[PROFILE_UI[id]]; }
    try { refreshBars(); stat(); } catch (e) {}
  }
  function showProfiles() {
    const names = Object.keys(S.profiles || {});
    let sel = null;
    try { sel = prompt('AB3 設定檔：輸入名稱＝載入（現有：' + (names.join('、') || '無') + '）；留空＝新增／覆蓋目前設定', ''); } catch (e) {}
    if (sel === null) return;
    sel = String(sel).trim();
    if (sel) {
      const p = (S.profiles || {})[sel];
      if (!p) { log('AB3 找不到設定檔 ' + sel); return; }
      applySnapshot(p);
      log('AB3 已載入設定檔 ' + sel);
      return;
    }
    let name = null;
    try { name = prompt('AB3 新設定檔名稱', '設定' + (names.length + 1)); } catch (e) {}
    if (!name) return;
    name = String(name).trim();
    if (!S.profiles) S.profiles = {};
    S.profiles[name] = snapshotSettings();
    store.set('profiles', S.profiles);
    log('AB3 已儲存設定檔 ' + name);
  }
  $('cc-h-profiles').onclick = showProfiles;
  // AC1／AC4：桌面版系統匣呼叫的鉤子
  try {
    window.__ccLoadProfile = n => {
      const p = (S.profiles || {})[n];
      if (!p) return false;
      applySnapshot(p);
      log('AC1 載入設定檔 ' + n);
      return true;
    };
    window.__ccPanic = () => {
      try { stop(); } catch (e) {}
      S.manualStop = true; S.autoRun = false; S.defendOnly = true;
      store.set('autoRun', false); store.set('defendOnly', true);
      try { const a = $('cc-h-autorun'); if (a) a.checked = false; const d = $('cc-h-defonly'); if (d) d.checked = true; } catch (e) {}
      log('AC4 緊急停止：已停止＋關閉自動開始＋開啟只守');
      try { status('緊急停止'); } catch (e) {}
      return true;
    };
  } catch (e) {}

  // ── M10 CSV 匯出 ──────────────────────────────────
  function exportCSV() {
    const rows = [['time', 'event']];
    for (const l of S.log) { const i = l.indexOf(' '); rows.push([l.slice(0, i), l.slice(i + 1)]); }
    rows.push(['stats', 'sent=' + S.sent + ' accepted=' + S.accepted + ' hourly=' + S.hourly.n + ' daily=' + S.daily.n]);
    // AB8：CSV 也匯出事件回放
    for (const e of (S.events || []).slice(-200)) rows.push([new Date(e.t).toISOString(), String(e.m).replace(/[",\n]/g, ' ')]);
    // Y11：順便匯出每小時歷史與佔領紀錄
    for (const h of (store.get('hist', []) || [])) rows.push(['hour', h.h + ' ' + h.n]);
    for (const c of (S.claims || [])) rows.push(['claim', new Date(c.t).toISOString() + ' ' + (c.name || '?') + ' hold=' + (c.v === null || c.v === undefined ? '?' : c.v) + '%']);
    const csv = '\uFEFF' + rows.map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    try { const blob = new Blob([csv], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cc-helper-log.csv'; a.click(); } catch (e) {}
    log('M10 CSV 已匯出');
  }
  $('cc-h-csv').onclick = exportCSV;

  // ── M11 自訂快捷鍵 ─────────────────────────────────
  function editKeys() {
    let s = null;
    try { s = prompt('三個鍵（開關,暫停,加入），例：F4,F8,F9', S.keys.toggle + ',' + S.keys.pause + ',' + S.keys.join); } catch (e) {}
    if (!s) return;
    const p = s.split(',').map(x => x.trim()).filter(Boolean);
    if (p.length === 3) { S.keys = { toggle: p[0], pause: p[1], join: p[2] }; store.set('keys', S.keys); log('M11 快捷鍵 → ' + p.join('/')); }
  }
  $('cc-h-keys').onclick = editKeys;

  // ── P1 重置計數 ────────────────────────────────────
  function resetCounters() {
    // O22：先把待寫入 flush 掉，避免舊計數在 2 秒後蓋回剛重置的 0
    try { store.flushNow(); } catch (e) {}
    S.hourly = { h: '', n: 0 }; S.daily = { d: '', n: 0 };
    S.sent = 0; S.accepted = 0;
    S.capUntil = 0; store.set('capUntil', 0);
    store.set('hourly', S.hourly); store.set('daily', S.daily); saveStats();
    try { store.set('hist', []); } catch (e) {}
    try { store.flushNow(); } catch (e) {}
    refreshBars(); renderHist(); stat();
    log('P1 計數已重置');
  }
  $('cc-h-reset').onclick = resetCounters;

  // ── P8 查看全部日誌（AC5：附環境資訊）───────────────
  function envLine() {
    try {
      return '# v' + VERSION + ' | ' + navigator.platform + ' | ' + (navigator.userAgent || '').slice(0, 120) + ' | events=' + (S.events || []).length + ' | profiles=' + Object.keys(S.profiles || {}).join(',');
    } catch (e) { return '# v' + VERSION; }
  }
  function showLogAll() {
    const s = envLine() + '\n' + S.log.join('\n');
    try { navigator.clipboard.writeText(s); } catch (e) {}
    try { prompt('完整日誌（已複製）', s); } catch (e) {}
  }
  $('cc-h-logall').onclick = showLogAll;

  // ── P14 診斷模式 ───────────────────────────────────
  function diag() {
    const d = { version: VERSION, url: location.href, running: S.running, paused: S.paused, pauseReason: S.pauseReason, sent: S.sent, accepted: S.accepted, hourly: S.hourly, daily: S.daily, me: S.me, myName: S.myName, hold: S.hold, holdSrc: S.holdSrc, alien: { active: alienActive(), left: alienClicksLeft(), sent: S.alienSent, mode: S.alienMode, pause: S.alienPause }, env: envLine(), profiles: Object.keys(S.profiles || {}), preset: S.preset, events: (S.events || []).length, nq: (NQ.ready ? { by: NQ.by, nation: NQ.nation, team: nqTeamId(), sent: NQ.sent, paid: NQ.paid, pending: NQ.pending.length, seq: NQ.seq, ack: NQ.ack, uncertain: NQ.uncertain, rk: NQ.mt && NQ.mt.me ? NQ.mt.me.rk : null, rank: NQ.mt && NQ.mt.me ? NQ.mt.me.rank : null, stats: NQ.mt && NQ.mt.me ? NQ.mt.me.stats : null, votes: NQ.votes ? { on: NQ.votes.on, t: NQ.votes.t, need: NQ.votes.need, my: NQ.votes.my } : null, drifts: NQ.drifts ? NQ.drifts.size : 0, fronts: NQ.fronts ? { a: (NQ.fronts.a || []).length, d: (NQ.fronts.d || []).length, am: NQ.fronts.am, dm: NQ.fronts.dm } : null, bounty: NQ.bounty ? NQ.bounty.i : null, season: NQ.season ? { n: NQ.season.n, endsAt: NQ.season.endsAt } : null } : null), log: S.log.slice(-10) };
    const s = JSON.stringify(d, null, 1);
    try { navigator.clipboard.writeText(s); } catch (e) {}
    try { prompt('診斷資訊（已複製）', s); } catch (e) {}
    log('P14 診斷已輸出');
  }
  $('cc-h-diag').onclick = diag;

  // ── P13 自測 ───────────────────────────────────────
  function selfTest() {
    const r = [];
    const ok = (n, c) => r.push((c ? 'PASS ' : 'FAIL ') + n);
    ok('panel', !!document.getElementById('cc-helper-ui'));
    ok('quota', !!document.getElementById('cc-h-quota'));
    ok('bars', !!document.getElementById('cc-h-bars'));
    ok('hist', !!document.getElementById('cc-h-hist'));
    ok('toggles', !!document.getElementById('cc-h-chat') && !!document.getElementById('cc-h-allyassist'));
    ok('buttons', !!document.getElementById('cc-h-reset') && !!document.getElementById('cc-h-diag') && !!document.getElementById('cc-h-selftest') && !!document.getElementById('cc-h-backup'));
    ok('storage', (function () { try { localStorage.setItem('c c h:t', '1'); localStorage.removeItem('c c h:t'); return true; } catch (e) { return false; } })());
    ok('claim', !!findClaimBtn());
    const pass = r.filter(x => x.indexOf('PASS') === 0).length;
    log('P13 自測 ' + pass + '/' + r.length + ' PASS');
    if (pass < r.length) log('P13 FAIL: ' + r.filter(x => x.indexOf('FAIL') === 0).join(', '));
  }
  $('cc-h-selftest').onclick = selfTest;

  // ── P9 備份檔下載（設定＋統計）─────────────────────
  function backupDownload() {
    const o = { version: VERSION, settings: { cps: S.cps, autoJoin: S.autoJoin, autoSwitch: S.autoSwitch, autoNext: S.autoNext, humanRest: S.humanRest, autoVote: S.autoVote, notify: S.notify, rotate: S.rotate, attackMode: S.attackMode, autoAlly: S.autoAlly, autoChat: S.autoChat, autoAllyApply: S.autoAllyApply, allyAssist: S.allyAssist }, stats: { sent: S.sent, accepted: S.accepted, hourly: S.hourly, daily: S.daily }, hist: store.get('hist', []) };
    try {
      const blob = new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cc-helper-backup.json'; a.click();
    } catch (e) {}
    log('P9 備份已下載');
  }
  $('cc-h-backup').onclick = backupDownload;

  // ── Q18 Webhook 設定 ───────────────────────────────
  function editWebhook() {
    let s = null;
    try { s = prompt('Webhook URL（可多個，逗號分隔；Discord 直接貼，Telegram 貼含 chat_id 的 sendMessage URL）', S.webhook || ''); } catch (e) {}
    if (s === null) return;
    S.webhook = s.trim(); store.set('webhook', S.webhook);
    let f = null;
    try { f = prompt('（Z4）只推含這些關鍵字的事件（逗號分隔，留空=全部）', S.webhookFilter || ''); } catch (e) {}
    if (f !== null) { S.webhookFilter = f.trim(); store.set('webhookFilter', S.webhookFilter); }
    log(S.webhook ? 'Q18 Webhook 已設定' + (S.webhookFilter ? '（過濾：' + S.webhookFilter + '）' : '') : 'Q18 Webhook 已關閉');
  }
  $('cc-h-hook').onclick = editWebhook;

  // ── Q23 時段排程 ───────────────────────────────────
  function editSchedule() {
    let s = null;
    try { s = prompt('排程時段（HH:MM-HH:MM，例 09:00-23:00，留空=不限）', S.schedule || ''); } catch (e) {}
    if (s === null) return;
    S.schedule = s.trim(); store.set('schedule', S.schedule);
    log(S.schedule ? 'Q23 排程 → ' + S.schedule : 'Q23 排程已關閉');
  }
  $('cc-h-sched').onclick = editSchedule;
  function inSchedule() {
    if (!S.schedule) return true;
    const m = S.schedule.match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
    if (!m) return true;
    const now = new Date(); const cur = now.getHours() * 60 + now.getMinutes();
    const a = +m[1] * 60 + +m[2], b = +m[3] * 60 + +m[4];
    return a <= b ? (cur >= a && cur < b) : (cur >= a || cur < b);
  }
  // AA14 智慧排程：排程外但正在 Frenzy／外星人事件 → 破例放行
  function scheduleAllowed() {
    if (inSchedule()) return true;
    if (!S.smartSchedule) return false;
    try {
      if (S.frenzy) return true;
      if (document.querySelector('button.chip.event.aliens') || document.querySelector('.alien-ov.show')) return true;
    } catch (e) {}
    return false;
  }

  // ── AA9 國家白／黑名單 ─────────────────────────────
  function editCountryFilter() {
    let a = null;
    try { a = prompt('AA9 白名單：只打這些國家（逗號分隔，留空＝全部）', S.countryAllow || ''); } catch (e) {}
    if (a === null) return;
    S.countryAllow = a.trim(); store.set('countryAllow', S.countryAllow);
    let d = null;
    try { d = prompt('AA9 黑名單：絕不打這些國家（逗號分隔，留空＝無）', S.countryDeny || ''); } catch (e) {}
    if (d === null) return;
    S.countryDeny = d.trim(); store.set('countryDeny', S.countryDeny);
    log('AA9 國家名單 白=' + (S.countryAllow || '全部') + ' 黑=' + (S.countryDeny || '無'));
  }
  $('cc-h-filter').onclick = editCountryFilter;

  // ── AA13 各國控制度清單 ─────────────────────────────
  let nationsBox = null;
  async function showNations() {
    try { if (nationsBox) { nationsBox.remove(); nationsBox = null; return; } } catch (e) {}
    let rows = [];
    try { rows = await openAttackList(); } catch (e) {}
    if (!rows || !rows.length) { log('AA13 沒有國家清單（先開「被攻擊中」）'); return; }
    const items = rows.map(r => ({ name: nmOf(r), ctrl: ctrlOf(r), hot: hotOf(r) }));
    try { closeAttackList(); } catch (e) {}
    items.sort((a, b) => a.ctrl - b.ctrl);
    const box = document.createElement('div');
    box.id = 'cc-h-nations-box';
    box.style.cssText = 'position:fixed;top:70px;right:8px;z-index:2147483647;background:rgba(14,16,22,.96);color:#e8e8e8;font:12px/1.5 system-ui,sans-serif;padding:8px 10px;border-radius:10px;border:1px solid #2a2f3a;width:210px;max-height:60vh;overflow:auto;box-shadow:0 4px 18px rgba(0,0,0,.5)';
    box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><b>各國控制度（' + items.length + '）</b><span id="cc-h-nations-x" style="cursor:pointer;color:#889">✕</span></div>' +
      items.map((it, i) => '<div data-i="' + i + '" class="cc-h-nrow" style="display:flex;justify-content:space-between;gap:6px;padding:2px 4px;border-radius:4px;cursor:pointer"><span>' + it.name + '</span><span style="color:' + (it.ctrl <= 30 ? '#3fb950' : it.ctrl <= 70 ? '#e5a13a' : '#f85149') + '">' + it.ctrl + '%' + (it.hot ? ' · ' + it.hot : '') + '</span></div>').join('');
    document.documentElement.appendChild(box);
    nationsBox = box;
    box.querySelector('#cc-h-nations-x').onclick = () => { box.remove(); nationsBox = null; };
    box.querySelectorAll('.cc-h-nrow').forEach(el => {
      el.onclick = async () => {
        const it = items[+el.dataset.i];
        try {
          const rs = await openAttackList();
          const row = rs && rs.find(r => nmOf(r) === it.name);
          if (row) { row.click(); await sleep(250); await waitForEl('.claim', 1200); }
          closeAttackList();
          log('AA13 選國 → ' + it.name + ' (' + it.ctrl + '%)');
        } catch (e) { log('AA13 選國失敗'); }
      };
    });
    log('AA13 各國清單 ' + items.length + ' 國');
  }
  $('cc-h-nations').onclick = showNations;

  // ── AA15 事件回放 ───────────────────────────────────
  let replayBox = null;
  function showReplay() {
    try { if (replayBox) { replayBox.remove(); replayBox = null; return; } } catch (e) {}
    const ev = (S.events || []).slice(-120);
    const box = document.createElement('div');
    box.id = 'cc-h-replay-box';
    box.style.cssText = 'position:fixed;bottom:16px;right:8px;z-index:2147483647;background:rgba(14,16,22,.96);color:#e8e8e8;font:11px/1.5 system-ui,sans-serif;padding:8px 10px;border-radius:10px;border:1px solid #2a2f3a;width:260px;max-height:45vh;overflow:auto;box-shadow:0 4px 18px rgba(0,0,0,.5)';
    const lines = ev.map(e => {
      const d = new Date(e.t);
      const hh = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
      return '<div><span style="color:#8a94a6">' + hh + '</span> ' + String(e.m).replace(/[<>&]/g, '') + '</div>';
    }).join('');
    box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><b>事件回放（' + ev.length + '）</b><span><span id="cc-h-replay-dl" style="cursor:pointer;color:#6cf;margin-right:8px">下載</span><span id="cc-h-replay-x" style="cursor:pointer;color:#889">✕</span></span></div>' + (lines || '<div style="color:#667">尚無事件</div>');
    document.documentElement.appendChild(box);
    replayBox = box;
    box.querySelector('#cc-h-replay-x').onclick = () => { box.remove(); replayBox = null; };
    box.querySelector('#cc-h-replay-dl').onclick = () => {
      try {
        const dump = { version: VERSION, at: new Date().toISOString(), state: { running: S.running, hourly: S.hourly, daily: S.daily, hold: S.hold, myName: S.myName, why: S.why, capUntil: S.capUntil }, events: ev };
        const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'cc-helper-replay-' + Date.now() + '.json';
        a.click();
        log('AA15 已下載事件回放');
      } catch (e) {}
    };
  }
  $('cc-h-replay').onclick = showReplay;

  // ── Q29 統計表 ─────────────────────────────────────
  function showStats() {
    const hist = store.get('hist', []) || [];
    const lines = ['每小時歷史（最多 12 筆）'];
    for (const h of hist) lines.push('  ' + h.h + '  ' + h.n);
    lines.push('');
    lines.push('目前：已送 ' + S.sent + ' / 計入 ' + S.accepted + ' (' + (S.sent ? Math.min(100, Math.round(S.accepted / S.sent * 100)) : 0) + '%)');
    lines.push('小時 ' + S.hourly.n + '/' + S.hourlyCap + ' · 每日 ' + S.daily.n + '/' + S.dailyCap);
    // AB4 每日彙總（最近 7 天）
    try {
      const ds = (S.dailyStats || []).slice(-7);
      if (ds.length) {
        lines.push('');
        lines.push('每日彙總（最近 ' + ds.length + ' 天）');
        for (const d of ds) lines.push('  ' + d.d + '  ' + d.n);
      }
    } catch (e) {}
    // AB7 事件筆數
    try { lines.push('事件回放保留 ' + (S.events || []).length + ' 筆'); } catch (e) {}
    // AD5 懸賞紀錄
    try {
      if (S.bounty && bountyActive()) lines.push('懸賞進行中：' + (S.bounty.name || '?') + '（剩 ' + bountyLeft() + '）');
      const bl = (S.bountyLog || []).slice(-8);
      if (bl.length) {
        lines.push('');
        lines.push('懸賞紀錄（最近 ' + bl.length + ' 筆）');
        for (const b of bl) lines.push('  ' + new Date(b.t).toLocaleString() + '  ' + b.name + '  ' + (b.result === 'joined' ? '已加入' : '已結束'));
      }
    } catch (e) {}
    // W3 外星人週期統計
    const ah = S.alienHist || [];
    if (ah.length >= 2) {
      const gaps = []; for (let i = 1; i < ah.length; i++) gaps.push(ah[i] - ah[i - 1]);
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      lines.push('');
      lines.push('外星人入侵 ' + ah.length + ' 次，平均間隔 ' + Math.round(avg / 60000) + ' 分，下次約 ' + new Date(ah[ah.length - 1] + avg).toLocaleTimeString());
    }
    // Z6 目標切換紀錄（最近 5 筆）
    const sw = S.switchLog || [];
    if (sw.length) {
      lines.push('');
      lines.push('最近目標切換：');
      for (const s of sw.slice(-5)) lines.push('  ' + new Date(s.t).toLocaleTimeString() + '  ' + (s.name || '?') + '  ' + (s.why || ''));
    }
    // X5/X10 佔領紀錄與成功率
    const cs = S.claims || [];
    if (cs.length) {
      lines.push('');
      lines.push('佔領成功 ' + cs.length + ' 次' + (S.engage ? '（成功率 ' + Math.round(cs.length / S.engage * 100) + '%，交戰 ' + S.engage + ' 次）' : ''));
      for (const c of cs.slice(-5)) lines.push('  ' + new Date(c.t).toLocaleTimeString() + '  ' + (c.name || '?') + '  控制度 ' + (c.v === null || c.v === undefined ? '?' : c.v + '%'));
    }
    // Y4 事件日曆：Frenzy 平均間隔（約 3 小時）→ 下次預估
    const fh = S.frenzyHist || [];
    if (fh.length >= 2) {
      const gaps = []; for (let i = 1; i < fh.length; i++) gaps.push(fh[i] - fh[i - 1]);
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      lines.push('⚡ 狂熱 ' + fh.length + ' 次，平均間隔 ' + Math.round(avg / 60000) + ' 分，下次約 ' + new Date(fh[fh.length - 1] + avg).toLocaleTimeString());
    }
    // X6 任務進度（Tap 300 / Tap 800）
    lines.push('');
    lines.push('今日點擊 ' + S.daily.n + '（任務 300：' + Math.min(100, Math.round(S.daily.n / 300 * 100)) + '%，800：' + Math.min(100, Math.round(S.daily.n / 800 * 100)) + '%）');
    // O15 任務面板真實進度
    if (S.missions && S.missions.length) { lines.push('任務面板：'); for (const m of S.missions) lines.push('  ' + m); }
    if (S.myCountries) lines.push('持有國數 ' + S.myCountries + '（速度上限 ' + (S.myCountries >= 30 ? 4 : S.myCountries >= 20 ? 5 : S.myCountries >= 10 ? 6 : 8) + '/s）');
    const text = lines.join('\n');
    try { navigator.clipboard.writeText(text); } catch (e) {}
    try { prompt('統計（已複製）', text); } catch (e) {}
  }
  $('cc-h-stats').onclick = showStats;

  // ── Q25 一鍵回報 issue ─────────────────────────────
  function reportIssue() {
    const d = { version: VERSION, url: location.href, running: S.running, paused: S.paused, pauseReason: S.pauseReason, sent: S.sent, accepted: S.accepted, hourly: S.hourly, daily: S.daily, me: S.me, why: S.why, alien: { active: alienActive(), left: alienClicksLeft(), sent: S.alienSent }, log: S.log.slice(-15) };
    const body = '```json\n' + JSON.stringify(d, null, 1) + '\n```\n\n（請描述發生什麼事）';
    const url = 'https://github.com/js0935/claimcountry-helper/issues/new?title=' + encodeURIComponent('[bug] ') + '&body=' + encodeURIComponent(body);
    try { window.open(url, '_blank'); } catch (e) {}
    log('Q25 已開啟 issue 草稿');
  }
  $('cc-h-report').onclick = reportIssue;

  // ── X8 自訂上限 ────────────────────────────────────
  function editCaps() {
    let s = null;
    try { s = prompt('每小時上限,每日上限（例 150,500）', S.hourlyCap + ',' + S.dailyCap); } catch (e) {}
    if (!s) return;
    const p = s.split(',').map(x => parseInt(x.trim(), 10)).filter(n => n > 0);
    if (p.length === 2) { S.hourlyCap = p[0]; S.dailyCap = p[1]; store.set('hourlyCap', S.hourlyCap); store.set('dailyCap', S.dailyCap); refreshBars(); log('X8 上限 → ' + S.hourlyCap + '/' + S.dailyCap); }
  }
  $('cc-h-caps').onclick = editCaps;

  // ── Y10 設定預設組（預設 → 保守 → 激進）─────────────
  const PRESETS = {
    '預設': { cps: 4, humanRest: true, antiDetect: true, guard: true, autoRun: false, alienPause: false, defendOnly: false },
    '保守': { cps: 2, humanRest: true, antiDetect: true, guard: true, autoRun: true, alienPause: true, defendOnly: false },
    '激進': { cps: 8, humanRest: false, antiDetect: false, guard: false, autoRun: true, alienPause: false, defendOnly: false },
    '只守': { cps: 4, humanRest: true, antiDetect: true, guard: true, autoRun: true, alienPause: true, defendOnly: true },
    'Frenzy 衝刺': { cps: 8, humanRest: false, antiDetect: false, guard: false, autoRun: true, alienPause: false, defendOnly: false }
  };
  const PRESET_ORDER = ['預設', '保守', '激進', '只守', 'Frenzy 衝刺'];
  const PRESET_LABEL = { '預設': 'Default', '保守': 'Safe', '激進': 'Aggressive', '只守': 'Defend only', 'Frenzy 衝刺': 'Frenzy rush' };
  const presetLabel = n => (LANG.startsWith('zh') ? n : (PRESET_LABEL[n] || n));
  function applyPreset(name) {
    const p = PRESETS[name]; if (!p) return;
    for (const k in p) { S[k] = p[k]; store.set(k, p[k]); }
    S.preset = name; store.set('preset', name);
    $('cc-h-cps').value = S.cps; $('cc-h-cpsv').textContent = S.cps;
    const map = { 'cc-h-rest': 'humanRest', 'cc-h-anti': 'antiDetect', 'cc-h-guard': 'guard', 'cc-h-autorun': 'autoRun', 'cc-h-alienpause': 'alienPause', 'cc-h-defonly': 'defendOnly' };
    for (const id in map) { const el = $(id); if (el) el.checked = !!S[map[id]]; }
    $('cc-h-preset').textContent = presetLabel(name);
    log('Y10 套用預設：' + name + '（cps ' + S.cps + '）');
  }
  $('cc-h-preset').textContent = presetLabel(S.preset || '預設');
  $('cc-h-preset').onclick = () => {
    const i = PRESET_ORDER.indexOf(S.preset || '預設');
    applyPreset(PRESET_ORDER[(i + 1) % PRESET_ORDER.length]);
  };

  // ── P15 每小時歷史圖（W4 月輪轉 + W11 SVG 折線）────────
  function histAdd(n) {
    try {
      const now = new Date();
      const monthKey = now.getFullYear() + '-' + (now.getMonth() + 1);
      const key = monthKey + '-' + now.getDate() + ' ' + now.getHours();
      const curMonth = store.get('histMonth', monthKey);
      let hist = store.get('hist', []) || [];
      if (curMonth !== monthKey) {
        if (hist.length) {
          const months = store.get('histMonths', {}) || {};
          months[curMonth] = hist;
          const keys = Object.keys(months).sort();
          while (keys.length > 12) delete months[keys.shift()];
          store.set('histMonths', months);
        }
        hist = [];
        store.set('histMonth', monthKey);
        store.set('hist', hist);
      }
      let e = hist.find(x => x.h === key);
      if (!e) { e = { h: key, n: 0 }; hist.push(e); }
      e.n += n;
      while (hist.length > 168) hist.shift();
      store.setSoon('hist', hist);
      renderHist();
    } catch (e) {}
  }
  // AA8：168 小時歷史折線（顯示最近 48 小時＋合計／峰值，滑過點看數值）
  function renderHist() {
    const el = $('cc-h-hist'); if (!el) return;
    const all = store.get('hist', []) || [];
    const hist = all.slice(-48);
    if (!hist.length) { el.innerHTML = ''; return; }
    const max = Math.max(1, ...hist.map(x => x.n));
    const sum = hist.reduce((a, x) => a + x.n, 0);
    const peak = hist.reduce((a, x) => (x.n > a.n ? x : a), hist[0]);
    const w = 200, h = 30;
    const pt = (x, i) => {
      const px = hist.length === 1 ? w / 2 : (i / (hist.length - 1)) * w;
      const py = h - (x.n / max) * (h - 4) - 2;
      return [px.toFixed(1), py.toFixed(1)];
    };
    const pts = hist.map((x, i) => pt(x, i).join(',')).join(' ');
    const area = '0,' + h + ' ' + pts + ' ' + w + ',' + h;
    el.innerHTML = '<svg width="100%" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
      '<polygon fill="rgba(63,185,80,.18)" points="' + area + '"></polygon>' +
      '<polyline fill="none" stroke="#3a6" stroke-width="1.5" points="' + pts + '"></polyline>' +
      hist.map((x, i) => { const p = pt(x, i); return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.5" fill="#6f9"><title>' + x.h + '  ' + x.n + '</title></circle>'; }).join('') +
      '</svg>' +
      '<div style="font-size:10px;opacity:.75;margin-top:2px">最近 ' + hist.length + ' 小時合計 ' + sum + ' · 峰值 ' + peak.n + '（' + peak.h + '）</div>';
    try { renderDaily(); } catch (e) {}
  }

  // AD7：每日彙總折線（最近 14 天）
  function renderDaily() {
    const el = $('cc-h-dhist'); if (!el) return;
    const ds = (S.dailyStats || []).slice(-14);
    if (ds.length < 2) { el.innerHTML = ''; return; }
    const max = Math.max(1, ...ds.map(x => x.n));
    const w = 200, h = 22;
    const px = i => ((i / (ds.length - 1)) * w).toFixed(1);
    const py = x => (h - (x.n / max) * (h - 3) - 1.5).toFixed(1);
    const pts = ds.map((x, i) => px(i) + ',' + py(x)).join(' ');
    el.innerHTML = '<svg width="100%" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
      '<polyline fill="none" stroke="#2d6cdf" stroke-width="1.4" points="' + pts + '"></polyline>' +
      ds.map((x, i) => '<circle cx="' + px(i) + '" cy="' + py(x) + '" r="1.4" fill="#6cf"><title>' + x.d + '  ' + x.n + '</title></circle>').join('') +
      '</svg>';
  }

  // ── P11 主題跟隨（亮/暗）───────────────────────────
  function applyTheme() {
    try {
      const light = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
      ui.style.background = light ? 'rgba(248,249,251,.97)' : 'rgba(14,16,22,.94)';
      ui.style.color = light ? '#1c1e24' : '#e8e8e8';
      ui.style.borderColor = light ? '#c9ced8' : '#2a2f3a';
    } catch (e) {}
  }
  try { window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme); } catch (e) {}
  applyTheme();

  // P2：多語系「我的國家」按鈕比對
  function openMyCountry() {
    const b = qButtons().find(x => /我的國家|我的国家|My country|自国|내 나라|Моя страна|Mein Land|Mon pays|Mi país|Meu país|بلدي|Mój kraj|Ülkem|Il mio paese/i.test(x.textContent || ''));
    if (b) { b.click(); invalidateButtons(); return true; }
    return false;
  }
  $('cc-h-open').onclick = openMyCountry;

  addEventListener('keydown', e => {
    if (e.key === S.keys.toggle) { e.preventDefault(); toggle(); }
    else if (e.key === S.keys.pause) { e.preventDefault(); S.paused = !S.paused; log(S.paused ? '暫停' : '繼續'); stat(); }
    else if (e.key === S.keys.join) { e.preventDefault(); S.autoJoin = !S.autoJoin; $('cc-h-join').checked = S.autoJoin; store.set('autoJoin', S.autoJoin); log('autoJoin=' + S.autoJoin); }
  }, true);

