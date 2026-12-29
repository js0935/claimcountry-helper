  // ── P6 背景計時：Worker 計時器（背景分頁不被 1s 節流）──────────
  const WT = (function () {
    let w = null, seq = 0; const cbs = {};
    try {
      const src = 'onmessage=function(e){setTimeout(function(){postMessage(e.data.i)},e.data.m)}';
      w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      w.onmessage = function (ev) { const f = cbs[ev.data]; delete cbs[ev.data]; if (f) f(); };
    } catch (e) { w = null; }
    return {
      later(fn, ms) { if (w) { const i = ++seq; cbs[i] = fn; w.postMessage({ i: i, m: ms }); return { i: i }; } return { t: setTimeout(fn, ms) }; },
      cancel(h) { if (!h) return; if (h.i !== undefined) delete cbs[h.i]; else if (h.t !== undefined) clearTimeout(h.t); },
    };
  })();

  // ── P5 分頁實例鎖 ──────────────────────────────────
  function instOwner() {
    try { const cur = JSON.parse(localStorage.getItem('c c h:inst') || 'null'); if (cur && cur.id !== S.instId && Date.now() - cur.t < 8000) return cur; } catch (e) {}
    return null;
  }
  function instBeat() { try { localStorage.setItem('c c h:inst', JSON.stringify({ id: S.instId, t: Date.now() })); } catch (e) {} }

  // ── Q5 多分頁同步（BroadcastChannel）────────────────
  function bcSend(msg) { try { if (S.bc) S.bc.postMessage(Object.assign({ id: S.instId }, msg)); } catch (e) {} }
  try {
    S.bc = new BroadcastChannel('cc-helper');
    S.bc.onmessage = ev => {
      const d = ev.data || {};
      if (d.id === S.instId) return;
      if (d.t === 'start' && S.running) { stop(); log('Q5 另一分頁已開始 → 本頁停止'); }
      else if (d.t === 'stop' && S.running) { log('Q5 另一分頁已停止'); }
    };
  } catch (e) { S.bc = null; }

  // ── P8 日誌持久化 ──────────────────────────────────
  function saveLog() { try { store.setSoon('log', S.log.slice(-60)); } catch (e) {} }
  let switching = false;
  let cachedText = '', cachedAt = 0;
  function pageText() { const now = Date.now(); if (now - cachedAt > 3000) { const el = document.querySelector('#ui') || document.body; cachedText = (el && el.textContent) || ''; cachedAt = now; } return cachedText; }

  // O5：按鈕清單快取 500ms（避免每秒多次全頁掃描）
  let _btnCache = null, _btnAt = 0;
  function qButtons() { const now = Date.now(); if (!_btnCache || now - _btnAt > 500) { _btnCache = Array.prototype.slice.call(document.querySelectorAll('button')); _btnAt = now; } return _btnCache; }
  function invalidateButtons() { _btnCache = null; }
  // O10：等元素出現（取代固定 sleep）
  async function waitForEl(sel, ms) { const t0 = Date.now(); while (Date.now() - t0 < (ms || 1500)) { const el = document.querySelector(sel); if (el) return el; await sleep(100); } return null; }

  // W22b / Y1：控制度多來源＋優先級（回傳 { v, src }）
  function readHold() {
    try {
      const btn = findClaimBtn();
      if (btn) {
        const own = (btn.textContent || '').replace(/\s+/g, '');
        let m = own.match(/控制度(\d+)%/);
        if (m) return { v: +m[1], src: 'claim' };
        let el = btn;
        for (let i = 1; i <= 5 && el; i++) {
          el = el.parentElement;
          if (!el) break;
          // 不要掃到 body／html（會含「被攻擊中」清單裡別國的控制度）
          if (el === document.body || el === document.documentElement) break;
          const t = (el.textContent || '').replace(/\s+/g, '');
          m = t.match(/控制度(\d+)%/);
          if (m) return { v: +m[1], src: 'claim-parent-' + i };
        }
      }
      // 3) 頁面上帶 hold / pct 類的元素（避開 .lrow 清單）
      for (const e of document.querySelectorAll('[class*="hold" i],[class*="pct" i],[class*="control" i]')) {
        if (e.closest && e.closest('.lrow')) continue;
        const m = (e.textContent || '').replace(/\s+/g, '').match(/控制度(\d+)%/);
        if (m) return { v: +m[1], src: 'hold-el' };
      }
      // 4) 整頁文字（排除 .lrow 清單列）
      let pt2 = pageText().replace(/\s+/g, '');
      for (const row of document.querySelectorAll('div.lrow')) {
        const rt = (row.textContent || '').replace(/\s+/g, '');
        if (rt) pt2 = pt2.split(rt).join('');
      }
      const m2 = pt2.match(/控制度(\d+)%/);
      return m2 ? { v: +m2[1], src: 'page' } : { v: null, src: 'none' };
    } catch (e) { return { v: null, src: 'err' }; }
  }

  // Y2：從按鈕文字抓國家名（防守 為 X 守住 / keep it X / for X）
  function nameOfClaim() {
    try {
      const b = findClaimBtn();
      const t = ((b && b.textContent) || '').replace(/\s+/g, ' ').trim();
      const m = t.match(/為\s*([^\s]+)\s*守住/) || t.match(/keep it\s+(\S+)/i) || t.match(/for\s+(\S+)/i);
      return m ? m[1] : (t.slice(0, 24) || '?');
    } catch (e) { return '?'; }
  }

  // X4 控制度曲線（最近 60 個樣本）
  function renderHold() {
    const el = $('cc-h-hold'); if (!el) return;
    const hs = S.holdHist || [];
    if (hs.length < 2) { el.innerHTML = ''; return; }
    const max = Math.max(1, ...hs.map(x => x.v));
    const w = 200, h = 18;
    const pts = hs.map((x, i) => {
      const px = (i / (hs.length - 1)) * w;
      const py = h - (x.v / max) * (h - 2) - 1;
      return px.toFixed(1) + ',' + py.toFixed(1);
    }).join(' ');
    el.innerHTML = '<svg width="100%" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><polyline fill="none" stroke="#e5a13a" stroke-width="1.5" points="' + pts + '"></polyline></svg>';
  }

  function log(msg) {
    S.log.push(new Date().toLocaleTimeString() + ' ' + msg);
    if (S.log.length > 60) S.log.shift();
    renderLog(); saveLog();
    // AA15：事件回放（保留最近 300 筆，2 秒合併寫入）
    try {
      if (!Array.isArray(S.events)) S.events = [];
      S.events.push({ t: Date.now(), m: String(msg) });
      while (S.events.length > 300) S.events.shift();
      store.setSoon('events', S.events);
    } catch (e) {}
  }
  function saveStats() { store.setSoon('stats', { sent: S.sent, accepted: S.accepted }); }
  // AA10：通知等級（info／warn／success）
  const LV_COLOR = { info: 0x2d6cdf, warn: 0xf0883e, success: 0x3fb950 };
  function notify(title, body, level) {
    if (!S.notify || S.stealth) return;
    const lv = (level === 'warn' || level === 'success') ? level : 'info';
    // AD1：Chrome 要求「使用者互動後」才允許 vibrate / AudioContext，未互動就直接略過（避免 console 紅字）
    let activated = true;
    try { if (navigator.userActivation && typeof navigator.userActivation.hasBeenActive === 'boolean') activated = navigator.userActivation.hasBeenActive; } catch (e) {}
    if (activated) {
      try { if (navigator.vibrate) navigator.vibrate([120]); } catch (e) {}
    }
    try { if (typeof Notification === 'function') { if (Notification.permission === 'granted') new Notification(title, { body: body || '' }); else if (Notification.permission !== 'denied') Notification.requestPermission(); } } catch (e) {}
    if (activated) {
      try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) { const ctx = new AC(); const o = ctx.createOscillator(); o.connect(ctx.destination); o.frequency.value = 880; o.start(); o.stop(ctx.currentTime + 0.12); } } catch (e) {}
    }
    // Q18 / Y12 Webhook 推播（可多個 URL，用逗號或換行分隔；Y17：Telegram；Z4：關鍵字過濾；AA10：Discord embed／ntfy／通用 JSON）
    if (S.webhook) {
      const text = '[' + title + '] ' + (body || '');
      const kws = String(S.webhookFilter || '').split(/[,;]+/).map(x => x.trim()).filter(Boolean);
      if (kws.length && !kws.some(k => text.indexOf(k) >= 0)) return;
      const urls = String(S.webhook).split(/[\s,;]+/).filter(u => /^https?:\/\//i.test(u));
      for (const u of urls) {
        try {
          if (/api\.telegram\.org/i.test(u)) {
            let chatId = '';
            try { chatId = new URL(u).searchParams.get('chat_id') || ''; } catch (e) {}
            const base = u.split('?')[0];
            fetch(base, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'chat_id=' + encodeURIComponent(chatId) + '&text=' + encodeURIComponent(text) });
          } else if (/discord(app)?\.com\/api\/webhooks/i.test(u)) {
            const payload = {
              content: text,
              embeds: [{ title: title, description: body || '', color: LV_COLOR[lv], timestamp: new Date().toISOString() }],
            };
            fetch(u, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
          } else if (/ntfy\.sh\//i.test(u)) {
            const pri = lv === 'warn' ? '4' : lv === 'success' ? '3' : '2';
            fetch(u, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain; charset=utf-8', Title: encodeURIComponent(title), Priority: pri }, body: body || title });
          } else {
            fetch(u, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: text, title: title, body: body || '', level: lv }) });
          }
        } catch (e) {}
      }
    }
  }

  // ── socket 鉤子（me 事件、斷線偵測、c 封包監看）────────────
  (function hookWS() {
    const origSend = WebSocket.prototype.send;
    const seen = new WeakSet();
    WebSocket.prototype.send = function (data) {
      try {
        if (!seen.has(this)) {
          seen.add(this);
          this.addEventListener('message', ev => {
            try {
              if (typeof ev.data !== 'string') return;
              try { nqOnMessage(this, ev.data); } catch (e) {}   // NQ：原生佇列狀態（hello/snap/t/rests/myfr/me）
              if (ev.data.indexOf('42["me"') !== 0) return;   // O2：只 parse me 封包
              const arr = JSON.parse(ev.data.slice(2));
              if (Array.isArray(arr) && arr[0] === 'me' && arr[1] && typeof arr[1] === 'object') {
                const m = arr[1];
                S.me = { left: m.left, total: m.total, canClick: m.canClick, capIn: m.capIn, why: m.why };
                S.meAt = Date.now();
                // Q8 失敗原因（W17：遊戲 why 代碼對應中文＋對應冷卻）
                if (m.why) {
                  S.why = String(m.why);
                  const W = { fast: 10000, slow: 10000, botw: 10000, bot: 300000, check: 15000 };
                  if (W[S.why]) S.tooFastUntil = Math.max(S.tooFastUntil || 0, Date.now() + W[S.why]);
                } else if (m.canClick !== false) S.why = '';
                const mLeft = m.left;
                if (typeof mLeft === 'number') {
                  if (S.lastLeft !== null && mLeft < S.lastLeft) {
                    const d = S.lastLeft - mLeft;
                    const pending = Math.max(0, S.sent - S.accepted);
                    if (d > 0 && d <= 25 && S.running && pending > 0) addAccepted(Math.min(d, pending));
                  }
                  S.lastLeft = mLeft;
                }
                // P4 封禁/停權偵測
                if (m.banMsg && m.banMsg !== S.banNotified) {
                  S.banNotified = m.banMsg;
                  log('P4 封禁/停權: ' + m.banMsg);
                  notify('Claim Your Country', m.banMsg, 'warn');
                  if (S.running) { stop(); status('P4 帳號受限: ' + m.banMsg, true); }
                }
                refreshQuota();
              }
            } catch (e) {}
          });
          this.addEventListener('close', () => { S.wsClosed = true; });
          this.addEventListener('open', () => { S.wsClosed = false; });
        }
        if (typeof data === 'string' && data.startsWith('42["c"')) S.gameSent++;
        try { nqOnSend(this, data); } catch (e) {}   // NQ：原生佇列 ack 對帳
        try { if (!NQ.sock && this.url && /claimcountry\.world\/socket\.io/.test(this.url)) NQ.sock = this; } catch (e) {}   // NQ：投票要用的連線
      } catch (e) {}
      return origSend.apply(this, arguments);
    };
  })();

  function addAccepted(n) {
    S.accepted += n; stat(); saveStats(); refreshBars();
    const now = new Date();
    const hKey = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate() + ' ' + now.getHours();
    const dKey = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
    if (S.hourly.h !== hKey) S.hourly = { h: hKey, n: 0 };
    if (S.daily.d !== dKey) S.daily = { d: dKey, n: 0 };
    S.hourly.n += n; S.daily.n += n;
    store.setSoon('hourly', S.hourly); store.setSoon('daily', S.daily);
    // AB4：每日彙總（保留最近 60 天）
    try {
      if (!Array.isArray(S.dailyStats)) S.dailyStats = [];
      let de = S.dailyStats.find(x => x.d === dKey);
      if (!de) { de = { d: dKey, n: 0 }; S.dailyStats.push(de); while (S.dailyStats.length > 60) S.dailyStats.shift(); }
      de.n += n;
      store.setSoon('dailyStats', S.dailyStats);
    } catch (e) {}
    histAdd(n);
    if (S.guard && S.hourly.n >= S.hourlyCap) { stop(); setCapUntil('hourly'); status('達每小時上限 ' + S.hourlyCap + '，已停止', true); log('U4 每小時上限 ' + S.hourlyCap); notify('Claim Your Country', '每小時上限 ' + S.hourlyCap + ' 已達', 'warn'); }
    if (S.guard && S.daily.n >= S.dailyCap) { stop(); setCapUntil('daily'); status('達每日上限 ' + S.dailyCap + '，已停止', true); log('U4 每日上限 ' + S.dailyCap); notify('Claim Your Country', '每日上限 ' + S.dailyCap + ' 已達', 'warn'); }
  }

  // W19：上限封鎖期（到恢復時間前不允許自動/手動開始，避免自主監看反覆重啟）
  function setCapUntil(kind) {
    const d = new Date();
    if (kind === 'hourly') { d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1); }
    else { d.setHours(24, 0, 0, 0); }
    S.capUntil = d.getTime();
    store.set('capUntil', S.capUntil);
    log('U4 上限已達，' + Math.max(1, Math.ceil((S.capUntil - Date.now()) / 60000)) + ' 分後自動恢復');
  }

  // ── Y21 保持螢幕長亮（Screen Wake Lock API，手機用）──────
  let wakeLock = null;
  async function acquireWake() {
    try {
      if (!S.keepAwake || !S.running) return;
      if (!('wakeLock' in navigator) || wakeLock) return;
      if (document.visibilityState !== 'visible') return;
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
      log('Y21 螢幕保持長亮');
    } catch (e) {}
  }
  function releaseWake() {
    try { if (wakeLock) { wakeLock.release(); wakeLock = null; log('Y21 已釋放螢幕長亮'); } } catch (e) {}
  }
  try {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && S.running) acquireWake();
    });
  } catch (e) {}

