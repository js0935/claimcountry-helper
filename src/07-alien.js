  // ── P18 外星人入侵模式 ─────────────────────────────
  function alienActive() {
    return !!document.querySelector('.alien-ov.show') || !!document.querySelector('button.chip.event.aliens') || (document.body && document.body.classList.contains('invading'));
  }
  function alienClicksLeft() {
    const m = document.querySelector('.ab-mine');
    if (!m) return null;
    const mm = (m.textContent || '').match(/(\d+)/);
    return mm ? +mm[1] : null;
  }
  function alienTap(el) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const x = r.x + r.width * (0.25 + Math.random() * 0.5);
    const y = r.y + r.height * (0.3 + Math.random() * 0.4);
    const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true };
    el.dispatchEvent(new PointerEvent('pointerdown', o));
    return true;
  }
  function alienStep() {
    const ov = document.querySelector('.alien-ov');
    if (!ov || !ov.classList.contains('show')) {
      const pill = document.querySelector('button.alien-pill');
      if (pill && pill.offsetParent !== null) { pill.click(); return 'open'; }
      return 'idle';
    }
    const left = alienClicksLeft();
    if (left !== null && left <= 0) return 'idle';
    const ship = ov.querySelector('button.ship');
    if (!ship || ship.offsetParent === null) return 'idle';
    if (!alienTap(ship)) return 'idle';
    S.alienSent++;
    return 'clicked';
  }
  function alienClose() {
    const ov = document.querySelector('.alien-ov');
    if (ov && ov.classList.contains('show')) {
      const c = ov.querySelector('.ab-close');
      if (c) { try { c.click(); } catch (e) {} }
    }
  }

  function loop() {
    if (!S.running) return;
    // AF12：巡邏防守進行中（在讀搜尋清單）→ 主迴圈先讓開，避免把面板關掉
    if (S.patrolling) { S.timer = WT.later(loop, 500); return; }
    // W19：已在封鎖期／已達上限就不要繼續點（可用「上限守衛」開關關閉）
    if (S.guard && S.hourly.n >= S.hourlyCap) { setCapUntil('hourly'); stop(); status('達每小時上限 ' + S.hourlyCap + '，已停止', true); return; }
    if (S.guard && S.daily.n >= S.dailyCap) { setCapUntil('daily'); stop(); status('達每日上限 ' + S.dailyCap + '，已停止', true); return; }
    const now = Date.now();
    if (S.paused && !S.pauseReason) { S.timer = WT.later(loop, 800); return; }
    if (S.humanRest && S.restUntil && now < S.restUntil) { S.paused = true; S.pauseReason = 'rest'; status(T.rest); S.timer = WT.later(loop, 1000); return; }
    if (S.restUntil && now >= S.restUntil) { S.restUntil = 0; log(T.restDone); }
    if (turnstile()) {
      S.paused = true; S.pauseReason = 'ts'; status('Turnstile…'); stat();
      // Z11：Turnstile 提示（面板紅框＋通知，一次）
      if (!S.tsWarned) { S.tsWarned = true; try { ui.style.borderColor = '#ff7b72'; } catch (e) {} notify('Claim Your Country', '需要通過 Turnstile 驗證', 'warn'); }
      S.timer = WT.later(loop, 1500); return;
    }
    if (S.tsWarned) { S.tsWarned = false; try { ui.style.borderColor = ''; } catch (e) {} }
    if (S.tooFastUntil && now < S.tooFastUntil) { S.paused = true; S.pauseReason = 'fast'; status(T.tooFast + ' ' + Math.ceil((S.tooFastUntil - now) / 1000) + 's'); S.timer = WT.later(loop, 1000); return; }
    S.paused = false; S.pauseReason = '';
    // Q23 時段排程
    if (!scheduleAllowed()) { status('排程外（' + S.schedule + '）'); stat(); S.timer = WT.later(loop, 30000); return; }
    // P18 外星人入侵模式
    if (S.alienMode) {
      if (alienActive()) {
        const a = alienStep();
        if (a === 'clicked') {
          status('外星人模式 · 已打 ' + S.alienSent + ' 次'); stat();
          S.timer = WT.later(loop, (1000 / S.cps) * (0.8 + Math.random() * 0.4)); return;
        }
        const aLeft = alienClicksLeft();
        if (S.alienPause && (aLeft === null || aLeft > 0)) {
          status('外星人事件中（暫停一般點擊）'); stat(); S.timer = WT.later(loop, 900); return;
        }
      } else if (S.alienSent) {
        log('P18 外星人事件結束（共打 ' + S.alienSent + ' 次）');
        S.alienSent = 0; alienClose();
      }
    }
    if (S.me && Date.now() - S.meAt < 60000) {
      const left = S.me.total ?? S.me.left;
      if (S.me.canClick === false) { S.paused = true; S.pauseReason = 'gate'; stat(); S.timer = WT.later(loop, 800); return; }
      if (left !== undefined && left <= 0) {
        // N12：用 capIn 精準等待補充
        const refillAt = (S.me.capIn && S.meAt) ? S.meAt + S.me.capIn : 0;
        const wait = refillAt ? Math.max(500, Math.min(60000, refillAt - now + 400)) : 1500;
        S.paused = true; S.pauseReason = 'gate'; stat(); S.timer = WT.later(loop, wait); return;
      }
    }
    const txt = pageText();
    // X1：別的國家正在進攻 → 等它停手 5 秒（規則：停手 5 秒後任何人都能接手）
    if (/正在進攻|停手5秒|is attacking|stop for 5 s/.test(txt)) { status('X1 對方正在進攻，等停手 5 秒…'); stat(); S.timer = WT.later(loop, 1500); return; }
    if (/點擊用完了|Out of clicks/.test(txt)) { stop(); status(T.quotaOut, true); notify('Claim Your Country', T.quotaOut, 'warn'); log('點擊用完'); return; }
    if (/Too fast for a human/.test(txt)) { S.tooFastUntil = Date.now() + 10500; log('U3 太快警告 → 等 10 秒'); notify('Claim Your Country', T.tooFast); S.timer = WT.later(loop, 1000); return; }
    // NQ：原生佇列防守（不需 DOM 選取、不開被攻擊清單；只守被攻擊的己方領土）
    //     可用時取代自動切換（開清單/移動地圖），失敗才落到下面的 DOM 流程
    if (S.nativeQueue && NQ.ready && !S.attackMode) {
      const nqCut = (Date.now() < (S.patrolHold || 0)) ? 100 : (S.adaptiveDefend ? 60 : 100);
      let nqr = false;
      try { nqr = nqDefendClick(nqCut); } catch (e) { nqr = false; }
      if (nqr === 'clicked') {
        if (S.humanRest) {
          S.restCount++;
          if (S.restCount >= 25 + Math.floor(Math.random() * 20)) { S.restCount = 0; S.restUntil = Date.now() + 4000 + Math.random() * 8000; log('U13 人味休息 ' + Math.round((S.restUntil - Date.now()) / 1000) + 's'); }
        }
        status('NQ 原生佇列防守（F4 停止）'); stat();
        S.timer = WT.later(loop, nqNextWait());
        return;
      }
      if (nqr === 'wait') { stat(); S.timer = WT.later(loop, 700); return; }
    }
    // NQ：原生佇列進攻（claim）— 沒有可守目標時，直接從戰況挑最佳敵國排隊（不開清單、不移動地圖）
    if (S.nativeQueue && NQ.ready && !S.defendOnly) {
      let naq = false;
      try { naq = nqAttackClick(); } catch (e) { naq = false; }
      if (naq === 'clicked') {
        if (S.humanRest) {
          S.restCount++;
          if (S.restCount >= 25 + Math.floor(Math.random() * 20)) { S.restCount = 0; S.restUntil = Date.now() + 4000 + Math.random() * 8000; log('U13 人味休息 ' + Math.round((S.restUntil - Date.now()) / 1000) + 's'); }
        }
        status('NQ 原生佇列進攻（F4 停止）'); stat();
        S.timer = WT.later(loop, nqNextWait());
        return;
      }
      if (naq === 'wait') { stat(); S.timer = WT.later(loop, 700); return; }
    }
    if (S.autoSwitch && !(S.nativeQueue && NQ.ready) && !switching && Date.now() - S.switchAt > 20000 && Date.now() > (S.noDefendUntil || 0)) { S.switchAt = Date.now(); autoSwitchToAttacked().then(() => { if (S.running) S.timer = WT.later(loop, 400); }); return; }
    const stt = claimState();
    if (!stt.exists) {
      if (!S.noBtnSince) S.noBtnSince = Date.now();
      if (Date.now() - S.noBtnSince > 3000 && Date.now() - S.healthLogged > 15000) { S.healthLogged = Date.now(); healthCheck(); }
      if (Date.now() - S.noBtnSince > 60000) { stop(); status(T.noBtn, true); log('M13 無按鈕 60s → 暫停'); notify('Claim Your Country', T.noBtn); return; }
      if (Date.now() - S.openAt > 5000) { S.openAt = Date.now(); openMyCountry(); }
      status(T.waitPanel); S.timer = WT.later(loop, 800); return;
    }
    S.noBtnSince = 0;
    // X11：不再受保護就清掉倒數
    if (stt.protected === false) S.protectUntil = 0;
    // P17：目前看的是「不是目標」的國家 → 點地圖目標標記回去
    if (stt.notTarget) {
      if (Date.now() - S.targetAt > 6000) {
        S.targetAt = Date.now();
        const ok = goToTarget();
        log(ok ? 'P17 前往目標國' : 'P17 找不到目標標記');
        if (!ok) openMyCountry();
      }
      status('前往目標國…'); stat(); S.timer = WT.later(loop, 1200); return;
    }
    if (stt.protected) {
      // X11：不管倒數長短，都先把結束時間記下來（tick 每秒更新狀態列倒數）
      if (stt.waitMs) S.protectUntil = Date.now() + stt.waitMs;
      // Y7：保護期空檔先投票（換下一個目標）
      try { if (S.autoVote) autoVoteTick(); } catch (e) {}
      // Q6：保護倒數 ≤ 90 秒 → 原地等到時間到自動續點，不切走
      if (stt.waitMs && stt.waitMs <= 90000) {
        S.protectUntil = Date.now() + stt.waitMs;
        status('保護中，' + Math.ceil(stt.waitMs / 1000) + 's 後自動續點'); stat();
        S.timer = WT.later(loop, Math.max(800, Math.min(30000, stt.waitMs + 600))); return;
      }
      if (S.autoNext) { status(T.protected); autoNextTarget().then(ok => { if (S.running) S.timer = WT.later(loop, ok ? 300 : 5000); }); return; }
      S.paused = true; status(T.protected); S.timer = WT.later(loop, 1500); return;
    }
    // X14 / Y6：智慧防守 — 正在守自己國家且控制度已達門檻（預設 100，自適應開=60）→ 改去打目標國
    // AF11：巡邏剛找到「己方佔領國 < 100%」時，30 秒內門檻固定 100%（不管自適應）
    const defendCut = (Date.now() < (S.patrolHold || 0)) ? 100 : (S.adaptiveDefend ? 60 : 100);
    // AF6：剛切國（<2 秒）DOM 可能還是上一國 → 先等一下再判斷，避免用舊頁面的 100% 誤觸 X14
    if (Date.now() - (S.switchAt || 0) < 2000) { status('切換中…'); stat(); S.timer = WT.later(loop, 500); return; }
    // AF1：改用「當下」讀到的控制度（S.hold 是每秒 tick 更新，切國後可能還是上一國的 100%）
    let hNow = S.hold;
    try { const rh = readHold(); if (rh && typeof rh.v === 'number') hNow = rh.v; } catch (e) {}
    if (S.smartDefend && /防守|守住|Defend|keep it/i.test(stt.text) && typeof hNow === 'number' && hNow >= defendCut) {
      // AF10：自適應 Y6 開啟時，本國 60–99% 會被視為「守好了」→ 每 5 分鐘提示一次，避免以為壞了
      if (S.adaptiveDefend) {
        const t0 = Date.now();
        if (t0 - (S.adaptHintAt || 0) > 300000) {
          S.adaptHintAt = t0;
          log('AF10 自適應 Y6 開啟：本國 ' + hNow + '% ≥ 60% 就不守（要守到 100% 請關閉「自適應守／攻」）');
        }
      }
      let ok2 = true;
      if (Date.now() - S.targetAt > 8000) {
        S.targetAt = Date.now();
        ok2 = tryGoTarget();
        log('X14 本國控制度 ' + hNow + '% ≥ ' + defendCut + '% → 不浪費點擊，改打目標國' + (ok2 ? '' : '（目前沒有投票目標）'));
      }
      // AF8／AF9／AF11：找不到目標（沒有投票目標）→ 先找敵國，再巡邏己方佔領國防守，都沒有就 60 秒冷卻
      if (!ok2) {
        status('沒有目標可打 → 找敵國／巡邏防守…'); stat();
        (async () => {
          let ok = false;
          try { ok = await findEnemyTarget(); } catch (e) {}
          if (!ok) { try { ok = await patrolOwned(); } catch (e) {} }
          if (S.running) S.timer = WT.later(loop, ok ? 600 : 15000);
        })();
        return;
      }
      status('X14 本國 ' + hNow + '% ≥ ' + defendCut + '%' + (S.adaptiveDefend ? '（自適應 Y6 開）' : '') + ' → 改打目標國'); stat();
      S.timer = WT.later(loop, 2000); return;
    }
    // Y8：只守模式 — 目前不是防守按鈕就回本國，不打目標
    if (S.defendOnly && !/防守|守住|Defend|keep it/i.test(stt.text)) {
      if (Date.now() - S.openAt > 5000) { S.openAt = Date.now(); openMyCountry(); }
      status('Y8 只守模式：前往本國'); stat(); S.timer = WT.later(loop, 3000); return;
    }
    // M6 更細人味模擬：偶爾移動滑鼠
    if (Math.random() < 0.35) {
      const br = stt.btn.getBoundingClientRect();
      for (let i = 0; i < 2; i++) document.dispatchEvent(new MouseEvent('mousemove', { clientX: br.x + Math.random() * br.width, clientY: br.y + Math.random() * br.height, bubbles: true }));
    }
    // NQ：原生佇列防守（可用時取代 DOM 點擊；任何失敗都退回 DOM）
    if (S.nativeQueue && NQ.ready && /防守|守住|Defend|keep it/i.test(stt.text)) {
      let nqr = false;
      try { nqr = nqDefendClick(defendCut); } catch (e) { nqr = false; }
      if (nqr === 'clicked') {
        status('NQ 原生佇列防守（F4 停止）'); stat();
        S.timer = WT.later(loop, nqNextWait());
        return;
      }
      if (nqr === 'wait') {
        stat();
        S.timer = WT.later(loop, 700);
        return;
      }
    }
    fireClaim(stt.btn);
    if (S.humanRest) {
      S.restCount++;
      if (S.restCount >= 25 + Math.floor(Math.random() * 20)) { S.restCount = 0; S.restUntil = Date.now() + 4000 + Math.random() * 8000; log('U13 人味休息 ' + Math.round((S.restUntil - Date.now()) / 1000) + 's'); }
    }
    status('執行中（F4 停止）'); stat();
    // W17：反偵測強化時把速度壓到 ≤6/s、間隔抖動更大、偶爾多停一下（避免 1 秒內固定節奏）
    // X2：⚡ 狂熱期間（1.5×、無保護、無等待）可加速到 cps+2（上限 8）
    let effCps = S.frenzy ? Math.min(8, S.cps + 2) : (S.antiDetect ? Math.min(S.cps, 6) : S.cps);
    // O11：依持有國數套 refillTiers 上限（大國補得慢 → 別燒太快）
    if (!S.frenzy) {
      const tierCap = S.myCountries >= 30 ? 4 : S.myCountries >= 20 ? 5 : S.myCountries >= 10 ? 6 : 8;
      effCps = Math.min(effCps, tierCap);
    }
    // Z12：上限動態分配 — 剩餘配額少 + 本小時剩餘時間多 → 降速免得後面沒事做
    if (S.guard && S.hourlyCap > 0) {
      const d = new Date();
      const minsLeft = 60 - d.getMinutes();
      const remain = S.hourlyCap - S.hourly.n;
      if (remain <= 30 && remain >= 0) {
        const allow = remain / Math.max(1, minsLeft * 60);
        effCps = Math.min(effCps, Math.max(0.5, allow));
      }
    }
    // AA12：反偵測時改用常態分佈抖動（集中在 1.0 附近，偶爾偏快/偏慢）
    const jit = S.antiDetect ? Math.max(0.72, Math.min(1.38, 1 + gauss() * 0.16)) : (0.75 + Math.random() * 0.5);
    const wait = (1000 / effCps) * jit;
      + (Math.random() < (S.antiDetect ? 0.12 : 0.08) ? 300 + Math.random() * 600 : 0);
    S.timer = WT.later(loop, wait);
  }

  let nqLockHeld = false, nqLockRelease = null;
  function start() {
    // P5：分頁實例鎖
    const own = instOwner();
    if (own) { status('P5 另一分頁正在執行'); log('P5 實例鎖：另一分頁正在執行'); return; }
    // W19：上限封鎖期內不允許開始
    if (S.capUntil && Date.now() < S.capUntil) {
      status('達上限，' + Math.max(1, Math.ceil((S.capUntil - Date.now()) / 60000)) + ' 分後自動恢復');
      return;
    }
    instBeat();
    // NQ：navigator.locks 多分頁互斥（另一分頁已持有 → 這頁不啟動）
    if (navigator.locks && !nqLockHeld) {
      try {
        navigator.locks.request('cc-helper.run', { ifAvailable: true }, lock => {
          if (!lock) { log('NQ navigator.locks：其他分頁持有 → 本頁停止'); if (S.running) stop(); status('NQ 其他分頁正在執行', true); return; }
          nqLockHeld = true;
          return new Promise(res => { nqLockRelease = res; }).then(() => { nqLockHeld = false; nqLockRelease = null; });
        }).catch(() => {});
      } catch (e) {}
    }
    S.running = true; S.paused = false; S.pauseReason = ''; S.manualStop = false;
    goBtn.textContent = T.stop; goBtn.style.background = '#c0392b';
    store.set('wasRunning', true);
    bcSend({ t: 'start' });
    acquireWake();
    log('開始（' + S.cps + '/s）');
    loop();
  }
  function stop() {
    S.running = false; if (S.timer) WT.cancel(S.timer);
    try { if (nqLockRelease) nqLockRelease(); } catch (e) {}
    goBtn.textContent = T.start; goBtn.style.background = '#2d6cdf';
    store.set('wasRunning', false); saveStats();
    bcSend({ t: 'stop' });
    releaseWake();
    status('已停止'); stat();
  }
  function toggle() {
    if (S.running) { S.manualStop = true; stop(); }
    else { S.manualStop = false; start(); }
  }
  goBtn.onclick = () => { if (goBtn._lp) return; toggle(); };
  // Z14：長按「開始」按鈕 → 切換「只守不打目標」（手機沒有 F 鍵也能用）
  (function longPressDefend() {
    let t0 = 0;
    goBtn.addEventListener('pointerdown', () => { t0 = Date.now(); });
    goBtn.addEventListener('pointerup', () => {
      if (t0 && Date.now() - t0 >= 600) {
        S.defendOnly = !S.defendOnly; store.set('defendOnly', S.defendOnly);
        const el = $('cc-h-defonly'); if (el) el.checked = S.defendOnly;
        log('Z14 長按 → 只守不打目標 ' + (S.defendOnly ? '開' : '關'));
        goBtn._lp = true; setTimeout(() => { goBtn._lp = false; }, 400);
      }
      t0 = 0;
    });
  })();

  // N2：重載後自動續跑（若重載前在跑）
  if (store.get('wasRunning', false)) { setTimeout(() => { if (!S.running) start(); }, 3000); }

  // ── M9 設定 schema 版本遷移 ────────────────────────
  const SCHEMA = 2;
  (function migrate() {
    const v = store.get('schema', 0);
    if (v < SCHEMA) {
      if (v < 2) {
        S.hourly = { h: '', n: 0 }; S.daily = { d: '', n: 0 }; S.sent = 0; S.accepted = 0;
        store.set('hourly', S.hourly); store.set('daily', S.daily);
        store.set('stats', { sent: 0, accepted: 0 });
        store.set('hist', []);
        refreshBars(); stat();
        log('M9 清除 v1 被灌爆的計數（accepted > sent）');
      }
      store.set('schema', SCHEMA);
      log('M9 schema ' + v + ' → ' + SCHEMA);
    }
  })();

