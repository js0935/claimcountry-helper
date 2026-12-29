  // ── NQ 原生佇列整合（參考 win30221/claimcountry v1 的做法）─────────
  // 直接用遊戲自身 app-*.js 匯出的入列函式 V(id) 排隊（由遊戲批次送 c、自管序號），
  // 以「函式原始碼正規化＋SHA-256」或結構特徵辨識；任何一步失敗都退回原本的 DOM 點擊。
  // 另外補上：ack 對帳（pending 上限 8／6 秒）、休整與鎖定時間推算、myfr 戰線限制、
  // 缺口加權配額（allocate）、navigator.locks 多分頁互斥。
  const NQ = {
    urls: new Set(), worldUrl: '', flagsUrl: '',
    mod: null, mt: null, V: null, J: null, codes: null,
    ready: false, error: '', loading: false, by: '',
    nation: '', timeScale: 1, serverStart: undefined, localStart: 0,
    lockMin: 0, restDefendMin: 0, cpsRule: 0,
    rests: new Map(), restUntil: 0,
    locks: [], fronts: null, aliens: null,
    owners: [], holds: [], sinceUpdate: new Map(), lastSnap: 0,
    seq: 0, ack: 0, pending: [], sent: 0, paid: 0,
    shares: new Map(), started: new Map(), uncertain: false, total: undefined, paused: false,
    cdUntil: 0, events: [], drifts: new Map(), resist: new Set(), votes: null,
    sock: null, voteAt: 0, warnedDrift: new Set(), season: null, warnedSeason: false, warnedMissions: false,
    bounty: null, gift: null, ruler: null, aiTarget: -1, aiTargetAt: 0, warnedAlien: false,
    crewAt: 0, crewId: -1, helpAt: 0, warnedEvents: new Set(), alienErr: '', warnedAlienOff: false, codesBusy: false, codesAt: 0, codesTries: 0,
    // win30221/claimcountry v1 對 app-CZiVe9F7.js 量到的指紋（改版時只當快速路徑，失敗走結構辨識）
    enqueueHash: '3f2f3656b6933623d08cb14483bec8a55e8d7564a73b06c21166ce52df970a07',
    countHash: 'e970dc6d5c4531c7361f931e38872abde7abff517d7f12aea4779e00d8751a62',
  };

  function nqFingerprint(source) {
    try {
      const names = new Map();
      const tokens = source.match(/[\w$]+|\S/g) || [];
      const normal = tokens.map((word, i) => {
        if (!/^[a-zA-Z_$]/.test(word) || tokens[i - 1] === '.' || tokens[i + 1] === ':' ||
            /^(function|let|if|return|for|of|performance|Math|Number)$/.test(word)) return word;
        if (!names.has(word)) names.set(word, names.size);
        return '@' + names.get(word);
      });
      const bytes = new TextEncoder().encode(normal.join(' '));
      if (!crypto || !crypto.subtle) return Promise.resolve('');
      return crypto.subtle.digest('SHA-256', bytes).then(d =>
        Array.from(new Uint8Array(d), b => b.toString(16).padStart(2, '0')).join(''));
    } catch (e) { return Promise.resolve(''); }
  }

  function nqStateShape(m) {
    return !!(m && typeof m === 'object' && typeof m.connected === 'boolean' &&
      Number.isInteger(m.myIdx) && m.owner && m.hold &&
      typeof m.owner.length === 'number' && m.owner.length === m.hold.length && m.owner.length > 0);
  }

  async function nqIdentify(mod) {
    const exports = [...new Set(Object.values(mod))];
    const states = exports.filter(nqStateShape);
    if (states.length !== 1) throw Error('無法辨識遊戲狀態');
    const enq = [], cnt = [];
    for (const fn of exports) {
      if (typeof fn !== 'function' || fn.length !== 1) continue;
      const src = Function.prototype.toString.call(fn);
      if (!src.includes('.canClick') && !src.includes('.reduce')) continue;
      const h = await nqFingerprint(src);
      if (h && h === NQ.enqueueHash) enq.push(fn);
      if (h && h === NQ.countHash) cnt.push(fn);
    }
    if (enq.length === 1 && cnt.length === 1 && enq[0] !== cnt[0])
      return { mt: states[0], V: enq[0], J: cnt[0], by: 'hash' };
    // 指紋沒對到（遊戲改版）→ 退回結構特徵：入列函式含 .canClick、查數函式含 .reduce
    const e2 = [], c2 = [];
    for (const fn of exports) {
      if (typeof fn !== 'function' || fn.length !== 1) continue;
      const src = Function.prototype.toString.call(fn);
      if (src.includes('.canClick')) e2.push(fn);
      else if (src.includes('.reduce')) c2.push(fn);
    }
    if (e2.length === 1 && c2.length === 1 && e2[0] !== c2[0])
      return { mt: states[0], V: e2[0], J: c2[0], by: 'shape' };
    throw Error('佇列函式不相容');
  }

  function nqCheckResource(entry) {
    try {
      const url = new URL(entry.name, location.href);
      if (url.origin !== location.origin) return;
      if (/^\/assets\/app-[\w-]+\.js$/.test(url.pathname)) { NQ.urls.add(url.href); return; }
      if (/^\/assets\/flags-[\w-]+\.js$/.test(url.pathname)) { NQ.flagsUrl = url.href; return; }
      if (/\/world-[^/]+\.json$/i.test(url.pathname)) { NQ.worldUrl = url.href; }
    } catch (e) {}
  }
  (function nqObserve() {
    try {
      if (window.PerformanceObserver) {
        const o = new PerformanceObserver(batch => batch.getEntries().forEach(nqCheckResource));
        o.observe({ type: 'resource', buffered: true });
      }
    } catch (e) {}
    try { performance.getEntriesByType('resource').forEach(nqCheckResource); } catch (e) {}
  })();

  // 記住 app bundle 名稱；改版時 log + 通知一次（NQ 指紋可能要更新）
  function nqNoteBundle(name) {
    try {
      const prev = store.get('nqAppBundle', '');
      if (prev && prev !== name) {
        log('NQ app bundle 已變更: ' + prev + ' → ' + name);
        notify('Claim Your Country', '遊戲 app bundle 已變更：' + name, 'warn');
      }
      store.set('nqAppBundle', name);
    } catch (e) {}
  }

  function nqTryLoad() {
    if (NQ.ready || NQ.loading) return;
    if (NQ.urls.size !== 1) return;
    const [url] = NQ.urls;
    nqNoteBundle(url.split('/').pop());
    NQ.loading = true;
    let p;
    try { p = import(url); } catch (e) { NQ.loading = false; NQ.error = '模組載入失敗'; return; }
    p.then(async mod => {
      try {
        const g = await nqIdentify(mod);
        NQ.mod = mod; NQ.mt = g.mt; NQ.V = g.V; NQ.J = g.J; NQ.by = g.by;
        NQ.ready = true; NQ.error = '';
        log('NQ 原生佇列已就緒（' + g.by + ' 辨識）');
        nqEnsureCodes().catch(() => {});   // 取國碼表（AI 目標名 → id、log 用）
      } catch (err) {
        NQ.ready = false;
        NQ.error = (err && err.message) || '無法檢查佇列';
        log('NQ ' + NQ.error + ' → 沿用 DOM 點擊');
        notify('Claim Your Country', 'NQ 辨識失敗（' + NQ.error + '）→ 沿用 DOM 點擊', 'warn');
      }
    }, () => { NQ.error = '模組載入失敗'; log('NQ 模組載入失敗 → 沿用 DOM 點擊'); })
      .finally(() => { NQ.loading = false; });
  }

  async function nqEnsureCodes() {
    if (NQ.codes) return true;
    const len = NQ.mt && NQ.mt.owner ? NQ.mt.owner.length : 0;
    if (!len) return false;
    try {
      if (NQ.flagsUrl) {
        const r = await window.fetch(NQ.flagsUrl, { mode: 'same-origin', cache: 'only-if-cached' });
        if (r && r.ok) {
          const text = await r.text();
          const codes = Array.from(text.matchAll(/(?:\{|,)\s*([A-Z]{2}):\s*\[\s*[`"']/g), m => m[1]);
          if (codes.length === len && codes.length === new Set(codes).size &&
              codes.includes('TW') && codes.includes('CA')) { NQ.codes = codes; return true; }
        }
      }
    } catch (e) {}
    try {
      if (NQ.worldUrl) {
        const r = await window.fetch(NQ.worldUrl, { cache: 'only-if-cached' });
        if (r && r.ok) {
          const j = await r.json();
          const g = j && j.objects && j.objects.c && j.objects.c.geometries;
          if (Array.isArray(g) && g.length === len) {
            const codes = g.map(x => x && x.properties && x.properties.iso);
            if (codes.every(c => typeof c === 'string' && /^[A-Z]{2}$/.test(c)) &&
                new Set(codes).size === codes.length) { NQ.codes = codes; return true; }
          }
        }
      }
    } catch (e) {}
    return false;
  }

  function nqCodeName(code) {
    const sp = { TW: '台灣', CN: '中國', HK: '香港', MO: '澳門', XK: '科索沃' };
    if (sp[code]) return sp[code];
    try { return new Intl.DisplayNames(['zh-TW'], { type: 'region' }).of(code) || ''; } catch (e) { return ''; }
  }
  function nqIdOfName(name) {
    if (!NQ.codes || !name) return -1;
    const n = String(name).replace(/\s+/g, '');
    for (let i = 0; i < NQ.codes.length; i++) {
      const zh = nqCodeName(NQ.codes[i]);
      if (zh && zh.replace(/\s+/g, '') === n) return i;
    }
    return -1;
  }
  function nqTeamId() {
    const m = NQ.mt;
    if (!m) return -1;
    if (Number.isInteger(m.myIdx)) return m.myIdx;
    if (NQ.codes && NQ.nation) return NQ.codes.indexOf(NQ.nation);
    return -1;
  }

  function nqReadRests(rows) {
    if (Array.isArray(rows) && rows.every(r => Array.isArray(r) && Number.isInteger(r[0]) && Number.isFinite(r[1])))
      NQ.rests = new Map(rows);
  }
  function nqServerTime(now) {
    if (!Number.isFinite(NQ.serverStart)) return NaN;
    return NQ.serverStart + (now - NQ.localStart) * NQ.timeScale;
  }
  function nqRestLeft(teamId, now) {
    let left = Math.max(0, (NQ.restUntil || 0) - now);
    const end = NQ.rests.get(teamId);
    if (end > 0 && Number.isFinite(NQ.serverStart)) left = Math.max(left, (end - nqServerTime(now)) / NQ.timeScale);
    return Math.max(0, left);
  }
  // 外星人事件是否進行中：aliens.on 且未過 end（避免沒收到 alienEnd／aliens on:false 時卡在事件中）
  function nqAlienOn(now) {
    const al = NQ.aliens;
    if (!al || !al.on) return false;
    if (Number.isFinite(al.end)) {
      const t = Number.isFinite(now) ? nqServerTime(now) : nqServerTime(Date.now());
      if (Number.isFinite(t) && al.end < t) return false;
    }
    return true;
  }
  function nqFmtLeft(ms) {
    if (!Number.isFinite(ms)) return '--:--';
    const s = Math.ceil(ms / 1000);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  function nqCanDefend(id, teamId, now) {
    if (!NQ.mt || !NQ.mt.connected) return false;
    if (NQ.owners[id] !== teamId) return false;
    if (nqAlienOn()) return false;
    if (id === teamId) return true;
    if (nqRestLeft(teamId, now) <= 0) return true;
    // 休整例外：取得時間距今 < restDefendMin（用鎖定截止時間回推）
    const end = NQ.locks[id];
    if (!(Number.isFinite(end) && end > 0 && NQ.lockMin > 0 && NQ.restDefendMin > 0)) return false;
    return end - NQ.lockMin * 60000 > nqServerTime(now) - NQ.restDefendMin * 60000;
  }
  function nqFrontOk(id, teamId) {
    if (id === teamId) return true;
    if (!NQ.fronts) return false;   // 非本土需要 myfr 才能判斷戰線
    const used = new Set(NQ.fronts.d || []);
    for (const p of NQ.pending) if (p.id !== teamId) used.add(p.id);
    if (NQ.fronts.dm > 0 && used.size >= NQ.fronts.dm && !used.has(id)) return false;
    return true;
  }

  function nqSnapshot(d, initial) {
    if (!Array.isArray(d.o) || !Array.isArray(d.h) || d.o.length !== d.h.length) return;
    NQ.lastSnap = Date.now();
    if (Array.isArray(d.k) && d.k.length === d.o.length) NQ.locks = d.k.slice();
    else if (initial || NQ.locks.length !== d.o.length) NQ.locks = Array(d.o.length).fill(0);
    else d.o.forEach((owner, id) => { if (NQ.owners[id] !== owner) NQ.locks[id] = 0; });
    NQ.owners = d.o.slice(); NQ.holds = d.h.slice();
    NQ.sinceUpdate.clear();
  }

  const NQ_EV = /^42\["(hello|me|snap|t|rests|aliens|alienEnd|myfr|events|drifts|resist|votes|season|bounty|bountyWon|gift|giftWon|newYear)"/;
  function nqOnMessage(s, data) {
    if (typeof data !== 'string' || !NQ_EV.test(data)) return;   // O2：其他封包不 JSON.parse
    let arr;
    try { arr = JSON.parse(data.slice(2)); } catch (e) { return; }
    if (!Array.isArray(arr)) return;
    const ev = arr[0], d = arr[1];
    if (ev === 'hello' && d && typeof d === 'object') {
      NQ.nation = (d.me && d.me.nation) || '';
      NQ.localStart = Date.now();
      NQ.serverStart = Number.isFinite(d.now) ? d.now : (Number.isFinite(d.serverNow) ? d.serverNow : undefined);
      const ts = (d.settings && d.settings.timeScale) ?? d.scale;
      NQ.timeScale = Number.isFinite(ts) && ts > 0 ? ts : 1;
      NQ.paused = !!d.paused;
      NQ.cdUntil = Date.now() + (Number.isFinite(d.me && d.me.cd) ? d.me.cd : 0) / (NQ.timeScale || 1);
      NQ.events = Array.isArray(d.events) ? d.events : [];
      NQ.drifts = new Map(Array.isArray(d.drifts) ? d.drifts : []);
      NQ.resist = new Set(Array.isArray(d.resist) ? d.resist : []);
      NQ.season = d.season || null; NQ.warnedSeason = false; NQ.warnedMissions = false;
      NQ.bounty = d.bounty || null; NQ.gift = d.gift || null; NQ.ruler = d.ruler || null;
      NQ.lockMin = d.rules && Number.isFinite(d.rules.lockMin) ? d.rules.lockMin : 0;
      NQ.restDefendMin = d.rules && Number.isFinite(d.rules.restDefendMin) ? d.rules.restDefendMin : 0;
      NQ.cpsRule = d.rules && Number.isFinite(d.rules.clicksPerSecond) ? d.rules.clicksPerSecond : 0;
      NQ.rests = new Map();
      nqReadRests(d.rests);
      NQ.aliens = d.aliens || null;
      if (d.s) nqSnapshot(d.s, true);
      if (d.me && Number.isSafeInteger(d.me.ack)) { NQ.seq = NQ.ack = d.me.ack; }
      if (d.me && Number.isFinite(d.me.rest)) NQ.restUntil = d.me.rest > 0 ? Date.now() + d.me.rest / NQ.timeScale : 0;
      NQ.pending = []; NQ.shares = new Map(); NQ.started = new Map(); NQ.sinceUpdate.clear();
      NQ.uncertain = false; NQ.codesTries = 0;
      NQ.total = d.me && Number.isFinite(d.me.total) ? d.me.total : undefined;
      nqTryLoad();
      return;
    }
    if (ev === 'snap' && d) { nqSnapshot(d, false); return; }
    if (ev === 't' && d) {
      if (Array.isArray(d.d)) for (const row of d.d) {
        if (!Array.isArray(row)) continue;
        const id = row[0], owner = row[1], hold = row[2];
        if (!Number.isInteger(id) || id < 0 || id >= NQ.holds.length) continue;
        if (!Number.isInteger(owner) || !Number.isFinite(hold)) continue;
        NQ.lastSnap = Date.now();
        NQ.sinceUpdate.delete(id);
        if (NQ.owners[id] !== owner) NQ.locks[id] = 0;
        NQ.owners[id] = owner; NQ.holds[id] = hold;
      }
      if (Array.isArray(d.f)) for (const flip of d.f) {
        const id = flip && flip.i;
        if (Number.isInteger(id) && id >= 0 && id < NQ.locks.length)
          NQ.locks[id] = Number.isFinite(flip.lk) ? flip.lk : 0;
      }
      return;
    }
    if (ev === 'rests') { nqReadRests(d); return; }
    if (ev === 'aliens') { NQ.aliens = d; return; }
    if (ev === 'alienEnd') { NQ.aliens = Object.assign({}, NQ.aliens || {}, { on: false, inv: [] }); return; }
    if (ev === 'myfr') { NQ.fronts = (d && Array.isArray(d.d) && Number.isInteger(d.dm)) ? d : null; return; }
    if (ev === 'events') { NQ.events = Array.isArray(d) ? d : []; return; }
    if (ev === 'drifts') { NQ.drifts = new Map(Array.isArray(d) ? d : []); return; }
    if (ev === 'resist') { NQ.resist = new Set(Array.isArray(d) ? d : []); return; }
    if (ev === 'votes') { NQ.votes = d || null; return; }
    if (ev === 'season') { NQ.season = d || null; return; }
    if (ev === 'bounty') {
      NQ.bounty = d || null;
      if (NQ.bounty && Number.isInteger(NQ.bounty.i) && NQ.bounty.i >= 0)
        log('NQ 懸賞 → ' + (NQ.codes ? NQ.codes[NQ.bounty.i] : '#' + NQ.bounty.i) + ' 剩 ' + nqFmtLeft((NQ.bounty.until || 0) - Date.now()));
      return;
    }
    if (ev === 'bountyWon') { NQ.bounty = null; return; }
    if (ev === 'gift') { NQ.gift = d || null; return; }
    if (ev === 'giftWon') { NQ.gift = null; return; }
    if (ev === 'newYear') { NQ.ruler = d || null; return; }
    if (ev === 'me' && d) {
      if (Number.isSafeInteger(d.ack)) {
        NQ.ack = Math.max(NQ.ack, d.ack);
        nqSettle(d.ack, d.total);
        // 序號不同步（uncertain）但已無 pending → 視為重新同步，恢復原生點擊
        if (NQ.uncertain && NQ.pending.length === 0) { NQ.uncertain = false; log('NQ 序號已重新同步'); }
      }
      if (Number.isFinite(d.rest)) NQ.restUntil = d.rest > 0 ? Date.now() + d.rest / NQ.timeScale : 0;
      if (Number.isFinite(d.total)) NQ.total = d.total;
      if (Number.isFinite(d.cd)) NQ.cdUntil = Date.now() + d.cd / (NQ.timeScale || 1);
    }
  }

  // 觀察遊戲自己送出的 c 批次（含 DOM 點擊），把序號綁到 pending 的原生點擊上
  function nqOnSend(s, data) {
    if (typeof data !== 'string' || data.indexOf('42["c",') !== 0) return;
    try {
      const arr = JSON.parse(data.slice(2));
      const rows = arr[1], seq = arr[2];
      if (!Number.isSafeInteger(seq) || seq <= NQ.seq || !Array.isArray(rows)) { NQ.uncertain = true; return; }
      NQ.seq = seq;
      for (const row of rows) {
        if (!Array.isArray(row) || !Number.isInteger(row[0]) || !Number.isSafeInteger(row[1]) || row[1] <= 0) { NQ.uncertain = true; return; }
        const match = NQ.pending.filter(p => p.seq === null && p.id === row[0]);
        for (const p of match.slice(0, row[1])) p.seq = seq;
      }
    } catch (e) { NQ.uncertain = true; }
  }

  function nqSettle(batchAck, balance) {
    const done = NQ.pending.filter(p => p.seq !== null && p.seq <= batchAck);
    if (!done.length) return;
    NQ.pending = NQ.pending.filter(p => !(p.seq !== null && p.seq <= batchAck));
    if (Number.isFinite(balance) && Number.isFinite(NQ.total) && balance < NQ.total) {
      const paid = Math.min(done.length, NQ.total - balance);
      if (paid > 0) { NQ.paid += paid; S.nativePaid = (S.nativePaid || 0) + paid; }
    }
    if (Number.isFinite(balance)) NQ.total = balance;
  }

  function nqCountSent(id) {
    try {
      const code = NQ.codes ? NQ.codes[id] : '#' + id;
      if (!S.nqCountry || typeof S.nqCountry !== 'object') S.nqCountry = {};
      S.nqCountry[code] = (S.nqCountry[code] || 0) + 1;
      store.setSoon('nqCountry', S.nqCountry);
    } catch (e) {}
  }

  // live 實測：狀態物件有 clickers(Int16Array)、atk(Int16Array, -1=未被攻擊)；<30% 也算被攻擊
  function nqAttacked(id, teamId) {
    const m = NQ.mt;
    if (!m) return false;
    if (id === teamId) return true;                                  // 本土永遠可守
    const ck = m.clickers ? m.clickers[id] : 0;
    if (ck > 0) return true;                                         // 有點擊者
    if (NQ.holds[id] > 0 && NQ.holds[id] < 300) return true;          // 控制度 < 30%
    const atk = m.atk ? m.atk[id] : -1;
    if (atk >= 0) return true;                                       // 被進攻中
    return false;
  }

  // 缺口加權配額（沿用 win30221 的 allocate 想法）：每輪按「門檻 − 控制度」的缺口比例累加份額
  function nqPick(teamId, cut) {
    const now = Date.now();
    const m = NQ.mt;
    if (!m || !m.connected) return -1;
    const pool = [];
    const sNow = nqServerTime(now);
    for (let id = 0; id < NQ.holds.length; id++) {
      if (NQ.owners[id] !== teamId) continue;
      const h = NQ.holds[id];
      if (!(h > 0)) continue;
      // 征服地漂回（drifts）：不管控制度多少，快到期就要補一下（一下防守就重置）
      const driftAt = NQ.drifts.get(id);
      const driftLeft = driftAt ? driftAt - sNow : Infinity;
      const driftUrgent = id !== teamId && Number.isFinite(driftLeft) && driftLeft < 30 * 60000;
      if (h >= cut * 10 && !driftUrgent) continue;
      if (!driftUrgent && !nqAttacked(id, teamId)) continue;         // 只守被攻擊的領土（或快漂回的征服地）
      if (!nqCanDefend(id, teamId, now)) continue;
      if (!nqFrontOk(id, teamId)) continue;
      if ((NQ.sinceUpdate.get(id) || 0) >= 8) continue;
      let gap = Math.max(1, cut * 10 - h);
      if (driftUrgent) gap += 4000 + Math.max(0, 30 * 60000 - driftLeft) / 1000;
      // 攻防上限（atkCapBase 30 / atkCapRatio 2）：攻方人數超過 2×守方時，補防守有效
      {
        const R = m.rules || {};
        const atkN = m.atkN ? m.atkN[id] : 0, defN = m.defN ? m.defN[id] : 0;
        const cap = Math.max(R.atkCapBase || 30, (R.atkCapRatio || 2) * defN);
        if (atkN > cap) gap += 800;
      }
      // 我方進入反抗期（resistFrom 60+ 國）：敵人打我的征服地 1.5× → 守征服地加權
      if (id !== teamId && NQ.resist && NQ.resist.has(teamId)) gap += 500;
      if (id === teamId) {
        if (nqEventOn('double_defense', now)) gap += 1500;
        // 家園優勢（homeBoostMax 2×）：被更大的國家打時，守本土加權
        const atk = m.atk ? m.atk[teamId] : -1;
        if (atk >= 0 && atk !== teamId) {
          let mine = 0, theirs = 0;
          for (let i = 0; i < NQ.owners.length; i++) { if (NQ.owners[i] === teamId) mine++; else if (NQ.owners[i] === atk) theirs++; }
          if (theirs > mine) gap += 1000;
        }
      }
      pool.push({ id, gap });
    }
    if (!pool.length) return -1;
    if (!S.gapAlloc) { pool.sort((a, b) => b.gap - a.gap); return pool[0].id; }
    const sum = pool.reduce((n, p) => n + p.gap, 0) || 1;
    let best = -1, highest = -Infinity;
    const next = new Map();
    for (const p of pool) {
      const score = (NQ.shares.get(p.id) || 0) + p.gap / sum;
      next.set(p.id, score);
      if (score > highest) { best = p.id; highest = score; }
    }
    next.set(best, highest - 1);
    NQ.shares = next;
    return best;
  }

  function nqNextWait() {
    const cps = S.frenzy ? Math.min(8, S.cps + 2) : S.cps;   // Frenzy 時 cps+2（上限 8）
    const base = Math.max(125, 1000 / Math.max(1, cps), NQ.cpsRule > 0 ? 1000 / NQ.cpsRule : 0);
    return base * (S.antiDetect ? Math.max(0.8, Math.min(1.3, 1 + gauss() * 0.12)) : (0.8 + Math.random() * 0.4));
  }

  // 沒收到 hello（例如腳本晚載入）時，從遊戲狀態物件補齊欄位（live 實測有 timeScale／clockOffset／paused／me.nation）
  function nqSyncFromState() {
    const m = NQ.mt;
    if (!m) return;
    if (m.me && m.me.nation && !NQ.nation) NQ.nation = m.me.nation;
    if (!Number.isFinite(NQ.serverStart) && Number.isFinite(m.clockOffset)) {
      NQ.serverStart = Date.now() + m.clockOffset; NQ.localStart = Date.now();
      if (Number.isFinite(m.timeScale) && m.timeScale > 0) NQ.timeScale = m.timeScale;
    }
    if (typeof m.paused === 'boolean') NQ.paused = m.paused;
  }

  // 回傳 'clicked'（已用原生佇列送出）｜'wait'（NQ 接管，先別用 DOM 點）｜false（交回 DOM）
  function nqDefendClick(cut) {
    const m = NQ.mt;
    if (!m || !m.connected) return false;
    nqSyncFromState();
    if (NQ.paused || m.paused === true) { status('NQ 遊戲暫停中'); return 'wait'; }
    if (NQ.uncertain) { status('NQ 序號不同步 → 沿用 DOM'); return false; }
    const now = Date.now();
    if (NQ.pending.length >= 8) { status('NQ 等待佇列確認 ' + NQ.pending.length + '/8'); return 'wait'; }
    if (NQ.pending.length && now - NQ.pending[0].at > 6000) { status('NQ 等待佇列確認（>6s）'); return 'wait'; }
    if (now - NQ.lastSnap > 6000) { status('NQ 等待最新戰況'); return 'wait'; }
    if (nqAlienOn()) return false;
    const team = nqTeamId();
    if (team < 0) return false;
    if (!NQ.nation && m.me && m.me.nation) NQ.nation = m.me.nation;   // 沒收到 hello 時用狀態物件補
    if (m.me && m.me.nation && NQ.nation && m.me.nation !== NQ.nation) return false;
    if (!m.me || m.me.canClick === false) return false;
    const rest = nqRestLeft(team, now);
    if (rest > 0 && NQ.locks.length && !NQ.locks.some((lk, id) => NQ.owners[id] === team && nqCanDefend(id, team, now))) {
      status('NQ 休整中 ' + nqFmtLeft(rest)); return 'wait';
    }
    const id = nqPick(team, cut);
    if (id < 0) {
      // 診斷：防線滿了、但還有快漂回的征服地被擋住
      try {
        if (NQ.fronts && NQ.fronts.dm > 0 && (NQ.fronts.d || []).length >= NQ.fronts.dm) {
          const dNow = nqServerTime(now);
          let urgent = 0;
          for (let i = 0; i < NQ.holds.length; i++) {
            if (NQ.owners[i] !== team || i === team) continue;
            const dAt = NQ.drifts.get(i);
            if (dAt && dAt - dNow < 30 * 60000 && !(NQ.fronts.d || []).includes(i)) urgent++;
          }
          if (urgent > 0) {
            status('NQ 防線已滿 ' + NQ.fronts.d.length + '/' + NQ.fronts.dm + ' · 等待釋放（漂回 ' + urgent + '）');
            // 快漂回（<5 分）且被擋 → 記一次 log/通知
            for (let i = 0; i < NQ.holds.length; i++) {
              if (NQ.owners[i] !== team || i === team) continue;
              const dAt = NQ.drifts.get(i);
              if (!dAt || (NQ.fronts.d || []).includes(i)) continue;
              const left = dAt - dNow;
              if (left > 0 && left < 5 * 60000 && !NQ.warnedDrift.has(i)) {
                NQ.warnedDrift.add(i);
                log('NQ 征服地 ' + (NQ.codes ? NQ.codes[i] : '#' + i) + ' 快漂回（' + nqFmtLeft(left) + '）但防線已滿');
                notify('Claim Your Country', '征服地快漂回但防線已滿', 'warn');
              }
            }
          }
        }
      } catch (e) {}
      return false;
    }
    if (typeof NQ.J === 'function') {
      let queued = 0;
      try { queued = NQ.J(id); } catch (e) { queued = 0; }
      if (Number.isSafeInteger(queued) && queued > NQ.pending.filter(p => p.id === id).length) {
        status('NQ 等待遊戲佇列同步'); return 'wait';
      }
    }
    let ok = false;
    try { ok = NQ.V(id) === true; } catch (e) { ok = false; }
    if (!ok) { NQ.error = 'V(id) 拒絕'; log('NQ 入列被拒 → 沿用 DOM'); return false; }
    NQ.pending.push({ id: id, at: now, seq: null });
    NQ.sinceUpdate.set(id, (NQ.sinceUpdate.get(id) || 0) + 1);
    NQ.started.set(id, 1);
    NQ.warnedDrift.delete(id);
    NQ.sent++;
    S.nativeSent = (S.nativeSent || 0) + 1;
    S.sent++;
    if (S.sent % 10 === 0) saveStats();
    nqCountSent(id);
    return 'clicked';
  }

  // ── NQ 原生進攻（claim）：mirror 遊戲 Qc() 的閘門，直接 V(id) 排隊 ──────────
  // 遊戲內 Pe(): 非己方且非盟友 → 'claim'；閘門 = 鎖定(lock)/冷卻(cdUntil)/別人正在打(Bc)/戰線上限(zc)/外星人/休整
  function nqAllyOf(team, myIdx) {
    const m = NQ.mt;
    if (!m || !m.allyIdx || team === myIdx) return false;
    const a = m.allyIdx[team], b = m.allyIdx[myIdx];
    return a >= 0 && b >= 0 && a === b;
  }
  function nqAlienInvLeft(id, now) {
    const inv = NQ.aliens && NQ.aliens.inv;
    if (!Array.isArray(inv)) return 0;
    const row = inv.find(r => Array.isArray(r) && r[0] === id);
    return row ? Math.max(0, (row[1] || 0) - nqServerTime(now)) : 0;
  }
  function nqEventOn(type, now) {
    if (!Array.isArray(NQ.events)) return false;
    const t = nqServerTime(now);
    return NQ.events.some(e => e && e.type === type && e.start <= t && t < e.end);
  }
  function nqAttackable(id, myIdx, now) {
    const m = NQ.mt;
    if (!m) return false;
    if (id === myIdx) return false;
    const owner = NQ.owners[id];
    if (owner === myIdx || nqAllyOf(owner, myIdx)) return false;    // 只打非己方、非盟友
    if (nqAlienOn()) return false;
    if (nqAlienInvLeft(id, now) > 0) return false;
    const war = nqEventOn('war_hour', now);
    if (!war && NQ.locks[id] > nqServerTime(now)) return false;     // 翻轉鎖定中
    const cd = Number.isFinite(m.cdUntil) ? m.cdUntil : NQ.cdUntil; // 遊戲狀態的冷卻（較新）優先
    if (!war && cd > Date.now()) return false;                     // 自己的進攻冷卻
    const atk = m.atk ? m.atk[id] : -1;                             // 別人正在打（Bc）
    const until = m.atkUntil ? m.atkUntil[id] : 0;
    if (atk >= 0 && atk !== myIdx && !nqAllyOf(atk, myIdx) && until > Date.now()) return false;
    const f = NQ.fronts;                                            // 戰線上限（zc）
    if (f && f.am > 0 && (f.a || []).length >= f.am && !(f.a || []).includes(id)) return false;
    // 大國投票（voteFrom 10+ 國）：只有得票最多的國家（≥ voteMin）可以打
    const v = NQ.votes;
    if (v && v.on) {
      if (!Number.isInteger(v.t) || v.t < 0 || v.t !== id) return false;
      if (Number.isFinite(v.go) && v.go > 0 && v.go > nqServerTime(now)) return false;   // 回應期（rallySec）
    }
    return true;
  }
  function nqAttackPick(myIdx, now) {
    const m = NQ.mt;
    const pool = [];
    for (let id = 0; id < NQ.holds.length; id++) {
      if (!nqAttackable(id, myIdx, now)) continue;
      const h = NQ.holds[id];
      let score = 1000 - h;                                        // 控制度越低越接近翻轉（takerFloor 5%）
      const f = NQ.fronts;
      if (f && (f.a || []).includes(id)) score += 400;             // 已在進攻戰線 → 完成它
      if (NQ.votes && NQ.votes.on && NQ.votes.t === id) score += 700; // 國家投票目標（多人一起點 → takers）
      const ck = m.clickers ? m.clickers[id] : 0;
      if (ck > 0) score += 150;                                    // 已有人點 → takers
      // 攻方上限：攻方人數已達 max(30, 2×守方) 時，多打無效（攻方只會平分強度）
      {
        const R = m.rules || {};
        const atkN = m.atkN ? m.atkN[id] : 0, defN = m.defN ? m.defN[id] : 0;
        const cap = Math.max(R.atkCapBase || 30, (R.atkCapRatio || 2) * defN);
        if (atkN >= cap) score -= 300;
      }
      const own = NQ.owners[id];
      if (own !== id && NQ.resist && NQ.resist.has(own)) score += 250; // 反抗期：打大國征服地 1.5×
      if (m.superIdx >= 0 && own === m.superIdx) score += 200;       // 超級大國：各國可同時打其征服地 +20% 攻力（coalitionBonus）
      if (NQ.bounty && NQ.bounty.i === id && NQ.bounty.until > Date.now()) score += 600;   // 懸賞目標（拿下有 bonus clicks）
      if (NQ.aiTarget === id && Date.now() - (NQ.aiTargetAt || 0) < 300000) score += 1000; // AI 顧問建議的目標（5 分鐘內有效）
      const restEnd = NQ.rests.get(own) || 0;
      if (restEnd > nqServerTime(now)) score += 200;               // 對方休整中（不能防守）
      pool.push({ id, score });
    }
    if (!pool.length) return -1;
    pool.sort((a, b) => b.score - a.score);
    return pool[0].id;
  }
  function nqAttackClick() {
    const m = NQ.mt;
    if (!m || !m.connected) return false;
    nqSyncFromState();
    if (NQ.paused || m.paused === true) { status('NQ 遊戲暫停中'); return 'wait'; }
    if (NQ.uncertain) return false;
    if (nqAlienOn()) return false;
    const now = Date.now();
    if (NQ.pending.length >= 8) { status('NQ 等待佇列確認 ' + NQ.pending.length + '/8'); return 'wait'; }
    if (NQ.pending.length && now - NQ.pending[0].at > 6000) { status('NQ 等待佇列確認（>6s）'); return 'wait'; }
    if (now - NQ.lastSnap > 6000) { status('NQ 等待最新戰況'); return 'wait'; }
    const myIdx = nqTeamId();
    if (myIdx < 0) return false;
    if (!m.me || m.me.canClick === false) return false;
    if ((NQ.restUntil || 0) > now) { status('NQ 休整中 ' + nqFmtLeft(NQ.restUntil - now)); return 'wait'; }
    const cdNow = Number.isFinite(m.cdUntil) ? m.cdUntil : NQ.cdUntil;
    if (!nqEventOn('war_hour', now) && cdNow > now) { status('NQ 進攻冷卻 ' + nqFmtLeft(cdNow - now)); return 'wait'; }
    if (NQ.votes && NQ.votes.on && !(NQ.votes.t >= 0)) { status('NQ 等待國家投票目標'); return 'wait'; }
    const id = nqAttackPick(myIdx, now);
    if (id < 0) return false;
    if (typeof NQ.J === 'function') {
      let queued = 0;
      try { queued = NQ.J(id); } catch (e) { queued = 0; }
      if (Number.isSafeInteger(queued) && queued > NQ.pending.filter(p => p.id === id).length) { status('NQ 等待遊戲佇列同步'); return 'wait'; }
    }
    let ok = false;
    try { ok = NQ.V(id) === true; } catch (e) { ok = false; }
    if (!ok) { NQ.error = 'V(id) 拒絕'; log('NQ 入列被拒 → 沿用 DOM'); return false; }
    NQ.pending.push({ id: id, at: now, seq: null, kind: 'claim' });
    NQ.sent++;
    S.nativeSent = (S.nativeSent || 0) + 1;
    S.sent++;
    if (S.sent % 10 === 0) saveStats();
    nqCountSent(id);
    // 同遊戲：看目標時每 3 秒 emit crew；crew 未滿 → 60 秒一次 emit help（CALL FOR HELP）
    try {
      if (NQ.crewId !== id || now - (NQ.crewAt || 0) >= 3000) { NQ.crewId = id; NQ.crewAt = now; nqEmit('crew', id); }
      const cr = m.me && m.me.crew;
      if (Array.isArray(cr) && cr[0] === id && cr[3] !== 1 && now - (NQ.helpAt || 0) >= 60000) {
        NQ.helpAt = now;
        if (nqEmit('help', id)) log('NQ 呼叫支援 → #' + id + '（crew ' + cr[1] + '/' + cr[2] + '）');
      }
    } catch (e) {}
    return 'clicked';
  }

  // ── NQ 原生投票：大國（voteFrom 10+ 國）沒有投票目標就不能 claim ──────────
  function nqVotePick(myIdx, now, exclude) {
    const m = NQ.mt;
    const v = NQ.votes;
    if (!m || !v) return -1;
    const noMap = new Map(Array.isArray(v.no) ? v.no : []);
    const topRow = Array.isArray(v.top) && v.top[0] ? v.top[0] : null;
    const top = topRow ? topRow[0] : -1;
    const need = Number.isFinite(v.need) ? v.need : 3;
    const nearTop = topRow && topRow[1] >= need - 1;   // 領先者差 1 票就達標 → 優先把票補給它
    const sNow = nqServerTime(now);
    let best = -1, bestScore = -Infinity;
    for (let id = 0; id < NQ.holds.length; id++) {
      if (id === myIdx || id === exclude) continue;
      const owner = NQ.owners[id];
      if (owner === myIdx || nqAllyOf(owner, myIdx)) continue;
      if (nqAlienOn()) continue;
      if (NQ.locks[id] > sNow) continue;                 // 鎖定中先別投
      const ck = m.clickers ? m.clickers[id] : 0;
      let score = 1000 - NQ.holds[id] + ck * 80;
      if (id === top) score += 300 + (nearTop ? 500 : 0);   // 收斂到目前領先者（差 1 票就達標 → 更優先）
      if (noMap.get(owner)) score -= 400;                // 有人投反對票（votes.no 以國家為單位）
      if (owner !== id && NQ.resist && NQ.resist.has(owner)) score += 150;  // 反抗期打大國征服地 1.5×
      if (NQ.aiTarget === id && Date.now() - (NQ.aiTargetAt || 0) < 300000) score += 600;  // AI 顧問建議的目標
      if (NQ.bounty && NQ.bounty.i === id && NQ.bounty.until > Date.now()) score += 600;   // 懸賞目標（投票鎖定它才 claim 得了）
      if (score > bestScore) { bestScore = score; best = id; }
    }
    return best;
  }
  // 送一個 socket.io 事件（同遊戲 V.emit）：42["event", id]
  function nqEmit(event, id) {
    try {
      if (!NQ.sock || NQ.sock.readyState !== 1) return false;
      NQ.sock.send('42["' + event + '",' + id + ']');
      return true;
    } catch (e) { return false; }
  }
  function nqVoteEmit(id) {
    return nqEmit('vote', id);                         // 同遊戲 Hc() → V.emit('vote', id)
  }
  function nqVoteTick() {
    if (!S.nativeQueue || !NQ.ready) return false;   // 大國沒有投票目標就完全不能 claim → 自動投一票
    const v = NQ.votes;
    if (!v || !v.on) return false;                      // 沒開投票
    const now = Date.now();
    if (now - (NQ.voteAt || 0) < 30000) return false;   // 30 秒一次
    const myIdx = nqTeamId();
    if (myIdx < 0) return false;
    let id = -1;
    if (v.t >= 0) {
      const tLocked = NQ.locks[v.t] > nqServerTime(now);   // 目標被鎖定（剛翻轉）→ 投不了，推動換目標
      if (tLocked) {
        const alt = nqVotePick(myIdx, now, v.t);
        if (alt < 0 || v.my === alt) return false;
        id = alt;
        log('NQ 目標 #' + v.t + ' 被鎖定 → 改投替代 #' + alt);
      } else {
        if (v.my === v.t) return false;                   // 已有目標且票已對齊 → 不用投
        id = v.t;                                         // 票對齊目前目標（點目標可續期 voteTtlMin 15 分）
      }
    } else {
      id = nqVotePick(myIdx, now);                        // 沒目標 → 挑最佳目標發起
    }
    if (id < 0 || v.my === id) return false;
    NQ.voteAt = now;
    const ok = nqVoteEmit(id);
    if (ok) {
      NQ.votes = Object.assign({}, v, { my: id });
      log('NQ 投票 → ' + (NQ.codes ? NQ.codes[id] : '#' + id));
    }
    return ok;
  }

  // 規則變更偵測：存一份關鍵 rules，變了 log + 通知（季更/活動調整會改規則）
  const NQ_RULE_KEYS = ['clicksPerSecond', 'hourlyClicks', 'dailyClicks', 'lockMin', 'restDefendMin', 'voteFrom', 'voteMin', 'takerFloor', 'minTakers', 'takerClicks', 'atkCapBase', 'atkCapRatio', 'coalitionBonus', 'resistAtk', 'resistFrom', 'homeBoostMax', 'homeLockMin', 'empireStep', 'claimCooldownMin', 'claimCooldownPer100', 'claimCooldownMax', 'returnIdleMin', 'returnMin', 'weekendWarAttack', 'doubleDefense', 'rallySec', 'atkTurnSec', 'superRatio', 'superMin'];
  function nqCheckRules() {
    const m = NQ.mt;
    if (!m || !m.rules) return;
    try {
      const R = m.rules, cur = {};
      for (const k of NQ_RULE_KEYS) cur[k] = R[k];
      const prev = store.get('nqRules', null);
      if (prev && typeof prev === 'object') {
        const diff = [];
        for (const k of NQ_RULE_KEYS) if (JSON.stringify(prev[k]) !== JSON.stringify(cur[k])) diff.push(k + ': ' + JSON.stringify(prev[k]) + ' → ' + JSON.stringify(cur[k]));
        if (diff.length) {
          log('NQ 規則已變更（' + diff.length + ' 項）: ' + diff.slice(0, 6).join('; '));
          notify('Claim Your Country', '遊戲規則已變更 ' + diff.length + ' 項', 'warn');
        }
      }
      if (!prev || JSON.stringify(prev) !== JSON.stringify(cur)) store.set('nqRules', cur);
    } catch (e) {}
  }

  // 賽季結束提醒（<1 小時）與今日任務全完成提醒（每連線一次）
  function nqTickHousekeeping() {
    if (!NQ.ready) return;
    const m = NQ.mt;
    nqCheckRules();
    if (!NQ.codes && !NQ.codesBusy && Date.now() - (NQ.codesAt || 0) > 5000 && (NQ.codesTries || 0) < 20) {
      NQ.codesBusy = true; NQ.codesAt = Date.now(); NQ.codesTries = (NQ.codesTries || 0) + 1;
      nqEnsureCodes().catch(() => {}).finally(() => { NQ.codesBusy = false; });
    }
    try {
      const se = NQ.season;
      if (se && Number.isFinite(se.endsAt) && !NQ.warnedSeason) {
        const left = se.endsAt - nqServerTime(Date.now());
        if (left > 0 && left < 3600000) {
          NQ.warnedSeason = true;
          log('NQ 賽季 ' + (se.n || '?') + ' 剩 ' + nqFmtLeft(left) + ' 結束');
          notify('Claim Your Country', '賽季剩 ' + nqFmtLeft(left) + ' 結束', 'warn');
        }
      }
    } catch (e) {}
    try {
      const ms = m && m.me && m.me.missions;
      if (ms && ms.all && !NQ.warnedMissions) {
        NQ.warnedMissions = true;
        log('NQ 今日任務全完成（+' + (ms.allBonus || 0) + '）');
      }
    } catch (e) {}
    // 外星人事件：人類落後（hp > human）→ 提醒一次（外星人贏了各國掉 2–5 個征服地）
    try {
      const al = NQ.aliens;
      if (nqAlienOn() && al && Number.isFinite(al.hp) && Number.isFinite(al.human)) {
        if (al.hp > al.human && !NQ.warnedAlien) {
          NQ.warnedAlien = true;
          log('NQ 外星人領先（人類 ' + al.human + ' vs 外星人 ' + al.hp + '）→ 快打母艦');
          notify('Claim Your Country', '外星人領先，快打母艦避免掉國', 'warn');
        }
      } else if (!nqAlienOn()) NQ.warnedAlien = false;
    } catch (e) {}
    // 活動預告（events）：war_hour 15 分前、aliens 5 分前 → 通知一次
    try {
      const evs = Array.isArray(NQ.events) ? NQ.events : [];
      const sNow = nqServerTime(Date.now());
      for (const e of evs) {
        if (!e || !e.type || !Number.isFinite(e.start)) continue;
        const left = e.start - sNow;
        if (left <= 0 || left > 15 * 60000) continue;
        const key = e.id || (e.type + '@' + e.start);
        if (!NQ.warnedEvents) NQ.warnedEvents = new Set();
        if (NQ.warnedEvents.has(key)) continue;
        if (e.type === 'aliens' && left <= 5 * 60000) {
          NQ.warnedEvents.add(key);
          log('NQ 外星人入侵約 ' + nqFmtLeft(left) + ' 後開始');
          notify('Claim Your Country', '外星人入侵約 ' + nqFmtLeft(left) + ' 後開始', 'warn');
        } else if (e.type === 'war_hour') {
          NQ.warnedEvents.add(key);
          log('NQ ⚡ Frenzy 約 ' + nqFmtLeft(left) + ' 後開始');
          notify('Claim Your Country', '⚡ Frenzy 約 ' + nqFmtLeft(left) + ' 後開始', 'warn');
        }
      }
    } catch (e) {}
    // 懸賞：用 state.bounty 同步 S.bounty（讓 DOM 側的懸賞顯示／優先邏輯也能用）
    try {
      const b = NQ.bounty;
      if (b && Number.isInteger(b.i) && Number.isFinite(b.until) && b.until > Date.now()) {
        if (!S.bounty || S.bounty.until !== b.until) {
          const name = (NQ.codes && NQ.codes[b.i]) ? nqCodeName(NQ.codes[b.i]) : ('#' + b.i);
          S.bounty = { name, until: b.until, at: Date.now() };
          store.set('bounty', S.bounty);
        }
      }
    } catch (e) {}
    // 外星人入侵中但 alienMode 關閉 → log 一次（免得以為壞了）
    try {
      if (nqAlienOn() && !S.alienMode && !NQ.warnedAlienOff) {
        NQ.warnedAlienOff = true;
        log('NQ 外星人入侵中，但「外星人模式」關閉 → 不會打母艦');
      } else if (!nqAlienOn()) NQ.warnedAlienOff = false;
    } catch (e) {}
  }
  function nqAlienTap() {
    const m = NQ.mt;
    if (!m || !m.connected) { NQ.alienErr = 'no mt'; return false; }
    if (!nqAlienOn()) { NQ.alienErr = 'not on'; return false; }
    if (!m.me || m.me.canClick === false) { NQ.alienErr = 'canClick false'; return false; }
    const now = Date.now();
    const full = NQ.pending.length >= 8 || (NQ.pending.length && now - NQ.pending[0].at > 6000);
    let ok = false;
    try { ok = NQ.V(9999) === true; } catch (e) { ok = false; }
    if (!ok) { NQ.alienErr = 'V(9999) false'; return false; }
    if (!full) NQ.pending.push({ id: 9999, at: now, seq: null, kind: 'alien' });   // pending 滿了也照打（遊戲自己有佇列與 ack）
    NQ.alienErr = '';
    NQ.sent++;
    S.nativeSent = (S.nativeSent || 0) + 1;
    S.sent++;
    if (S.sent % 10 === 0) saveStats();
    return true;
  }

  // 一次 NQ 動作：防守優先；war_hour／weekend_war（進攻 1.5×）或小國（攻力未被帝國懲罰）→ 先攻
  // 回傳 { what: 'defend'|'attack', state: 'clicked'|'wait' } 或 null
  function nqStep() {
    const now = Date.now();
    const m = NQ.mt;
    const cut = (now < (S.patrolHold || 0)) ? 100 : (S.adaptiveDefend ? 60 : 100);
    const war = nqEventOn('war_hour', now) || nqEventOn('weekend_war', now);
    let attackFirst = war;
    if (!attackFirst && m && m.me && Number.isFinite(m.me.power)) {
      // 帝國懲罰 xe(owned)=1/(1+empireStep·(owned−1))：攻力隨持有國數衰減；守方不吃懲罰
      const R = m.rules || {};
      const my = nqTeamId();
      let owned = 0;
      for (let i = 0; i < NQ.owners.length; i++) if (NQ.owners[i] === my) owned++;
      const step = Number.isFinite(R.empireStep) ? R.empireStep : 0.15;
      const xe = 1 / (1 + step * Math.max(0, owned - 1));
      const atkPow = m.me.power * xe;
      const defPow = m.me.power * (nqEventOn('double_defense', now) ? (R.doubleDefense || 2) : 1);
      attackFirst = atkPow >= defPow * 0.75;   // 小國先攻；大國（攻力衰減）先守
    }
    // 帝國休息（me.rk = [再拿幾個新國家就休息, 休息分鐘]）：下一 claim 就會休息 → 先把該守的守好
    if (m && m.me && Array.isArray(m.me.rk) && m.me.rk[0] === 1) attackFirst = false;
    const tryAtk = () => {
      if (S.defendOnly) return null;
      let r = false; try { r = nqAttackClick(); } catch (e) { r = false; }
      return r || null;
    };
    const tryDef = () => {
      if (S.attackMode) return null;
      let r = false; try { r = nqDefendClick(cut); } catch (e) { r = false; }
      return r || null;
    };
    const order = attackFirst ? [[tryAtk, 'attack'], [tryDef, 'defend']] : [[tryDef, 'defend'], [tryAtk, 'attack']];
    let wait = null;
    for (const [fn, what] of order) {
      const r = fn();
      if (r === 'clicked') return { what, state: 'clicked' };
      if (r === 'wait' && !wait) wait = { what, state: 'wait' };
    }
    return wait;
  }

  // 診斷／測試用
  try {
    window.__ccNq = () => ({
      ready: NQ.ready, error: NQ.error, by: NQ.by, urls: [...NQ.urls],
      nation: NQ.nation, team: nqTeamId(), sent: NQ.sent, paid: NQ.paid,
      pending: NQ.pending.length, seq: NQ.seq, ack: NQ.ack, uncertain: NQ.uncertain,
      rests: NQ.rests.size, fronts: !!NQ.fronts, aliens: nqAlienOn(),
      restLeft: nqRestLeft(nqTeamId(), Date.now()),
      rk: NQ.mt && NQ.mt.me ? NQ.mt.me.rk : null,
    });
    window.__ccNqTest = { NQ, S, nqIdentify, nqPick, nqCanDefend, nqRestLeft, nqFrontOk, nqOnMessage, nqOnSend, nqSettle, nqDefendClick, nqStateShape, nqSnapshot, nqReadRests, nqTeamId, nqAttackable, nqAttackPick, nqAttackClick, nqEventOn, nqAllyOf, nqVotePick, nqVoteEmit, nqVoteTick, nqStep, nqAlienTap, nqTickHousekeeping, nqEmit, nqNoteBundle, nqCheckRules, nqAlienOn, nqIdOfName };
  } catch (e) {}
