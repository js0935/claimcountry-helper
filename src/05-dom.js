  // ── N1 選擇器備援（W2：優先 class／aria-label，其次文字）──
  function findClaimBtn() {
    let b = document.querySelector('button.claim');
    if (b && b.offsetParent !== null) return b;
    b = [...document.querySelectorAll('button[class*="claim" i], button[aria-label*="claim" i], button[data-action*="claim" i]')].find(x => x.offsetParent !== null);
    if (b) return b;
    b = qButtons().find(x => x.offsetParent !== null && /^(防守|佔領|解放|攻擊|defend|claim|liberate|attack)/i.test((x.textContent || '').trim()));
    return b || null;
  }

  // ── W1 選擇器健康檢查 ──────────────────────────────
  function healthCheck() {
    try {
      const cands = qButtons().filter(x => x.offsetParent !== null)
        .map(x => (x.className || '(no-class)') + '|' + (x.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24))
        .slice(0, 8);
      log('W1 找不到 claim 按鈕，候選: ' + cands.join(' ; '));
    } catch (e) {}
  }
  // P17：目標國導向（地圖上的 .target-mark）
  function goToTarget() {
    const tm = document.querySelector('.target-mark');
    if (!tm) return false;
    const r = tm.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const o = { bubbles: true, cancelable: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 0, pointerId: 1, pointerType: 'mouse', isPrimary: true };
    try {
      tm.dispatchEvent(new PointerEvent('pointerdown', o));
      tm.dispatchEvent(new PointerEvent('pointerup', o));
      tm.dispatchEvent(new MouseEvent('click', o));
    } catch (e) {}
    return true;
  }

  // AF11：巡邏防守 — 用遊戲的「搜尋」清單列出己方佔領國，控制度 < 100% 就切過去守
  let patrolAt = 0;
  async function patrolOwned() {
    if (S.patrol === false) return false;
    if (Date.now() - patrolAt < 120000) return false;
    if (S.patrolling) return false;
    patrolAt = Date.now();
    S.patrolling = true;   // AF12：巡邏期間主迴圈先不要點（避免把搜尋面板關掉）
    try {
      const sb = [...document.querySelectorAll('button[aria-label]')].find(b => /搜尋|search/i.test(b.getAttribute('aria-label') || ''));
      if (!sb) { log('AF11 找不到搜尋按鈕'); return false; }
      sb.click();
      // AF12：等清單出現（最多 3 秒，每 200ms 查一次），不要固定 sleep
      let rows = [];
      for (let i = 0; i < 15; i++) {
        await sleep(200);
        rows = [...document.querySelectorAll('div.lrow')];
        if (rows.length) break;
      }
      const mine = S.myName || '';
      const owned = rows.filter(r => {
        const t = r.textContent || '';
        return mine && /claimed by|被.*佔領|被.*占领|被.*佔/.test(t) && t.includes(mine);
      });
      log('AF11 巡邏：搜尋清單 ' + rows.length + ' 列，己方 ' + owned.length + ' 國');
      // AF13：搜尋清單的「被佔領」列只有國旗（沒有國名文字）→ 改成分批打開（每次 8 國、游標輪流），
      //       打開後看按鈕是不是「防守」且控制度 < 100%，是就留下來守
      if (!owned.length && rows.length) {
        const cur = (S.patrolCursor || 0) % rows.length;
        const batch = [];
        for (let i = 0; i < Math.min(8, rows.length); i++) batch.push(rows[(cur + i) % rows.length]);
        S.patrolCursor = (cur + batch.length) % rows.length;
        for (const r of batch) {
          const name0 = nmOf(r);
          if (mine && name0 === mine) continue;   // 本國交給 X14
          r.click();
          await sleep(450);
          const stt = claimState();
          let h = null;
          try { const rh = readHold(); h = rh && typeof rh.v === 'number' ? rh.v : null; } catch (e) {}
          if (stt.exists && /防守|守住|Defend|keep it/i.test(stt.text) && typeof h === 'number' && h < 100) {
            log('AF13 巡邏發現需防守 → ' + name0 + ' (' + h + '%)');
            S.patrolHold = Date.now() + 30000;
            return true;
          }
        }
        log('AF13 巡邏本輪 ' + batch.length + ' 國都正常（游標 ' + S.patrolCursor + '/' + rows.length + '）');
        return false;
      }
      if (!owned.length) return false;
      for (const r of owned.slice(0, 8)) {
        r.click();
        await sleep(500);
        const stt = claimState();
        let h = null;
        try { const rh = readHold(); h = rh && typeof rh.v === 'number' ? rh.v : null; } catch (e) {}
        if (stt.exists && /防守|守住|Defend|keep it/i.test(stt.text) && typeof h === 'number' && h < 100) {
          log('AF11 發現需防守 → ' + nmOf(r) + ' (' + h + '%)');
          S.patrolHold = Date.now() + 30000;   // 30 秒內門檻用 100%
          return true;
        }
      }
      log('AF11 己方佔領國都 100%（不用守）');
      return false;
    } catch (e) { return false; }
    finally { S.patrolling = false; }
  }

  // AF9：沒有投票目標（沒有 .target-mark）時，用遊戲的「搜尋」清單找一個敵國開來打
  let af9At = 0;
  async function findEnemyTarget() {
    if (Date.now() - af9At < 60000) return false;
    af9At = Date.now();
    try {
      const sb = [...document.querySelectorAll('button[aria-label]')].find(b => /搜尋|search/i.test(b.getAttribute('aria-label') || ''));
      if (!sb) { log('AF9 找不到搜尋按鈕'); return false; }
      sb.click();
      await sleep(700);
      const rows = [...document.querySelectorAll('div.lrow')];
      if (!rows.length) { log('AF9 搜尋清單空'); return false; }
      const mine = S.myName || '';
      const cands = rows.filter(r => {
        const t = r.textContent || '';
        return /claimed by|被.*佔領|被.*占领/.test(t) && !(mine && t.includes(mine));
      });
      if (!cands.length) { log('AF9 沒有敵國可打'); return false; }
      for (const r of cands.slice(0, 5)) {
        r.click();
        await sleep(450);
        const stt = claimState();
        if (stt.exists && !stt.protected && !stt.notTarget) { log('AF9 找到可打的敵國 → ' + nmOf(r)); return true; }
      }
      log('AF9 前 5 個敵國都不可打');
      return false;
    } catch (e) { return false; }
  }

  // AF8：前往目標國（找不到 .target-mark = 目前沒有投票目標 → 60 秒內不再重試，避免每 8 秒空轉）
  function tryGoTarget() {
    try {
      if (Date.now() < (S.noTargetUntil || 0)) return false;
      const ok = goToTarget();
      if (!ok) {
        S.noTargetUntil = Date.now() + 60000;
        log('AF8 沒有目標可打（找不到目標標記）→ 60 秒後再試');
      }
      return ok;
    } catch (e) { return false; }
  }

  function claimState() {
    const b = findClaimBtn();
    if (!b) return { exists: false };
    const text = (b.textContent || '').replace(/\s+/g, '');
    const locked = b.classList.contains('locked');
    const notTarget = /不是目標|不是目标|Notthetarget|nottarget/i.test(text);
    const prot = /受保護|後可進|後可進攻|不可|無法/.test(text) || (locked && !notTarget);
    // Q6：解析保護倒數（例：17m32s後可進攻 / 45s後可進攻）
    let waitMs = 0;
    const mm = text.match(/(\d+)m(\d+)s/);
    if (mm) waitMs = (+mm[1] * 60 + +mm[2]) * 1000;
    else { const ss = text.match(/(\d+)s/); if (ss) waitMs = +ss[1] * 1000; }
    return { exists: true, btn: b, locked, notTarget, protected: prot, text, waitMs };
  }

