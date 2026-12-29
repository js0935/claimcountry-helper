  // ── P7 計時器合併 + P6 Worker ticker + P16 路由偵測 ──
  let tickN = 0;
  function tick() {
    tickN++;
    try { refreshQuota(); stat(true); renderLog(true); refreshBars(true); } catch (e) {}
    // Q9 事件提醒：整點重置 / 外星人入侵開始結束
    try {
      const d = new Date();
      const nowH = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() + ' ' + d.getHours();
      if (S.hourlyKey && S.hourlyKey !== nowH) {
        try { store.flushNow(); } catch (e) {}
        S.hourly = { h: nowH, n: 0 }; store.set('hourly', S.hourly); refreshBars();
        log('Q9 整點重置：小時計數歸零'); notify('Claim Your Country', '整點重置，小時計數歸零');
      }
      S.hourlyKey = nowH;
      const al = alienActive();
      if (al && !S.alienSeen) {
        S.alienSeen = true;
        S.alienHist.push(Date.now());
        while (S.alienHist.length > 50) S.alienHist.shift();
        store.set('alienHist', S.alienHist);
        log('Q9 外星人入侵開始'); notify('Claim Your Country', '外星人入侵開始', 'warn');
      }
      else if (!al && S.alienSeen) { S.alienSeen = false; log('Q9 外星人入侵結束'); }
      // W6 保護倒數每秒更新
      if (S.protectUntil && Date.now() < S.protectUntil) {
        status('保護中，' + Math.ceil((S.protectUntil - Date.now()) / 1000) + 's 後自動續點');
      }
      // W22/X1/X2/X4/X5/X10 佔領進度、5 秒接手、Frenzy、控制度曲線、佔領紀錄
      try {
        const pt = pageText();
        const hr = readHold();
        S.holdSrc = hr.src;
        const hv = hr.v;
        if (hv !== null) {
          const v = hv;
          S.hold = v;
          store.setSoon('hold', v);
          const last = S.holdHist[S.holdHist.length - 1];
          if (!last || last.v !== v) {
            S.holdHist.push({ t: Date.now(), v });
            while (S.holdHist.length > 60) S.holdHist.shift();
            store.set('holdHist', S.holdHist);
            renderHold();
          }
          if (!S.holdSeen) { S.holdSeen = true; S.engage++; store.set('engage', S.engage); }
        } else { S.holdSeen = false; S.hold = null; store.setSoon('hold', null); }
        if (/你幫助佔領了|You helped claim/.test(pt)) {
          if (!S.claimNotified) {
            S.claimNotified = true;
            S.claims.push({ t: Date.now(), v: S.hold, name: nameOfClaim() });
            while (S.claims.length > 20) S.claims.shift();
            store.set('claims', S.claims);
            // Z5：成功率歷史
            S.rateHist.push({ t: Date.now(), v: S.engage ? Math.min(100, Math.round(S.claims.length / S.engage * 100)) : 0 });
            while (S.rateHist.length > 60) S.rateHist.shift();
            store.set('rateHist', S.rateHist);
            renderRate();
            log('W22 佔領成功！（第 ' + S.claims.length + ' 次）'); notify('Claim Your Country', '你幫助佔領了一個國家！', 'success');
            // X3：成功後立刻換下一個目標
            if (S.autoNext) setTimeout(() => { try { autoSwitchToAttacked(); } catch (e) {} }, 700);
          }
        } else if (S.claimNotified) { S.claimNotified = false; }
        // X1：別的國家正在進攻 → 等它停手 5 秒
        if (/正在進攻|停手5秒|is attacking|stop for 5 s/.test(pt)) {
          if (!S.waitLogged) { S.waitLogged = true; log('X1 對方正在進攻 → 等停手 5 秒'); }
          S.waitTurn = Date.now();
        } else if (S.waitLogged) { S.waitLogged = false; }
        // X2：⚡ Frenzy 20 分鐘（1.5×、無保護、無等待）— DOM 文字或 NQ events(war_hour) 都算
        const fr = /狂熱進行中|Frenzy is on/.test(pt) || (NQ.ready && nqEventOn('war_hour', Date.now()));
        if (fr && !S.frenzy) {
          S.frenzy = true;
          S.frenzyHist.push(Date.now());
          while (S.frenzyHist.length > 30) S.frenzyHist.shift();
          store.set('frenzyHist', S.frenzyHist);
          log('X2 ⚡ 狂熱開始（1.5×、無保護、無等待）'); notify('Claim Your Country', '⚡ 狂熱開始', 'success');
        }
        else if (!fr && S.frenzy) { S.frenzy = false; log('X2 狂熱結束'); }
        // O12：Frenzy 前 15 分鐘預告
        if (/15分鐘後狂熱|Frenzy in 15 min/.test(pt)) {
          if (!S.frenzySoon) { S.frenzySoon = true; log('O12 ⚡ 狂熱 15 分鐘後開始（準備）'); notify('Claim Your Country', '⚡ 狂熱 15 分鐘後開始', 'warn'); }
        } else if (S.frenzySoon && !fr) S.frenzySoon = false;
        // O13：外星人入侵預告（chip 顯示「外星人入侵 X後」）
        if (/外星人入侵[^。\n]{0,12}後|Alien invasion in/.test(pt)) {
          if (!S.alienSoon) { S.alienSoon = true; log('O13 👽 外星人入侵即將開始'); notify('Claim Your Country', '👽 外星人入侵即將開始', 'warn'); }
        } else if (S.alienSoon && !alienActive()) S.alienSoon = false;
        // Y18：抓「我的國家」名稱（N8 優先防守／N9 輪替需要）
        if (!S.myName) {
          try {
            const mm = pt.match(/你為網路連線所在的國家（([^）]+)）而戰/) || pt.match(/internet connection\s*\(([^)]+)\)/i);
            if (mm && mm[1]) { S.myName = mm[1].trim(); store.set('myName', S.myName); log('Y18 我的國家 → ' + S.myName); }
            else {
              const dm = pt.match(/為\s*([^\s]+)\s*守住/);
              if (dm && dm[1]) { S.myName = dm[1].trim(); store.set('myName', S.myName); log('Y18 我的國家 → ' + S.myName); }
            }
          } catch (e) {}
        }
        // O11：持有國數（refillTiers 依國數：0–9 每3分150、10–19 每4分100、20–29 每5分75、30+ 每6分60）
        const cm = pt.match(/現在擁有\s*(\d+)\s*個國家|now holds\s+(\d+)\s+countr/);
        if (cm) S.myCountries = +(cm[1] || cm[2]);
        // O15：任務真實進度（優先 NQ state.me.missions.list，沒有才從 DOM 文字抓）
        try {
          const st = NQ.ready && NQ.mt && NQ.mt.me && NQ.mt.me.missions;
          if (st && Array.isArray(st.list)) {
            S.missions = st.list.map(m => m.text + ' ' + m.have + '/' + m.need + (m.have >= m.need ? ' ✓' : '') + ' (+' + m.reward + ')');
          } else {
            const ms = [...pt.matchAll(/(?:點擊|防守|進攻|協助|Tap|Defend|Attack|Help)[^\d]{0,12}(\d+)\s*\/\s*(\d+)/g)].slice(0, 4).map(m => m[0].replace(/\s+/g, ' ').trim());
            if (ms.length) S.missions = ms;
          }
        } catch (e) {}
      } catch (e) {}
      // W19：上限封鎖期結束 → 解除
      if (S.capUntil) {
        if (Date.now() >= S.capUntil) { S.capUntil = 0; store.set('capUntil', 0); log('U4 上限解除，可再開始'); }
      }
      // W18 自主監看：偵測到可點擊（或外星人事件）就自動開始，不需按 F4
      if (S.autoRun && !S.running && !S.manualStop && scheduleAllowed()) {
        if (S.capUntil && Date.now() < S.capUntil) {
          status('達上限，' + Math.max(1, Math.ceil((S.capUntil - Date.now()) / 60000)) + ' 分後自動恢復');
        } else {
          const st = claimState();
          const ready = (st.exists && !st.protected && !st.notTarget) || (S.alienMode && alienActive());
          if (ready) { log('W18 自主監看 → 偵測到可點擊，自動開始'); start(); }
          else status('自主監看中…（等可點擊目標）');
        }
      }
    } catch (e) {}
    if (S.running) instBeat();
    // NQ：大國投票（沒有投票目標就不能 claim）→ 每 tick 檢查一次；賽季/任務提醒
    try { if (S.running) nqVoteTick(); } catch (e) {}
    try { nqTickHousekeeping(); } catch (e) {}
    // NQ：若已看到唯一 app-*.js 但還沒收到 hello，仍嘗試載入模組（補救 hello 漏收）
    try { if (!NQ.ready && !NQ.loading && NQ.urls.size === 1) nqTryLoad(); } catch (e) {}
    // Z10：外星人事件倒數（chip 顯示「外星人入侵 剩餘 X」）
    try {
      const alChip = document.querySelector('button.chip.event.aliens');
      if (alChip && S.running) {
        const m = (alChip.textContent || '').match(/剩餘\s*([^，,]+)/) || (alChip.textContent || '').match(/(\d+m\s*\d+s|\d+s)/);
        if (m) status('外星人模式 · 剩餘 ' + m[1].trim() + (S.alienSent ? ' · 已打 ' + S.alienSent : ''));
      }
    } catch (e) {}
    if (location.href !== S.lastHref) { S.lastHref = location.href; log('P16 路由 → ' + location.pathname + location.search); }
    if (tickN % 2 === 0) { try { joinTick(); } catch (e) {} }
    if (tickN % 5 === 0) { try { checkDisconnect(); } catch (e) {} try { autoVoteTick(); } catch (e) {} try { autoAllyTick(); } catch (e) {} try { callHelpTick(); } catch (e) {} try { bountyTick(); } catch (e) {} try { if (tickN % 30 === 0 && S.patrol !== false) patrolOwned(); } catch (e) {} }
    if (tickN % 15 === 0) { try { chatTask(); } catch (e) {} try { allyTask(); } catch (e) {} }
  }
  // O6：DOM 變動（按鈕文字／事件 chip 變化）時提早跑 tick，最多 400ms 一次
  (function observeDom() {
    try {
      let last = 0, timer = 0;
      const mo = new MutationObserver(() => {
        cachedAt = 0;   // Z8：DOM 變動就讓 pageText 快取失效
        if (!S.running && !S.autoRun) return;
        if (timer) return;
        const wait = Math.max(0, 800 - (Date.now() - last));
        timer = setTimeout(() => { timer = 0; last = Date.now(); try { tick(); } catch (e) {} }, wait);
      });
      mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) {}
  })();

  (function startTicker() {
    try {
      const src = 'setInterval(function(){ postMessage(1) }, 1000)';
      const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      w.onmessage = function () { tick(); };
    } catch (e) { setInterval(tick, 1000); }
  })();

  // ── P10 版本檢查 ───────────────────────────────────
  (function verCheck() {
    try { const last = store.get('lastVer', ''); if (last !== VERSION) { store.set('lastVer', VERSION); log('P10 版本 ' + (last || '?') + ' → ' + VERSION); } } catch (e) {}
  })();

  // ── W10 有新版提示（比對 GitHub raw 的 @version）─────
  // Y22：頁面 CSP 為 connect-src 'self' wss: ws:，直接用 fetch 會被擋並在 console 噴紅字。
  //      改用 GM_xmlhttpRequest（Tampermonkey 不受頁面 CSP 限制）；沒有 GM API 就靜默跳過。
  (function checkLatest() {
    try {
      const url = 'https://raw.githubusercontent.com/js0935/claimcountry-helper/main/cc-helper.user.js';
      const onText = t => {
        const m = String(t || '').match(/\/\/ @version\s+([\d.]+)/);
        if (m && m[1] && m[1] !== VERSION) { log('W10 有新版: v' + m[1] + '（目前 v' + VERSION + '）'); notify('Claim Your Country', '有新版 v' + m[1]); }
      };
      if (typeof GM_xmlhttpRequest === 'function') {
        GM_xmlhttpRequest({ method: 'GET', url, onload: r => onText(r.responseText), onerror: () => {} });
      }
    } catch (e) {}
  })();

  renderHist();
  renderHold();
  renderRate();
  log('v7 載入');
})();
