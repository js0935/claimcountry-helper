  // AD3：懸賞進行中？（bountyTick 加入時記下 name／until）
  function bountyActive() { return !!(S.bounty && S.bounty.until && Date.now() < S.bounty.until); }
  function bountyLeft() {
    if (!bountyActive()) return '';
    const ms = Math.max(0, S.bounty.until - Date.now());
    const mm = Math.floor(ms / 60000), ss = Math.floor((ms % 60000) / 1000);
    return mm + ':' + String(ss).padStart(2, '0');
  }

  // AD2：懸賞任務（bounty）— 看到「加入懸賞任務」就自動按（15 秒最多一次）
  function bountyTick() {
    // AD5：到期就記錄並清除
    if (S.bounty && S.bounty.until && Date.now() >= S.bounty.until) {
      log('AD5 懸賞結束（' + (S.bounty.name || '?') + '）');
      try {
        S.bountyLog.push({ t: Date.now(), name: S.bounty.name || '?', result: 'expired' });
        while (S.bountyLog.length > 50) S.bountyLog.shift();
        store.set('bountyLog', S.bountyLog);
      } catch (e) {}
      S.bounty = null; store.set('bounty', null);
    }
    if (!S.autoBounty || !S.running) return;
    const now = Date.now();
    if (now - S.bountyAt < 15000) return;
    let b = null;
    try {
      b = [...document.querySelectorAll('button')].find(x => x.offsetParent !== null && /加入懸賞|Join bounty/i.test((x.textContent || '').trim()));
    } catch (e) {}
    if (!b) return;
    S.bountyAt = now;
    let ctx = '';
    try { ctx = (b.closest('div,section,li,article') || b.parentElement || document.body).textContent || ''; } catch (e) {}
    const cm = ctx.match(/拿下\s*([^\s:：!！。]+)/) || ctx.match(/take\s+([A-Za-z\u00C0-\u024F\u4e00-\u9fff]+)/i);
    const tm = ctx.match(/(\d+)m\s*(\d+)s/) || ctx.match(/(\d{1,2}):(\d{2})/);
    const ms = tm ? (+tm[1] * 60 + +tm[2]) * 1000 : 15 * 60000;
    const name = cm ? cm[1] : '';
    S.bounty = { name: name, until: now + ms, at: now };
    try { store.set('bounty', S.bounty); } catch (e) {}
    try { b.click(); } catch (e) {}
    log('AD2 加入懸賞' + (name ? ' → ' + name : '') + (tm ? '（剩 ' + tm[1] + 'm ' + tm[2] + 's）' : ''));
    try { notify('Claim Your Country', '已加入懸賞' + (name ? '：' + name : '') + (tm ? '（剩 ' + tm[1] + 'm ' + tm[2] + 's）' : ''), 'success'); } catch (e) {}
    try {
      S.switchLog.push({ t: Date.now(), name: name || '懸賞', why: 'AD2' });
      while (S.switchLog.length > 30) S.switchLog.shift();
      store.set('switchLog', S.switchLog);
      S.bountyLog.push({ t: now, name: name || '?', result: 'joined' });
      while (S.bountyLog.length > 50) S.bountyLog.shift();
      store.set('bountyLog', S.bountyLog);
    } catch (e) {}
  }

  // Z1：自己被攻擊時自動按「呼叫支援」（CALL FOR HELP）
  function callHelpTick() {
    if (!S.autoCallHelp || !S.running) return;
    const now = Date.now();
    if (now - S.callHelpAt < 600000) return;          // 10 分鐘最多一次
    if (typeof S.hold === 'number' && S.hold >= 100) return;  // 沒被打就不用叫
    const st = claimState();
    if (!st.exists || !/防守|守住|Defend|keep it/i.test(st.text)) return;
    const b = qButtons().find(x => x.offsetParent !== null && /呼叫支援|號召你的國家|CALL FOR HELP|rally your country/i.test((x.textContent || '').trim()));
    if (b) { S.callHelpAt = now; try { b.click(); log('Z1 呼叫支援 → ' + (S.myName || '本國')); } catch (e) {} }
  }

  // ── U8 自動加入求助（尊重 helpOff）──────────────────
  function joinTick() {
    if (!S.autoJoin) return;
    try { if (localStorage.getItem('helpOff') === '1') return; } catch (e) {}
    const now = Date.now();
    if (now - S.joinAt < 20000) return;
    // Y19：只按「求助邀請」的 JOIN（div.invite.help），不要按到佔領後分享的 SHARE（div.invite.claimed）
    let b = document.querySelector('div.invite.help button.ijoin');
    if (!b) b = [...document.querySelectorAll('button.ijoin')].find(x => x.closest && !x.closest('.invite.claimed'));
    if (b && b.offsetParent !== null) { S.joinAt = now; try { b.click(); log('加入求助（隊友佔領中）'); } catch (e) {} }
  }

  // ── U6/N8/N9/N10 切換目標 ──────────────────────────
  async function openAttackList() {
    const btn = qButtons().find(x => /被攻擊中|Under attack/i.test(x.textContent || ''));
    if (!btn) return null;
    const m = (btn.textContent || '').match(/(\d+)/);
    if (!(m && +m[1] > 0)) return null;
    btn.click(); await waitForEl('div.lrow', 1500);
    return [...document.querySelectorAll('div.lrow')];
  }
  function ctrlOf(row) {
    const mm = (row.textContent || '').match(/控制度\s*(\d+)\s*%/);
    return mm ? +mm[1] : 100;
  }
  function hotOf(row) {
    const hn = row.querySelector('.hotnum');
    return hn ? (parseInt((hn.textContent || '').replace(/\D/g, ''), 10) || 0) : 0;
  }
  function nmOf(row) { const e = row.querySelector('.nm'); return e ? (e.textContent || '').trim() : '?'; }
  // AA9：國家白名單（只打這些）／黑名單（絕不打）；空白＝不限制
  function listOf(s) { return String(s || '').split(/[,，;；\n]+/).map(x => x.trim()).filter(Boolean); }
  function countryAllowed(name) {
    const allow = listOf(S.countryAllow), deny = listOf(S.countryDeny);
    if (deny.includes(name)) return false;
    if (allow.length && !allow.includes(name)) return false;
    return true;
  }
  function filterRows(rows) {
    try {
      if (!listOf(S.countryAllow).length && !listOf(S.countryDeny).length) return rows;
      const f = rows.filter(r => countryAllowed(nmOf(r)));
      if (f.length) return f;
      log('AA9 名單過濾後無目標 → 不過濾');
      return rows;
    } catch (e) { return rows; }
  }

  // M12：清單還開著就再按一次「被攻擊中」收起（避免遮住 claim 按鈕）
  function closeAttackList() {
    try {
      const rows = [...document.querySelectorAll('div.lrow')];
      if (rows.length && rows[0].offsetParent !== null) {
        const btn = qButtons().find(x => /被攻擊中|Under attack/i.test(x.textContent || ''));
        if (btn) { btn.click(); invalidateButtons(); }
      }
    } catch (e) {}
  }

  async function autoSwitchToAttacked() {
    if (switching) return;
    switching = true;
    try {
      const allRows = await openAttackList();
      if (!allRows || !allRows.length) { openMyCountry(); log('N3 清單空 → 回我的國家'); return; }
      const rows = filterRows(allRows);   // AA9：白／黑名單過濾
      let pick = null;
      // Y20：自動回防 — 被攻擊清單裡有自己的國家就優先回防
      // AF3：但若本國控制度已達「智慧防守」門檻（自適應開=60，否則 100），回防只會被 X14 立刻踢回目標國 → 不要選它
      const defendCutNow = S.adaptiveDefend ? 60 : 100;
      // AF7：清單裡的己方國家全部已達門檻（不用防守）→ 不要切過去（會被 X14 踢回，變成每 8 秒來回切、0 點擊）
      {
        const needDefend = rows.filter(r => ctrlOf(r) < defendCutNow);
        const bountyRow = (bountyActive() && S.bounty.name) ? rows.find(r => nmOf(r) === S.bounty.name) : null;
        if (!needDefend.length && !bountyRow) {
          try { closeAttackList(); } catch (e) {}
          S.noDefendUntil = Date.now() + 60000;   // AF8：60 秒內不用再開清單
          const okT = tryGoTarget();
          if (okT) log('AF7 沒有需要防守的國（全部 ≥ ' + defendCutNow + '%）→ 留在目標國');
          return;
        }
      }
      if (S.autoDefend && S.myName) {
        const mine = rows.find(r => nmOf(r) === S.myName);
        if (mine && ctrlOf(mine) < defendCutNow) { pick = mine; log('Y20 自動回防 → ' + S.myName + ' (' + ctrlOf(mine) + '%)'); }
        else if (mine) log('AF3 本國 ' + ctrlOf(mine) + '% ≥ ' + defendCutNow + '% → 不回防（避免來回切換）');
      }
      // AD3：懸賞進行中 → 優先打懸賞指定國
      if (!pick && bountyActive() && S.bounty.name) {
        const hit = rows.find(r => nmOf(r) === S.bounty.name);
        if (hit) { pick = hit; log('AD3 懸賞目標優先 → ' + S.bounty.name + '（剩 ' + bountyLeft() + '）'); }
      }
      // AF2：防守優先 — 被攻擊清單中控制度最低（最危急）的先守（AF3：只挑低於智慧防守門檻的）
      if (!pick && S.defendFirst) {
        let bestC = 101, cand = null;
        for (const r of rows) { const c = ctrlOf(r); if (c < bestC) { bestC = c; cand = r; } }
        if (cand && bestC < defendCutNow) { pick = cand; log('AF2 防守優先 → ' + nmOf(cand) + ' (' + bestC + '%)'); }
      }
      if (!pick && S.allyAssist && S.allyNames.length) {
        // M3 盟友協助：被攻擊清單中屬於盟友的國家
        const hit = rows.find(r => S.allyNames.includes(nmOf(r)));
        if (hit) { pick = hit; log('M3 盟友協助 → ' + nmOf(hit)); }
      }
      if (!pick && S.scoreMode) {
        // Q28 權重選國：分數 = (100 - 控制度) + min(20, 線上士兵/100)
        let best = -1e9; pick = rows[0];
        for (const r of rows) {
          const sc = (100 - ctrlOf(r)) + Math.min(20, hotOf(r) / 100);
          if (sc > best) { best = sc; pick = r; }
        }
        log('Q28 權重 → ' + nmOf(pick) + ' (' + Math.round(best) + ')');
      }
      if (!pick && S.attackMode) {
        // N10 進攻模式：控制度最低的國家（解放/攻擊）
        let bestC = 101; pick = rows[0];
        for (const r of rows) { const c = ctrlOf(r); if (c < bestC) { bestC = c; pick = r; } }
        log('N10 進攻 → ' + nmOf(pick) + ' (' + bestC + '%)');
      } else if (!pick && S.rotate) {
        // N9 多目標輪替：自己國家 ↔ 攻擊者最多
        if (S.rotFlip && S.myName) { pick = rows.find(r => nmOf(r) === S.myName) || null; }
        if (!pick) { let bestN = -1; for (const r of rows) { const n = hotOf(r); if (n > bestN) { bestN = n; pick = r; } } }
        S.rotFlip = !S.rotFlip;
      } else if (!pick && S.myName && rows.some(r => nmOf(r) === S.myName)) {
        // N8 優先序：自己的國家 > 攻擊者最多
        pick = rows.find(r => nmOf(r) === S.myName);
        log('N8 優先防守 → ' + S.myName);
      } else if (!pick) {
        let bestN = -1; for (const r of rows) { const n = hotOf(r); if (n > bestN) { bestN = n; pick = r; } }
      }
      if (!pick) pick = rows[0];
      // AF3：最終若還是選到「已達門檻的本國」，改選清單中控制度最低的其他國家（避免每 20 秒來回切）
      try {
        if (pick && S.myName && nmOf(pick) === S.myName && ctrlOf(pick) >= defendCutNow) {
          const others = rows.filter(r => nmOf(r) !== S.myName && ctrlOf(r) < defendCutNow);
          if (others.length) {
            let bc = 101, b = others[0];
            for (const r of others) { const c = ctrlOf(r); if (c < bc) { bc = c; b = r; } }
            log('AF3 本國已達門檻 → 改選 ' + nmOf(b) + ' (' + bc + '%)');
            pick = b;
          }
        }
      } catch (e) {}
      pick.click(); await sleep(250); await waitForEl('.claim', 1200);
      closeAttackList();
      log('U6 自動切換 → ' + nmOf(pick));
      // Z6：記錄目標切換
      try {
        S.switchLog.push({ t: Date.now(), name: nmOf(pick), why: 'U6' });
        while (S.switchLog.length > 30) S.switchLog.shift();
        store.set('switchLog', S.switchLog);
      } catch (e) {}
    } catch (e) { log('N3 切換失敗 → 回我的國家'); openMyCountry(); }
    finally { switching = false; }
  }

  async function autoNextTarget() {
    if (switching) return false;
    switching = true;
    try {
      const rows0 = await openAttackList();
      if (!rows0) { openMyCountry(); return false; }
      const rows = filterRows(rows0);   // AA9：白／黑名單過濾
      // AF4：排除「本國且已達智慧防守門檻」的列（否則 U7 會選回本國，X14 又立刻踢回目標國，形成 20 秒來回切）
      const cutNow = S.adaptiveDefend ? 60 : 100;
      const rows2 = rows.filter(r => !(S.myName && nmOf(r) === S.myName && ctrlOf(r) >= cutNow));
      // AD3：懸賞進行中 → 把懸賞國排到最前面
      const ordered = (bountyActive() && S.bounty.name) ? [...rows2].sort((a, b) => (nmOf(b) === S.bounty.name ? 1 : 0) - (nmOf(a) === S.bounty.name ? 1 : 0)) : rows2;
      for (const r of ordered.slice(0, 8)) {
        r.click(); await sleep(250); await waitForEl('.claim', 800); await sleep(120);
        const stt = claimState();
        if (stt.exists && !stt.protected && !stt.notTarget) { log('U7 選下一國 → ' + nmOf(r)); return true; }
      }
      return false;
    } catch (e) { log('N3 選國失敗'); return false; }
    finally { switching = false; }
  }

  // ── U9 自動投票 ────────────────────────────────────
  // ── M1 每日聊天任務（在國家聊天說句話 +25）────────────
  async function chatTask() {
    if (!S.autoChat || !S.running || switching) return;
    const today = new Date().toISOString().slice(0, 10);
    if (S.chatDay === today) return;
    const now = Date.now();
    if (now - S.chatAt < 60000) return;
    S.chatAt = now;
    const btn = qButtons().find(x => /^聊天/.test((x.textContent || '').trim()));
    if (!btn) return;
    btn.click(); await sleep(900);
    const inp = document.querySelector('input.cmsg-in');
    const send = document.querySelector('button.cmsg-post');
    if (inp && send) {
      inp.value = '大家好，一起加油！';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      await sleep(200);
      send.click();
      S.chatDay = today; store.set('chatDay', today);
      log('M1 聊天任務已送出');
    }
    await sleep(400);
    btn.click(); // 收起聊天面板
  }
  // chatTask 由 ticker 每 15 秒呼叫

  // ── M2 自動申請加入同盟 / M3 盟友名單擷取 ────────────
  async function allyTask() {
    if (!(S.autoAllyApply || S.allyAssist) || !S.running || switching) return;
    const now = Date.now();
    if (now - S.allyApplyAt < 300000) return;
    S.allyApplyAt = now;
    const allyBtn = qButtons().find(x => /同盟/.test(x.textContent || ''));
    if (!allyBtn) return;
    allyBtn.click(); await sleep(800);
    try {
      const names = qButtons().map(b => (b.textContent || '').trim()).filter(t => t && t.length <= 6 && !/[0-9🙋🗳️➕🤝🌍🟢]/.test(t) && !/同盟|投票|新|我的國家|開始|匯|鍵|CSV/.test(t));
      if (names.length) { S.allyNames = names.slice(0, 30); log('M3 盟友名單 ' + S.allyNames.length); }
    } catch (e) {}
    if (S.autoAllyApply) {
      const apply = qButtons().find(x => x.offsetParent !== null && /申請加入/.test(x.textContent || ''));
      if (apply) { try { apply.click(); log('M2 申請加入同盟'); } catch (e) {} }
    }
    await sleep(300);
    allyBtn.click(); // 收起同盟面板
  }
  // allyTask 由 ticker 每 15 秒呼叫

  function autoVoteTick() {
    if (!S.autoVote || !S.running) return;
    const now = Date.now();
    if (now - S.voteAt < 300000) return;
    // X7：先挑被攻擊清單中控制度最低的國家，再投它為目標
    if (S.voteSmart && !switching) {
      openAttackList().then(rows => {
        if (!rows || !rows.length) return;
        let best = rows[0], bc = 101;
        for (const r of rows) { const c = ctrlOf(r); if (c < bc) { bc = c; best = r; } }
        best.click();
        setTimeout(() => {
          const b = qButtons().find(x => /投票選為目標/.test(x.textContent || ''));
          if (b && b.offsetParent !== null) { S.voteAt = Date.now(); try { b.click(); log('X7 投給最低控制度 ' + nmOf(best) + ' (' + bc + '%)'); } catch (e) {} }
        }, 900);
      }).catch(() => {});
      return;
    }
    const b = qButtons().find(x => /投票選為目標/.test(x.textContent || ''));
    if (b && b.offsetParent !== null) { S.voteAt = now; try { b.click(); log('U9 投票'); } catch (e) {} }
  }

  // ── N11 自動同盟投票 ───────────────────────────────
  function autoAllyTick() {
    if (!S.autoAlly || !S.running) return;
    const now = Date.now();
    if (now - S.allyAt < 60000) return;
    const tab = qButtons().find(x => /投票/.test(x.textContent || '') && /\d/.test(x.textContent || ''));
    if (!tab) return;
    S.allyAt = now;
    try {
      tab.click();
      setTimeout(() => {
        const b = qButtons().find(x => x.offsetParent !== null && /^(同意|贊成|批准|approve|agree)/i.test((x.textContent || '').trim()));
        if (b) { try { b.click(); log('N11 同盟投票'); } catch (e) {} }
      }, 600);
    } catch (e) {}
  }

  // ── U12 版本偵測（main-*.js 檔名變更 → log + 通知一次；存 mainBundle）──
  (function versionCheck() {
    try {
      const res = performance.getEntriesByType('resource').map(e => e.name).filter(n => /\/assets\/main-.*\.js/.test(n));
      const name = res.length ? res[res.length - 1].split('/').pop() : null;
      if (!name) return;
      const prev = store.get('mainBundle', '');
      if (prev && prev !== name) {
        log('U12 bundle 已變更: ' + prev + ' → ' + name);
        notify('Claim Your Country', '遊戲 main bundle 已變更：' + name, 'warn');
      }
      if (prev !== name) store.set('mainBundle', name);
    } catch (e) {}
  })();

  // ── N13 更細的 Cloudflare/Turnstile 偵測 ────────────
  const turnstile = () => !!document.querySelector('.ts-card') || !!document.querySelector('iframe[src*="challenges.cloudflare.com"]') || /Just a moment|請稍候/.test(document.title || '');
  // W17：遊戲 me.why 代碼 → 中文說明（來源 main.js 的 why 表）
  const WHY_TEXT = LANG.startsWith('zh')
    ? { slow: '疑似機器人 10s', fast: '太快 10s', bot: '疑似機器人 5m', botw: '疑似機器人 10s', check: '人類驗證', dup: '同網路已有人', no_country: '無法判定國家', vpn_zh: 'VPN/機房網路', banned: '被封鎖', paused: '遊戲暫停', break: '賽季休息' }
    : LANG.startsWith('ja')
      ? { slow: 'ボット疑い 10秒', fast: '速すぎ 10秒', bot: 'ボット疑い 5分', botw: 'ボット疑い 10秒', check: '人間確認', dup: '同じ回線に別プレイヤー', no_country: '国を判定できない', vpn_zh: 'VPN/データセンター', banned: 'ブロック', paused: '一時停止中', break: 'シーズン休止' }
      : LANG.startsWith('ko')
        ? { slow: '봇 의심 10초', fast: '너무 빠름 10초', bot: '봇 의심 5분', botw: '봇 의심 10초', check: '사람 확인', dup: '같은 네트워크에 다른 플레이어', no_country: '국가 판별 불가', vpn_zh: 'VPN/데이터센터', banned: '차단됨', paused: '일시정지', break: '시즌 휴식' }
        : { slow: 'bot? 10s', fast: 'too fast 10s', bot: 'bot? 5m', botw: 'bot? 10s', check: 'human check', dup: 'same network', no_country: 'no country', vpn_zh: 'VPN/datacenter', banned: 'banned', paused: 'paused', break: 'season break' };

  // AA12：常態分佈亂數（Box–Muller），讓點擊位置與節奏像真人而不是均勻分佈
  function gauss() {
    let u = 0, v = 0;
    while (!u) u = Math.random();
    while (!v) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function fireClaim(btn) {
    const r = btn.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    let x = 0, y = 0;
    if (S.antiDetect) {
      // AA12：常態分佈（中心附近較密）＋ 6px 去重（W17）
      const cx = r.x + r.width * 0.5, cy = r.y + r.height * 0.5;
      for (let i = 0; i < 8; i++) {
        x = Math.min(r.x + r.width * 0.8, Math.max(r.x + r.width * 0.2, cx + gauss() * r.width * 0.12));
        y = Math.min(r.y + r.height * 0.78, Math.max(r.y + r.height * 0.22, cy + gauss() * r.height * 0.12));
        if (!S.lastClick || Math.abs(x - S.lastClick.x) > 6 || Math.abs(y - S.lastClick.y) > 6) break;
      }
    } else {
      for (let i = 0; i < 6; i++) {
        x = r.x + r.width * (0.25 + Math.random() * 0.5);
        y = r.y + r.height * (0.3 + Math.random() * 0.4);
        // W17：避免與上一次同一像素（遊戲 FP() 會累計同座標連續次數 PP/NP）
        if (!S.antiDetect || !S.lastClick || Math.abs(x - S.lastClick.x) > 6 || Math.abs(y - S.lastClick.y) > 6) break;
      }
    }
    if (S.antiDetect && S.lastClick && Math.abs(x - S.lastClick.x) <= 6 && Math.abs(y - S.lastClick.y) <= 6) {
      // 保證與上次座標差距夠大（避免四捨五入後又相同）
      x = S.lastClick.x + (Math.random() < 0.5 ? -9 : 9);
      y = S.lastClick.y + (Math.random() < 0.5 ? -6 : 6);
    }
    S.lastClick = { x: x, y: y };
    const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: 1, pointerId: 1, pointerType: 'mouse', isPrimary: true };
    btn.dispatchEvent(new PointerEvent('pointerdown', o));
    S.sent++;
    if (S.sent % 10 === 0) saveStats();
    return true;
  }

  // ── N2 斷線偵測 → 自動重載 ──────────────────────────
  function checkDisconnect() {
    if (!S.running) return;
    // 驗證卡（Turnstile）期間不要重載：重載會重新要 token，可能造成「一直出現驗證」的迴圈
    if (turnstile()) return;
    if (S.wsClosed) { log('N2 WebSocket 已斷 → 重載'); setTimeout(() => location.reload(), 1200); return; }
    if (S.me && Date.now() - S.meAt > 90000) { log('N2 me 事件超時 → 重載'); setTimeout(() => location.reload(), 1200); }
  }
  // checkDisconnect 由 ticker 每 5 秒呼叫

