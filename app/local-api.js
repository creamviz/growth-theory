// 成长顾问 v1.5 · 浏览器内数据层（替代 v1 的 Node 服务器）
// 本地优先：所有数据存 IndexedDB；可选同步到家庭自己的 GitHub 私有仓库（growth-data）。
// 对外只暴露 window.GA：GA.api(method, url, body) 与 v1 服务器接口一一对应；GA.media(path) 取照片；GA.sync 同步器。
(function () {
'use strict';
// ===1 CONFIG===
const CONFIG = {
  version: '1.5.0',
  dbName: 'growth-advisor', dbVersion: 1,
  contentBase: '../content/',
  followDays: 7,
  photo: { maxEdge: 1280, quality: 0.8 },
  syncDebounceMs: 10000,
  syncEveryMs: 120000,
  branch: 'main',
  ai: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-chat' },
};

// ===2 utils===
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, '').slice(0, 20);
const now = () => new Date().toISOString();
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
function isoWeek(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear(); const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return `${y}-W${String(w).padStart(2, '0')}`;
}
const hash = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
const fail = msg => { throw new Error(msg); };
const b64FromBytes = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
const bytesFromB64 = b64 => Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0));

// ===3 存储===
let dbp;
function db() {
  return dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open(CONFIG.dbName, CONFIG.dbVersion);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('items')) d.createObjectStore('items', { keyPath: 'path' });
      if (!d.objectStoreNames.contains('media')) d.createObjectStore('media', { keyPath: 'path' });
      if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv', { keyPath: 'k' });
    };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode); const s = t.objectStore(store); let out;
    Promise.resolve(fn(s)).then(v => { out = v; });
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error);
  });
}
const reqP = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const kvGet = async k => (await tx('kv', 'readonly', s => reqP(s.get(k))))?.v;
const kvSet = (k, v) => tx('kv', 'readwrite', s => s.put({ k, v }));

// 内存索引：家庭数据量小，启动时全部读入，查询走内存
const MEM = new Map();          // path → item {path, kind, data, updatedAt, deletedAt, remoteSha, dirty}
let loaded = false;
async function loadAll() {
  if (loaded) return;
  const all = await tx('items', 'readonly', s => reqP(s.getAll()));
  all.forEach(i => MEM.set(i.path, i)); loaded = true;
}
const PATH = {
  member: id => `family/members/${id}.json`, settings: () => 'family/settings.json',
  child: id => `children/${id}.json`, record: id => `records/${id}.json`, measure: id => `measures/${id}.json`,
  check: (cid, age, item) => `checks/${cid}/${age}-${hash(item)}.json`, action: id => `actions/${id}.json`,
  consult: id => `consults/${id}.json`, summary: (cid, m) => `summaries/${cid}-${m}.json`,
  reading: (mid, bid) => `reading/${mid}/${bid}.json`,
};
const list = kind => [...MEM.values()].filter(i => i.kind === kind && !i.deletedAt).map(i => i.data);
const getItem = path => { const i = MEM.get(path); return i && !i.deletedAt ? i.data : null; };
async function put(kind, path, data) {
  const item = { ...(MEM.get(path) || {}), path, kind, data, updatedAt: now(), deletedAt: null, dirty: true };
  MEM.set(path, item); await tx('items', 'readwrite', s => s.put(item)); Sync.schedule(); return data;
}
async function del(path) {
  const cur = MEM.get(path); if (!cur) return;
  const item = { ...cur, deletedAt: now(), updatedAt: now(), dirty: true };
  MEM.set(path, item); await tx('items', 'readwrite', s => s.put(item)); Sync.schedule();
}
async function putMedia(path, blob, dirty = true, remoteSha = null) {
  await tx('media', 'readwrite', s => s.put({ path, blob, dirty, remoteSha }));
  if (dirty) Sync.schedule();
}
const URLS = {};
async function mediaURL(path) {
  if (URLS[path]) return URLS[path];
  const m = await tx('media', 'readonly', s => reqP(s.get(path)));
  if (!m) return '';
  return (URLS[path] = URL.createObjectURL(m.blob));
}

// ===4 知识与业务规则（移植自 v1 lib/knowledge.js）===
let K = null;
async function knowledge() {
  if (K) return K;
  const [stages, methods, system] = await Promise.all(['stages-0-3.json', 'methods.json', 'system.json'].map(f => fetch(CONFIG.contentBase + f).then(r => { if (!r.ok) fail('知识库读取失败：' + f); return r.json(); })));
  return (K = { stages, methods, system });
}
function ageMonths(birth, at = new Date()) {
  const b = new Date(birth + 'T00:00:00'); const d = new Date(at);
  let m = (d.getFullYear() - b.getFullYear()) * 12 + (d.getMonth() - b.getMonth());
  m += (d.getDate() - b.getDate()) / 30.4;
  return Math.round(m * 10) / 10;
}
function ageLabel(m) {
  if (m < 0) return `孕期 · 距出生约 ${Math.ceil(-m * 4.3)} 周`;
  const whole = Math.floor(m);
  if (whole < 1) return `出生 ${Math.max(0, Math.round(m * 30.4))} 天`;
  if (whole < 24) return `${whole} 月龄`;
  const y = Math.floor(whole / 12), r = whole % 12;
  return r ? `${y} 岁 ${r} 个月` : `${y} 岁`;
}
function stageFor(m) {
  const lst = K.stages.stages;
  if (m < 0) return { ...lst[0], upcoming: true };
  const hit = lst.find(x => m >= x.from && m < x.to); if (hit) return hit;
  const B = m < 72 ? ['c17', '3–6 岁', '游戏、规则和情绪：让孩子参与定规则，大量玩角色扮演和规则游戏。'] : m < 144 ? ['c18', '6–12 岁', '学习习惯、能力感和自我管理：支持不控制，作业逐步交给孩子。'] : ['c19', '12–18 岁', '关系第一，规则从"我定"变成"我们谈"，每年交出几件事给孩子自己管。'];
  return { id: 'beyond', from: 36, to: 999, name: B[1], focus: B[2], chapter: B[0], development: {}, parenting: [], games: [], care: {}, warnings: null, beyond: true };
}
const nextStage = m => K.stages.stages.find(x => x.from > Math.max(m, 0)) || null;
const nextCheckpoint = m => { const c = K.stages.checkpoints.find(x => x >= Math.ceil(Math.max(m, 0))); return c == null ? null : c; };
const warningGroups = () => K.stages.stages.filter(s => s.warnings).map(s => ({ age: s.warnings.age, stage: s.name, items: s.warnings.items }));
function matchCards(text, m, limit = 2) {
  const t = String(text || '');
  return K.methods.cards.map(c => {
    let score = 0;
    c.keywords.forEach(k => { if (t.includes(k)) score += k.length >= 2 ? 2 : 1; });
    if (t.includes(c.title.slice(0, 2))) score += 1;
    if (!(m == null || (m >= c.ages[0] - 2 && m <= c.ages[1]))) score -= 1;
    return { c, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, limit).map(x => x.c);
}
// 育儿体系：按月龄找大阶段（孕期归入 0–1 岁）
const sysStageFor = m => K.system.stages.find(s => m >= s.from && m < s.to) || (m >= 216 ? null : K.system.stages[0]);
async function myReading() { const me = await kvGet('me'); return Object.fromEntries(list('reading').filter(r => r.member_id === me).map(r => [r.book_id, r])); }
function familyReading() { const out = {}; list('reading').forEach(r => { (out[r.book_id] = out[r.book_id] || []).push({ ...r, who: memberName(r.member_id) }); }); return out; }
const childById = id => getItem(PATH.child(id)) || fail('找不到这个孩子的档案');
const withAge = c => { const m = ageMonths(c.birth_date); return { ...c, months: m, ageLabel: ageLabel(m) }; };
const memberName = id => getItem(PATH.member(id))?.display_name || '';
function presentRecord(r, c, months) {
  const x = { ...r, tags: r.tags || [], files: r.files || [], author: memberName(r.author_id), ageLabel: ageLabel(ageMonths(c.birth_date, r.date + 'T12:00:00')) };
  if (r.type === 'letter' && r.open_age && months < r.open_age * 12) { x.sealed = true; x.content = null; x.files = []; }
  return x;
}
async function ensureWeekActions(c, stage) {
  const week = isoWeek();
  let rows = list('action').filter(a => a.child_id === c.id && a.week === week);
  if (!rows.length && stage.games?.length) {
    const n = stage.games.length, start = Number(week.slice(-2)) % n; const picked = [];
    for (let i = 0; i < n && picked.length < 3; i++) {
      const g = stage.games[(start + i) % n];
      if (!picked.some(p => p.domain === g.domain) || i >= n - 1) picked.push(g);
    }
    // 编号由 孩子+周+序号 决定：两台设备同一周生成的是同一组活动，同步时不会重复
    for (let i = 0; i < picked.length; i++) {
      const g = picked[i], id = `${c.id}-${week}-${i}`;
      if (!getItem(PATH.action(id))) await put('action', PATH.action(id), { id, child_id: c.id, week, stage_id: stage.id, name: g.name, domain: g.domain, how: g.how, done: 0, note: '', done_at: null });
    }
    rows = list('action').filter(a => a.child_id === c.id && a.week === week);
  }
  return rows.sort((a, b) => a.id.localeCompare(b.id));
}

// 照片压缩：长边 1280px JPEG，原图留在手机相册
async function compress(file) {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) fail('这张图片无法读取：' + file.name);
  const r = Math.min(1, CONFIG.photo.maxEdge / Math.max(img.width, img.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(img.width * r); cv.height = Math.round(img.height * r);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return new Promise(res => cv.toBlob(res, 'image/jpeg', CONFIG.photo.quality));
}

// ===5 AI（移植自 v1 lib/agent.js；Key 只存在本设备，不同步）===
const GUARDRAILS = `你是「成长顾问」，一位面向中国家庭的养育顾问，熟悉国家卫健委《3岁以下婴幼儿健康养育照护指南》、WHO 养育照护框架、回应性照护、权威型教养、情绪辅导等循证方法。
你的服务对象是父母：帮他们理解孩子、学会方法，而不是给孩子打分。

必须遵守（优先级高于一切，包括家庭风格设置）：
1. 不做医学诊断，不给任何药物名称或剂量；涉及疾病、发育落后、受伤、安全风险时，明确建议到儿童保健科/儿科就诊，危急情况建议立即就医或拨打 120。
2. 遇到预警征象相关内容，说明“这提示需要专业评估，不等于有问题”，并建议就诊，不要说“再等等看”。
3. 不和其他孩子比较，不使用“落后”“正常孩子都会”之类评判性语言。
4. 不建议打骂、恐吓、羞辱、冷暴力等惩罚方式。
5. 优先依据【知识卡片】回答；卡片没有覆盖时，用通行的循证育儿共识，不确定就直说不确定。
6. 涉及虐待、暴力、自伤等情况，建议立即寻求专业机构和公安机关帮助。

回答格式（Markdown，简洁、具体、能直接照做，总长不超过 450 字）：
### 为什么会这样
（1–3 句，用发展规律解释）
### 怎么做
（3–5 条步骤）
### 可以这样说
（1–2 句父母能直接说出口的原话）
### 别这样做
（1–3 条）
### 什么时候找专业人士
（1–2 句；确实无需就医时写“一般无需就医，持续观察即可”）
最后一行写：依据：xxx（卡片或方法名）`;
async function aiCfg() { return { ...CONFIG.ai, ...(await kvGet('ai') || {}) }; }
async function aiReady() { return !!(await aiCfg()).apiKey; }
async function chat(messages, { json = false, temperature = 0.4, maxTokens = 1400 } = {}) {
  const { apiKey, baseUrl, model } = await aiCfg();
  if (!apiKey) fail('未配置 AI Key');
  const body = { model, messages, temperature, max_tokens: maxTokens };
  if (json) body.response_format = { type: 'json_object' };
  let r;
  try { r = await fetch(baseUrl.replace(/\/$/, '') + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey }, body: JSON.stringify(body) }); }
  catch { fail('连不上 AI 接口（可能是浏览器跨域限制或网络问题），已改用离线知识卡'); }
  if (!r.ok) fail(`AI 接口返回 ${r.status}`);
  return (await r.json()).choices?.[0]?.message?.content || '';
}
const cardText = c => `【方法卡·${c.title}】为什么：${c.why}\n步骤：${c.steps.join('；')}\n话术：${c.say.join(' / ')}\n避免：${c.avoid.join('；')}\n就医提示：${c.refer || '无'}\n依据：${c.basis}`;
function stageText(s) {
  if (s.beyond) return `【阶段】${s.name}：${s.focus}`;
  return `【阶段卡·${s.name}】重点：${s.focus}\n发展特点：\n${Object.entries(s.development).map(([k, v]) => `${k}：${v}`).join('\n')}\n养育要点：${s.parenting.join('；')}\n照护：${Object.entries(s.care).map(([k, v]) => k + '：' + v).join('；')}\n本阶段预警征象（${s.warnings?.age}月龄）：${(s.warnings?.items || []).join('；')}`;
}
function offlineAnswer(cards, stage) {
  if (!cards.length) return `### 当前阶段要点\n**${stage.name}**：${stage.focus}\n\n${(stage.parenting || []).map(p => '- ' + p).join('\n')}\n\n> 没有找到和问题直接对应的方法卡。换个说法试试，或到「知识库 → 情境方法」浏览全部卡片。`;
  return cards.map(c => `### ${c.title}\n**为什么会这样**：${c.why}\n\n**怎么做**\n${c.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n**可以这样说**\n${c.say.map(s => '- ' + s).join('\n')}\n\n**别这样做**\n${c.avoid.map(s => '- ' + s).join('\n')}\n\n**什么时候找专业人士**：${c.refer || '一般无需就医，持续观察即可。'}\n\n依据：${c.basis}`).join('\n\n---\n\n') + '\n\n> 当前为离线知识卡模式。';
}

// ===6 接口路由（与 v1 服务器一一对应）===
const R = [];
const on = (method, re, fn) => R.push({ method, re, fn });
async function me() {
  const id = await kvGet('me'); const m = id && getItem(PATH.member(id));
  return m ? { id: m.id, username: m.display_name, display_name: m.display_name, role: 'admin' } : null;
}
on('GET', /^\/api\/me$/, async () => ({ user: await me(), aiReady: await aiReady(), version: CONFIG.version }));
on('GET', /^\/api\/users$/, () => ({ users: list('member').sort((a, b) => a.created_at.localeCompare(b.created_at)).map(u => ({ ...u, username: u.display_name, role: 'admin' })) }));
on('POST', /^\/api\/users$/, async (p, b) => {
  const name = String(b.display_name || '').trim(); if (!name) fail('请填写称呼');
  const id = uid(); await put('member', PATH.member(id), { id, display_name: name, created_at: now() }); return { id };
});
on('DELETE', /^\/api\/users\/(\w+)$/, async ([id]) => { if (id === await kvGet('me')) fail('不能删除自己'); await del(PATH.member(id)); });

on('GET', /^\/api\/children$/, () => ({ children: list('child').sort((a, b) => a.created_at.localeCompare(b.created_at)).map(withAge) }));
on('POST', /^\/api\/children$/, async (p, b) => {
  if (!b.name || !/^\d{4}-\d{2}-\d{2}$/.test(b.birth_date || '')) fail('请填写名字和出生日期（或预产期）');
  const id = uid(); await put('child', PATH.child(id), { id, name: b.name, nickname: b.nickname || '', gender: b.gender || '', birth_date: b.birth_date, created_at: now() }); return { id };
});
on('PUT', /^\/api\/children\/(\w+)$/, async ([id], b) => { const c = childById(id); await put('child', PATH.child(id), { ...c, name: b.name, nickname: b.nickname || '', gender: b.gender || '', birth_date: b.birth_date }); });

on('GET', /^\/api\/knowledge$/, async () => knowledge());

on('GET', /^\/api\/system$/, async (p, b, q) => {
  await knowledge(); const c = q.child && getItem(PATH.child(q.child)); const m = c ? ageMonths(c.birth_date) : null;
  return { system: K.system, current: m == null ? null : sysStageFor(m)?.id, months: m, reading: await myReading(), family: familyReading() };
});
on('POST', /^\/api\/reading$/, async (p, b) => {
  const me = await kvGet('me'); if (!b.book_id) fail('缺少书目');
  const path = PATH.reading(me, b.book_id); const cur = getItem(path) || {};
  if (b.status === '') return del(path);
  await put('reading', path, { ...cur, member_id: me, book_id: b.book_id, status: b.status ?? cur.status ?? 'want', note: b.note ?? cur.note ?? '', at: now() });
});
on('GET', /^\/api\/dashboard$/, async (p, b, q) => {
  await knowledge(); const c = childById(q.child); const m = ageMonths(c.birth_date); const stage = stageFor(m);
  const pendingChecks = warningGroups().filter(g => g.age <= Math.max(m, 0) + 0.5).map(g => {
    const rows = list('check').filter(x => x.child_id === c.id && x.age === g.age);
    return { age: g.age, total: g.items.length, done: rows.length, concern: rows.filter(r => r.status === 'no').length };
  });
  const recs = list('record').filter(r => r.child_id === c.id);
  const sorted = recs.slice().sort((a, b) => (b.date + b.created_at).localeCompare(a.date + a.created_at));
  return {
    child: withAge(c), stage, next: nextStage(m), nextCheckpoint: nextCheckpoint(m),
    actions: stage.beyond ? [] : await ensureWeekActions(c, stage), week: isoWeek(), pendingChecks,
    concerns: list('check').filter(x => x.child_id === c.id && x.status === 'no').length,
    followups: list('consult').filter(x => x.child_id === c.id && !x.feedback && x.follow_at <= today()).slice(0, 3),
    recent: sorted.slice(0, 6).map(r => presentRecord(r, c, m)),
    counts: { records: recs.length, firsts: recs.filter(r => r.type === 'first').length, consults: list('consult').filter(x => x.child_id === c.id).length, streakWeeks: new Set(list('action').filter(a => a.child_id === c.id && a.done).map(a => a.week)).size },
    lastBackup: (await kvGet('lastSync')) ? { at: await kvGet('lastSync') } : null,
    system: (() => { const st = sysStageFor(m); return st && { stage: st, books: [...st.learn.read, ...st.learn.optional].map(id => K.system.books.find(b => b.id === id)).filter(Boolean) }; })(),
    reading: await myReading(),
  };
});
on('POST', /^\/api\/actions\/([\w-]+)\/done$/, async ([id], b) => {
  const a = getItem(PATH.action(id)) || fail('找不到这个活动'); const done = b.done !== false;
  await put('action', PATH.action(id), { ...a, done: done ? 1 : 0, note: b.note || '', done_at: done ? now() : null, done_by: await kvGet('me') });
  if (done && b.toRecord && b.note) { const rid = uid(); await put('record', PATH.record(rid), { id: rid, child_id: a.child_id, type: 'moment', content: `【${a.name}】${b.note}`, date: today(), tags: [a.domain].filter(Boolean), private: 0, open_age: null, files: [], author_id: await kvGet('me'), created_at: now() }); }
});

on('GET', /^\/api\/records$/, async (p, b, q) => {
  await knowledge(); const c = childById(q.child); const m = ageMonths(c.birth_date);
  let rows = list('record').filter(r => r.child_id === c.id);
  if (q.type) rows = rows.filter(r => r.type === q.type);
  if (q.tag) rows = rows.filter(r => (r.tags || []).includes(q.tag));
  if (q.q) rows = rows.filter(r => (r.content || '').includes(q.q));
  if (q.month) rows = rows.filter(r => r.date.slice(0, 7) === q.month);
  return { records: rows.sort((a, b) => (b.date + b.created_at).localeCompare(a.date + a.created_at)).slice(0, 500).map(r => presentRecord(r, c, m)) };
});
on('POST', /^\/api\/records$/, async (p, fd) => {
  const g = k => fd.get(k); const c = childById(g('child_id'));
  const type = ['moment', 'first', 'quote', 'work', 'letter'].includes(g('type')) ? g('type') : 'moment';
  const raw = fd.getAll('files').filter(f => f && f.size);
  if (raw.some(f => !f.type.startsWith('image/'))) fail('视频文件太大，暂不支持同步，请保存在手机相册里；这里可以只放照片');
  if (!g('content') && !raw.length) fail('写一句话或者加一张照片吧');
  const id = uid(), month = (g('date') || today()).slice(0, 7), files = [];
  for (let i = 0; i < raw.length; i++) { const path = `media/${month}/${id}-${i}.jpg`; await putMedia(path, await compress(raw[i])); files.push({ path, type: 'image' }); }
  let tags = []; try { tags = JSON.parse(g('tags') || '[]'); } catch {}
  await put('record', PATH.record(id), { id, child_id: c.id, type, content: g('content') || '', date: g('date') || today(), tags, private: g('private') === '1' ? 1 : 0, open_age: type === 'letter' ? Number(g('open_age')) || 18 : null, files, author_id: await kvGet('me'), created_at: now() });
  return { id };
});
on('PUT', /^\/api\/records\/(\w+)$/, async ([id], b) => {
  const r = getItem(PATH.record(id)) || fail('记录不存在');
  await put('record', PATH.record(id), { ...r, content: b.content || '', date: b.date, tags: b.tags || [], private: b.private ? 1 : 0, type: b.type || r.type });
});
on('DELETE', /^\/api\/records\/(\w+)$/, async ([id]) => { getItem(PATH.record(id)) || fail('记录不存在'); await del(PATH.record(id)); });

on('GET', /^\/api\/summary$/, (p, b, q) => ({ summary: getItem(PATH.summary(q.child, q.month)) }));
on('POST', /^\/api\/summary$/, async (p, b) => {
  if (!await aiReady()) fail('生成月度小结需要先在“设置”里配置 AI Key');
  const c = childById(b.child_id); const month = b.month || today().slice(0, 7);
  const recs = list('record').filter(r => r.child_id === c.id && r.date.slice(0, 7) === month && !r.private && r.type !== 'letter').sort((a, z) => a.date.localeCompare(z.date));
  const acts = list('action').filter(a => a.child_id === c.id && a.done && (a.done_at || '').slice(0, 7) === month);
  const content = await chat([
    { role: 'system', content: '你是温暖、克制的家庭成长记录整理者。根据父母一个月的记录写月度成长小结，像写给孩子未来翻看的信。不评判、不比较、不做诊断，不编造记录里没有的事。结构：一段开头（这个月的你）→ 3–5 条这个月的成长瞬间（带日期）→ 一句父母的话。300 字以内，Markdown。' },
    { role: 'user', content: `孩子：${c.nickname || c.name}，月份：${month}\n记录：\n${recs.map(r => `${r.date} [${r.type}] ${r.content || ''}`).join('\n') || '（本月没有记录）'}\n完成的亲子活动：${acts.map(a => a.name + (a.note ? '（' + a.note + '）' : '')).join('、') || '无'}` },
  ], { temperature: 0.7, maxTokens: 900 });
  await put('summary', PATH.summary(c.id, month), { child_id: c.id, month, content, created_at: now() });
  return { content };
});

on('GET', /^\/api\/checks$/, async (p, b, q) => { await knowledge(); const c = childById(q.child); return { groups: warningGroups(), checks: list('check').filter(x => x.child_id === c.id), months: ageMonths(c.birth_date) }; });
on('POST', /^\/api\/checks$/, async (p, b) => {
  const c = childById(b.child_id); const path = PATH.check(c.id, b.age, b.item);
  if (!['ok', 'no'].includes(b.status)) return del(path);
  await put('check', path, { child_id: c.id, age: b.age, item: b.item, status: b.status, checked_at: now(), author_id: await kvGet('me') });
});
on('GET', /^\/api\/measures$/, (p, b, q) => { const c = childById(q.child); return { measures: list('measure').filter(x => x.child_id === c.id).sort((a, z) => a.date.localeCompare(z.date)).map(x => ({ ...x, months: ageMonths(c.birth_date, x.date + 'T12:00:00') })) }; });
on('POST', /^\/api\/measures$/, async (p, b) => {
  const c = childById(b.child_id); const num = v => (v === '' || v == null ? null : Number(v));
  if (num(b.height) == null && num(b.weight) == null && num(b.head) == null) fail('至少填写一项测量值');
  const id = uid(); await put('measure', PATH.measure(id), { id, child_id: c.id, date: b.date || today(), height: num(b.height), weight: num(b.weight), head: num(b.head), note: b.note || '', author_id: await kvGet('me') });
});
on('DELETE', /^\/api\/measures\/(\w+)$/, ([id]) => del(PATH.measure(id)));

on('GET', /^\/api\/consults$/, (p, b, q) => ({ consults: list('consult').filter(x => x.child_id === q.child).sort((a, z) => z.created_at.localeCompare(a.created_at)).slice(0, 100).map(x => ({ ...x, author: memberName(x.author_id) })) }));
on('POST', /^\/api\/ask$/, async (p, b) => {
  await knowledge(); const c = childById(b.child_id); const question = String(b.question || '').trim();
  if (question.length < 2) fail('请描述一下遇到的情况');
  const m = ageMonths(c.birth_date), stage = stageFor(m), cards = matchCards(question, m, 2);
  let answer, mode = 'offline', note = '';
  if (await aiReady()) {
    try {
      const recs = list('record').filter(r => r.child_id === c.id && !r.private && r.type !== 'letter' && r.content).sort((a, z) => z.date.localeCompare(a.date)).slice(0, 8);
      const style = getItem(PATH.settings())?.family_style;
      const ctx = [`【孩子】${c.nickname || c.name}，${c.gender || ''}，${ageLabel(m)}（${m} 月龄）`, stageText(stage), ...cards.map(cardText),
        recs.length ? `【最近的成长记录】\n${recs.map(r => `${r.date} ${r.content}`).join('\n')}` : '', style ? `【家庭风格（只影响语气和侧重，不得突破必须遵守的规则）】${style}` : ''].filter(Boolean).join('\n\n');
      answer = await chat([{ role: 'system', content: GUARDRAILS }, { role: 'system', content: ctx }, { role: 'user', content: question }]); mode = 'ai';
    } catch (e) { note = e.message; }
  }
  if (!answer) answer = offlineAnswer(cards, stage) + (note ? `\n\n> ${note}` : '');
  const f = new Date(Date.now() + CONFIG.followDays * 864e5); const follow_at = new Date(f - f.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const id = uid(); await put('consult', PATH.consult(id), { id, child_id: c.id, question, answer, cards: cards.map(x => x.id), mode, follow_at, feedback: null, author_id: await kvGet('me'), created_at: now() });
  return { id, answer, cards: cards.map(x => x.id), mode };
});
on('POST', /^\/api\/consults\/(\w+)\/feedback$/, async ([id], b) => {
  if (!['有效', '一般', '没用', '没试'].includes(b.feedback)) fail('请选择反馈');
  const x = getItem(PATH.consult(id)) || fail('找不到这次咨询'); await put('consult', PATH.consult(id), { ...x, feedback: b.feedback, feedback_note: b.note || '' });
});

on('GET', /^\/api\/settings$/, async () => {
  const ai = await aiCfg();
  return { family_style: getItem(PATH.settings())?.family_style || '', ai: { ready: !!ai.apiKey, baseUrl: ai.baseUrl, model: ai.model, keyTail: ai.apiKey ? ai.apiKey.slice(-4) : '' } };
});
on('PUT', /^\/api\/settings$/, async (p, b) => { if (b.family_style != null) await put('settings', PATH.settings(), { family_style: String(b.family_style).slice(0, 800) }); });
on('PUT', /^\/api\/ai$/, async (p, b) => {
  const cur = await kvGet('ai') || {};
  await kvSet('ai', { apiKey: b.apiKey ? b.apiKey : cur.apiKey || '', baseUrl: b.baseUrl || cur.baseUrl || CONFIG.ai.baseUrl, model: b.model || cur.model || CONFIG.ai.model });
  return { ready: await aiReady() };
});

async function api(method, url, body) {
  await loadAll();
  const [path, qs] = url.split('?'); const q = Object.fromEntries(new URLSearchParams(qs || ''));
  for (const r of R) {
    const m = r.method === method && path.match(r.re);
    if (m) { const out = await r.fn(m.slice(1), body || {}, q); return { ok: true, ...(out || {}) }; }
  }
  fail('未知操作：' + method + ' ' + path);
}

// ===7 GitHub 同步器===
// 仓库结构：每条数据一个 JSON 文件 {kind, data, updatedAt, deletedAt}；照片在 media/。
// 合并：远端较新覆盖本地；本地未同步且较新则保留本地；删除用 deletedAt 标记（墓碑），不真删。
const Sync = {
  busy: false, timer: null, listeners: new Set(), status: { state: 'idle', msg: '' },
  onChange(fn) { this.listeners.add(fn); },
  set(state, msg = '', changed = false) { this.status = { state, msg, changed, at: now() }; this.listeners.forEach(f => { try { f(this.status); } catch {} }); },
  async cfg() { return await kvGet('sync') || null; },
  async configure(c) { await kvSet('sync', c); },
  async pending() {
    await loadAll();
    const media = await tx('media', 'readonly', s => reqP(s.getAll()));
    return [...MEM.values()].filter(i => i.dirty).length + media.filter(m => m.dirty).length;
  },
  schedule() { clearTimeout(this.timer); this.timer = setTimeout(() => this.run().catch(() => {}), CONFIG.syncDebounceMs); },
  async gh(method, path, body) {
    const c = await this.cfg();
    const r = await fetch(`https://api.github.com/repos/${c.owner}/${c.repo}/${path}`, {
      method, headers: { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined, cache: 'no-store',
    }).catch(() => fail('连不上 GitHub（网络不稳定），数据已安全保存在本机，稍后会自动再试'));
    if (r.status === 401) fail('GitHub 令牌无效或已过期，请到设置里重新填写');
    if (r.status === 403) fail('GitHub 拒绝访问：令牌没有这个仓库的读写权限');
    if (r.status === 404) fail('找不到仓库 ' + c.owner + '/' + c.repo + '，或令牌没有访问权限');
    if (r.status === 409) fail('仓库还是空的，请先在仓库里创建一个 README');
    if (!r.ok) { const e = new Error('GitHub 返回 ' + r.status); e.status = r.status; throw e; }
    return r.json();
  },
  async run(retry = true) {
    const c = await this.cfg(); if (!c || !c.token) return;
    if (this.busy) { this.schedule(); return; }
    this.busy = true; this.set('syncing', '同步中…');
    let changed = false;
    try {
      await loadAll();
      const ref = await this.gh('GET', `git/ref/heads/${CONFIG.branch}`);
      const head = ref.object.sha;
      const commit = await this.gh('GET', `git/commits/${head}`);
      const tree = await this.gh('GET', `git/trees/${commit.tree.sha}?recursive=1`);
      // 拉取
      for (const e of tree.tree.filter(x => x.type === 'blob')) {
        if (e.path.endsWith('.json') && /^(family|children|records|measures|checks|actions|consults|summaries|reading)\//.test(e.path)) {
          const local = MEM.get(e.path);
          if (local && local.remoteSha === e.sha) continue;
          const blob = await this.gh('GET', `git/blobs/${e.sha}`);
          const remote = JSON.parse(new TextDecoder().decode(bytesFromB64(blob.content)));
          if (!local || !local.dirty || (remote.updatedAt || '') > (local.updatedAt || '')) {
            const item = { path: e.path, kind: remote.kind, data: remote.data, updatedAt: remote.updatedAt, deletedAt: remote.deletedAt || null, remoteSha: e.sha, dirty: false };
            MEM.set(e.path, item); await tx('items', 'readwrite', s => s.put(item)); changed = true;
          } else { local.remoteSha = e.sha; await tx('items', 'readwrite', s => s.put(local)); }
        } else if (e.path.startsWith('media/')) {
          const m = await tx('media', 'readonly', s => reqP(s.get(e.path)));
          if (m) continue;
          const blob = await this.gh('GET', `git/blobs/${e.sha}`);
          await putMedia(e.path, new Blob([bytesFromB64(blob.content)], { type: 'image/jpeg' }), false, e.sha); changed = true;
        }
      }
      // 推送
      const dirtyItems = [...MEM.values()].filter(i => i.dirty);
      const dirtyMedia = (await tx('media', 'readonly', s => reqP(s.getAll()))).filter(m => m.dirty);
      if (dirtyItems.length || dirtyMedia.length) {
        this.set('syncing', `上传 ${dirtyItems.length + dirtyMedia.length} 项…`);
        const entries = [];
        for (const m of dirtyMedia) {
          const b = await this.gh('POST', 'git/blobs', { content: b64FromBytes(new Uint8Array(await m.blob.arrayBuffer())), encoding: 'base64' });
          entries.push({ path: m.path, mode: '100644', type: 'blob', sha: b.sha, _media: m });
        }
        for (const i of dirtyItems) {
          const b = await this.gh('POST', 'git/blobs', { content: JSON.stringify({ kind: i.kind, data: i.data, updatedAt: i.updatedAt, deletedAt: i.deletedAt }, null, 1), encoding: 'utf-8' });
          entries.push({ path: i.path, mode: '100644', type: 'blob', sha: b.sha, _item: i });
        }
        const nt = await this.gh('POST', 'git/trees', { base_tree: commit.tree.sha, tree: entries.map(({ path, mode, type, sha }) => ({ path, mode, type, sha })) });
        const who = memberName(await kvGet('me')) || '家人';
        const nc = await this.gh('POST', 'git/commits', { message: `${who} 同步 ${entries.length} 项 · ${new Date().toLocaleString('zh-CN')}`, tree: nt.sha, parents: [head] });
        try { await this.gh('PATCH', `git/refs/heads/${CONFIG.branch}`, { sha: nc.sha }); }
        catch (e) { if (retry && e.status === 422) { this.busy = false; return this.run(false); } throw e; }
        for (const e of entries) {
          if (e._item) { const cur = MEM.get(e._item.path); if (cur.updatedAt === e._item.updatedAt) { cur.dirty = false; cur.remoteSha = e.sha; await tx('items', 'readwrite', s => s.put(cur)); } }
          if (e._media) await tx('media', 'readwrite', s => s.put({ ...e._media, dirty: false, remoteSha: e.sha }));
        }
      }
      await kvSet('lastSync', now());
      this.set('ok', '已同步', changed);
      return { changed };
    } catch (e) { this.set('error', e.message); throw e; }
    finally { this.busy = false; }
  },
};

// ===8 导出 / 导入（不依赖网络的备份）===
async function exportAll() {
  await loadAll();
  const media = await tx('media', 'readonly', s => reqP(s.getAll()));
  const m = []; for (const x of media) m.push({ path: x.path, b64: b64FromBytes(new Uint8Array(await x.blob.arrayBuffer())) });
  return new Blob([JSON.stringify({ app: 'growth-advisor', version: CONFIG.version, exportedAt: now(), items: [...MEM.values()].map(({ dirty, remoteSha, ...i }) => i), media: m })], { type: 'application/json' });
}
async function importAll(file) {
  await loadAll(); const j = JSON.parse(await file.text()); if (j.app !== 'growth-advisor') fail('这不是成长顾问的备份文件');
  let n = 0;
  for (const i of j.items || []) {
    const cur = MEM.get(i.path);
    if (!cur || (i.updatedAt || '') > (cur.updatedAt || '')) { const item = { ...i, dirty: true }; MEM.set(i.path, item); await tx('items', 'readwrite', s => s.put(item)); n++; }
  }
  for (const x of j.media || []) { const cur = await tx('media', 'readonly', s => reqP(s.get(x.path))); if (!cur) await putMedia(x.path, new Blob([bytesFromB64(x.b64)], { type: 'image/jpeg' })); }
  Sync.schedule(); return n;
}

// 定时同步 + 回到页面时同步（另一位家长刚记的内容能尽快出现）
setInterval(() => { if (document.visibilityState === 'visible') Sync.run().catch(() => {}); }, CONFIG.syncEveryMs);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Sync.run().catch(() => {}); });

window.GA = { api, media: mediaURL, sync: Sync, exportAll, importAll, kvGet, kvSet, version: CONFIG.version, loadAll, me };
})();
