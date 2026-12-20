// Q14 options 頁：連結、Webhook、設定 JSON（chrome.storage.local）
const $ = id => document.getElementById(id);
const SITE = 'https://claimcountry.world/';
const REPO = 'https://github.com/js0935/claimcountry-helper';

$('ver').textContent = 'v' + chrome.runtime.getManifest().version;
$('openSite').onclick = () => chrome.tabs.create({ url: SITE });
$('openGithub').onclick = () => chrome.tabs.create({ url: REPO });

const KEY = 'ccHelperOptions';
const load = () => new Promise(r => chrome.storage.local.get([KEY], o => r(o[KEY] || {})));
const save = o => new Promise(r => chrome.storage.local.set({ [KEY]: o }, r));

(async () => {
  const o = await load();
  $('webhook').value = o.webhook || '';
  $('hookState').textContent = o.webhook ? '已設定' : '未設定';
  $('json').value = o.settingsJson || '';
  $('jsonState').textContent = o.settingsJson ? '已存 ' + o.settingsJson.length + ' 字' : '';
})();

$('saveHook').onclick = async () => {
  const o = await load();
  o.webhook = $('webhook').value.trim();
  await save(o);
  $('hookState').textContent = o.webhook ? '已儲存' : '已清除';
};

$('exportBtn').onclick = async () => {
  const o = await load();
  o.settingsJson = JSON.stringify({ webhook: o.webhook || '', note: 'cc-helper options' }, null, 1);
  await save(o);
  $('json').value = o.settingsJson;
  $('jsonState').textContent = '已匯出 ' + o.settingsJson.length + ' 字';
};

$('importBtn').onclick = async () => {
  const raw = $('json').value.trim();
  if (!raw) { $('jsonState').textContent = '沒有內容'; return; }
  try {
    const parsed = JSON.parse(raw);
    const o = await load();
    if (parsed.webhook !== undefined) o.webhook = parsed.webhook;
    o.settingsJson = raw;
    await save(o);
    $('webhook').value = o.webhook || '';
    $('hookState').textContent = o.webhook ? '已設定' : '未設定';
    $('jsonState').textContent = '已套用（' + Object.keys(parsed).length + ' 個欄位）';
  } catch (e) {
    $('jsonState').textContent = 'JSON 解析失敗：' + e.message;
  }
};
