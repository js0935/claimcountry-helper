#!/usr/bin/env node
// NQ 原生佇列整合測試（jsdom，不連網）
// 驗證：模組辨識（結構 fallback）、hello 狀態、缺口加權挑目標、入列→ack 對帳、
//       休整／鎖定例外、myfr 戰線限制。
// node tests/nq-test.js
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'tests', 'mock.html'), 'utf8');
const src = fs.readFileSync(path.join(root, 'cc-helper.user.js'), 'utf8');

const R = [];
const ok = (name, cond) => R.push((cond ? 'PASS ' : 'FAIL ') + name);

(async () => {
  const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://claimcountry.world/', pretendToBeVisual: true });
  const w = dom.window;
  w.PointerEvent = w.MouseEvent;
  Object.defineProperty(w.HTMLElement.prototype, 'offsetParent', { get() { return this.parentNode || w.document.body; } });
  w.HTMLElement.prototype.getBoundingClientRect = function () {
    return { x: 100, y: 100, width: 80, height: 30, top: 100, left: 100, right: 180, bottom: 130, toJSON() {} };
  };
  w.eval(src);
  const T = w.__ccNqTest;
  ok('__ccNqTest 存在', !!T && !!T.NQ);
  if (!T) { console.log(R.join('\n')); process.exit(1); }
  const NQ = T.NQ;

  // 1) 模組辨識（結構 fallback：hash 對不上時用 .canClick / .reduce）
  const mt = { connected: true, myIdx: 0, owner: new w.Int16Array([0, 0, 1]), hold: new w.Int16Array([900, 500, 1000]), me: { canClick: true, nation: 'TW' } };
  const fakeMod = {
    a: mt,
    b: function enqueue(id) { return mt.me.canClick === true && id >= 0; },
    c: function count(id) { return [].reduce((n, x) => n + x, 0) + 0 * id; },
  };
  const g = await T.nqIdentify(fakeMod);
  ok('辨識遊戲狀態物件', g.mt === mt);
  ok('辨識入列函式 V（結構 fallback，by=' + g.by + '）', g.V === fakeMod.b && g.by === 'shape');
  ok('辨識查數函式 J', g.J === fakeMod.c);
  NQ.mt = mt; NQ.V = g.V; NQ.J = g.J; NQ.by = g.by;

  // 2) hello 事件 → 狀態、時間倍率、休整、ack
  const hello = {
    me: { nation: 'TW', total: 120, ack: 0, rest: 0 },
    now: 1000, settings: { timeScale: 1 },
    rules: { clicksPerSecond: 8, lockMin: 5, restDefendMin: 10 },
    s: { o: [0, 0, 1], h: [900, 500, 1000], k: [0, 0, 0] },
    rests: [], aliens: { on: false },
  };
  T.nqOnMessage(null, '42["hello",' + JSON.stringify(hello) + ']');
  ok('hello → nation=TW', NQ.nation === 'TW');
  ok('hello → owners/holds 載入', NQ.owners.length === 3 && NQ.holds[1] === 500);
  ok('hello → rules 載入', NQ.lockMin === 5 && NQ.restDefendMin === 10 && NQ.cpsRule === 8);
  ok('hello → team = myIdx', T.nqTeamId() === 0);
  ok('hello → total 載入', NQ.total === 120);
  NQ.lastSnap = Date.now();

  // 3) 缺口加權挑目標：id1 缺口 500 > id0 缺口 100；非本土需 myfr 且被攻擊
  mt.clickers = new w.Int16Array([0, 1, 0]);
  mt.atk = new w.Int16Array([-1, -1, -1]);
  NQ.fronts = null;
  ok('無 myfr → 非本土不可選（只選 id0）', T.nqPick(0, 100) === 0);
  NQ.fronts = { d: [], dm: 1 };
  ok('有 myfr → 選缺口最大 id1', T.nqPick(0, 100) === 1);
  mt.clickers = new w.Int16Array([0, 0, 0]);
  ok('非被攻擊領土不選（只守本土 id0）', T.nqPick(0, 100) === 0);
  mt.atk = new w.Int16Array([-1, 0, -1]);
  ok('atk>=0 視為被攻擊 → 可選 id1', T.nqPick(0, 100) === 1);
  mt.atk = new w.Int16Array([-1, -1, -1]);
  mt.clickers = new w.Int16Array([0, 1, 0]);
  NQ.fronts = { d: [1], dm: 1 };
  ok('戰線已滿且 id 已在戰線 → 可選', T.nqFrontOk(1, 0) === true);
  ok('戰線已滿且新 id → 不可選', T.nqFrontOk(2, 0) === false);

  // 4) 入列 → 送出批次 → me.ack 結算
  const r1 = T.nqDefendClick(100);
  ok('nqDefendClick → clicked', r1 === 'clicked');
  ok('pending 1 筆且 id=1', NQ.pending.length === 1 && NQ.pending[0].id === 1);
  ok('sent 計數 +1', NQ.sent === 1 && NQ.sinceUpdate.get(1) === 1);
  T.nqOnSend(null, '42["c",[[1,1]],1]');
  ok('送出批次 → pending 綁 seq=1', NQ.pending[0].seq === 1 && NQ.seq === 1);
  T.nqSettle(1, 119);
  ok('ack 結算 → pending 清空、paid +1', NQ.pending.length === 0 && NQ.paid === 1);

  // 5) pending 上限 8
  NQ.pending = Array.from({ length: 8 }, (_, i) => ({ id: 1, at: Date.now(), seq: null }));
  ok('pending 8 筆 → wait', T.nqDefendClick(100) === 'wait');
  NQ.pending = [];

  // 6) 休整：本土可守，非本土要看鎖定例外
  NQ.rests = new Map([[0, 1000 + 60000]]);   // 伺服器時間 1000 + 60s
  NQ.serverStart = 1000; NQ.localStart = Date.now(); NQ.timeScale = 1;
  ok('休整剩餘 > 0', T.nqRestLeft(0, Date.now()) > 0);
  ok('休整期間本土可守', T.nqCanDefend(0, 0, Date.now()) === true);
  NQ.locks = [0, 0, 0];
  ok('休整期間非本土（無鎖定資料）不可守', T.nqCanDefend(1, 0, Date.now()) === false);
  NQ.locks[1] = 1000 + 5 * 60000;            // 取得時間 = 鎖定 - lockMin = 現在
  ok('休整期間近期取得（鎖定回推）可守', T.nqCanDefend(1, 0, Date.now()) === true);

  // 7) 外星人入侵 → 不防守
  NQ.aliens = { on: true };
  ok('外星人入侵 → nqCanDefend false', T.nqCanDefend(0, 0, Date.now()) === false);
  NQ.aliens = { on: false };

  // 9) 沒收到 hello 時從狀態物件補齊（live 實測欄位：timeScale/clockOffset/paused/me.nation）
  NQ.nation = ''; NQ.serverStart = undefined; NQ.timeScale = 1; NQ.paused = false;
  mt.me = { canClick: true, nation: 'TW' };
  mt.timeScale = 2; mt.clockOffset = 5000; mt.paused = false;
  T.nqDefendClick(100);
  ok('無 hello → 從狀態補 nation/timeScale/serverStart', NQ.nation === 'TW' && NQ.timeScale === 2 && Number.isFinite(NQ.serverStart));
  mt.paused = true;
  ok('狀態 paused=true → wait', T.nqDefendClick(100) === 'wait' && NQ.paused === true);
  mt.paused = false;
  NQ.pending = [];

  // 10) 原生進攻（claim）閘門：鎖定／war_hour／冷卻／戰線／別人正在打／投票目標
  NQ.owners = [0, 1, 1]; NQ.holds = [1000, 400, 900];
  NQ.locks = [0, 0, 0]; NQ.cdUntil = 0; NQ.restUntil = 0; NQ.aliens = { on: false, inv: [] };
  mt.allyIdx = new w.Int16Array([-1, -1, -1]);
  mt.atk = new w.Int16Array([-1, -1, -1]); mt.atkUntil = new w.Float64Array([0, 0, 0]); mt.clickers = new w.Int16Array([0, 0, 0]);
  NQ.fronts = { a: [], d: [], am: 3, dm: 3 }; NQ.votes = null; NQ.events = []; NQ.resist = new Set(); NQ.rests = new Map();
  NQ.lastSnap = Date.now(); NQ.pending = [];
  ok('可打敵國 id1（控制度最低）', T.nqAttackPick(0, Date.now()) === 1);
  NQ.locks[1] = Date.now() + 60000;
  ok('鎖定中的敵國不可打（改打 id2）', T.nqAttackPick(0, Date.now()) === 2);
  NQ.events = [{ type: 'war_hour', start: 0, end: Date.now() + 60000 }];
  ok('war_hour 無視鎖定 → 回到 id1', T.nqAttackPick(0, Date.now()) === 1);
  NQ.events = []; NQ.locks[1] = 0;
  NQ.cdUntil = Date.now() + 60000;
  ok('冷卻中 → nqAttackClick wait', T.nqAttackClick() === 'wait');
  NQ.cdUntil = 0;
  NQ.fronts = { a: [2], d: [], am: 1, dm: 3 };
  ok('戰線已滿且不在名單 → id1 不可打', T.nqAttackable(1, 0, Date.now()) === false);
  ok('戰線已滿但 id2 在名單 → 可打', T.nqAttackable(2, 0, Date.now()) === true);
  NQ.fronts = { a: [], d: [], am: 3, dm: 3 };
  mt.atk[1] = 5; mt.atkUntil[1] = Date.now() + 5000;
  ok('別人正在打 → id1 不可打', T.nqAttackable(1, 0, Date.now()) === false);
  mt.atk[1] = -1; mt.atkUntil[1] = 0;
  NQ.votes = { on: true, t: 2 };
  ok('投票目標優先（id2）', T.nqAttackPick(0, Date.now()) === 2);
  NQ.votes = null;
  ok('nqAttackClick → clicked（id1）', T.nqAttackClick() === 'clicked' && NQ.pending.length === 1 && NQ.pending[0].id === 1);
  NQ.pending = [];
  NQ.owners = [0, 0, 1]; NQ.holds = [900, 500, 1000];

  // 11) double_defense 時段：守本土加權
  NQ.shares = new Map(); NQ.events = []; NQ.fronts = { a: [], d: [], am: 3, dm: 3 };
  mt.clickers = new w.Int16Array([0, 1, 0]); mt.atk = new w.Int16Array([-1, -1, -1]);
  ok('一般情況守缺口最大 id1', T.nqPick(0, 100) === 1);
  NQ.shares = new Map();
  NQ.events = [{ type: 'double_defense', start: 0, end: Date.now() + 60000 }];
  ok('double_defense → 本土加權優先 id0', T.nqPick(0, 100) === 0);
  NQ.events = [];

  // 12) 大國投票閘門：votes.on 時只有投票目標可打
  NQ.owners = [0, 1, 1]; NQ.holds = [1000, 400, 900];
  NQ.locks = [0, 0, 0]; NQ.cdUntil = 0; NQ.restUntil = 0; NQ.aliens = { on: false, inv: [] };
  NQ.events = []; NQ.fronts = { a: [], d: [], am: 3, dm: 3 };
  mt.atk = new w.Int16Array([-1, -1, -1]); mt.atkUntil = new w.Float64Array([0, 0, 0]); mt.clickers = new w.Int16Array([0, 0, 0]);
  NQ.lastSnap = Date.now(); NQ.pending = [];
  NQ.votes = { on: true, t: -1, need: 3, top: [], go: 0, no: [], my: -1, myNo: -1 };
  ok('votes.on 無目標 → 都不能打', T.nqAttackPick(0, Date.now()) === -1);
  ok('votes.on 無目標 → nqAttackClick wait', T.nqAttackClick() === 'wait');
  NQ.votes = { on: true, t: 2, need: 3, top: [[2, 3]], go: 0, no: [], my: -1, myNo: -1 };
  ok('votes.on 目標 id2 → 只打 id2', T.nqAttackPick(0, Date.now()) === 2 && T.nqAttackable(1, 0, Date.now()) === false);
  NQ.votes = { on: true, t: 2, need: 3, top: [[2, 3]], go: Date.now() + 60000, no: [], my: -1, myNo: -1 };
  ok('回應期 go 未到 → 不可打', T.nqAttackable(2, 0, Date.now()) === false);
  NQ.votes = { on: true, t: -1, need: 3, top: [[2, 1]], go: 0, no: [], my: -1, myNo: -1 };
  ok('nqVotePick 選最低控制度 id1', T.nqVotePick(0, Date.now()) === 1);
  const sent = [];
  NQ.sock = { readyState: 1, send: s => sent.push(s) };
  T.S.autoVote = true; NQ.ready = true; NQ.voteAt = 0;
  ok('nqVoteTick 送出 42["vote",1]', T.nqVoteTick() === true && sent[0] === '42["vote",1]');
  const sent2 = [];
  NQ.sock = { readyState: 1, send: s => sent2.push(s) };
  NQ.votes = { on: true, t: 2, need: 3, top: [[2, 3]], go: 0, no: [], my: -1, myNo: -1 };
  NQ.voteAt = 0;
  ok('已有目標但票未對齊 → 投給目標 id2', T.nqVoteTick() === true && sent2[0] === '42["vote",2]' && NQ.votes.my === 2);
  NQ.sock = null; NQ.votes = null; T.S.autoVote = false;

  // 13) 征服地漂回：控制度 100% 也優先補
  NQ.owners = [0, 0, 1]; NQ.holds = [1000, 1000, 1000];
  mt.clickers = new w.Int16Array([0, 0, 0]); mt.atk = new w.Int16Array([-1, -1, -1]);
  NQ.fronts = { a: [], d: [], am: 3, dm: 3 }; NQ.shares = new Map();
  NQ.drifts = new Map([[1, Date.now() + 5 * 60000]]);
  ok('drifts 快到期 → 100% 征服地也會被選來補', T.nqPick(0, 100) === 1);
  NQ.drifts = new Map(); NQ.shares = new Map();
  ok('沒有 drifts → 100% 不選', T.nqPick(0, 100) === -1);

  // 14) 投票反對票以「國家」為單位；家園優勢（被大國打時本土加權）
  NQ.owners = [0, 1, 2]; NQ.holds = [1000, 500, 900];
  NQ.votes = { on: true, t: -1, need: 3, top: [[2, 1]], go: 0, no: [[1, 9]], my: -1, myNo: -1 };
  ok('votes.no 以 owner 計 → 避開 owner1（改投 id2）', T.nqVotePick(0, Date.now()) === 2);
  NQ.votes = null;
  NQ.owners = [0, 0, 1]; NQ.holds = [900, 500, 1000];
  mt.clickers = new w.Int16Array([0, 1, 0]); mt.atk = new w.Int16Array([-1, -1, -1]);
  NQ.fronts = { a: [], d: [], am: 3, dm: 3 }; NQ.shares = new Map();
  ok('一般情況守缺口最大 id1', T.nqPick(0, 100) === 1);
  NQ.shares = new Map(); mt.atk[0] = 1;   // 本土被 id1 勢力打（對方 3 國 > 我方 2 國）
  NQ.owners = [0, 1, 1, 0, 1]; NQ.holds = [900, 1000, 1000, 500, 1000];
  mt.clickers = new w.Int16Array([0, 0, 0, 1, 0]); mt.atk = new w.Int16Array([1, -1, -1, -1, -1]);
  ok('家園優勢（被大國打）→ 本土加權 id0', T.nqPick(0, 100) === 0);
  mt.atk = new w.Int16Array([-1, -1, -1, -1, -1]); NQ.shares = new Map();
  ok('無家園優勢 → 改守缺口最大 id3', T.nqPick(0, 100) === 3);
  NQ.owners = [0, 0, 1]; NQ.holds = [900, 500, 1000];
  mt.clickers = new w.Int16Array([0, 1, 0]); mt.atk = new w.Int16Array([-1, -1, -1]); NQ.shares = new Map();

  // 15) nqStep：大國先守；小國先攻；war_hour 先攻；defendOnly 只守
  mt.me.power = 1;
  mt.rules = { empireStep: 0.15, doubleDefense: 2, atkCapBase: 30, atkCapRatio: 2 };
  NQ.owners = [0, 0, 0, 0, 0, 1]; NQ.holds = [900, 500, 1000, 1000, 1000, 500];
  NQ.locks = [0, 0, 0, 0, 0, 0]; NQ.cdUntil = 0; NQ.restUntil = 0; NQ.aliens = { on: false, inv: [] };
  NQ.events = []; NQ.votes = null; NQ.drifts = new Map(); NQ.shares = new Map();
  NQ.fronts = { a: [], d: [], am: 3, dm: 3 }; NQ.pending = []; NQ.lastSnap = Date.now();
  mt.clickers = new w.Int16Array([0, 1, 0, 0, 0, 0]); mt.atk = new w.Int16Array([-1, -1, -1, -1, -1, -1]); mt.atkUntil = new w.Float64Array([0, 0, 0, 0, 0, 0]);
  mt.atkN = null; mt.defN = null; mt.superIdx = -1;
  T.S.defendOnly = false; T.S.attackMode = false;
  const st1 = T.nqStep();
  ok('大國（owned 5）→ 先守（defend/clicked）', !!st1 && st1.what === 'defend' && st1.state === 'clicked');
  NQ.pending = [];
  NQ.events = [{ type: 'war_hour', start: 0, end: Date.now() + 60000 }];
  const st2 = T.nqStep();
  ok('war_hour → 先攻（attack/clicked）', !!st2 && st2.what === 'attack' && st2.state === 'clicked');
  NQ.pending = []; NQ.events = [];
  T.S.defendOnly = true;
  const st3 = T.nqStep();
  ok('defendOnly → 只守', !!st3 && st3.what === 'defend' && st3.state === 'clicked');
  T.S.defendOnly = false; NQ.pending = [];
  NQ.owners = [0, 0, 1]; NQ.holds = [900, 500, 500]; NQ.shares = new Map();
  mt.clickers = new w.Int16Array([0, 1, 0]); mt.atk = new w.Int16Array([-1, -1, -1]); mt.atkUntil = new w.Float64Array([0, 0, 0]);
  const st4 = T.nqStep();
  ok('小國（owned 2）→ 先攻（attack/clicked）', !!st4 && st4.what === 'attack' && st4.state === 'clicked');
  NQ.pending = [];

  // 16) 攻方上限（atkCapBase 30 / atkCapRatio 2）：攻方已達上限→轉目標；守方被壓→加權
  NQ.owners = [0, 1, 1]; NQ.holds = [1000, 500, 500];
  NQ.locks = [0, 0, 0]; NQ.cdUntil = 0; NQ.restUntil = 0; NQ.aliens = { on: false, inv: [] };
  NQ.events = []; NQ.votes = null; NQ.drifts = new Map(); NQ.fronts = { a: [], d: [], am: 3, dm: 3 };
  NQ.pending = []; NQ.lastSnap = Date.now();
  mt.clickers = new w.Int16Array([0, 0, 0]); mt.atk = new w.Int16Array([-1, -1, -1]); mt.atkUntil = new w.Float64Array([0, 0, 0]);
  mt.atkN = new w.Int32Array([0, 40, 0]); mt.defN = new w.Int32Array([0, 0, 0]);
  ok('攻方已達上限(40>=30) → 改打 id2', T.nqAttackPick(0, Date.now()) === 2);
  NQ.owners = [0, 0, 1]; NQ.holds = [300, 500, 1000]; NQ.shares = new Map();
  mt.clickers = new w.Int16Array([0, 1, 0]);
  mt.atkN = new w.Int32Array([0, 50, 0]);
  ok('守方被壓(atkN 50 > cap 30) → 守 id1 加權', T.nqPick(0, 100) === 1);
  mt.atkN = new w.Int32Array([0, 10, 0]); NQ.shares = new Map();
  ok('攻方未達上限 → 守缺口較大的本土 id0', T.nqPick(0, 100) === 0);
  mt.atkN = null; mt.defN = null; NQ.shares = new Map();

  // 17) 原生外星人：aliens.on → V(9999)
  NQ.aliens = { on: true, inv: [] }; NQ.pending = [];
  ok('aliens.on → nqAlienTap 送出 id 9999', T.nqAlienTap() === true && NQ.pending.length === 1 && NQ.pending[0].id === 9999);
  NQ.pending = []; NQ.aliens = { on: false, inv: [] };
  ok('aliens.on=false → 不送', T.nqAlienTap() === false);

  // 18) 超級大國 +20% 攻力（superIdx）；我方反抗期守征服地加權
  NQ.owners = [0, 1, 2]; NQ.holds = [1000, 600, 500];
  NQ.locks = [0, 0, 0]; NQ.cdUntil = 0; NQ.restUntil = 0; NQ.aliens = { on: false, inv: [] };
  NQ.events = []; NQ.votes = null; NQ.drifts = new Map(); NQ.fronts = { a: [], d: [], am: 3, dm: 3 };
  NQ.pending = []; NQ.lastSnap = Date.now();
  mt.clickers = new w.Int16Array([0, 0, 0]); mt.atk = new w.Int16Array([-1, -1, -1]); mt.atkUntil = new w.Float64Array([0, 0, 0]);
  mt.atkN = null; mt.defN = null; mt.superIdx = -1;
  ok('無 superIdx → 打控制度較低的 id2', T.nqAttackPick(0, Date.now()) === 2);
  mt.superIdx = 1;
  ok('superIdx=1 → 打超級大國征服地 id1 加分', T.nqAttackPick(0, Date.now()) === 1);
  mt.superIdx = -1;
  NQ.owners = [0, 0, 1]; NQ.holds = [300, 500, 1000]; NQ.shares = new Map();
  mt.clickers = new w.Int16Array([0, 1, 0]); NQ.resist = new Set();
  ok('一般 → 守缺口較大的本土 id0', T.nqPick(0, 100) === 0);
  NQ.resist = new Set([0]); NQ.shares = new Map();
  ok('我方反抗期 → 守征服地 id1 加權', T.nqPick(0, 100) === 1);
  NQ.resist = new Set(); NQ.shares = new Map();

  // 19) 賽季結束提醒 / 任務全完成提醒（housekeeping）
  NQ.ready = true;
  NQ.season = { n: 3, endsAt: Date.now() + 30 * 60000 };
  NQ.warnedSeason = false; NQ.warnedMissions = false;
  mt.me.missions = { list: [], all: true, allBonus: 100 };
  T.nqTickHousekeeping();
  ok('賽季剩 <1h → warnedSeason', NQ.warnedSeason === true);
  ok('任務全完成 → warnedMissions', NQ.warnedMissions === true);
  NQ.season = null; mt.me.missions = null;

  // 20) 懸賞（bounty）事件與攻擊加分
  NQ.owners = [0, 1, 1]; NQ.holds = [1000, 500, 900];
  NQ.locks = [0, 0, 0]; NQ.cdUntil = 0; NQ.restUntil = 0; NQ.aliens = { on: false, inv: [] };
  NQ.events = []; NQ.votes = null; NQ.drifts = new Map(); NQ.fronts = { a: [], d: [], am: 3, dm: 3 };
  NQ.pending = []; NQ.lastSnap = Date.now(); NQ.resist = new Set(); NQ.bounty = null;
  mt.clickers = new w.Int16Array([0, 0, 0]); mt.atk = new w.Int16Array([-1, -1, -1]); mt.atkUntil = new w.Float64Array([0, 0, 0]);
  mt.atkN = null; mt.defN = null; mt.superIdx = -1;
  ok('無懸賞 → 打控制度較低的 id1', T.nqAttackPick(0, Date.now()) === 1);
  T.nqOnMessage(null, '42["bounty",' + JSON.stringify({ i: 2, until: Date.now() + 600000 }) + ']');
  ok('bounty 事件 → NQ.bounty.i=2', !!NQ.bounty && NQ.bounty.i === 2);
  ok('懸賞目標 id2 加分 → 打 id2', T.nqAttackPick(0, Date.now()) === 2);
  T.nqOnMessage(null, '42["bountyWon",{"i":2,"n":215,"p":3}]');
  ok('bountyWon → 清除', NQ.bounty === null);
  ok('清除後 → 回到 id1', T.nqAttackPick(0, Date.now()) === 1);

  // 21) 帝國休息前先守（me.rk[0]===1 → 下一 claim 就休息）
  NQ.owners = [0, 0, 1]; NQ.holds = [900, 500, 500];
  NQ.locks = [0, 0, 0]; NQ.cdUntil = 0; NQ.restUntil = 0; NQ.aliens = { on: false, inv: [] };
  NQ.drifts = new Map(); NQ.fronts = { a: [], d: [], am: 3, dm: 3 }; NQ.pending = []; NQ.lastSnap = Date.now();
  mt.clickers = new w.Int16Array([0, 1, 0]); mt.atk = new w.Int16Array([-1, -1, -1]); mt.atkUntil = new w.Float64Array([0, 0, 0]);
  NQ.events = [{ type: 'war_hour', start: 0, end: Date.now() + 60000 }];
  mt.me.rk = [3, 5];
  ok('war_hour + rk[0]=3 → 先攻', T.nqStep().what === 'attack');
  NQ.pending = [];
  mt.me.rk = [1, 5];
  ok('rk[0]=1（下一 claim 就休息）→ 先守', T.nqStep().what === 'defend');
  NQ.pending = []; mt.me.rk = null; NQ.events = [];

  // 22) votes.top 差 1 票 → 優先補給領先者
  NQ.owners = [0, 1, 1]; NQ.holds = [1000, 500, 900]; NQ.resist = new Set(); NQ.bounty = null;
  NQ.fronts = { a: [], d: [], am: 3, dm: 3 }; NQ.locks = [0, 0, 0]; NQ.aliens = { on: false, inv: [] };
  mt.clickers = new w.Int16Array([0, 0, 0]);
  NQ.votes = { on: true, t: -1, need: 3, top: [[2, 1]], go: 0, no: [], my: -1, myNo: -1 };
  ok('top 差 2 票 → 仍選控制度較低的 id1', T.nqVotePick(0, Date.now()) === 1);
  NQ.votes = { on: true, t: -1, need: 3, top: [[2, 2]], go: 0, no: [], my: -1, myNo: -1 };
  ok('top 差 1 票 → 補給領先者 id2', T.nqVotePick(0, Date.now()) === 2);
  NQ.votes = null;
  NQ.bounty = { i: 2, until: Date.now() + 600000, min: 2000, max: 3000 };
  NQ.votes = { on: true, t: -1, need: 3, top: [], go: 0, no: [], my: -1, myNo: -1 };
  ok('懸賞目標 id2 → 投票加分選 id2', T.nqVotePick(0, Date.now()) === 2);
  NQ.bounty = null; NQ.votes = null;

  // 23) AI 顧問目標 → nqAttackPick 加分（5 分鐘內有效）
  NQ.owners = [0, 1, 1]; NQ.holds = [1000, 500, 900];
  NQ.locks = [0, 0, 0]; NQ.cdUntil = 0; NQ.restUntil = 0; NQ.aliens = { on: false, inv: [] };
  NQ.events = []; NQ.drifts = new Map(); NQ.fronts = { a: [], d: [], am: 3, dm: 3 };
  NQ.pending = []; NQ.lastSnap = Date.now(); NQ.resist = new Set(); NQ.bounty = null;
  mt.clickers = new w.Int16Array([0, 0, 0]); mt.atk = new w.Int16Array([-1, -1, -1]); mt.atkUntil = new w.Float64Array([0, 0, 0]);
  mt.atkN = null; mt.defN = null; mt.superIdx = -1;
  NQ.aiTarget = -1; NQ.aiTargetAt = 0;
  ok('無 AI 目標 → 打 id1', T.nqAttackPick(0, Date.now()) === 1);
  NQ.aiTarget = 2; NQ.aiTargetAt = Date.now();
  ok('AI 目標 id2 → 加分改打 id2', T.nqAttackPick(0, Date.now()) === 2);
  NQ.aiTargetAt = Date.now() - 10 * 60000;
  ok('AI 目標過期（>5 分）→ 回 id1', T.nqAttackPick(0, Date.now()) === 1);
  NQ.aiTarget = -1; NQ.aiTargetAt = 0;

  // 24) 外星人領先提醒（aliens.hp > human → 輸了掉 2–5 國）
  NQ.warnedAlien = false;
  NQ.aliens = { on: true, hp: 100, human: 50, inv: [] };
  T.nqTickHousekeeping();
  ok('外星人領先 → warnedAlien', NQ.warnedAlien === true);
  NQ.aliens = { on: true, hp: 50, human: 100, inv: [] };
  T.nqTickHousekeeping();
  ok('人類領先 → 不重複提醒', NQ.warnedAlien === true);
  NQ.aliens = { on: false, hp: 0, human: 0, inv: [] };
  T.nqTickHousekeeping();
  ok('外星人事件結束 → 重置 warnedAlien', NQ.warnedAlien === false);

  // 25) 原生進攻時 emit crew；crew 未滿 → emit help（60 秒一次）
  NQ.owners = [0, 1, 1]; NQ.holds = [1000, 500, 900];
  NQ.locks = [0, 0, 0]; NQ.cdUntil = 0; NQ.restUntil = 0; NQ.aliens = { on: false, inv: [] };
  NQ.events = []; NQ.votes = null; NQ.drifts = new Map(); NQ.fronts = { a: [], d: [], am: 3, dm: 3 };
  NQ.pending = []; NQ.lastSnap = Date.now(); NQ.resist = new Set(); NQ.bounty = null;
  NQ.aiTarget = -1; NQ.aiTargetAt = 0; NQ.crewAt = 0; NQ.crewId = -1; NQ.helpAt = 0;
  mt.clickers = new w.Int16Array([0, 0, 0]); mt.atk = new w.Int16Array([-1, -1, -1]); mt.atkUntil = new w.Float64Array([0, 0, 0]);
  mt.atkN = null; mt.defN = null; mt.superIdx = -1;
  mt.me.crew = [1, 1, 3, 0];
  const sent3 = [];
  NQ.sock = { readyState: 1, send: s => sent3.push(s) };
  ok('nqAttackClick clicked 且 emit crew', T.nqAttackClick() === 'clicked' && sent3.includes('42["crew",1]'));
  ok('crew 未滿 → emit help', sent3.includes('42["help",1]'));
  NQ.pending = []; NQ.sock = null; mt.me.crew = null;

  // 26) 目標被鎖定 → 改投替代目標（推動換目標）
  NQ.owners = [0, 1, 1]; NQ.holds = [1000, 500, 900];
  NQ.locks = [0, 0, Date.now() + 600000]; NQ.cdUntil = 0; NQ.restUntil = 0; NQ.aliens = { on: false, inv: [] };
  NQ.events = []; NQ.drifts = new Map(); NQ.fronts = { a: [], d: [], am: 3, dm: 3 };
  NQ.pending = []; NQ.lastSnap = Date.now(); NQ.resist = new Set(); NQ.bounty = null; NQ.aiTarget = -1; NQ.aiTargetAt = 0;
  mt.clickers = new w.Int16Array([0, 0, 0]); mt.atk = new w.Int16Array([-1, -1, -1]); mt.atkUntil = new w.Float64Array([0, 0, 0]);
  mt.atkN = null; mt.defN = null; mt.superIdx = -1;
  NQ.votes = { on: true, t: 2, need: 3, top: [[2, 3]], go: 0, no: [], my: -1, myNo: -1 };
  const sent4 = [];
  NQ.sock = { readyState: 1, send: s => sent4.push(s) };
  NQ.voteAt = 0;
  ok('目標 #2 被鎖定 → 改投替代 id1', T.nqVoteTick() === true && sent4[0] === '42["vote",1]' && NQ.votes.my === 1);
  NQ.votes = null; NQ.sock = null; NQ.locks = [0, 0, 0];

  // 27) app bundle 變更偵測（存 nqAppBundle；變了 → log）
  w.localStorage.setItem('c c h:nqAppBundle', JSON.stringify('app-OLD.js'));
  T.nqNoteBundle('app-NEW.js');
  ok('app bundle 變更 → nqAppBundle 更新', JSON.parse(w.localStorage.getItem('c c h:nqAppBundle')) === 'app-NEW.js');
  ok('app bundle 變更 → log 有「已變更」', (T.S.log || []).some(x => /app bundle 已變更/.test(x)));
  T.nqNoteBundle('app-NEW.js');
  ok('同名不重複 log', (T.S.log || []).filter(x => /app bundle 已變更/.test(x)).length === 1);

  // 28) 規則變更偵測（nqRules 存關鍵 rules；變了 log）
  mt.rules = { clicksPerSecond: 8, hourlyClicks: 150, dailyClicks: 500, lockMin: 15, restDefendMin: 15, voteFrom: 10, voteMin: 3, takerFloor: 0.05, minTakers: 2, takerClicks: 10, atkCapBase: 30, atkCapRatio: 2, coalitionBonus: 1.2, resistAtk: 1.5, resistFrom: 60, homeBoostMax: 2, homeLockMin: 30, empireStep: 0.15, claimCooldownMin: 5, claimCooldownPer100: 5, claimCooldownMax: 15, returnIdleMin: 60, returnMin: 20, weekendWarAttack: 1.5, doubleDefense: 2, rallySec: 60, atkTurnSec: 60, superRatio: 3, superMin: 50 };
  w.localStorage.setItem('c c h:nqRules', JSON.stringify({ clicksPerSecond: 6 }));
  T.nqCheckRules();
  ok('規則變更 → log「規則已變更」', (T.S.log || []).some(x => /規則已變更/.test(x)));
  ok('規則已寫入 nqRules', JSON.parse(w.localStorage.getItem('c c h:nqRules')).clicksPerSecond === 8);

  // 29) 活動預告（events）：aliens 5 分前、war_hour 15 分前 → 通知一次
  NQ.warnedEvents = new Set();
  NQ.events = [{ id: 'aliens-x', type: 'aliens', start: Date.now() + 60000, end: Date.now() + 3600000 }];
  T.nqTickHousekeeping();
  ok('aliens 5 分前 → warnedEvents', NQ.warnedEvents.has('aliens-x'));
  NQ.events = [{ id: 'frenzy-x', type: 'war_hour', start: Date.now() + 10 * 60000, end: Date.now() + 30 * 60000 }];
  T.nqTickHousekeeping();
  ok('war_hour 15 分前 → warnedEvents', NQ.warnedEvents.has('frenzy-x'));
  ok('log 有 Frenzy 預告', (T.S.log || []).some(x => /Frenzy 約/.test(x)));
  NQ.events = []; NQ.warnedEvents = new Set();

  // 30) 外星人事件結束（alienEnd / end 過期）→ nqAlienOn false（避免卡在「外星人事件中」）
  NQ.aliens = { on: true, end: Date.now() + 600000, hp: 1, human: 2, inv: [] };
  ok('事件中（end 未到）→ nqAlienOn true', T.nqAlienOn() === true);
  NQ.aliens = { on: true, end: Date.now() - 60000, hp: 1, human: 2, inv: [] };
  ok('end 已過 → nqAlienOn false', T.nqAlienOn() === false);
  ok('end 已過 → nqAlienTap false', T.nqAlienTap() === false);
  NQ.aliens = { on: true, end: Date.now() + 600000, hp: 1, human: 2, inv: [] };
  T.nqOnMessage(null, '42["alienEnd",{}]');
  ok('alienEnd 事件 → NQ.aliens.on false', NQ.aliens.on === false && T.nqAlienOn() === false);
  NQ.aliens = { on: false, inv: [] };

  // 31) nqAlienTap：pending 滿了也照打（fire-and-forget）；canClick false → false + alienErr
  NQ.aliens = { on: true, inv: [] };
  mt.me.canClick = true;
  NQ.pending = Array.from({ length: 8 }, (_, i) => ({ id: 1, at: Date.now(), seq: null }));
  const s0 = NQ.sent;
  ok('pending 8 筆時 nqAlienTap 仍送出', T.nqAlienTap() === true && NQ.sent === s0 + 1 && NQ.pending.length === 8);
  NQ.pending = [];
  mt.me.canClick = false;
  ok('canClick false → nqAlienTap false + alienErr', T.nqAlienTap() === false && NQ.alienErr === 'canClick false');
  mt.me.canClick = true;
  NQ.aliens = { on: false, inv: [] };

  // 32) uncertain 自動恢復：me.ack 到、pending 空 → 清 uncertain
  NQ.uncertain = true; NQ.pending = [];
  T.nqOnMessage(null, '42["me",{"ack":1,"total":100,"left":10,"canClick":true}]');
  ok('me.ack + pending 空 → uncertain 清除', NQ.uncertain === false);

  // 33) nqIdOfName：codes 設定後可由中文國名對到 id（AI target 名 → id）
  NQ.codes = ['TW', 'JP', 'US'];
  ok('nqIdOfName 台灣 → 0', T.nqIdOfName('台灣') === 0);
  ok('nqIdOfName 日本 → 1', T.nqIdOfName('日本') === 1);
  ok('nqIdOfName 不存在 → -1', T.nqIdOfName('不存在國') === -1);
  NQ.codes = null;

  // 34) state.bounty → S.bounty 同步（給 DOM 側懸賞邏輯用）
  NQ.codes = ['TW', 'JP', 'US'];
  NQ.bounty = { i: 1, until: Date.now() + 600000, min: 2000, max: 3000 };
  T.S.bounty = null;
  T.nqTickHousekeeping();
  ok('S.bounty 由 NQ.bounty 同步（日本）', !!T.S.bounty && T.S.bounty.name === '日本' && T.S.bounty.until === NQ.bounty.until);
  NQ.bounty = null; NQ.codes = null; T.S.bounty = null;

  // 8) 診斷 API
  const d = w.__ccNq();
  ok('__ccNq 回報欄位', d && d.nation === 'TW' && d.team === 0 && typeof d.sent === 'number');

  console.log(R.join('\n'));
  console.log('---- ' + R.filter(x => x.startsWith('PASS')).length + '/' + R.length + ' PASS ----');
  process.exit(R.some(x => x.startsWith('FAIL')) ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
