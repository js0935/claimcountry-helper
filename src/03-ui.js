  // ── N15 手機友善 CSS ────────────────────────────────
  const stl = document.createElement('style');
  stl.textContent = '#cc-helper-ui{max-width:92vw;max-height:calc(100vh - 90px);display:flex;flex-direction:column}#cc-h-body{overflow-y:auto;overflow-x:hidden;padding-right:2px}#cc-helper-ui button{min-height:26px}#cc-helper-ui button{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#cc-h-adv>summary{list-style:none}#cc-h-adv>summary::-webkit-details-marker{display:none}@media(max-width:480px){#cc-helper-ui{width:min(92vw,320px);font-size:14px;padding:8px 10px;max-height:calc(100vh - 60px)}#cc-helper-ui button{min-height:34px;font-size:13px}#cc-helper-ui input[type=range]{height:28px}#cc-h-log{max-height:240px}}@media(max-width:360px){#cc-helper-ui{width:94vw;left:3vw;top:56px}}';
  document.documentElement.appendChild(stl);

  const ui = document.createElement('div');
  ui.id = 'cc-helper-ui';
  ui.style.cssText = 'position:fixed;top:70px;left:8px;z-index:2147483647;background:rgba(14,16,22,.94);color:#e8e8e8;font:13px/1.5 system-ui,sans-serif;padding:10px 12px;border-radius:12px;border:1px solid #2a2f3a;width:260px;user-select:none;box-shadow:0 4px 18px rgba(0,0,0,.5)';
  const cb = (id, on) => '<label style="display:flex;align-items:center;gap:6px;font-size:12px;margin-bottom:2px"><input id="' + id + '" type="checkbox"' + (on ? ' checked' : '') + '> ';
  ui.innerHTML =
    '<div id="cc-h-head" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;cursor:move"><b>' + T.title + '</b><span><a id="cc-h-site" href="https://claimcountry.world/" target="_blank" rel="noopener" title="開啟 claimcountry.world" style="color:#889;font-size:13px;margin-right:6px;text-decoration:none;cursor:pointer">🌐</a><span id="cc-h-ic" style="cursor:pointer;color:#889;font-size:13px;margin-right:6px">◱</span><span id="cc-h-min" style="cursor:pointer;color:#889;font-size:16px;line-height:1">–</span></span></div>' +
    '<div id="cc-h-body">' +
    '<div id="cc-h-tabs" style="display:flex;gap:4px;margin-bottom:6px">' +
    '<button id="cc-h-tab1" style="flex:1;background:#2d6cdf;color:#fff;border:0;border-radius:6px;padding:3px 0;font-size:12px">主頁</button>' +
    '<button id="cc-h-tab2" style="flex:1;border:0;border-radius:6px;padding:3px 0;font-size:12px">工具</button>' +
    '<button id="cc-h-tab3" style="flex:1;border:0;border-radius:6px;padding:3px 0;font-size:12px">日誌</button>' +
    '</div>' +
    '<div id="cc-h-gA">' +
    '<div id="cc-h-status" style="color:#8a94a6;font-size:12px;margin-bottom:4px">' + T.statusInit + '</div>' +
    '<div id="cc-h-quota" style="color:#8a94a6;font-size:12px;margin-bottom:4px">' + T.quotaWait + '</div>' +
    '<div id="cc-h-bars" style="font-size:10px;color:#667;margin-bottom:8px">' +
    '<div style="display:flex;justify-content:space-between"><span>時</span><span id="cc-h-ht">0/150</span></div>' +
    '<div style="height:4px;background:#222;border-radius:2px;margin:2px 0 4px"><div id="cc-h-hf" style="height:4px;background:#3a6;border-radius:2px;width:0%"></div></div>' +
    '<div style="display:flex;justify-content:space-between"><span>日</span><span id="cc-h-dt">0/500</span></div>' +
    '<div style="height:4px;background:#222;border-radius:2px;margin:2px 0"><div id="cc-h-df" style="height:4px;background:#2d6cdf;border-radius:2px;width:0%"></div></div>' +
    '</div>' +
    '<div id="cc-h-hist" style="height:28px;margin-bottom:6px;display:flex;align-items:flex-end;gap:2px"></div>' +
    '<div id="cc-h-dhist" title="每日彙總（最近 14 天）" style="height:22px;margin-bottom:6px"></div>' +
    '<div id="cc-h-hold" style="height:20px;margin-bottom:6px"></div>' +
    '<div id="cc-h-rate" title="佔領成功率" style="height:6px;margin-bottom:6px;background:#222;border-radius:2px;overflow:hidden"><div id="cc-h-ratef" style="height:6px;width:0%;background:#e5a13a"></div></div>' +
    '<div style="display:flex;gap:6px;margin-bottom:8px">' +
    '<button id="cc-h-open" style="flex:1">' + T.my + '</button>' +
    '<button id="cc-h-go" style="flex:1;background:#2d6cdf;color:#fff;border:0;border-radius:7px;padding:5px 0">' + T.start + '</button>' +
    '</div>' +
    '<label style="display:flex;align-items:center;gap:8px;font-size:12px;margin-bottom:4px">速度 <input id="cc-h-cps" type="range" min="1" max="8" step="1" value="' + S.cps + '" style="flex:1"><span id="cc-h-cpsv">' + S.cps + '</span>/s</label>' +
    cb('cc-h-join', S.autoJoin) + T.autoJoin + '</label>' +
    cb('cc-h-switch', S.autoSwitch) + T.autoSwitch + '</label>' +
    cb('cc-h-next', S.autoNext) + T.autoNext + '</label>' +
    cb('cc-h-rest', S.humanRest) + T.humanRest + '</label>' +
    '<details id="cc-h-adv" style="margin:2px 0 6px"><summary style="cursor:pointer;color:#8a94a6;font-size:12px;outline:none">進階開關 ▾</summary><div style="margin-top:4px">' +
    cb('cc-h-vote', S.autoVote) + T.autoVote + '</label>' +
    cb('cc-h-notify', S.notify) + T.notify + '</label>' +
    cb('cc-h-rotate', S.rotate) + '多目標輪替</label>' +
    cb('cc-h-attack', S.attackMode) + '進攻模式</label>' +
    cb('cc-h-ally', S.autoAlly) + '自動同盟投票</label>' +
    cb('cc-h-chat', S.autoChat) + '每日聊天任務</label>' +
    cb('cc-h-allyapply', S.autoAllyApply) + '自動申請同盟</label>' +
    cb('cc-h-allyassist', S.allyAssist) + '盟友協助</label>' +
    cb('cc-h-alien', S.alienMode) + '外星人模式</label>' +
    cb('cc-h-alienpause', S.alienPause) + '外星人期間暫停一般點擊</label>' +
    cb('cc-h-score', S.scoreMode) + '權重選國（Q28）</label>' +
    cb('cc-h-stealth', S.stealth) + '低調模式（半透明/靜音）</label>' +
    cb('cc-h-autorun', S.autoRun) + '自主監看：自動開始（免按 F4）</label>' +
    cb('cc-h-guard', S.guard) + '每小時 150／每日 500 上限守衛</label>' +
    cb('cc-h-anti', S.antiDetect) + '反偵測強化（不重複座標／人性間隔）</label>' +
    cb('cc-h-votesmart', S.voteSmart) + '投票選最低控制度（X7）</label>' +
    cb('cc-h-smartdef', S.smartDefend) + '智慧防守：本國 100% 就不點（X14）</label>' +
    cb('cc-h-adaptive', S.adaptiveDefend) + '自適應守／攻：本國 >60% 就轉攻（Y6）</label>' +
    cb('cc-h-defonly', S.defendOnly) + '只守不打目標（Y8）</label>' +
    cb('cc-h-autodefend', S.autoDefend) + '自動回防：自己被攻擊時優先回本國（Y20）</label>' +
    cb('cc-h-keepawake', S.keepAwake) + '保持螢幕長亮（手機用，Y21）</label>' +
    cb('cc-h-callhelp', S.autoCallHelp) + '自動呼叫支援：本國被攻擊時（Z1）</label>' +
    cb('cc-h-bounty', S.autoBounty) + '自動加入懸賞任務（AD2）</label>' +
    cb('cc-h-defendfirst', S.defendFirst) + '防守優先：被攻擊國控制度最低的先守（AF2）</label>' +
    cb('cc-h-patrol', S.patrol) + '巡邏防守：己方佔領國 <100% 就去守（AF11）</label>' +
    cb('cc-h-smartsched', S.smartSchedule) + '智慧排程：Frenzy／外星人破例（AA14）</label>' +
    cb('cc-h-nq', S.nativeQueue) + '原生佇列防守（NQ：不移動地圖，失敗退回 DOM）</label>' +
    cb('cc-h-gap', S.gapAlloc) + '缺口加權分配（NQ 多目標）</label>' +
    cb('cc-h-ai-on', S.aiEnabled) + 'AI 顧問（OpenCode）</label>' +
    cb('cc-h-ai-manage', S.aiManage) + 'AI 全權管理（自動調設定／開關）</label>' +
    '</div></details>' +
    '</div>' +
    '<div id="cc-h-gB" style="display:none">' +
    '<div style="display:flex;gap:6px;margin:6px 0"><button id="cc-h-exp" style="flex:1">匯出</button><button id="cc-h-imp" style="flex:1">匯入</button><button id="cc-h-csv" style="flex:1">CSV</button><button id="cc-h-keys" style="flex:1">鍵</button></div>' +
    '<div style="display:flex;gap:6px;margin:0 0 6px"><button id="cc-h-reset" style="flex:1">重置</button><button id="cc-h-logall" style="flex:1">日誌</button><button id="cc-h-diag" style="flex:1">診斷</button><button id="cc-h-selftest" style="flex:1">自測</button><button id="cc-h-backup" style="flex:1">備份</button><button id="cc-h-hook" style="flex:1">鉤子</button><button id="cc-h-ai" style="flex:1">AI</button></div>' +
    '<div style="display:flex;gap:6px;margin:0 0 6px"><button id="cc-h-sched" style="flex:1">排程</button><button id="cc-h-stats" style="flex:1">統計</button><button id="cc-h-report" style="flex:1">回報</button><button id="cc-h-caps" style="flex:1">上限</button><button id="cc-h-preset" style="flex:1">預設</button></div>' +
    '<div style="display:flex;gap:6px;margin:0 0 6px"><button id="cc-h-filter" style="flex:1" title="AA9 國家白名單／黑名單">國家</button><button id="cc-h-nations" style="flex:1" title="AA13 各國控制度清單">各國</button><button id="cc-h-replay" style="flex:1" title="AA15 事件回放">回放</button><button id="cc-h-profiles" style="flex:1" title="AB3 多設定檔">設定檔</button></div>' +
    '</div>' +
    '<div id="cc-h-gC" style="display:none">' +
    '<div id="cc-h-stat" style="color:#8a94a6;font-size:12px;margin-top:6px">' + T.sent + S.sent + T.times + T.accepted + S.accepted + T.times + '</div>' +
    '<div id="cc-h-log" style="color:#667;font-size:11px;margin-top:6px;white-space:pre-wrap;max-height:340px;overflow-y:auto;line-height:1.35"></div>' +
    '<div id="cc-h-ailog" style="color:#7fb2ff;font-size:11px;margin-top:6px;padding-top:4px;border-top:1px solid #2a2f3a;white-space:pre-wrap;max-height:150px;overflow-y:auto;line-height:1.35"></div>' +
    '</div>' +
    '</div>';
  // Z2：面板文字多語系（en 全譯；ja/ko 缺的用 en 補）
  const I18N = {
    en: {
      '主頁': 'Home', '工具': 'Tools', '日誌': 'Log', '速度': 'Speed',
      '時': 'Hour', '日': 'Day',
      '匯出': 'Export', '匯入': 'Import', '鍵': 'Keys', '重置': 'Reset', '診斷': 'Diag', '自測': 'Self-test', '備份': 'Backup',
      '鉤子': 'Webhook', '排程': 'Schedule', '統計': 'Stats', '回報': 'Report', '上限': 'Caps', '預設': 'Preset',
      '進階開關 ▾': 'Advanced ▾',
      '多目標輪替': 'Rotate targets', '進攻模式': 'Attack mode', '自動同盟投票': 'Auto ally vote', '每日聊天任務': 'Daily chat task',
      '自動申請同盟': 'Auto apply ally', '盟友協助': 'Ally assist', '外星人模式': 'Alien mode', '外星人期間暫停一般點擊': 'Pause normal clicks during alien event',
      '權重選國': 'Weighted target', '低調模式': 'Stealth mode', '自主監看：自動開始': 'Auto-run (no F4)', '每小時 150／每日 500 上限守衛': 'Hourly/daily cap guard',
      '反偵測強化': 'Anti-detection', '投票選最低控制度': 'Vote lowest hold', '智慧防守：本國 100% 就不點': 'Smart defend (skip at 100%)',
      '自適應守／攻：本國 >60% 就轉攻': 'Adaptive defend (>60% → attack)', '只守不打目標': 'Defend only', '自動回防：自己被攻擊時優先回本國': 'Auto defend home',
      '保持螢幕長亮': 'Keep screen awake', '自動呼叫支援：本國被攻擊時': 'Auto call for help',
      '國家': 'Nations', '各國': 'Nations', '回放': 'Replay', '設定檔': 'Profiles',
      '智慧排程：Frenzy／外星人破例': 'Smart schedule (Frenzy/alien exception)',
      '自動加入懸賞任務': 'Auto join bounty',
      '防守優先：被攻擊國控制度最低的先守': 'Defend first (lowest hold first)',
      '巡邏防守：己方佔領國 <100% 就去守': 'Patrol defend (own countries below 100%)',
    },
    ja: {
      '主頁': 'ホーム', '工具': 'ツール', '日誌': 'ログ', '速度': '速度',
      '時': '時', '日': '日',
      '匯出': 'エクスポート', '匯入': 'インポート', '鍵': 'キー', '重置': 'リセット', '診斷': '診断', '自測': 'セルフテスト', '備份': 'バックアップ',
      '鉤子': 'Webhook', '排程': 'スケジュール', '統計': '統計', '回報': '報告', '上限': '上限', '預設': 'プリセット',
      '進階開關 ▾': '詳細設定 ▾',
      '多目標輪替': '複数ターゲット切替', '進攻模式': '攻撃モード', '自動同盟投票': '同盟投票を自動', '每日聊天任務': '毎日チャット任務',
      '自動申請同盟': '同盟申請を自動', '盟友協助': '同盟支援', '外星人模式': 'エイリアンモード', '外星人期間暫停一般點擊': 'エイリアン中は通常クリック停止',
      '權重選國': '重み付き国選択', '低調模式': 'ステルスモード', '自主監看：自動開始': '自動監視：自動開始', '每小時 150／每日 500 上限守衛': '毎時150／毎日500 上限ガード',
      '反偵測強化': '検出回避強化', '投票選最低控制度': '制圧度が最も低い国に投票', '智慧防守：本國 100% 就不點': 'スマート防御：自国100%なら停止',
      '自適應守／攻：本國 >60% 就轉攻': '適応守備／攻撃：自国>60%で攻撃', '只守不打目標': '防御のみ', '自動回防：自己被攻擊時優先回本國': '自動帰還防御',
      '保持螢幕長亮': '画面を常時点灯', '自動呼叫支援：本國被攻擊時': '自動支援要請',
      '國家': '国', '各國': '各国', '回放': 'リプレイ', '智慧排程：Frenzy／外星人破例': 'スマートスケジュール', '設定檔': 'プロファイル', '自動加入懸賞任務': '賞金ミッションに自動参加', '防守優先：被攻擊國控制度最低的先守': '防御優先（制圧度が最も低い国を先に）', '巡邏防守：己方佔領國 <100% 就去守': '巡回防御（自国領土が100%未満なら守る）',
    },
    ko: {
      '主頁': '홈', '工具': '도구', '日誌': '로그', '速度': '속도',
      '時': '시', '日': '일',
      '匯出': '내보내기', '匯入': '가져오기', '鍵': '키', '重置': '초기화', '診斷': '진단', '自測': '자가 테스트', '備份': '백업',
      '鉤子': 'Webhook', '排程': '일정', '統計': '통계', '回報': '신고', '上限': '상한', '預設': '프리셋',
      '進階開關 ▾': '고급 설정 ▾',
      '多目標輪替': '다중 대상 순환', '進攻模式': '공격 모드', '自動同盟投票': '자동 동맹 투표', '每日聊天任務': '일일 채팅 임무',
      '自動申請同盟': '자동 동맹 신청', '盟友協助': '동맹 지원', '外星人模式': '에일리언 모드', '外星人期間暫停一般點擊': '에일리언 중 일반 클릭 중지',
      '權重選國': '가중 국가 선택', '低調模式': '스텔스 모드', '自主監看：自動開始': '자동 감시: 자동 시작', '每小時 150／每日 500 上限守衛': '시간당 150／일일 500 상한 보호',
      '反偵測強化': '감지 회피 강화', '投票選最低控制度': '최저 통제도에 투표', '智慧防守：本國 100% 就不點': '스마트 방어: 자국 100%면 중지',
      '自適應守／攻：本國 >60% 就轉攻': '적응 방어／공격: 자국 >60%면 공격', '只守不打目標': '방어만', '自動回防：自己被攻擊時優先回本國': '자동 귀환 방어',
      '保持螢幕長亮': '화면 항상 켜기', '自動呼叫支援：本國被攻擊時': '자동 지원 요청',
      '國家': '국가', '各國': '국가 목록', '回放': '리플레이', '智慧排程：Frenzy／外星人破例': '스마트 일정', '設定檔': '프로필', '自動加入懸賞任務': '현상금 임무 자동 참가', '防守優先：被攻擊國控制度最低的先守': '방어 우선 (통제도 최저 우선)', '巡邏防守：己方佔領國 <100% 就去守': '순찰 방어 (자국 영토 100% 미만이면 방어)',
    },
  };
  function localizeUi() {
    try {
      if (LANG.startsWith('zh')) return;
      const lang = LANG.startsWith('ja') ? 'ja' : LANG.startsWith('ko') ? 'ko' : 'en';
      const d = I18N[lang] || {};
      const en = I18N.en;
      const tr = t => d[t] || en[t];
      const walk = document.createTreeWalker(ui, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walk.nextNode())) {
        const raw = n.nodeValue || '';
        const t = raw.trim();
        if (!t) continue;
        const base = t.replace(/（[^）]*）$/, '').trim();
        const hit = tr(t) || tr(base);
        if (hit) n.nodeValue = raw.replace(t, hit);
      }
      for (const el of ui.querySelectorAll('[title]')) {
        const ti = el.getAttribute('title');
        if (ti && tr(ti)) el.setAttribute('title', tr(ti));
      }
    } catch (e) {}
  }
  document.documentElement.appendChild(ui);
  localizeUi();
  const mini = document.createElement('div');
  mini.id = 'cc-h-mini';
  mini.textContent = '🎯';
  mini.style.cssText = 'display:none;position:fixed;left:8px;bottom:90px;z-index:2147483647;width:36px;height:36px;border-radius:50%;background:rgba(14,16,22,.94);border:1px solid #2a2f3a;color:#fff;font-size:18px;line-height:36px;text-align:center;cursor:pointer;user-select:none';
  document.documentElement.appendChild(mini);

  const $ = id => ui.querySelector('#' + id);
  // W21：進階開關收合狀態記憶
  (function advState() {
    const a = $('cc-h-adv'); if (!a) return;
    if (store.get('advOpen', false)) a.open = true;
    a.addEventListener('toggle', () => store.set('advOpen', a.open));
  })();
  // Y9：面板分頁（主頁／工具／日誌）
  (function tabs() {
    const setTab = n => {
      ['A', 'B', 'C'].forEach((k, i) => { const el = $('cc-h-g' + k); if (el) el.style.display = (i === n - 1) ? '' : 'none'; });
      [1, 2, 3].forEach(i => { const b = $('cc-h-tab' + i); if (b) { b.style.background = i === n ? '#2d6cdf' : ''; b.style.color = i === n ? '#fff' : ''; } });
      store.set('tab', n);
    };
    [1, 2, 3].forEach(i => { const b = $('cc-h-tab' + i); if (b) b.onclick = () => setTab(i); });
    setTab(store.get('tab', 1) || 1);
  })();
  // Y5 / Z5：佔領成功率（SVG 折線；資料點存在 rateHist）
  function renderRate() {
    const el = $('cc-h-rate'); if (!el) return;
    const hs = (S.rateHist || []).slice(-30);
    if (hs.length < 2) { const f = $('cc-h-ratef'); if (f) f.style.width = (S.engage ? Math.min(100, Math.round(((S.claims || []).length / S.engage) * 100)) : 0) + '%'; return; }
    const w = 200, h = 8;
    const pts = hs.map((x, i) => ((i / (hs.length - 1)) * w).toFixed(1) + ',' + (h - (x.v / 100) * (h - 1) - 0.5).toFixed(1)).join(' ');
    el.innerHTML = '<svg width="100%" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><polyline fill="none" stroke="#e5a13a" stroke-width="1.2" points="' + pts + '"></polyline></svg>';
  }
  const statusEl = $('cc-h-status'), statEl = $('cc-h-stat'), goBtn = $('cc-h-go'), body = $('cc-h-body'), quotaEl = $('cc-h-quota'), logEl = $('cc-h-log');
  $('cc-h-min').onclick = () => { body.style.display = body.style.display === 'none' ? '' : 'none'; store.set('uiMin', body.style.display === 'none'); };
  if (store.get('uiMin', false)) body.style.display = 'none';
  $('cc-h-ic').onclick = () => { ui.style.display = 'none'; mini.style.display = 'block'; store.set('uiIcon', true); };
  mini.onclick = () => { ui.style.display = ''; mini.style.display = 'none'; store.set('uiIcon', false); };
  if (store.get('uiIcon', false)) { ui.style.display = 'none'; mini.style.display = 'block'; }

  // ── N5 拖曳＋記憶位置 ──────────────────────────────
  (function drag() {
    const pos = store.get('uiPos', null);
    if (pos) { ui.style.left = pos.x + 'px'; ui.style.top = pos.y + 'px'; }
    const head = $('cc-h-head');
    let sx = 0, sy = 0, ox = 0, oy = 0, on = false;
    head.addEventListener('pointerdown', ev => {
      if (ev.target && (ev.target.id === 'cc-h-min' || ev.target.id === 'cc-h-ic' || ev.target.id === 'cc-h-site')) return;
      on = true; sx = ev.clientX; sy = ev.clientY;
      const r = ui.getBoundingClientRect(); ox = r.left; oy = r.top;
      ev.preventDefault();
    });
    addEventListener('pointermove', ev => {
      if (!on) return;
      const nx = Math.max(0, Math.min(innerWidth - 60, ox + ev.clientX - sx));
      const ny = Math.max(0, Math.min(innerHeight - 40, oy + ev.clientY - sy));
      ui.style.left = nx + 'px'; ui.style.top = ny + 'px';
    });
    addEventListener('pointerup', () => {
      if (!on) return; on = false;
      const r = ui.getBoundingClientRect();
      store.set('uiPos', { x: Math.round(r.left), y: Math.round(r.top) });
    });
  })();

  function status(s, warn) { statusEl.textContent = s; statusEl.style.color = warn ? '#ff7b72' : '#8a94a6'; }
  // O4/O16：DOM 寫入節流（250ms），tick 每秒強制刷新一次
  let _lastStatAt = 0, _lastLogAt = 0, _lastBarsAt = 0;
  function stat(force) { const now = Date.now(); if (!force && now - _lastStatAt < 250) return; _lastStatAt = now; const rate = S.sent ? Math.min(100, Math.round(S.accepted / S.sent * 100)) : 0; statEl.textContent = T.sent + S.sent + T.times + T.accepted + S.accepted + T.times + ' (' + rate + '%) · 拒絕 ' + Math.max(0, S.sent - S.accepted) + (S.paused ? ' · ⚠' : ''); }
  function renderLog(force) { const now = Date.now(); if (!force && now - _lastLogAt < 250) return; _lastLogAt = now; logEl.textContent = S.log.slice(-30).join('\n'); renderAiLog(); }
  function renderAiLog() { try { const el = $('cc-h-ailog'); if (el) el.textContent = (S.aiLog || []).slice(-20).join('\n'); } catch (e) {} }
  function refreshQuota() {
    if (!S.me) { quotaEl.textContent = T.quotaWait; return; }
    const m = S.me;
    const hourly = (typeof m.left === 'number') ? m.left : null;      // 小時池（定時補回，不累積）
    const total = (typeof m.total === 'number') ? m.total : null;     // 小時池 + 每日池
    const daily = (hourly !== null && total !== null) ? Math.max(0, total - hourly) : null;
    let s = T.quotaPre + (hourly ?? '?') + (daily !== null ? ' ＋每日 ' + daily : '');
    if (m.canClick === false) s += T.quotaBlocked + (m.why ? '(' + m.why + ')' : '');
    if (m.capIn) s += T.quotaRefill + Math.max(0, Math.round((S.meAt + m.capIn - Date.now()) / 1000)) + 's';
    // Q7 配額預測：以小時池（沒了才用每日池）估算
    const pool = (hourly !== null && hourly > 0) ? hourly : total;
    if (typeof pool === 'number' && pool > 0 && S.cps > 0) s += ' · 約 ' + Math.ceil(pool / S.cps) + 's 用完';
    // Q8 失敗原因
    if (S.why) s += ' · 原因:' + (WHY_TEXT[S.why] || S.why);
    // W22 佔領進度（控制度 %）
    if (typeof S.hold === 'number') s += ' · 控制度 ' + S.hold + '%';
    // AD4：懸賞倒數
    try { if (typeof bountyActive === 'function' && bountyActive()) s += ' · 懸賞 ' + (S.bounty.name || '?') + ' ' + bountyLeft(); } catch (e) {}
    quotaEl.textContent = s; quotaEl.style.color = m.canClick === false ? '#e5a13a' : '#8a94a6';
    try { mini.innerHTML = '🎯<span style="font-size:10px;display:block;line-height:1;margin-top:-2px">' + (total ?? hourly ?? '') + '</span>'; } catch (e) {}
  }
  // refreshQuota 由 ticker 每秒呼叫

  // ── M4 配額進度條 ──────────────────────────────────
  function refreshBars(force) {
    const now = Date.now(); if (!force && now - _lastBarsAt < 250) return; _lastBarsAt = now;
    const h = Math.min(100, Math.round(S.hourly.n / S.hourlyCap * 100)), d = Math.min(100, Math.round(S.daily.n / S.dailyCap * 100));
    const hf = $('cc-h-hf'), df = $('cc-h-df'), ht = $('cc-h-ht'), dt = $('cc-h-dt');
    if (hf) hf.style.width = h + '%'; if (df) df.style.width = d + '%';
    if (ht) ht.textContent = S.hourly.n + '/' + S.hourlyCap; if (dt) dt.textContent = S.daily.n + '/' + S.dailyCap;
  }
  refreshBars();

