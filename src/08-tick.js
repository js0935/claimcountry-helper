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
    if (tickN % 5 === 0) { try { checkDisconnect(); } catch (e) {} try { autoVoteTick(); } catch (e) {} try { autoAllyTick(); } catch (e) {} try { callHelpTick(); } catch (e) {} try { bountyTick(); } catch (e) {} try { if (tickN % 30 === 0 && S.patrol !== false && !(S.nativeQueue && NQ.ready)) patrolOwned(); } catch (e) {} }
    if (tickN % 15 === 0) { try { chatTask(); } catch (e) {} try { allyTask(); } catch (e) {} }
    try { aiTick(); } catch (e) {}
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


  // ══ AI 顧問（OpenCode Console API）══════════════════════════════════
  const AI_BASE = 'https://opencode.ai/inference/openai/v1';
  let aiBusy = false, aiFailAt = 0;

  function aiSysPrompt() {
    return [
      '你是 Claim Your Country 的策略顧問，也是這支輔助程式的管理者。玩家目標：提高勝率、佔領更多國家。',
      '你會收到 JSON 遊戲狀態：hold=本國控制度0-100、hourly/daily=今日點擊進度、countries=被攻擊清單(name/control/hot)、',
      'nq={votes:{on,t,need,my}, drifts=剩餘, fronts:{a,d,am,dm}=戰線, aliens, cdLeft=可再NQ的ms, restLeft=休息ms, bounty=懸賞id}、settings=目前設定值。',
      '規則提示：votes.on 且 t>=0 時只能投 t；cdLeft>0 不能 claim；restLeft>0 只能巡邏；aliens=true 只能打外星；',
      '本國被攻擊(control<100) 要先防守；被攻擊清單裡 control 最低的敵國優先打；war_hour/weekend_war 時段可進取 1.5 倍。',
      '只回傳一行 JSON：',
      '{"action":"defend|attack|vote|wait|start|stop","target":"國家名或null","targetId":null,"reason":"40字內","confidence":0~1,',
      ' "settings":{"cps":1-8,"attackMode":bool,"defendFirst":bool,"smartDefend":bool,"adaptiveDefend":bool,"defendOnly":bool,"autoDefend":bool,',
      ' "autoVote":bool,"voteSmart":bool,"scoreMode":bool,"rotate":bool,"autoSwitch":bool,"autoNext":bool,"autoJoin":bool,"autoAlly":bool,',
      ' "allyAssist":bool,"autoChat":bool,"alienMode":bool,"autoBounty":bool,"patrol":bool,"guard":bool,"antiDetect":bool,"humanRest":bool,',
      ' "keepAwake":bool,"autoCallHelp":bool,"autoRun":bool,"smartSchedule":bool,"nativeQueue":bool,"gapAlloc":bool,"stealth":bool}}',
      'settings 只填你想改的欄位（可省略）；action=start/stop 可控制程式執行/停止。',
    ].join('\n');
  }

  function aiState() {
    const out = {
      myName: S.myName || null, hold: S.hold,
      hourly: S.hourly, daily: S.daily,
      claims: S.claims.length, engage: S.engage,
      frenzy: !!S.frenzy,
      myCountries: S.myCountries || 0,
      running: !!S.running,
      countries: [],
    };
    try {
      const rows = [...document.querySelectorAll('div.lrow')];
      out.countries = rows.slice(0, 12).map(r => ({ name: nmOf(r), control: ctrlOf(r), hot: hotOf(r) }));
    } catch (e) {}
    try {
      if (NQ.ready) {
        out.nq = {
          votes: NQ.votes ? { on: NQ.votes.on, t: NQ.votes.t, need: NQ.votes.need, my: NQ.votes.my } : null,
          drifts: NQ.drifts ? NQ.drifts.size : 0,
          fronts: NQ.fronts ? { a: (NQ.fronts.a || []).length, d: (NQ.fronts.d || []).length, am: NQ.fronts.am, dm: NQ.fronts.dm } : null,
          aliens: !!(NQ.aliens && NQ.aliens.on),
          cdLeft: Math.max(0, Math.round((NQ.mt && Number.isFinite(NQ.mt.cdUntil) ? NQ.mt.cdUntil : NQ.cdUntil) - Date.now())),
          restLeft: Math.max(0, Math.round((NQ.restUntil || 0) - Date.now())),
          bounty: (NQ.bounty && NQ.bounty.until > Date.now()) ? NQ.bounty.i : null,
        };
      }
    } catch (e) {}
    try {
      out.settings = { cps: S.cps, hourlyCap: S.hourlyCap, dailyCap: S.dailyCap };
      for (const k of AI_BOOL_KEYS) out.settings[k] = !!S[k];
    } catch (e) {}
    return out;
  }

  // 頁面 CSP connect-src 'self' wss: ws: 會擋 fetch 到 opencode.ai → 有 GM_xmlhttpRequest 就用它
  function aiPost(payload) {
    return new Promise((resolve, reject) => {
      const url = String(S.aiBase || AI_BASE).replace(/\/+$/, '') + '/chat/completions';
      const body = JSON.stringify(payload);
      const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + S.aiKey };
      if (typeof GM_xmlhttpRequest === 'function') {
        try {
          GM_xmlhttpRequest({
            method: 'POST', url, headers, data: body, timeout: 30000,
            onload: r => resolve({ status: r.status, text: r.responseText || '', retryAfter: (/retry-after:\s*(\d+)/i.exec(r.responseHeaders || '') || [])[1] }),
            onerror: () => reject(new Error('GM_xmlhttpRequest error')),
            ontimeout: () => reject(new Error('timeout')),
          });
          return;
        } catch (e) {}
      }
      // 桌面版（Electron）：頁面 CSP 擋 fetch，且沒有 GM_xmlhttpRequest → 由主程序代送（preload 的 ccApp.aiHttp）
      if (typeof window !== 'undefined' && window.ccApp && typeof window.ccApp.aiHttp === 'function') {
        try {
          window.ccApp.aiHttp({ url, headers, body, timeout: 30000 }).then(r => {
            if (!r || typeof r.status !== 'number') { reject(new Error((r && r.error) || 'aiHttp error')); return; }
            resolve({ status: r.status, text: r.text || '', retryAfter: r.retryAfter });
          }, reject);
          return;
        } catch (e) {}
      }
      // Chrome 擴充：MAIN world 受頁面 CSP 限制 → 透過 bridge.js（隔離世界）→ background 代送
      if (document.documentElement && document.documentElement.hasAttribute('data-cc-bridge')) {
        try {
          const id = 'ai' + Date.now() + Math.random().toString(36).slice(2, 8);
          let done = false;
          const onMsg = ev => {
            const d = ev.data;
            if (!d || d.__ccAiHttpRes !== true || d.id !== id || done) return;
            done = true; clearTimeout(to); window.removeEventListener('message', onMsg);
            if (d.error) { reject(new Error(d.error)); return; }
            resolve({ status: d.status, text: d.text || '', retryAfter: d.retryAfter });
          };
          const to = setTimeout(() => { if (done) return; done = true; window.removeEventListener('message', onMsg); reject(new Error('bridge timeout')); }, 32000);
          window.addEventListener('message', onMsg);
          window.postMessage({ __ccAiHttpReq: true, id, url, headers, body, timeout: 30000 }, '*');
          return;
        } catch (e) {}
      }
      fetch(url, { method: 'POST', headers, body }).then(async res => {
        resolve({ status: res.status, text: await res.text(), retryAfter: res.headers.get('retry-after') });
      }, reject);
    });
  }

  function aiLogAdd(msg) {
    try {
      S.aiLog.push('[' + new Date().toTimeString().slice(0, 8) + '] ' + msg);
      while (S.aiLog.length > 40) S.aiLog.shift();
      store.set('aiLog', S.aiLog);
      try { renderAiLog(); } catch (e) {}
    } catch (e) {}
  }

  function logAI(msg) { try { log(msg); } catch (e) {} aiLogAdd(msg); }

  async function aiAsk() {
    if (aiBusy || !S.aiKey || !S.running) return null;
    if (Date.now() - (S.aiAt || 0) < (S.aiInterval || 60) * 1000) return null;
    if (Date.now() < aiFailAt) return null;
    aiBusy = true; S.aiAt = Date.now();
    try {
      let model = S.aiModel || 'deepseek-v4.1-flash-free';
      // NVIDIA 的 GLM 模型 id 是 z-ai/glm-5.3-flash（小寫、要 z-ai/ 前綴）；只填 GLM-5.3-Flash 會 404
      if (!model.includes('/') && /glm/i.test(model)) model = 'z-ai/' + model.toLowerCase();
      const r = await aiPost({
        model,
        max_tokens: Number.isFinite(S.aiMaxTokens) && S.aiMaxTokens > 0 ? S.aiMaxTokens : 1200, temperature: 0.3,
        messages: [
          { role: 'system', content: aiSysPrompt() },
          { role: 'user', content: JSON.stringify(aiState()) },
        ],
      });
      if (!(r.status >= 200 && r.status < 300)) {
        const ra = r.retryAfter;
        aiFailAt = Date.now() + (ra ? Math.min(+ra || 600, 3600) * 1000 : 60000);
        logAI('AI 失敗 HTTP ' + r.status + (ra ? '（Retry-After ' + ra + 's）' : ''));
        return null;
      }
      let j = null;
      try { j = JSON.parse(r.text); } catch (e) { logAI('AI 回覆非 JSON：' + String(r.text || '').slice(0, 80)); return null; }
      const msg = (j.choices && j.choices[0] && j.choices[0].message) || {};
      const text = msg.content || msg.reasoning_content || '';   // 推理模型可能把內容放 reasoning_content
      const m = text.match(/\{[\s\S]*\}/);
      const adv = m ? JSON.parse(m[0]) : null;
      if (!adv) { logAI('AI 回覆無法解析：' + text.slice(0, 80)); return null; }
      S.aiAdvice = adv; store.set('aiAdvice', adv);
      logAI('AI 建議 ' + adv.action + (adv.target ? ' → ' + adv.target : '') + '：' + (adv.reason || ''));
      notify('Claim Your Country', 'AI 建議：' + adv.action + (adv.target ? ' → ' + adv.target : ''));
      if (S.aiAuto) aiApply(adv);                                   // 自動套用建議（動作＋設定）
      else if (S.aiManage && adv.settings) aiApplySettings(adv.settings); // 只開「AI 顧問管理」→ 只調設定，不自動執行動作
      return adv;
    } catch (e) {
      aiFailAt = Date.now() + 60000;
      logAI('AI 錯誤：' + (e && e.message ? e.message : e));
      return null;
    } finally { aiBusy = false; }
  }

  const AI_BOOL_KEYS = ['autoJoin','autoSwitch','autoNext','humanRest','autoVote','notify','rotate','attackMode','autoAlly','autoChat','autoAllyApply','allyAssist','alienMode','alienPause','scoreMode','stealth','autoRun','guard','antiDetect','voteSmart','smartDefend','adaptiveDefend','defendOnly','autoDefend','keepAwake','autoCallHelp','autoBounty','defendFirst','patrol','smartSchedule','nativeQueue','gapAlloc'];
  const AI_NUM_KEYS = { cps: [1, 8], hourlyCap: [10, 2000], dailyCap: [10, 5000] };
  const AI_UI_ID = { autoJoin:'cc-h-join', autoSwitch:'cc-h-switch', autoNext:'cc-h-next', humanRest:'cc-h-rest', autoVote:'cc-h-vote', notify:'cc-h-notify', rotate:'cc-h-rotate', attackMode:'cc-h-attack', autoAlly:'cc-h-ally', autoChat:'cc-h-chat', autoAllyApply:'cc-h-allyapply', allyAssist:'cc-h-allyassist', alienMode:'cc-h-alien', alienPause:'cc-h-alienpause', scoreMode:'cc-h-score', stealth:'cc-h-stealth', autoRun:'cc-h-autorun', guard:'cc-h-guard', antiDetect:'cc-h-anti', voteSmart:'cc-h-votesmart', smartDefend:'cc-h-smartdef', adaptiveDefend:'cc-h-adaptive', defendOnly:'cc-h-defonly', autoDefend:'cc-h-autodefend', keepAwake:'cc-h-keepawake', autoCallHelp:'cc-h-callhelp', autoBounty:'cc-h-bounty', defendFirst:'cc-h-defendfirst', patrol:'cc-h-patrol', smartSchedule:'cc-h-smartsched', nativeQueue:'cc-h-nq', gapAlloc:'cc-h-gap' };

  function aiApplySettings(st) {
    if (!st || typeof st !== 'object') return;
    if (Date.now() - (S.aiSetAt || 0) < 300000) { logAI('AI 設定變更過於頻繁（5 分鐘一次）→ 略過'); return; }
    const changed = [], prev = {};
    try {
      for (const k of AI_BOOL_KEYS) {
        if (Object.prototype.hasOwnProperty.call(st, k)) {
          const v = !!st[k];
          if (S[k] !== v) { prev[k] = S[k]; S[k] = v; store.set(k, v); changed.push(k + '=' + v); }
          try { const el = $(AI_UI_ID[k]); if (el && el.type === 'checkbox') el.checked = v; } catch (e) {}
        }
      }
      for (const k in AI_NUM_KEYS) {
        if (Object.prototype.hasOwnProperty.call(st, k)) {
          const rng = AI_NUM_KEYS[k];
          let v = Number(st[k]);
          if (!Number.isFinite(v)) continue;
          v = Math.max(rng[0], Math.min(rng[1], Math.round(v)));
          if (S[k] !== v) { prev[k] = S[k]; S[k] = v; store.set(k, v); changed.push(k + '=' + v); }
          if (k === 'cps') { try { const el = $('cc-h-cps'); if (el) el.value = v; const lv = $('cc-h-cpsv'); if (lv) lv.textContent = v; } catch (e) {} }
        }
      }
    } catch (e) {}
    if (changed.length) {
      S.aiSetAt = Date.now(); S.aiPrev = prev; store.set('aiPrev', prev);   // 5 分鐘節流＋可還原快照
      S.aiChanges.push({ t: Date.now(), c: changed });
      while (S.aiChanges.length > 30) S.aiChanges.shift();
      store.set('aiChanges', S.aiChanges);
      logAI('AI 調整設定：' + changed.join(', '));
      notify('Claim Your Country', 'AI 已調整 ' + changed.length + ' 項設定');
    }
  }

  async function aiApply(adv) {
    if (!adv) return;
    try {
      if (adv.settings && S.aiManage !== false) aiApplySettings(adv.settings);
      if (adv.action === 'start') { try { if (typeof start === 'function') start(); } catch (e) {} }
      else if (adv.action === 'stop') { try { if (typeof stop === 'function') stop(); } catch (e) {} }
      else if (adv.action === 'defend') { S.defendFirst = true; store.set('defendFirst', true); await autoSwitchToAttacked(); }
      else if (adv.action === 'attack') { S.attackMode = true; store.set('attackMode', true); await autoSwitchToAttacked(); }
      else if (adv.action === 'vote') { S.autoVote = true; store.set('autoVote', true); autoVoteTick(); }
      else { S.noDefendUntil = Date.now() + 60000; }
      if (NQ.ready) {
        try {
          const id = Number.isInteger(adv.targetId) ? adv.targetId : (adv.target ? nqIdOfName(adv.target) : -1);
          if (id >= 0) { NQ.aiTarget = id; NQ.aiTargetAt = Date.now(); logAI('AI 目標 → ' + (adv.target || ('#' + id)) + ' (#' + id + ')'); }
        } catch (e) {}
      }
    } catch (e) {}
  }

  function aiEdit() {
    let b = null;
    try { b = prompt('API Base URL（OpenAI 相容；預設 OpenCode，可用 NVIDIA：https://integrate.api.nvidia.com/v1）', S.aiBase || AI_BASE); } catch (e) {}
    if (b !== null) { S.aiBase = (b.trim() || AI_BASE).replace(/\/+$/, ''); store.set('aiBase', S.aiBase); }
    let k = null;
    try { k = prompt('API key（OpenCode oc_sk_... 或 NVIDIA nvapi-...）', S.aiKey || ''); } catch (e) {}
    if (k === null) return;
    S.aiKey = k.trim(); store.set('aiKey', S.aiKey);
    let m = null;
    try { m = prompt('模型（OpenCode：deepseek-v4.1-flash-free；NVIDIA：z-ai/glm-5.3-flash）', S.aiModel || 'deepseek-v4.1-flash-free'); } catch (e) {}
    if (m !== null) { S.aiModel = m.trim() || 'deepseek-v4.1-flash-free'; store.set('aiModel', S.aiModel); }
    let iv = null;
    try { iv = prompt('每隔幾秒問一次 AI（預設 60）', String(S.aiInterval || 60)); } catch (e) {}
    if (iv !== null) { const n = parseInt(iv, 10); if (n >= 10) { S.aiInterval = n; store.set('aiInterval', n); } }
    let au = null;
    try { au = prompt('自動套用 AI 建議？(y/n)', S.aiAuto ? 'y' : 'n'); } catch (e) {}
    if (au !== null) { S.aiAuto = /^y/i.test(au.trim()); store.set('aiAuto', S.aiAuto); }
    // AI 上次改過的設定可還原
    if (S.aiPrev && typeof S.aiPrev === 'object' && Object.keys(S.aiPrev).length) {
      let u = null;
      try { u = prompt('還原 AI 上次改的設定（' + Object.keys(S.aiPrev).join(', ') + '）？(y/n)', 'n'); } catch (e) {}
      if (u && /^y/i.test(u.trim())) {
        let n = 0;
        for (const k in S.aiPrev) {
          S[k] = S.aiPrev[k]; store.set(k, S.aiPrev[k]); n++;
          try { const el = $(AI_UI_ID[k]); if (el && el.type === 'checkbox') el.checked = !!S.aiPrev[k]; } catch (e) {}
        }
        try { if (S.aiPrev.cps !== undefined) { const el = $('cc-h-cps'); if (el) el.value = S.aiPrev.cps; const lv = $('cc-h-cpsv'); if (lv) lv.textContent = S.aiPrev.cps; } } catch (e) {}
        S.aiPrev = null; store.set('aiPrev', null);
        logAI('AI 設定已還原（' + n + ' 項）');
      }
    }
    logAI('AI 顧問：' + (S.aiKey ? 'key 已設' : '無 key') + ' / ' + S.aiModel + ' / 每 ' + S.aiInterval + 's / 自動套用 ' + (S.aiAuto ? '開' : '關'));
  }

  function aiTick() {
    if (!S.aiEnabled || !S.aiKey || !S.running) return;
    aiAsk();
  }

  (function bindAiUi() {
    try {
      const on = $('cc-h-ai-on');
      if (on) on.onchange = () => { S.aiEnabled = on.checked; store.set('aiEnabled', S.aiEnabled); };
      const mg = $('cc-h-ai-manage');
      if (mg) mg.onchange = () => { S.aiManage = mg.checked; store.set('aiManage', S.aiManage); };
      const btn = $('cc-h-ai');
      if (btn) btn.onclick = aiEdit;
    } catch (e) {}
  })();

  // 診斷／測試：window.__ccAi.state() / window.__ccAi.ask()
  try {
    window.__ccAi = {
      state: () => ({ enabled: !!S.aiEnabled, base: S.aiBase || AI_BASE, model: S.aiModel, hasKey: !!S.aiKey, busy: aiBusy, failAt: aiFailAt, advice: S.aiAdvice || null, auto: !!S.aiAuto, manage: S.aiManage !== false }),
      ask: () => aiAsk(),
    };
  } catch (e) {}

  renderHist();
  renderHold();
  renderRate();
  log('v7 載入');
})();
