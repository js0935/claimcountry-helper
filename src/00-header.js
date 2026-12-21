// ==UserScript==
// @name         Claim Your Country 點擊助手 v7
// @namespace    cc-helper
// @version      10.2
// @description  自動點擊 + 配額/統計/日誌 + 自動切換/選國/輪替/進攻 + 人味休息 + 通知 + 多語系 + 手機友善 + 分頁鎖/背景計時/診斷
// @match        https://claimcountry.world/*
// @match        https://www.claimcountry.world/*
// @updateURL    https://raw.githubusercontent.com/js0935/claimcountry-helper/main/cc-helper.user.js
// @downloadURL  https://raw.githubusercontent.com/js0935/claimcountry-helper/main/cc-helper.user.js
// @grant        none
// @run-at       document-idle
// ==/UserScript==
(function () {
  'use strict';
  if (window.__CC_HELPER_ON) return;
  window.__CC_HELPER_ON = true;

  const store = {
    get(k, d) { try { const v = localStorage.getItem('c c h:' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('c c h:' + k, JSON.stringify(v)); } catch (e) {} },
  };
  // O1：高頻寫入改 2 秒合併 flush（localStorage 同步寫會卡主執行緒）
  const _pending = {};
  let _flushTimer = 0;
  function flushSoon() { _flushTimer = 0; for (const k in _pending) { store.set(k, _pending[k]); delete _pending[k]; } }
  store.setSoon = function (k, v) { _pending[k] = v; if (!_flushTimer) _flushTimer = setTimeout(flushSoon, 2000); };
  store.flushNow = flushSoon;
  try { addEventListener('beforeunload', flushSoon); addEventListener('pagehide', flushSoon); } catch (e) {}
  const sleep = ms => new Promise(r => setTimeout(r, ms));

