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

