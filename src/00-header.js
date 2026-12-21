// ==UserScript==
// @name         Claim Your Country 點擊助手
// @name:zh-TW   Claim Your Country 點擊助手
// @name:en      Claim Your Country Auto Clicker
// @namespace    cc-helper
// @version      10.5
// @description  自動點擊／佔領、配額與控制度顯示、自動切換目標與投票、外星人入侵模式、Frenzy 偵測、智慧防守、反偵測強化、統計與 Webhook 通知（支援多語系）。claimcountry.world 自動點擊器／claim helper。
// @description:zh-TW  自動點擊／佔領、配額與控制度顯示、自動切換目標與投票、外星人入侵模式、Frenzy 偵測、智慧防守、反偵測強化、統計與 Webhook 通知（支援多語系）。claimcountry.world 自動點擊器／claim helper。
// @description:en  Auto clicker / claim helper for claimcountry.world (Claim Your Country): quota & hold display, auto target switch & vote, alien invasion mode, Frenzy detection, smart defend, anti-detection, stats & webhook notifications.
// @author       js0935
// @homepageURL  https://github.com/js0935/claimcountry-helper
// @supportURL   https://github.com/js0935/claimcountry-helper/issues
// @license      MIT
// @icon         https://raw.githubusercontent.com/js0935/claimcountry-helper/main/extension/icon128.png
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

