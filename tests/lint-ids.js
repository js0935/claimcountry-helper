#!/usr/bin/env node
// O24 元素 ID 一致性 lint：確保每個被引用的 cc-h-* 都在程式裡定義過（innerHTML / cb() / .id=）
// node tests/lint-ids.js
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'cc-helper.user.js'), 'utf8');

const defined = new Set();
for (const m of src.matchAll(/id=\\?"([A-Za-z][\w-]*)\\?"/g)) defined.add(m[1]);
for (const m of src.matchAll(/id=\\?'([A-Za-z][\w-]*)'/g)) defined.add(m[1]);
for (const m of src.matchAll(/\.id\s*=\s*'([A-Za-z][\w-]*)'/g)) defined.add(m[1]);
for (const m of src.matchAll(/cb\('([A-Za-z][\w-]*)'/g)) defined.add(m[1]);      // cb() 會產生 <input id=...>
for (const m of src.matchAll(/cc-helper-ui/g)) defined.add('cc-helper-ui');

const refs = new Set();
for (const m of src.matchAll(/\$\('(cc-[\w-]+)'\)/g)) refs.add(m[1]);
for (const m of src.matchAll(/getElementById\('(cc-[\w-]+)'\)/g)) refs.add(m[1]);
for (const m of src.matchAll(/bindToggle\('(cc-[\w-]+)'/g)) refs.add(m[1]);
for (const m of src.matchAll(/querySelector\('#(cc-[\w-]+)'\)/g)) refs.add(m[1]);

const missing = [...refs].filter(id => !defined.has(id));
const unused = [...defined].filter(id => /^cc-h/.test(id) && !refs.has(id) && !src.includes("'" + id + "'"));

// 重複定義（同一個 id 被定義兩次）
const seen = new Map();
for (const m of src.matchAll(/id=\\?"([A-Za-z][\w-]*)\\?"/g)) seen.set(m[1], (seen.get(m[1]) || 0) + 1);
for (const m of src.matchAll(/cb\('([A-Za-z][\w-]*)'/g)) seen.set(m[1], (seen.get(m[1]) || 0) + 1);
const dups = [...seen].filter(([, n]) => n > 1).map(([k, n]) => k + '×' + n);
console.log('DUPLICATE DEFINITIONS:', dups.length ? dups.join(', ') : 'none');

console.log('defined ids:', defined.size, ' referenced ids:', refs.size);
console.log('MISSING:', missing.length ? missing.join(', ') : 'none');
if (unused.length) console.log('unreferenced cc-h* ids:', unused.join(', '));

let testMissing = [];
for (const f of ['tests/dom-test.js', 'tests/smoke-test.js']) {
  const t = fs.readFileSync(path.join(root, f), 'utf8');
  const ids = new Set();
  for (const m of t.matchAll(/getElementById\('(cc-[\w-]+)'\)/g)) ids.add(m[1]);
  for (const m of t.matchAll(/\$\('(cc-[\w-]+)'\)/g)) ids.add(m[1]);
  for (const m of t.matchAll(/'(cc-h-[\w-]+)'/g)) ids.add(m[1]);
  for (const m of t.matchAll(/'(cc-helper-ui)'/g)) ids.add(m[1]);
  for (const id of ids) if (!defined.has(id)) testMissing.push(f + ':' + id);
}
console.log('TEST REFERENCES:', testMissing.length ? 'MISSING ' + testMissing.join(', ') : 'all defined');

process.exit(missing.length || testMissing.length || dups.length ? 1 : 0);
