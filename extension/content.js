// ==UserScript==
// @name         Claim Your Country 點擊助手
// @name:en      Claim Your Country Auto Clicker
// @namespace    cc-helper
// @version      11.63
// @description  自動點擊／佔領、配額與控制度顯示、自動切換目標與投票、外星人入侵模式、Frenzy 偵測、智慧防守、反偵測強化、統計與 Webhook 通知（支援多語系）。claimcountry.world 自動點擊器／claim helper。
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
// @grant        GM_xmlhttpRequest
// @connect      raw.githubusercontent.com
// @connect      opencode.ai
// @connect      integrate.api.nvidia.com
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

  // ── N14 多語系 ─────────────────────────────────────
  let LANG = (navigator.language || 'en').toLowerCase();
  try { const gl = localStorage.getItem('ctw_lang'); if (gl) LANG = String(gl).toLowerCase().replace('_', '-'); } catch (e) {}
  const T = (function () {
    if (LANG.startsWith('ja')) return { title: '🎯 クリック助手 v6', start: '開始', stop: '停止', my: '自国', statusInit: 'F4 で開始', quotaWait: '配額：待機…', quotaPre: '残 ', quotaCap: ' / 上限 ', quotaBlocked: ' · ⛔不可', quotaRefill: ' · 補充 ', sent: '送信 ', accepted: ' · 計上 ', times: '', autoJoin: '自動参加', autoSwitch: '自動切替', autoNext: '次の国', humanRest: '休憩', autoVote: '自動投票', notify: '通知', rest: '休憩中…', protected: '保護中…', waitPanel: 'パネル待ち…', tooFast: '速すぎ警告 10秒待機…', quotaOut: 'クリック終了', noBtn: 'ボタン不明', restDone: '休憩終了' };
    if (LANG.startsWith('zh-cn')) return { title: '🎯 点击助手 v6', start: '开始', stop: '停止', my: '我的国家', statusInit: '按 F4 开始', quotaWait: '配额：等待…', quotaPre: '剩 ', quotaCap: ' / 上限 ', quotaBlocked: ' · ⛔不可点', quotaRefill: ' · 补充 ', sent: '已送 ', accepted: ' · 计入 ', times: ' 次', autoJoin: '自动加入求助', autoSwitch: '自动切换目标', autoNext: '自动选下一国', humanRest: '人味休息', autoVote: '自动投票', notify: '通知', rest: '休息中…', protected: '目标受保护…', waitPanel: '等待面板…', tooFast: '太快警告 等10秒…', quotaOut: '点击用完', noBtn: '找不到按钮', restDone: '休息结束' };
    if (LANG.startsWith('ru')) return { title: '🎯 Помощник кликов v5', start: 'Старт', stop: 'Стоп', my: 'Моя страна', statusInit: 'F4 — старт', quotaWait: 'Квота: ожидание…', quotaPre: 'Осталось ', quotaCap: ' / лимит ', quotaBlocked: ' · ⛔нельзя', quotaRefill: ' · пополнение ', sent: 'отправлено ', accepted: ' · засчитано ', times: '', autoJoin: 'Авто-помощь', autoSwitch: 'Авто-цель', autoNext: 'След. страна', humanRest: 'Отдых', autoVote: 'Авто-голос', notify: 'Уведомления', rest: 'Отдых…', protected: 'Защита…', waitPanel: 'Ожидание панели…', tooFast: 'Слишком быстро — 10с…', quotaOut: 'Клики кончились', noBtn: 'Кнопка не найдена', restDone: 'Отдых окончен' };
    if (LANG.startsWith('ko')) return { title: '🎯 클릭 도우미 v6', start: '시작', stop: '중지', my: '내 나라', statusInit: 'F4로 시작', quotaWait: '할당량: 대기…', quotaPre: '남음 ', quotaCap: ' / 한도 ', quotaBlocked: ' · ⛔불가', quotaRefill: ' · 보충 ', sent: '전송 ', accepted: ' · 반영 ', times: '', autoJoin: '자동 도움', autoSwitch: '자동 전환', autoNext: '다음 나라', humanRest: '휴식', autoVote: '자동 투표', notify: '알림', rest: '휴식 중…', protected: '보호 중…', waitPanel: '패널 대기…', tooFast: '너무 빠름 — 10초…', quotaOut: '클릭 소진', noBtn: '버튼 없음', restDone: '휴식 끝' };
    if (LANG.startsWith('de')) return { title: '🎯 Klick-Helfer v6', start: 'Start', stop: 'Stopp', my: 'Mein Land', statusInit: 'F4 zum Starten', quotaWait: 'Kontingent: warten…', quotaPre: 'Übrig ', quotaCap: ' / Limit ', quotaBlocked: ' · ⛔gesperrt', quotaRefill: ' · Nachschub ', sent: 'gesendet ', accepted: ' · gezählt ', times: '', autoJoin: 'Auto-Hilfe', autoSwitch: 'Auto-Wechsel', autoNext: 'Nächstes Land', humanRest: 'Pause', autoVote: 'Auto-Abstimmung', notify: 'Benachrichtigung', rest: 'Pause…', protected: 'Geschützt…', waitPanel: 'Warte auf Panel…', tooFast: 'Zu schnell — 10s…', quotaOut: 'Klicks leer', noBtn: 'Button fehlt', restDone: 'Pause vorbei' };
    if (LANG.startsWith('fr')) return { title: '🎯 Aide-clic v6', start: 'Démarrer', stop: 'Arrêter', my: 'Mon pays', statusInit: 'F4 pour démarrer', quotaWait: 'Quota : attente…', quotaPre: 'Reste ', quotaCap: ' / limite ', quotaBlocked: ' · ⛔bloqué', quotaRefill: ' · recharge ', sent: 'envoyés ', accepted: ' · comptés ', times: '', autoJoin: 'Aide auto', autoSwitch: 'Bascule auto', autoNext: 'Pays suivant', humanRest: 'Repos', autoVote: 'Vote auto', notify: 'Notification', rest: 'Repos…', protected: 'Protégé…', waitPanel: 'Attente du panneau…', tooFast: 'Trop rapide — 10s…', quotaOut: 'Clics épuisés', noBtn: 'Bouton introuvable', restDone: 'Repos fini' };
    if (LANG.startsWith('es')) return { title: '🎯 Ayudante de clics v6', start: 'Iniciar', stop: 'Parar', my: 'Mi país', statusInit: 'F4 para iniciar', quotaWait: 'Cuota: esperando…', quotaPre: 'Quedan ', quotaCap: ' / límite ', quotaBlocked: ' · ⛔bloqueado', quotaRefill: ' · recarga ', sent: 'enviados ', accepted: ' · contados ', times: '', autoJoin: 'Auto-ayuda', autoSwitch: 'Auto-cambio', autoNext: 'Siguiente país', humanRest: 'Descanso', autoVote: 'Auto-voto', notify: 'Notificar', rest: 'Descanso…', protected: 'Protegido…', waitPanel: 'Esperando panel…', tooFast: 'Demasiado rápido — 10s…', quotaOut: 'Clics agotados', noBtn: 'Botón no encontrado', restDone: 'Descanso terminado' };
    if (LANG.startsWith('pt')) return { title: '🎯 Ajudante de cliques v6', start: 'Iniciar', stop: 'Parar', my: 'Meu país', statusInit: 'F4 para iniciar', quotaWait: 'Cota: aguardando…', quotaPre: 'Restam ', quotaCap: ' / limite ', quotaBlocked: ' · ⛔bloqueado', quotaRefill: ' · recarga ', sent: 'enviados ', accepted: ' · contados ', times: '', autoJoin: 'Auto-ajuda', autoSwitch: 'Auto-troca', autoNext: 'Próximo país', humanRest: 'Descanso', autoVote: 'Auto-voto', notify: 'Notificar', rest: 'Descanso…', protected: 'Protegido…', waitPanel: 'Aguardando painel…', tooFast: 'Muito rápido — 10s…', quotaOut: 'Cliques esgotados', noBtn: 'Botão não encontrado', restDone: 'Descanso terminado' };
    if (LANG.startsWith('ar')) return { title: '🎯 مساعد النقر v7', start: 'بدء', stop: 'إيقاف', my: 'بلدي', statusInit: 'F4 للبدء', quotaWait: 'الحصة: انتظار…', quotaPre: 'متبقي ', quotaCap: ' / الحد ', quotaBlocked: ' · ⛔محظور', quotaRefill: ' · تجديد ', sent: 'أرسل ', accepted: ' · احتسب ', times: '', autoJoin: 'انضمام تلقائي', autoSwitch: 'تبديل تلقائي', autoNext: 'البلد التالي', humanRest: 'راحة', autoVote: 'تصويت تلقائي', notify: 'إشعار', rest: 'راحة…', protected: 'محمي…', waitPanel: 'انتظار اللوحة…', tooFast: 'سريع جداً — 10ث…', quotaOut: 'انتهت النقرات', noBtn: 'الزر غير موجود', restDone: 'انتهت الراحة' };
    if (LANG.startsWith('pl')) return { title: '🎯 Pomocnik klikania v7', start: 'Start', stop: 'Stop', my: 'Mój kraj', statusInit: 'F4 aby zacząć', quotaWait: 'Limit: czekam…', quotaPre: 'Zostało ', quotaCap: ' / limit ', quotaBlocked: ' · ⛔zablokowane', quotaRefill: ' · uzupełnienie ', sent: 'wysłano ', accepted: ' · zaliczono ', times: '', autoJoin: 'Auto-pomoc', autoSwitch: 'Auto-przełączanie', autoNext: 'Następny kraj', humanRest: 'Odpoczynek', autoVote: 'Auto-głos', notify: 'Powiadomienia', rest: 'Odpoczynek…', protected: 'Chroniony…', waitPanel: 'Czekam na panel…', tooFast: 'Za szybko — 10s…', quotaOut: 'Kliknięcia skończone', noBtn: 'Brak przycisku', restDone: 'Koniec odpoczynku' };
    if (LANG.startsWith('tr')) return { title: '🎯 Tıklama Yardımcısı v7', start: 'Başlat', stop: 'Durdur', my: 'Ülkem', statusInit: 'Başlamak için F4', quotaWait: 'Kota: bekleniyor…', quotaPre: 'Kalan ', quotaCap: ' / sınır ', quotaBlocked: ' · ⛔engelli', quotaRefill: ' · yenileme ', sent: 'gönderilen ', accepted: ' · sayılan ', times: '', autoJoin: 'Oto-yardım', autoSwitch: 'Oto-geçiş', autoNext: 'Sonraki ülke', humanRest: 'Dinlenme', autoVote: 'Oto-oy', notify: 'Bildirim', rest: 'Dinlenme…', protected: 'Korumalı…', waitPanel: 'Panel bekleniyor…', tooFast: 'Çok hızlı — 10sn…', quotaOut: 'Tıklama bitti', noBtn: 'Buton yok', restDone: 'Dinlenme bitti' };
    if (LANG.startsWith('it')) return { title: '🎯 Aiuto-clic v7', start: 'Avvia', stop: 'Ferma', my: 'Il mio paese', statusInit: 'F4 per iniziare', quotaWait: 'Quota: attesa…', quotaPre: 'Rimasti ', quotaCap: ' / limite ', quotaBlocked: ' · ⛔bloccato', quotaRefill: ' · ricarica ', sent: 'inviati ', accepted: ' · contati ', times: '', autoJoin: 'Auto-aiuto', autoSwitch: 'Auto-cambio', autoNext: 'Prossimo paese', humanRest: 'Riposo', autoVote: 'Auto-voto', notify: 'Notifiche', rest: 'Riposo…', protected: 'Protetto…', waitPanel: 'Attesa pannello…', tooFast: 'Troppo veloce — 10s…', quotaOut: 'Clic esauriti', noBtn: 'Pulsante non trovato', restDone: 'Riposo finito' };
    if (LANG.startsWith('nl')) return { title: '🎯 Klik-hulp v7', start: 'Start', stop: 'Stop', my: 'Mijn land', statusInit: 'F4 om te starten', quotaWait: 'Quota: wachten…', quotaPre: 'Over ', quotaCap: ' / max ', quotaBlocked: ' · ⛔geblokkeerd', quotaRefill: ' · aanvullen ', sent: 'verzonden ', accepted: ' · geteld ', times: '', autoJoin: 'Auto-hulp', autoSwitch: 'Auto-wissel', autoNext: 'Volgend land', humanRest: 'Pauze', autoVote: 'Auto-stem', notify: 'Melding', rest: 'Pauze…', protected: 'Beschermd…', waitPanel: 'Wachten op paneel…', tooFast: 'Te snel — 10s…', quotaOut: 'Kliks op', noBtn: 'Knop niet gevonden', restDone: 'Pauze voorbij' };
    if (LANG.startsWith('vi')) return { title: '🎯 Trợ lý click v7', start: 'Bắt đầu', stop: 'Dừng', my: 'Quốc gia của tôi', statusInit: 'F4 để bắt đầu', quotaWait: 'Hạn mức: chờ…', quotaPre: 'Còn ', quotaCap: ' / giới hạn ', quotaBlocked: ' · ⛔bị chặn', quotaRefill: ' · nạp ', sent: 'đã gửi ', accepted: ' · tính ', times: '', autoJoin: 'Tự tham gia', autoSwitch: 'Tự chuyển', autoNext: 'Nước kế tiếp', humanRest: 'Nghỉ', autoVote: 'Tự bỏ phiếu', notify: 'Thông báo', rest: 'Đang nghỉ…', protected: 'Được bảo vệ…', waitPanel: 'Chờ bảng…', tooFast: 'Quá nhanh — 10s…', quotaOut: 'Hết lượt', noBtn: 'Không thấy nút', restDone: 'Hết nghỉ' };
    if (LANG.startsWith('th')) return { title: '🎯 ตัวช่วยคลิก v7', start: 'เริ่ม', stop: 'หยุด', my: 'ประเทศของฉัน', statusInit: 'กด F4 เพื่อเริ่ม', quotaWait: 'โควตา: รอ…', quotaPre: 'เหลือ ', quotaCap: ' / สูงสุด ', quotaBlocked: ' · ⛔ถูกบล็อก', quotaRefill: ' · เติม ', sent: 'ส่งแล้ว ', accepted: ' · นับ ', times: '', autoJoin: 'ช่วยอัตโนมัติ', autoSwitch: 'สลับอัตโนมัติ', autoNext: 'ประเทศถัดไป', humanRest: 'พัก', autoVote: 'โหวตอัตโนมัติ', notify: 'แจ้งเตือน', rest: 'กำลังพัก…', protected: 'ถูกป้องกัน…', waitPanel: 'รอแผง…', tooFast: 'เร็วเกิน — 10วิ…', quotaOut: 'คลิกหมด', noBtn: 'ไม่พบปุ่ม', restDone: 'พักเสร็จ' };
    if (LANG.startsWith('id')) return { title: '🎯 Asisten klik v7', start: 'Mulai', stop: 'Berhenti', my: 'Negara saya', statusInit: 'Tekan F4 untuk mulai', quotaWait: 'Kuota: menunggu…', quotaPre: 'Sisa ', quotaCap: ' / batas ', quotaBlocked: ' · ⛔diblokir', quotaRefill: ' · isi ulang ', sent: 'terkirim ', accepted: ' · dihitung ', times: '', autoJoin: 'Bantu otomatis', autoSwitch: 'Ganti otomatis', autoNext: 'Negara berikutnya', humanRest: 'Istirahat', autoVote: 'Vote otomatis', notify: 'Notifikasi', rest: 'Istirahat…', protected: 'Dilindungi…', waitPanel: 'Menunggu panel…', tooFast: 'Terlalu cepat — 10d…', quotaOut: 'Klik habis', noBtn: 'Tombol tidak ada', restDone: 'Istirahat selesai' };
    if (LANG.startsWith('uk')) return { title: '🎯 Помічник кліків v7', start: 'Старт', stop: 'Стоп', my: 'Моя країна', statusInit: 'F4 — старт', quotaWait: 'Квота: очікування…', quotaPre: 'Залишилось ', quotaCap: ' / ліміт ', quotaBlocked: ' · ⛔заблоковано', quotaRefill: ' · поповнення ', sent: 'надіслано ', accepted: ' · зараховано ', times: '', autoJoin: 'Авто-допомога', autoSwitch: 'Авто-ціль', autoNext: 'Наступна країна', humanRest: 'Відпочинок', autoVote: 'Авто-голос', notify: 'Сповіщення', rest: 'Відпочинок…', protected: 'Захист…', waitPanel: 'Очікування панелі…', tooFast: 'Занадто швидко — 10с…', quotaOut: 'Кліки закінчились', noBtn: 'Кнопку не знайдено', restDone: 'Відпочинок завершено' };
    if (LANG.startsWith('hi')) return { title: '🎯 क्लिक सहायक v7', start: 'शुरू', stop: 'रोकें', my: 'मेरा देश', statusInit: 'शुरू करने के लिए F4', quotaWait: 'कोटा: प्रतीक्षा…', quotaPre: 'शेष ', quotaCap: ' / सीमा ', quotaBlocked: ' · ⛔अवरुद्ध', quotaRefill: ' · रिफिल ', sent: 'भेजा ', accepted: ' · गिना ', times: '', autoJoin: 'ऑटो-सहायता', autoSwitch: 'ऑटो-स्विच', autoNext: 'अगला देश', humanRest: 'विश्राम', autoVote: 'ऑटो वोट', notify: 'सूचना', rest: 'विश्राम…', protected: 'सुरक्षित…', waitPanel: 'पैनल की प्रतीक्षा…', tooFast: 'बहुत तेज़ — 10से…', quotaOut: 'क्लिक खत्म', noBtn: 'बटन नहीं मिला', restDone: 'विश्राम समाप्त' };
    if (LANG.startsWith('zh')) return { title: '🎯 點擊助手 v6', start: '開始', stop: '停止', my: '我的國家', statusInit: '按 F4 開始', quotaWait: '配額：等待狀態…', quotaPre: '配額：剩 ', quotaCap: ' / 上限 ', quotaBlocked: ' · ⛔不可點', quotaRefill: ' · 補充 ', sent: '已送 ', accepted: ' · 計入 ', times: ' 次', autoJoin: '自動加入求助', autoSwitch: '自動切換目標', autoNext: '自動選下一國', humanRest: '人味休息', autoVote: '自動投票', notify: '通知', rest: '人味休息中…', protected: '目標受保護，切換中…', waitPanel: '等國家面板出現…', tooFast: '系統警告太快，等 10 秒…', quotaOut: '點擊已用完，已停止', noBtn: '找不到按鈕（遊戲可能改版）', restDone: '休息結束' };
    return { title: '🎯 CC Helper v6', start: 'Start', stop: 'Stop', my: 'My country', statusInit: 'Press F4 to start', quotaWait: 'Quota: waiting…', quotaPre: 'Quota: ', quotaCap: ' / cap ', quotaBlocked: ' · ⛔blocked', quotaRefill: ' · refill ', sent: 'sent ', accepted: ' · counted ', times: '', autoJoin: 'Auto-join help', autoSwitch: 'Auto-switch', autoNext: 'Auto next country', humanRest: 'Human rest', autoVote: 'Auto vote', notify: 'Notify', rest: 'Resting…', protected: 'Protected, switching…', waitPanel: 'Waiting for panel…', tooFast: 'Too fast — wait 10s…', quotaOut: 'Out of clicks', noBtn: 'Button not found', restDone: 'Rest over' };
  })();

  const S = {
    cps: store.get('cps', 4), running: false, timer: null,
    sent: store.get('stats', {}).sent || 0, accepted: store.get('stats', {}).accepted || 0, lastLeft: null,
    paused: false, pauseReason: '', me: null, meAt: 0,
    autoJoin: store.get('autoJoin', true), autoSwitch: store.get('autoSwitch', true),
    autoNext: store.get('autoNext', true), humanRest: store.get('humanRest', true),
    autoVote: store.get('autoVote', false), notify: store.get('notify', false),
    rotate: store.get('rotate', true), attackMode: store.get('attackMode', false), autoAlly: store.get('autoAlly', false),
    log: store.get('log', []) || [], restUntil: 0, restCount: 0, tooFastUntil: 0, switchAt: 0, voteAt: 0, joinAt: 0, openAt: 0, allyAt: 0,
    hourly: store.get('hourly', { h: '', n: 0 }), daily: store.get('daily', { d: '', n: 0 }),
    myName: store.get('myName', null), rotFlip: false, wsClosed: false, gameSent: 0,
    noBtnSince: 0, refused: 0,
    allyNames: [], allyApplyAt: 0, chatDay: store.get('chatDay', ''), chatAt: 0,
    autoChat: store.get('autoChat', true), autoAllyApply: store.get('autoAllyApply', false), allyAssist: store.get('allyAssist', false),
    alienMode: store.get('alienMode', true), alienPause: store.get('alienPause', false), alienSent: 0,
    keys: store.get('keys', { toggle: 'F4', pause: 'F8', join: 'F9' }),
    instId: Math.random().toString(36).slice(2), banNotified: '', lastHref: location.href, targetAt: 0,
    protectUntil: 0, why: '', hourlyKey: '', alienSeen: false, bc: null,
    webhook: store.get('webhook', ''), schedule: store.get('schedule', ''), scoreMode: store.get('scoreMode', false),
    stealth: store.get('stealth', false), alienHist: store.get('alienHist', []) || [], healthLogged: 0,
    autoRun: store.get('autoRun', false), manualStop: false, capUntil: store.get('capUntil', 0),
    guard: store.get('guard', true), antiDetect: store.get('antiDetect', true), lastClick: null,
    voteSmart: store.get('voteSmart', false), smartDefend: store.get('smartDefend', true),
    adaptiveDefend: store.get('adaptiveDefend', false), defendOnly: store.get('defendOnly', false),
    autoDefend: store.get('autoDefend', true), keepAwake: store.get('keepAwake', true),
    autoCallHelp: store.get('autoCallHelp', true), callHelpAt: 0, tsWarned: false,
    autoBounty: store.get('autoBounty', true), bountyAt: 0,
    defendFirst: store.get('defendFirst', true), patrol: store.get('patrol', true),
    // NQ 原生佇列（win30221 整合）：開關、統計與各國次數
    nativeQueue: store.get('nativeQueue', true), gapAlloc: store.get('gapAlloc', true),
    nativeSent: 0, nativePaid: 0, nqCountry: store.get('nqCountry', {}) || {},
    bounty: store.get('bounty', null), bountyLog: store.get('bountyLog', []) || [],
    webhookFilter: store.get('webhookFilter', ''), rateHist: store.get('rateHist', []) || [],
    switchLog: store.get('switchLog', []) || [],
    frenzyHist: store.get('frenzyHist', []) || [], preset: store.get('preset', '預設'),
    hold: null, claimNotified: false, holdSrc: '',
    hourlyCap: store.get('hourlyCap', 150), dailyCap: store.get('dailyCap', 500),
    waitTurn: 0, frenzy: false, waitLogged: false, holdHist: store.get('holdHist', []) || [],
    frenzySoon: false, alienSoon: false, myCountries: 0, missions: [],
    claims: store.get('claims', []) || [], engage: store.get('engage', 0), holdSeen: false,
    // AA9 國家白／黑名單、AA14 智慧排程、AA15 事件回放
    countryAllow: store.get('countryAllow', ''), countryDeny: store.get('countryDeny', ''),
    smartSchedule: store.get('smartSchedule', false), events: store.get('events', []) || [],
    dailyStats: store.get('dailyStats', []) || [], profiles: store.get('profiles', {}) || {},
    aiEnabled: store.get('aiEnabled', false), aiKey: store.get('aiKey', ''), aiModel: store.get('aiModel', 'deepseek-v4.1-flash-free'),
    aiBase: store.get('aiBase', 'https://opencode.ai/inference/openai/v1'), aiMaxTokens: store.get('aiMaxTokens', 1200),
    aiInterval: store.get('aiInterval', 60), aiAuto: store.get('aiAuto', false), aiAdvice: store.get('aiAdvice', null), aiAt: 0,
    aiSetAt: 0, aiPrev: store.get('aiPrev', null),
    aiManage: store.get('aiManage', true), aiChanges: store.get('aiChanges', []) || [],
    aiLog: store.get('aiLog', []) || [],
  };
  const VERSION = '11.63';
  try { T.title = T.title.replace(/v\d+(\.\d+)?$/, 'v' + VERSION); } catch (e) {}

  // ── P6 背景計時：Worker 計時器（背景分頁不被 1s 節流）──────────
  const WT = (function () {
    let w = null, seq = 0; const cbs = {};
    try {
      const src = 'onmessage=function(e){setTimeout(function(){postMessage(e.data.i)},e.data.m)}';
      w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      w.onmessage = function (ev) { const f = cbs[ev.data]; delete cbs[ev.data]; if (f) f(); };
    } catch (e) { w = null; }
    return {
      later(fn, ms) { if (w) { const i = ++seq; cbs[i] = fn; w.postMessage({ i: i, m: ms }); return { i: i }; } return { t: setTimeout(fn, ms) }; },
      cancel(h) { if (!h) return; if (h.i !== undefined) delete cbs[h.i]; else if (h.t !== undefined) clearTimeout(h.t); },
    };
  })();

  // ── P5 分頁實例鎖 ──────────────────────────────────
  function instOwner() {
    try { const cur = JSON.parse(localStorage.getItem('c c h:inst') || 'null'); if (cur && cur.id !== S.instId && Date.now() - cur.t < 8000) return cur; } catch (e) {}
    return null;
  }
  function instBeat() { try { localStorage.setItem('c c h:inst', JSON.stringify({ id: S.instId, t: Date.now() })); } catch (e) {} }

  // ── Q5 多分頁同步（BroadcastChannel）────────────────
  function bcSend(msg) { try { if (S.bc) S.bc.postMessage(Object.assign({ id: S.instId }, msg)); } catch (e) {} }
  try {
    S.bc = new BroadcastChannel('cc-helper');
    S.bc.onmessage = ev => {
      const d = ev.data || {};
      if (d.id === S.instId) return;
      if (d.t === 'start' && S.running) { stop(); log('Q5 另一分頁已開始 → 本頁停止'); }
      else if (d.t === 'stop' && S.running) { log('Q5 另一分頁已停止'); }
    };
  } catch (e) { S.bc = null; }

  // ── P8 日誌持久化 ──────────────────────────────────
  function saveLog() { try { store.setSoon('log', S.log.slice(-60)); } catch (e) {} }
  let switching = false;
  let cachedText = '', cachedAt = 0;
  function pageText() { const now = Date.now(); if (now - cachedAt > 3000) { const el = document.querySelector('#ui') || document.body; cachedText = (el && el.textContent) || ''; cachedAt = now; } return cachedText; }

  // O5：按鈕清單快取 500ms（避免每秒多次全頁掃描）
  let _btnCache = null, _btnAt = 0;
  function qButtons() { const now = Date.now(); if (!_btnCache || now - _btnAt > 500) { _btnCache = Array.prototype.slice.call(document.querySelectorAll('button')); _btnAt = now; } return _btnCache; }
  function invalidateButtons() { _btnCache = null; }
  // O10：等元素出現（取代固定 sleep）
  async function waitForEl(sel, ms) { const t0 = Date.now(); while (Date.now() - t0 < (ms || 1500)) { const el = document.querySelector(sel); if (el) return el; await sleep(100); } return null; }

  // W22b / Y1：控制度多來源＋優先級（回傳 { v, src }）
  function readHold() {
    try {
      const btn = findClaimBtn();
      if (btn) {
        const own = (btn.textContent || '').replace(/\s+/g, '');
        let m = own.match(/控制度(\d+)%/);
        if (m) return { v: +m[1], src: 'claim' };
        let el = btn;
        for (let i = 1; i <= 5 && el; i++) {
          el = el.parentElement;
          if (!el) break;
          // 不要掃到 body／html（會含「被攻擊中」清單裡別國的控制度）
          if (el === document.body || el === document.documentElement) break;
          const t = (el.textContent || '').replace(/\s+/g, '');
          m = t.match(/控制度(\d+)%/);
          if (m) return { v: +m[1], src: 'claim-parent-' + i };
        }
      }
      // 3) 頁面上帶 hold / pct 類的元素（避開 .lrow 清單）
      for (const e of document.querySelectorAll('[class*="hold" i],[class*="pct" i],[class*="control" i]')) {
        if (e.closest && e.closest('.lrow')) continue;
        const m = (e.textContent || '').replace(/\s+/g, '').match(/控制度(\d+)%/);
        if (m) return { v: +m[1], src: 'hold-el' };
      }
      // 4) 整頁文字（排除 .lrow 清單列）
      let pt2 = pageText().replace(/\s+/g, '');
      for (const row of document.querySelectorAll('div.lrow')) {
        const rt = (row.textContent || '').replace(/\s+/g, '');
        if (rt) pt2 = pt2.split(rt).join('');
      }
      const m2 = pt2.match(/控制度(\d+)%/);
      return m2 ? { v: +m2[1], src: 'page' } : { v: null, src: 'none' };
    } catch (e) { return { v: null, src: 'err' }; }
  }

  // Y2：從按鈕文字抓國家名（防守 為 X 守住 / keep it X / for X）
  function nameOfClaim() {
    try {
      const b = findClaimBtn();
      const t = ((b && b.textContent) || '').replace(/\s+/g, ' ').trim();
      const m = t.match(/為\s*([^\s]+)\s*守住/) || t.match(/keep it\s+(\S+)/i) || t.match(/for\s+(\S+)/i);
      return m ? m[1] : (t.slice(0, 24) || '?');
    } catch (e) { return '?'; }
  }

  // X4 控制度曲線（最近 60 個樣本）
  function renderHold() {
    const el = $('cc-h-hold'); if (!el) return;
    const hs = S.holdHist || [];
    if (hs.length < 2) { el.innerHTML = ''; return; }
    const max = Math.max(1, ...hs.map(x => x.v));
    const w = 200, h = 18;
    const pts = hs.map((x, i) => {
      const px = (i / (hs.length - 1)) * w;
      const py = h - (x.v / max) * (h - 2) - 1;
      return px.toFixed(1) + ',' + py.toFixed(1);
    }).join(' ');
    el.innerHTML = '<svg width="100%" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none"><polyline fill="none" stroke="#e5a13a" stroke-width="1.5" points="' + pts + '"></polyline></svg>';
  }

  function log(msg) {
    S.log.push(new Date().toLocaleTimeString() + ' ' + msg);
    if (S.log.length > 60) S.log.shift();
    renderLog(); saveLog();
    // AA15：事件回放（保留最近 300 筆，2 秒合併寫入）
    try {
      if (!Array.isArray(S.events)) S.events = [];
      S.events.push({ t: Date.now(), m: String(msg) });
      while (S.events.length > 300) S.events.shift();
      store.setSoon('events', S.events);
    } catch (e) {}
  }
  function saveStats() { store.setSoon('stats', { sent: S.sent, accepted: S.accepted }); }
  // AA10：通知等級（info／warn／success）
  const LV_COLOR = { info: 0x2d6cdf, warn: 0xf0883e, success: 0x3fb950 };
  function notify(title, body, level) {
    if (!S.notify || S.stealth) return;
    const lv = (level === 'warn' || level === 'success') ? level : 'info';
    // AD1：Chrome 要求「使用者互動後」才允許 vibrate / AudioContext，未互動就直接略過（避免 console 紅字）
    let activated = true;
    try { if (navigator.userActivation && typeof navigator.userActivation.hasBeenActive === 'boolean') activated = navigator.userActivation.hasBeenActive; } catch (e) {}
    if (activated) {
      try { if (navigator.vibrate) navigator.vibrate([120]); } catch (e) {}
    }
    try { if (typeof Notification === 'function') { if (Notification.permission === 'granted') new Notification(title, { body: body || '' }); else if (Notification.permission !== 'denied') Notification.requestPermission(); } } catch (e) {}
    if (activated) {
      try { const AC = window.AudioContext || window.webkitAudioContext; if (AC) { const ctx = new AC(); const o = ctx.createOscillator(); o.connect(ctx.destination); o.frequency.value = 880; o.start(); o.stop(ctx.currentTime + 0.12); } } catch (e) {}
    }
    // Q18 / Y12 Webhook 推播（可多個 URL，用逗號或換行分隔；Y17：Telegram；Z4：關鍵字過濾；AA10：Discord embed／ntfy／通用 JSON）
    if (S.webhook) {
      const text = '[' + title + '] ' + (body || '');
      const kws = String(S.webhookFilter || '').split(/[,;]+/).map(x => x.trim()).filter(Boolean);
      if (kws.length && !kws.some(k => text.indexOf(k) >= 0)) return;
      const urls = String(S.webhook).split(/[\s,;]+/).filter(u => /^https?:\/\//i.test(u));
      for (const u of urls) {
        try {
          if (/api\.telegram\.org/i.test(u)) {
            let chatId = '';
            try { chatId = new URL(u).searchParams.get('chat_id') || ''; } catch (e) {}
            const base = u.split('?')[0];
            fetch(base, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'chat_id=' + encodeURIComponent(chatId) + '&text=' + encodeURIComponent(text) });
          } else if (/discord(app)?\.com\/api\/webhooks/i.test(u)) {
            const payload = {
              content: text,
              embeds: [{ title: title, description: body || '', color: LV_COLOR[lv], timestamp: new Date().toISOString() }],
            };
            fetch(u, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
          } else if (/ntfy\.sh\//i.test(u)) {
            const pri = lv === 'warn' ? '4' : lv === 'success' ? '3' : '2';
            fetch(u, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain; charset=utf-8', Title: encodeURIComponent(title), Priority: pri }, body: body || title });
          } else {
            fetch(u, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: text, title: title, body: body || '', level: lv }) });
          }
        } catch (e) {}
      }
    }
  }

  // ── socket 鉤子（me 事件、斷線偵測、c 封包監看）────────────
  (function hookWS() {
    const origSend = WebSocket.prototype.send;
    const seen = new WeakSet();
    WebSocket.prototype.send = function (data) {
      try {
        if (!seen.has(this)) {
          seen.add(this);
          this.addEventListener('message', ev => {
            try {
              if (typeof ev.data !== 'string') return;
              try { nqOnMessage(this, ev.data); } catch (e) {}   // NQ：原生佇列狀態（hello/snap/t/rests/myfr/me）
              if (ev.data.indexOf('42["me"') !== 0) return;   // O2：只 parse me 封包
              const arr = JSON.parse(ev.data.slice(2));
              if (Array.isArray(arr) && arr[0] === 'me' && arr[1] && typeof arr[1] === 'object') {
                const m = arr[1];
                S.me = { left: m.left, total: m.total, canClick: m.canClick, capIn: m.capIn, why: m.why };
                S.meAt = Date.now();
                // Q8 失敗原因（W17：遊戲 why 代碼對應中文＋對應冷卻）
                if (m.why) {
                  S.why = String(m.why);
                  const W = { fast: 10000, slow: 10000, botw: 10000, bot: 300000, check: 15000 };
                  if (W[S.why]) S.tooFastUntil = Math.max(S.tooFastUntil || 0, Date.now() + W[S.why]);
                } else if (m.canClick !== false) S.why = '';
                const mLeft = m.left;
                if (typeof mLeft === 'number') {
                  if (S.lastLeft !== null && mLeft < S.lastLeft) {
                    const d = S.lastLeft - mLeft;
                    const pending = Math.max(0, S.sent - S.accepted);
                    if (d > 0 && d <= 25 && S.running && pending > 0) addAccepted(Math.min(d, pending));
                  }
                  S.lastLeft = mLeft;
                }
                // P4 封禁/停權偵測
                if (m.banMsg && m.banMsg !== S.banNotified) {
                  S.banNotified = m.banMsg;
                  log('P4 封禁/停權: ' + m.banMsg);
                  notify('Claim Your Country', m.banMsg, 'warn');
                  if (S.running) { stop(); status('P4 帳號受限: ' + m.banMsg, true); }
                }
                refreshQuota();
              }
            } catch (e) {}
          });
          this.addEventListener('close', () => { S.wsClosed = true; });
          this.addEventListener('open', () => { S.wsClosed = false; });
        }
        if (typeof data === 'string' && data.startsWith('42["c"')) S.gameSent++;
        try { nqOnSend(this, data); } catch (e) {}   // NQ：原生佇列 ack 對帳
        try { if (!NQ.sock && this.url && /claimcountry\.world\/socket\.io/.test(this.url)) NQ.sock = this; } catch (e) {}   // NQ：投票要用的連線
      } catch (e) {}
      return origSend.apply(this, arguments);
    };
  })();

  function addAccepted(n) {
    S.accepted += n; stat(); saveStats(); refreshBars();
    const now = new Date();
    const hKey = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate() + ' ' + now.getHours();
    const dKey = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
    if (S.hourly.h !== hKey) S.hourly = { h: hKey, n: 0 };
    if (S.daily.d !== dKey) S.daily = { d: dKey, n: 0 };
    S.hourly.n += n; S.daily.n += n;
    store.setSoon('hourly', S.hourly); store.setSoon('daily', S.daily);
    // AB4：每日彙總（保留最近 60 天）
    try {
      if (!Array.isArray(S.dailyStats)) S.dailyStats = [];
      let de = S.dailyStats.find(x => x.d === dKey);
      if (!de) { de = { d: dKey, n: 0 }; S.dailyStats.push(de); while (S.dailyStats.length > 60) S.dailyStats.shift(); }
      de.n += n;
      store.setSoon('dailyStats', S.dailyStats);
    } catch (e) {}
    histAdd(n);
    if (S.guard && S.hourly.n >= S.hourlyCap) { stop(); setCapUntil('hourly'); status('達每小時上限 ' + S.hourlyCap + '，已停止', true); log('U4 每小時上限 ' + S.hourlyCap); notify('Claim Your Country', '每小時上限 ' + S.hourlyCap + ' 已達', 'warn'); }
    if (S.guard && S.daily.n >= S.dailyCap) { stop(); setCapUntil('daily'); status('達每日上限 ' + S.dailyCap + '，已停止', true); log('U4 每日上限 ' + S.dailyCap); notify('Claim Your Country', '每日上限 ' + S.dailyCap + ' 已達', 'warn'); }
  }

  // W19：上限封鎖期（到恢復時間前不允許自動/手動開始，避免自主監看反覆重啟）
  function setCapUntil(kind) {
    const d = new Date();
    if (kind === 'hourly') { d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1); }
    else { d.setHours(24, 0, 0, 0); }
    S.capUntil = d.getTime();
    store.set('capUntil', S.capUntil);
    log('U4 上限已達，' + Math.max(1, Math.ceil((S.capUntil - Date.now()) / 60000)) + ' 分後自動恢復');
  }

  // ── Y21 保持螢幕長亮（Screen Wake Lock API，手機用）──────
  let wakeLock = null;
  async function acquireWake() {
    try {
      if (!S.keepAwake || !S.running) return;
      if (!('wakeLock' in navigator) || wakeLock) return;
      if (document.visibilityState !== 'visible') return;
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
      log('Y21 螢幕保持長亮');
    } catch (e) {}
  }
  function releaseWake() {
    try { if (wakeLock) { wakeLock.release(); wakeLock = null; log('Y21 已釋放螢幕長亮'); } } catch (e) {}
  }
  try {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && S.running) acquireWake();
    });
  } catch (e) {}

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

  // ── 設定持久化 ─────────────────────────────────────
  function bindToggle(id, key) {
    const el = $(id);
    el.onchange = () => { S[key] = el.checked; store.set(key, el.checked); if (key === 'notify' && el.checked) notify('Claim Your Country', '通知已開啟'); };
  }
  bindToggle('cc-h-join', 'autoJoin'); bindToggle('cc-h-switch', 'autoSwitch'); bindToggle('cc-h-next', 'autoNext');
  bindToggle('cc-h-rest', 'humanRest'); bindToggle('cc-h-vote', 'autoVote'); bindToggle('cc-h-notify', 'notify');
  bindToggle('cc-h-rotate', 'rotate'); bindToggle('cc-h-attack', 'attackMode'); bindToggle('cc-h-ally', 'autoAlly');
  bindToggle('cc-h-chat', 'autoChat'); bindToggle('cc-h-allyapply', 'autoAllyApply'); bindToggle('cc-h-allyassist', 'allyAssist');
  bindToggle('cc-h-alien', 'alienMode'); bindToggle('cc-h-alienpause', 'alienPause');
  bindToggle('cc-h-score', 'scoreMode');
  bindToggle('cc-h-stealth', 'stealth');
  bindToggle('cc-h-autorun', 'autoRun');
  bindToggle('cc-h-guard', 'guard');
  bindToggle('cc-h-anti', 'antiDetect');
  bindToggle('cc-h-votesmart', 'voteSmart');
  bindToggle('cc-h-smartdef', 'smartDefend');
  bindToggle('cc-h-adaptive', 'adaptiveDefend');
  bindToggle('cc-h-defonly', 'defendOnly');
  bindToggle('cc-h-autodefend', 'autoDefend');
  bindToggle('cc-h-keepawake', 'keepAwake');
  bindToggle('cc-h-callhelp', 'autoCallHelp');
  bindToggle('cc-h-bounty', 'autoBounty');
  bindToggle('cc-h-defendfirst', 'defendFirst');
  bindToggle('cc-h-patrol', 'patrol');
  bindToggle('cc-h-smartsched', 'smartSchedule');
  bindToggle('cc-h-nq', 'nativeQueue');
  bindToggle('cc-h-gap', 'gapAlloc');
  $('cc-h-keepawake').onchange = () => {
    S.keepAwake = $('cc-h-keepawake').checked; store.set('keepAwake', S.keepAwake);
    if (S.keepAwake && S.running) acquireWake(); else releaseWake();
  };
  function applyStealth() { try { ui.style.opacity = S.stealth ? '0.35' : '1'; mini.style.opacity = S.stealth ? '0.5' : '1'; } catch (e) {} }
  $('cc-h-stealth').onchange = () => { S.stealth = $('cc-h-stealth').checked; store.set('stealth', S.stealth); applyStealth(); };
  applyStealth();
  $('cc-h-cps').oninput = e => { S.cps = +e.target.value; $('cc-h-cpsv').textContent = S.cps; store.set('cps', S.cps); };

  // ── N6 設定匯出/匯入 ───────────────────────────────
  function exportSettings() {
    const o = { cps: S.cps, autoJoin: S.autoJoin, autoSwitch: S.autoSwitch, autoNext: S.autoNext, humanRest: S.humanRest, autoVote: S.autoVote, notify: S.notify, rotate: S.rotate, attackMode: S.attackMode, autoAlly: S.autoAlly, autoChat: S.autoChat, autoAllyApply: S.autoAllyApply, allyAssist: S.allyAssist, alienMode: S.alienMode, alienPause: S.alienPause, scoreMode: S.scoreMode, stealth: S.stealth, autoRun: S.autoRun, guard: S.guard, antiDetect: S.antiDetect, voteSmart: S.voteSmart, smartDefend: S.smartDefend, adaptiveDefend: S.adaptiveDefend, defendOnly: S.defendOnly, autoDefend: S.autoDefend, keepAwake: S.keepAwake, autoCallHelp: S.autoCallHelp, smartSchedule: S.smartSchedule, countryAllow: S.countryAllow, countryDeny: S.countryDeny, webhookFilter: S.webhookFilter, hourlyCap: S.hourlyCap, dailyCap: S.dailyCap, webhook: S.webhook, schedule: S.schedule };
    const s = JSON.stringify(o);
    try { navigator.clipboard.writeText(s); } catch (e) {}
    log('N6 匯出: ' + s);
    try { prompt('設定 JSON（已複製到剪貼簿）', s); } catch (e) {}
  }
  function importSettings() {
    let s = null;
    try { s = prompt('貼上設定 JSON（支援備份檔）'); } catch (e) {}
    if (!s) return;
    try {
      try { store.flushNow(); } catch (e) {}
      const raw = JSON.parse(s);
      // Q4：支援 P9 備份檔（{version, settings, stats, hist}）與 N6 純設定
      const o = raw.settings || raw;
      for (const k of ['cps', 'autoJoin', 'autoSwitch', 'autoNext', 'humanRest', 'autoVote', 'notify', 'rotate', 'attackMode', 'autoAlly', 'autoChat', 'autoAllyApply', 'allyAssist', 'alienMode', 'alienPause', 'scoreMode', 'stealth', 'autoRun', 'guard', 'antiDetect', 'voteSmart', 'smartDefend', 'adaptiveDefend', 'defendOnly', 'autoDefend', 'keepAwake', 'autoCallHelp', 'smartSchedule', 'countryAllow', 'countryDeny', 'webhookFilter', 'hourlyCap', 'dailyCap', 'webhook', 'schedule']) {
        if (k in o) { S[k] = o[k]; store.set(k, o[k]); }
      }
      if (raw.stats) {
        S.sent = raw.stats.sent || 0; S.accepted = raw.stats.accepted || 0;
        if (raw.stats.hourly) S.hourly = raw.stats.hourly;
        if (raw.stats.daily) S.daily = raw.stats.daily;
        store.set('stats', { sent: S.sent, accepted: S.accepted });
        store.set('hourly', S.hourly); store.set('daily', S.daily);
      }
      if (Array.isArray(raw.hist)) store.set('hist', raw.hist);
      $('cc-h-cps').value = S.cps; $('cc-h-cpsv').textContent = S.cps;
      const map = { 'cc-h-join': 'autoJoin', 'cc-h-switch': 'autoSwitch', 'cc-h-next': 'autoNext', 'cc-h-rest': 'humanRest', 'cc-h-vote': 'autoVote', 'cc-h-notify': 'notify', 'cc-h-rotate': 'rotate', 'cc-h-attack': 'attackMode', 'cc-h-ally': 'autoAlly', 'cc-h-chat': 'autoChat', 'cc-h-allyapply': 'autoAllyApply', 'cc-h-allyassist': 'allyAssist', 'cc-h-alien': 'alienMode', 'cc-h-alienpause': 'alienPause' };
      for (const id in map) { const el = $(id); if (el) el.checked = !!S[map[id]]; }
      refreshBars(); renderHist(); stat();
      log('N6 已匯入' + (raw.stats ? '（含統計/歷史）' : '設定'));
    } catch (e) { log('N6 匯入失敗'); }
  }
  $('cc-h-exp').onclick = exportSettings;
  $('cc-h-imp').onclick = importSettings;

  // ── AB3 多設定檔（存／讀整組設定，含國家名單、排程）────
  const PROFILE_KEYS = ['cps', 'autoJoin', 'autoSwitch', 'autoNext', 'humanRest', 'autoVote', 'notify', 'rotate', 'attackMode', 'autoAlly', 'autoChat', 'autoAllyApply', 'allyAssist', 'alienMode', 'alienPause', 'scoreMode', 'stealth', 'autoRun', 'guard', 'antiDetect', 'voteSmart', 'smartDefend', 'adaptiveDefend', 'defendOnly', 'autoDefend', 'keepAwake', 'autoCallHelp', 'autoBounty', 'defendFirst', 'patrol', 'smartSchedule', 'nativeQueue', 'gapAlloc', 'countryAllow', 'countryDeny', 'webhookFilter', 'hourlyCap', 'dailyCap', 'webhook', 'schedule'];
  const PROFILE_UI = { 'cc-h-join': 'autoJoin', 'cc-h-switch': 'autoSwitch', 'cc-h-next': 'autoNext', 'cc-h-rest': 'humanRest', 'cc-h-vote': 'autoVote', 'cc-h-notify': 'notify', 'cc-h-rotate': 'rotate', 'cc-h-attack': 'attackMode', 'cc-h-ally': 'autoAlly', 'cc-h-chat': 'autoChat', 'cc-h-allyapply': 'autoAllyApply', 'cc-h-allyassist': 'allyAssist', 'cc-h-alien': 'alienMode', 'cc-h-alienpause': 'alienPause', 'cc-h-score': 'scoreMode', 'cc-h-stealth': 'stealth', 'cc-h-autorun': 'autoRun', 'cc-h-guard': 'guard', 'cc-h-anti': 'antiDetect', 'cc-h-votesmart': 'voteSmart', 'cc-h-smartdef': 'smartDefend', 'cc-h-adaptive': 'adaptiveDefend', 'cc-h-defonly': 'defendOnly', 'cc-h-autodefend': 'autoDefend', 'cc-h-keepawake': 'keepAwake', 'cc-h-callhelp': 'autoCallHelp', 'cc-h-bounty': 'autoBounty', 'cc-h-defendfirst': 'defendFirst', 'cc-h-patrol': 'patrol', 'cc-h-smartsched': 'smartSchedule', 'cc-h-nq': 'nativeQueue', 'cc-h-gap': 'gapAlloc' };
  function snapshotSettings() { const o = {}; for (const k of PROFILE_KEYS) o[k] = S[k]; return o; }
  function applySnapshot(o) {
    for (const k of PROFILE_KEYS) if (k in o) { S[k] = o[k]; store.set(k, o[k]); }
    try { $('cc-h-cps').value = S.cps; $('cc-h-cpsv').textContent = S.cps; } catch (e) {}
    for (const id in PROFILE_UI) { const el = $(id); if (el) el.checked = !!S[PROFILE_UI[id]]; }
    try { refreshBars(); stat(); } catch (e) {}
  }
  function showProfiles() {
    const names = Object.keys(S.profiles || {});
    let sel = null;
    try { sel = prompt('AB3 設定檔：輸入名稱＝載入（現有：' + (names.join('、') || '無') + '）；留空＝新增／覆蓋目前設定', ''); } catch (e) {}
    if (sel === null) return;
    sel = String(sel).trim();
    if (sel) {
      const p = (S.profiles || {})[sel];
      if (!p) { log('AB3 找不到設定檔 ' + sel); return; }
      applySnapshot(p);
      log('AB3 已載入設定檔 ' + sel);
      return;
    }
    let name = null;
    try { name = prompt('AB3 新設定檔名稱', '設定' + (names.length + 1)); } catch (e) {}
    if (!name) return;
    name = String(name).trim();
    if (!S.profiles) S.profiles = {};
    S.profiles[name] = snapshotSettings();
    store.set('profiles', S.profiles);
    log('AB3 已儲存設定檔 ' + name);
  }
  $('cc-h-profiles').onclick = showProfiles;
  // AC1／AC4：桌面版系統匣呼叫的鉤子
  try {
    window.__ccLoadProfile = n => {
      const p = (S.profiles || {})[n];
      if (!p) return false;
      applySnapshot(p);
      log('AC1 載入設定檔 ' + n);
      return true;
    };
    window.__ccPanic = () => {
      try { stop(); } catch (e) {}
      S.manualStop = true; S.autoRun = false; S.defendOnly = true;
      store.set('autoRun', false); store.set('defendOnly', true);
      try { const a = $('cc-h-autorun'); if (a) a.checked = false; const d = $('cc-h-defonly'); if (d) d.checked = true; } catch (e) {}
      log('AC4 緊急停止：已停止＋關閉自動開始＋開啟只守');
      try { status('緊急停止'); } catch (e) {}
      return true;
    };
  } catch (e) {}

  // ── M10 CSV 匯出 ──────────────────────────────────
  function exportCSV() {
    const rows = [['time', 'event']];
    for (const l of S.log) { const i = l.indexOf(' '); rows.push([l.slice(0, i), l.slice(i + 1)]); }
    rows.push(['stats', 'sent=' + S.sent + ' accepted=' + S.accepted + ' hourly=' + S.hourly.n + ' daily=' + S.daily.n]);
    // AB8：CSV 也匯出事件回放
    for (const e of (S.events || []).slice(-200)) rows.push([new Date(e.t).toISOString(), String(e.m).replace(/[",\n]/g, ' ')]);
    // Y11：順便匯出每小時歷史與佔領紀錄
    for (const h of (store.get('hist', []) || [])) rows.push(['hour', h.h + ' ' + h.n]);
    for (const c of (S.claims || [])) rows.push(['claim', new Date(c.t).toISOString() + ' ' + (c.name || '?') + ' hold=' + (c.v === null || c.v === undefined ? '?' : c.v) + '%']);
    const csv = '\uFEFF' + rows.map(r => r.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    try { const blob = new Blob([csv], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cc-helper-log.csv'; a.click(); } catch (e) {}
    log('M10 CSV 已匯出');
  }
  $('cc-h-csv').onclick = exportCSV;

  // ── M11 自訂快捷鍵 ─────────────────────────────────
  function editKeys() {
    let s = null;
    try { s = prompt('三個鍵（開關,暫停,加入），例：F4,F8,F9', S.keys.toggle + ',' + S.keys.pause + ',' + S.keys.join); } catch (e) {}
    if (!s) return;
    const p = s.split(',').map(x => x.trim()).filter(Boolean);
    if (p.length === 3) { S.keys = { toggle: p[0], pause: p[1], join: p[2] }; store.set('keys', S.keys); log('M11 快捷鍵 → ' + p.join('/')); }
  }
  $('cc-h-keys').onclick = editKeys;

  // ── P1 重置計數 ────────────────────────────────────
  function resetCounters() {
    // O22：先把待寫入 flush 掉，避免舊計數在 2 秒後蓋回剛重置的 0
    try { store.flushNow(); } catch (e) {}
    S.hourly = { h: '', n: 0 }; S.daily = { d: '', n: 0 };
    S.sent = 0; S.accepted = 0;
    S.capUntil = 0; store.set('capUntil', 0);
    store.set('hourly', S.hourly); store.set('daily', S.daily); saveStats();
    try { store.set('hist', []); } catch (e) {}
    try { store.flushNow(); } catch (e) {}
    refreshBars(); renderHist(); stat();
    log('P1 計數已重置');
  }
  $('cc-h-reset').onclick = resetCounters;

  // ── P8 查看全部日誌（AC5：附環境資訊）───────────────
  function envLine() {
    try {
      return '# v' + VERSION + ' | ' + navigator.platform + ' | ' + (navigator.userAgent || '').slice(0, 120) + ' | events=' + (S.events || []).length + ' | profiles=' + Object.keys(S.profiles || {}).join(',');
    } catch (e) { return '# v' + VERSION; }
  }
  function showLogAll() {
    const s = envLine() + '\n' + S.log.join('\n');
    try { navigator.clipboard.writeText(s); } catch (e) {}
    try { prompt('完整日誌（已複製）', s); } catch (e) {}
  }
  $('cc-h-logall').onclick = showLogAll;

  // ── P14 診斷模式 ───────────────────────────────────
  function diag() {
    const d = { version: VERSION, url: location.href, running: S.running, paused: S.paused, pauseReason: S.pauseReason, sent: S.sent, accepted: S.accepted, hourly: S.hourly, daily: S.daily, me: S.me, myName: S.myName, hold: S.hold, holdSrc: S.holdSrc, alien: { active: alienActive(), left: alienClicksLeft(), sent: S.alienSent, mode: S.alienMode, pause: S.alienPause }, env: envLine(), profiles: Object.keys(S.profiles || {}), preset: S.preset, events: (S.events || []).length, nq: (NQ.ready ? { by: NQ.by, nation: NQ.nation, team: nqTeamId(), sent: NQ.sent, paid: NQ.paid, pending: NQ.pending.length, seq: NQ.seq, ack: NQ.ack, uncertain: NQ.uncertain, rk: NQ.mt && NQ.mt.me ? NQ.mt.me.rk : null, rank: NQ.mt && NQ.mt.me ? NQ.mt.me.rank : null, stats: NQ.mt && NQ.mt.me ? NQ.mt.me.stats : null, votes: NQ.votes ? { on: NQ.votes.on, t: NQ.votes.t, need: NQ.votes.need, my: NQ.votes.my } : null, drifts: NQ.drifts ? NQ.drifts.size : 0, fronts: NQ.fronts ? { a: (NQ.fronts.a || []).length, d: (NQ.fronts.d || []).length, am: NQ.fronts.am, dm: NQ.fronts.dm } : null, bounty: NQ.bounty ? NQ.bounty.i : null, season: NQ.season ? { n: NQ.season.n, endsAt: NQ.season.endsAt } : null } : null), log: S.log.slice(-10) };
    const s = JSON.stringify(d, null, 1);
    try { navigator.clipboard.writeText(s); } catch (e) {}
    try { prompt('診斷資訊（已複製）', s); } catch (e) {}
    log('P14 診斷已輸出');
  }
  $('cc-h-diag').onclick = diag;

  // ── P13 自測 ───────────────────────────────────────
  function selfTest() {
    const r = [];
    const ok = (n, c) => r.push((c ? 'PASS ' : 'FAIL ') + n);
    ok('panel', !!document.getElementById('cc-helper-ui'));
    ok('quota', !!document.getElementById('cc-h-quota'));
    ok('bars', !!document.getElementById('cc-h-bars'));
    ok('hist', !!document.getElementById('cc-h-hist'));
    ok('toggles', !!document.getElementById('cc-h-chat') && !!document.getElementById('cc-h-allyassist'));
    ok('buttons', !!document.getElementById('cc-h-reset') && !!document.getElementById('cc-h-diag') && !!document.getElementById('cc-h-selftest') && !!document.getElementById('cc-h-backup'));
    ok('storage', (function () { try { localStorage.setItem('c c h:t', '1'); localStorage.removeItem('c c h:t'); return true; } catch (e) { return false; } })());
    ok('claim', !!findClaimBtn());
    const pass = r.filter(x => x.indexOf('PASS') === 0).length;
    log('P13 自測 ' + pass + '/' + r.length + ' PASS');
    if (pass < r.length) log('P13 FAIL: ' + r.filter(x => x.indexOf('FAIL') === 0).join(', '));
  }
  $('cc-h-selftest').onclick = selfTest;

  // ── P9 備份檔下載（設定＋統計）─────────────────────
  function backupDownload() {
    const o = { version: VERSION, settings: { cps: S.cps, autoJoin: S.autoJoin, autoSwitch: S.autoSwitch, autoNext: S.autoNext, humanRest: S.humanRest, autoVote: S.autoVote, notify: S.notify, rotate: S.rotate, attackMode: S.attackMode, autoAlly: S.autoAlly, autoChat: S.autoChat, autoAllyApply: S.autoAllyApply, allyAssist: S.allyAssist }, stats: { sent: S.sent, accepted: S.accepted, hourly: S.hourly, daily: S.daily }, hist: store.get('hist', []) };
    try {
      const blob = new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cc-helper-backup.json'; a.click();
    } catch (e) {}
    log('P9 備份已下載');
  }
  $('cc-h-backup').onclick = backupDownload;

  // ── Q18 Webhook 設定 ───────────────────────────────
  function editWebhook() {
    let s = null;
    try { s = prompt('Webhook URL（可多個，逗號分隔；Discord 直接貼，Telegram 貼含 chat_id 的 sendMessage URL）', S.webhook || ''); } catch (e) {}
    if (s === null) return;
    S.webhook = s.trim(); store.set('webhook', S.webhook);
    let f = null;
    try { f = prompt('（Z4）只推含這些關鍵字的事件（逗號分隔，留空=全部）', S.webhookFilter || ''); } catch (e) {}
    if (f !== null) { S.webhookFilter = f.trim(); store.set('webhookFilter', S.webhookFilter); }
    log(S.webhook ? 'Q18 Webhook 已設定' + (S.webhookFilter ? '（過濾：' + S.webhookFilter + '）' : '') : 'Q18 Webhook 已關閉');
  }
  $('cc-h-hook').onclick = editWebhook;

  // ── Q23 時段排程 ───────────────────────────────────
  function editSchedule() {
    let s = null;
    try { s = prompt('排程時段（HH:MM-HH:MM，例 09:00-23:00，留空=不限）', S.schedule || ''); } catch (e) {}
    if (s === null) return;
    S.schedule = s.trim(); store.set('schedule', S.schedule);
    log(S.schedule ? 'Q23 排程 → ' + S.schedule : 'Q23 排程已關閉');
  }
  $('cc-h-sched').onclick = editSchedule;
  function inSchedule() {
    if (!S.schedule) return true;
    const m = S.schedule.match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
    if (!m) return true;
    const now = new Date(); const cur = now.getHours() * 60 + now.getMinutes();
    const a = +m[1] * 60 + +m[2], b = +m[3] * 60 + +m[4];
    return a <= b ? (cur >= a && cur < b) : (cur >= a || cur < b);
  }
  // AA14 智慧排程：排程外但正在 Frenzy／外星人事件 → 破例放行
  function scheduleAllowed() {
    if (inSchedule()) return true;
    if (!S.smartSchedule) return false;
    try {
      if (S.frenzy) return true;
      if (document.querySelector('button.chip.event.aliens') || document.querySelector('.alien-ov.show')) return true;
    } catch (e) {}
    return false;
  }

  // ── AA9 國家白／黑名單 ─────────────────────────────
  function editCountryFilter() {
    let a = null;
    try { a = prompt('AA9 白名單：只打這些國家（逗號分隔，留空＝全部）', S.countryAllow || ''); } catch (e) {}
    if (a === null) return;
    S.countryAllow = a.trim(); store.set('countryAllow', S.countryAllow);
    let d = null;
    try { d = prompt('AA9 黑名單：絕不打這些國家（逗號分隔，留空＝無）', S.countryDeny || ''); } catch (e) {}
    if (d === null) return;
    S.countryDeny = d.trim(); store.set('countryDeny', S.countryDeny);
    log('AA9 國家名單 白=' + (S.countryAllow || '全部') + ' 黑=' + (S.countryDeny || '無'));
  }
  $('cc-h-filter').onclick = editCountryFilter;

  // ── AA13 各國控制度清單 ─────────────────────────────
  let nationsBox = null;
  async function showNations() {
    try { if (nationsBox) { nationsBox.remove(); nationsBox = null; return; } } catch (e) {}
    let rows = [];
    try { rows = await openAttackList(); } catch (e) {}
    if (!rows || !rows.length) { log('AA13 沒有國家清單（先開「被攻擊中」）'); return; }
    const items = rows.map(r => ({ name: nmOf(r), ctrl: ctrlOf(r), hot: hotOf(r) }));
    try { closeAttackList(); } catch (e) {}
    items.sort((a, b) => a.ctrl - b.ctrl);
    const box = document.createElement('div');
    box.id = 'cc-h-nations-box';
    box.style.cssText = 'position:fixed;top:70px;right:8px;z-index:2147483647;background:rgba(14,16,22,.96);color:#e8e8e8;font:12px/1.5 system-ui,sans-serif;padding:8px 10px;border-radius:10px;border:1px solid #2a2f3a;width:210px;max-height:60vh;overflow:auto;box-shadow:0 4px 18px rgba(0,0,0,.5)';
    box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><b>各國控制度（' + items.length + '）</b><span id="cc-h-nations-x" style="cursor:pointer;color:#889">✕</span></div>' +
      items.map((it, i) => '<div data-i="' + i + '" class="cc-h-nrow" style="display:flex;justify-content:space-between;gap:6px;padding:2px 4px;border-radius:4px;cursor:pointer"><span>' + it.name + '</span><span style="color:' + (it.ctrl <= 30 ? '#3fb950' : it.ctrl <= 70 ? '#e5a13a' : '#f85149') + '">' + it.ctrl + '%' + (it.hot ? ' · ' + it.hot : '') + '</span></div>').join('');
    document.documentElement.appendChild(box);
    nationsBox = box;
    box.querySelector('#cc-h-nations-x').onclick = () => { box.remove(); nationsBox = null; };
    box.querySelectorAll('.cc-h-nrow').forEach(el => {
      el.onclick = async () => {
        const it = items[+el.dataset.i];
        try {
          const rs = await openAttackList();
          const row = rs && rs.find(r => nmOf(r) === it.name);
          if (row) { row.click(); await sleep(250); await waitForEl('.claim', 1200); }
          closeAttackList();
          log('AA13 選國 → ' + it.name + ' (' + it.ctrl + '%)');
        } catch (e) { log('AA13 選國失敗'); }
      };
    });
    log('AA13 各國清單 ' + items.length + ' 國');
  }
  $('cc-h-nations').onclick = showNations;

  // ── AA15 事件回放 ───────────────────────────────────
  let replayBox = null;
  function showReplay() {
    try { if (replayBox) { replayBox.remove(); replayBox = null; return; } } catch (e) {}
    const ev = (S.events || []).slice(-120);
    const box = document.createElement('div');
    box.id = 'cc-h-replay-box';
    box.style.cssText = 'position:fixed;bottom:16px;right:8px;z-index:2147483647;background:rgba(14,16,22,.96);color:#e8e8e8;font:11px/1.5 system-ui,sans-serif;padding:8px 10px;border-radius:10px;border:1px solid #2a2f3a;width:260px;max-height:45vh;overflow:auto;box-shadow:0 4px 18px rgba(0,0,0,.5)';
    const lines = ev.map(e => {
      const d = new Date(e.t);
      const hh = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
      return '<div><span style="color:#8a94a6">' + hh + '</span> ' + String(e.m).replace(/[<>&]/g, '') + '</div>';
    }).join('');
    box.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px"><b>事件回放（' + ev.length + '）</b><span><span id="cc-h-replay-dl" style="cursor:pointer;color:#6cf;margin-right:8px">下載</span><span id="cc-h-replay-x" style="cursor:pointer;color:#889">✕</span></span></div>' + (lines || '<div style="color:#667">尚無事件</div>');
    document.documentElement.appendChild(box);
    replayBox = box;
    box.querySelector('#cc-h-replay-x').onclick = () => { box.remove(); replayBox = null; };
    box.querySelector('#cc-h-replay-dl').onclick = () => {
      try {
        const dump = { version: VERSION, at: new Date().toISOString(), state: { running: S.running, hourly: S.hourly, daily: S.daily, hold: S.hold, myName: S.myName, why: S.why, capUntil: S.capUntil }, events: ev };
        const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'cc-helper-replay-' + Date.now() + '.json';
        a.click();
        log('AA15 已下載事件回放');
      } catch (e) {}
    };
  }
  $('cc-h-replay').onclick = showReplay;

  // ── Q29 統計表 ─────────────────────────────────────
  function showStats() {
    const hist = store.get('hist', []) || [];
    const lines = ['每小時歷史（最多 12 筆）'];
    for (const h of hist) lines.push('  ' + h.h + '  ' + h.n);
    lines.push('');
    lines.push('目前：已送 ' + S.sent + ' / 計入 ' + S.accepted + ' (' + (S.sent ? Math.min(100, Math.round(S.accepted / S.sent * 100)) : 0) + '%)');
    lines.push('小時 ' + S.hourly.n + '/' + S.hourlyCap + ' · 每日 ' + S.daily.n + '/' + S.dailyCap);
    // AB4 每日彙總（最近 7 天）
    try {
      const ds = (S.dailyStats || []).slice(-7);
      if (ds.length) {
        lines.push('');
        lines.push('每日彙總（最近 ' + ds.length + ' 天）');
        for (const d of ds) lines.push('  ' + d.d + '  ' + d.n);
      }
    } catch (e) {}
    // AB7 事件筆數
    try { lines.push('事件回放保留 ' + (S.events || []).length + ' 筆'); } catch (e) {}
    // AD5 懸賞紀錄
    try {
      if (S.bounty && bountyActive()) lines.push('懸賞進行中：' + (S.bounty.name || '?') + '（剩 ' + bountyLeft() + '）');
      const bl = (S.bountyLog || []).slice(-8);
      if (bl.length) {
        lines.push('');
        lines.push('懸賞紀錄（最近 ' + bl.length + ' 筆）');
        for (const b of bl) lines.push('  ' + new Date(b.t).toLocaleString() + '  ' + b.name + '  ' + (b.result === 'joined' ? '已加入' : '已結束'));
      }
    } catch (e) {}
    // W3 外星人週期統計
    const ah = S.alienHist || [];
    if (ah.length >= 2) {
      const gaps = []; for (let i = 1; i < ah.length; i++) gaps.push(ah[i] - ah[i - 1]);
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      lines.push('');
      lines.push('外星人入侵 ' + ah.length + ' 次，平均間隔 ' + Math.round(avg / 60000) + ' 分，下次約 ' + new Date(ah[ah.length - 1] + avg).toLocaleTimeString());
    }
    // Z6 目標切換紀錄（最近 5 筆）
    const sw = S.switchLog || [];
    if (sw.length) {
      lines.push('');
      lines.push('最近目標切換：');
      for (const s of sw.slice(-5)) lines.push('  ' + new Date(s.t).toLocaleTimeString() + '  ' + (s.name || '?') + '  ' + (s.why || ''));
    }
    // X5/X10 佔領紀錄與成功率
    const cs = S.claims || [];
    if (cs.length) {
      lines.push('');
      lines.push('佔領成功 ' + cs.length + ' 次' + (S.engage ? '（成功率 ' + Math.round(cs.length / S.engage * 100) + '%，交戰 ' + S.engage + ' 次）' : ''));
      for (const c of cs.slice(-5)) lines.push('  ' + new Date(c.t).toLocaleTimeString() + '  ' + (c.name || '?') + '  控制度 ' + (c.v === null || c.v === undefined ? '?' : c.v + '%'));
    }
    // Y4 事件日曆：Frenzy 平均間隔（約 3 小時）→ 下次預估
    const fh = S.frenzyHist || [];
    if (fh.length >= 2) {
      const gaps = []; for (let i = 1; i < fh.length; i++) gaps.push(fh[i] - fh[i - 1]);
      const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
      lines.push('⚡ 狂熱 ' + fh.length + ' 次，平均間隔 ' + Math.round(avg / 60000) + ' 分，下次約 ' + new Date(fh[fh.length - 1] + avg).toLocaleTimeString());
    }
    // X6 任務進度（Tap 300 / Tap 800）
    lines.push('');
    lines.push('今日點擊 ' + S.daily.n + '（任務 300：' + Math.min(100, Math.round(S.daily.n / 300 * 100)) + '%，800：' + Math.min(100, Math.round(S.daily.n / 800 * 100)) + '%）');
    // O15 任務面板真實進度
    if (S.missions && S.missions.length) { lines.push('任務面板：'); for (const m of S.missions) lines.push('  ' + m); }
    if (S.myCountries) lines.push('持有國數 ' + S.myCountries + '（速度上限 ' + (S.myCountries >= 30 ? 4 : S.myCountries >= 20 ? 5 : S.myCountries >= 10 ? 6 : 8) + '/s）');
    const text = lines.join('\n');
    try { navigator.clipboard.writeText(text); } catch (e) {}
    try { prompt('統計（已複製）', text); } catch (e) {}
  }
  $('cc-h-stats').onclick = showStats;

  // ── Q25 一鍵回報 issue ─────────────────────────────
  function reportIssue() {
    const d = { version: VERSION, url: location.href, running: S.running, paused: S.paused, pauseReason: S.pauseReason, sent: S.sent, accepted: S.accepted, hourly: S.hourly, daily: S.daily, me: S.me, why: S.why, alien: { active: alienActive(), left: alienClicksLeft(), sent: S.alienSent }, log: S.log.slice(-15) };
    const body = '```json\n' + JSON.stringify(d, null, 1) + '\n```\n\n（請描述發生什麼事）';
    const url = 'https://github.com/js0935/claimcountry-helper/issues/new?title=' + encodeURIComponent('[bug] ') + '&body=' + encodeURIComponent(body);
    try { window.open(url, '_blank'); } catch (e) {}
    log('Q25 已開啟 issue 草稿');
  }
  $('cc-h-report').onclick = reportIssue;

  // ── X8 自訂上限 ────────────────────────────────────
  function editCaps() {
    let s = null;
    try { s = prompt('每小時上限,每日上限（例 150,500）', S.hourlyCap + ',' + S.dailyCap); } catch (e) {}
    if (!s) return;
    const p = s.split(',').map(x => parseInt(x.trim(), 10)).filter(n => n > 0);
    if (p.length === 2) { S.hourlyCap = p[0]; S.dailyCap = p[1]; store.set('hourlyCap', S.hourlyCap); store.set('dailyCap', S.dailyCap); refreshBars(); log('X8 上限 → ' + S.hourlyCap + '/' + S.dailyCap); }
  }
  $('cc-h-caps').onclick = editCaps;

  // ── Y10 設定預設組（預設 → 保守 → 激進）─────────────
  const PRESETS = {
    '預設': { cps: 4, humanRest: true, antiDetect: true, guard: true, autoRun: false, alienPause: false, defendOnly: false },
    '保守': { cps: 2, humanRest: true, antiDetect: true, guard: true, autoRun: true, alienPause: true, defendOnly: false },
    '激進': { cps: 8, humanRest: false, antiDetect: false, guard: false, autoRun: true, alienPause: false, defendOnly: false },
    '只守': { cps: 4, humanRest: true, antiDetect: true, guard: true, autoRun: true, alienPause: true, defendOnly: true },
    'Frenzy 衝刺': { cps: 8, humanRest: false, antiDetect: false, guard: false, autoRun: true, alienPause: false, defendOnly: false }
  };
  const PRESET_ORDER = ['預設', '保守', '激進', '只守', 'Frenzy 衝刺'];
  const PRESET_LABEL = { '預設': 'Default', '保守': 'Safe', '激進': 'Aggressive', '只守': 'Defend only', 'Frenzy 衝刺': 'Frenzy rush' };
  const presetLabel = n => (LANG.startsWith('zh') ? n : (PRESET_LABEL[n] || n));
  function applyPreset(name) {
    const p = PRESETS[name]; if (!p) return;
    for (const k in p) { S[k] = p[k]; store.set(k, p[k]); }
    S.preset = name; store.set('preset', name);
    $('cc-h-cps').value = S.cps; $('cc-h-cpsv').textContent = S.cps;
    const map = { 'cc-h-rest': 'humanRest', 'cc-h-anti': 'antiDetect', 'cc-h-guard': 'guard', 'cc-h-autorun': 'autoRun', 'cc-h-alienpause': 'alienPause', 'cc-h-defonly': 'defendOnly' };
    for (const id in map) { const el = $(id); if (el) el.checked = !!S[map[id]]; }
    $('cc-h-preset').textContent = presetLabel(name);
    log('Y10 套用預設：' + name + '（cps ' + S.cps + '）');
  }
  $('cc-h-preset').textContent = presetLabel(S.preset || '預設');
  $('cc-h-preset').onclick = () => {
    const i = PRESET_ORDER.indexOf(S.preset || '預設');
    applyPreset(PRESET_ORDER[(i + 1) % PRESET_ORDER.length]);
  };

  // ── P15 每小時歷史圖（W4 月輪轉 + W11 SVG 折線）────────
  function histAdd(n) {
    try {
      const now = new Date();
      const monthKey = now.getFullYear() + '-' + (now.getMonth() + 1);
      const key = monthKey + '-' + now.getDate() + ' ' + now.getHours();
      const curMonth = store.get('histMonth', monthKey);
      let hist = store.get('hist', []) || [];
      if (curMonth !== monthKey) {
        if (hist.length) {
          const months = store.get('histMonths', {}) || {};
          months[curMonth] = hist;
          const keys = Object.keys(months).sort();
          while (keys.length > 12) delete months[keys.shift()];
          store.set('histMonths', months);
        }
        hist = [];
        store.set('histMonth', monthKey);
        store.set('hist', hist);
      }
      let e = hist.find(x => x.h === key);
      if (!e) { e = { h: key, n: 0 }; hist.push(e); }
      e.n += n;
      while (hist.length > 168) hist.shift();
      store.setSoon('hist', hist);
      renderHist();
    } catch (e) {}
  }
  // AA8：168 小時歷史折線（顯示最近 48 小時＋合計／峰值，滑過點看數值）
  function renderHist() {
    const el = $('cc-h-hist'); if (!el) return;
    const all = store.get('hist', []) || [];
    const hist = all.slice(-48);
    if (!hist.length) { el.innerHTML = ''; return; }
    const max = Math.max(1, ...hist.map(x => x.n));
    const sum = hist.reduce((a, x) => a + x.n, 0);
    const peak = hist.reduce((a, x) => (x.n > a.n ? x : a), hist[0]);
    const w = 200, h = 30;
    const pt = (x, i) => {
      const px = hist.length === 1 ? w / 2 : (i / (hist.length - 1)) * w;
      const py = h - (x.n / max) * (h - 4) - 2;
      return [px.toFixed(1), py.toFixed(1)];
    };
    const pts = hist.map((x, i) => pt(x, i).join(',')).join(' ');
    const area = '0,' + h + ' ' + pts + ' ' + w + ',' + h;
    el.innerHTML = '<svg width="100%" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
      '<polygon fill="rgba(63,185,80,.18)" points="' + area + '"></polygon>' +
      '<polyline fill="none" stroke="#3a6" stroke-width="1.5" points="' + pts + '"></polyline>' +
      hist.map((x, i) => { const p = pt(x, i); return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.5" fill="#6f9"><title>' + x.h + '  ' + x.n + '</title></circle>'; }).join('') +
      '</svg>' +
      '<div style="font-size:10px;opacity:.75;margin-top:2px">最近 ' + hist.length + ' 小時合計 ' + sum + ' · 峰值 ' + peak.n + '（' + peak.h + '）</div>';
    try { renderDaily(); } catch (e) {}
  }

  // AD7：每日彙總折線（最近 14 天）
  function renderDaily() {
    const el = $('cc-h-dhist'); if (!el) return;
    const ds = (S.dailyStats || []).slice(-14);
    if (ds.length < 2) { el.innerHTML = ''; return; }
    const max = Math.max(1, ...ds.map(x => x.n));
    const w = 200, h = 22;
    const px = i => ((i / (ds.length - 1)) * w).toFixed(1);
    const py = x => (h - (x.n / max) * (h - 3) - 1.5).toFixed(1);
    const pts = ds.map((x, i) => px(i) + ',' + py(x)).join(' ');
    el.innerHTML = '<svg width="100%" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">' +
      '<polyline fill="none" stroke="#2d6cdf" stroke-width="1.4" points="' + pts + '"></polyline>' +
      ds.map((x, i) => '<circle cx="' + px(i) + '" cy="' + py(x) + '" r="1.4" fill="#6cf"><title>' + x.d + '  ' + x.n + '</title></circle>').join('') +
      '</svg>';
  }

  // ── P11 主題跟隨（亮/暗）───────────────────────────
  function applyTheme() {
    try {
      const light = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
      ui.style.background = light ? 'rgba(248,249,251,.97)' : 'rgba(14,16,22,.94)';
      ui.style.color = light ? '#1c1e24' : '#e8e8e8';
      ui.style.borderColor = light ? '#c9ced8' : '#2a2f3a';
    } catch (e) {}
  }
  try { window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme); } catch (e) {}
  applyTheme();

  // P2：多語系「我的國家」按鈕比對
  function openMyCountry() {
    const b = qButtons().find(x => /我的國家|我的国家|My country|自国|내 나라|Моя страна|Mein Land|Mon pays|Mi país|Meu país|بلدي|Mój kraj|Ülkem|Il mio paese/i.test(x.textContent || ''));
    if (b) { b.click(); invalidateButtons(); return true; }
    return false;
  }
  $('cc-h-open').onclick = openMyCountry;

  addEventListener('keydown', e => {
    if (e.key === S.keys.toggle) { e.preventDefault(); toggle(); }
    else if (e.key === S.keys.pause) { e.preventDefault(); S.paused = !S.paused; log(S.paused ? '暫停' : '繼續'); stat(); }
    else if (e.key === S.keys.join) { e.preventDefault(); S.autoJoin = !S.autoJoin; $('cc-h-join').checked = S.autoJoin; store.set('autoJoin', S.autoJoin); log('autoJoin=' + S.autoJoin); }
  }, true);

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

  // ── P18 外星人入侵模式 ─────────────────────────────
  function alienActive() {
    return !!document.querySelector('.alien-ov.show') || !!document.querySelector('button.chip.event.aliens') || (document.body && document.body.classList.contains('invading')) || !!(NQ.ready && nqAlienOn());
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
  let alienErrLogged = false;
  function alienStep() {
    // NQ：外星人入侵中 → 原生佇列直接打母艦（jr(9999)），不用開 overlay、不用點 DOM ship
    if (S.nativeQueue && NQ.ready && nqAlienOn() && nqAlienTap()) { S.alienSent++; alienErrLogged = false; return 'clicked'; }
    const ov = document.querySelector('.alien-ov');
    if (!ov || !ov.classList.contains('show')) {
      const pill = document.querySelector('button.alien-pill');
      if (pill && pill.offsetParent !== null) { pill.click(); return 'open'; }
      if (!alienErrLogged) { alienErrLogged = true; log('外星人模式：無法攻擊（' + (NQ.alienErr || '找不到外星人面板') + '）'); }
      return 'idle';
    }
    const left = alienClicksLeft();
    if (left !== null && left <= 0) return 'idle';
    const ship = ov.querySelector('button.ship');
    if (!ship || ship.offsetParent === null) {
      if (!alienErrLogged) { alienErrLogged = true; log('外星人模式：無法攻擊（找不到 button.ship）'); }
      return 'idle';
    }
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
        S.alienSent = 0; alienErrLogged = false; alienClose();
      }
    } else if (alienActive()) {
      // 外星人入侵中但「外星人模式」關閉：一般 claim 被遊戲擋住，別白點
      status('外星人入侵中（外星人模式關閉）'); stat(); S.timer = WT.later(loop, 1000); return;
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
    // NQ：原生佇列（防守優先；war_hour／weekend_war 進攻 1.5× → 先攻）
    //     可用時取代自動切換（開清單/移動地圖），失敗才落到下面的 DOM 流程
    if (S.nativeQueue && NQ.ready) {
      let nst = null;
      try { nst = nqStep(); } catch (e) { nst = null; }
      if (nst && nst.state === 'clicked') {
        if (S.humanRest) {
          S.restCount++;
          if (S.restCount >= 25 + Math.floor(Math.random() * 20)) { S.restCount = 0; S.restUntil = Date.now() + 4000 + Math.random() * 8000; log('U13 人味休息 ' + Math.round((S.restUntil - Date.now()) / 1000) + 's'); }
        }
        status(nst.what === 'attack' ? 'NQ 原生佇列進攻（F4 停止）' : 'NQ 原生佇列防守（F4 停止）'); stat();
        S.timer = WT.later(loop, nqNextWait());
        return;
      }
      if (nst && nst.state === 'wait') { stat(); S.timer = WT.later(loop, 700); return; }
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
      if (S.autoNext && !(S.nativeQueue && NQ.ready)) { status(T.protected); autoNextTarget().then(ok => { if (S.running) S.timer = WT.later(loop, ok ? 300 : 5000); }); return; }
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
