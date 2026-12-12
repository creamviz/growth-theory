/* 成长顾问 · 前端（原生 JS 单页） */
(() => {
'use strict';

// ---------- 图标（线性 SVG，跟随文字颜色） ----------
const P = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
  chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M7 15l4-5 3 3 5-6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  quote: '<path d="M7 7h4v4c0 3-2 5-4 6M14 7h4v4c0 3-2 5-4 6"/>',
  brush: '<path d="M14 4l6 6-8 8H6v-6z"/><path d="M4 20l2-2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  layers: '<path d="M12 3 2 8l10 5 10-5-10-5z"/><path d="m2 13 10 5 10-5"/><path d="m2 18 10 5 10-5" opacity=".5"/>',
  sprout: '<path d="M12 20v-8"/><path d="M12 12c0-4 3-6 7-6 0 4-3 6-7 6z"/><path d="M12 14c0-3-2-5-6-5 0 3 2 5 6 5z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  backup: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
};
const I = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${P[n] || ''}</svg>`;

const TYPES = {
  moment: { name: '日常时刻', icon: 'camera', badge: 'bl' },
  first: { name: '第一次', icon: 'star', badge: 'ba' },
  quote: { name: '童言童语', icon: 'quote', badge: 'bp' },
  work: { name: '作品', icon: 'brush', badge: 'bc' },
  letter: { name: '写给孩子', icon: 'mail', badge: 'bb' },
};
const DOMAINS = ['运动', '语言', '认知', '社会情绪', '生活习惯', '健康'];
const DOMAIN_BADGE = { 运动: 'bb', 语言: 'bl', 认知: 'bp', 社会情绪: 'bc', 生活习惯: 'ba', 健康: 'bg' };

// ---------- 状态与工具 ----------
const S = { me: null, aiReady: false, children: [], childId: localStorage.getItem('ga_child') || null, K: null };
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const todayStr = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

// v1.5：接口改由浏览器内数据层 GA 提供（local-api.js），数据存本机 + GitHub 同步
async function api(method, url, body) { return GA.api(method, url, body); }

let toastTimer;
function toast(msg) {
  let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 2500);
}
function openModal(html) { $('#modalBody').innerHTML = html; $('#modal').classList.add('on'); }
function closeModal() { $('#modal').classList.remove('on'); $('#modalBody').innerHTML = ''; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
function confirmBox(title, msg, okText = '确定', danger = false) {
  return new Promise(res => {
    openModal(`<h3>${esc(title)}</h3><p style="font-size:13.5px;color:var(--tm)">${esc(msg)}</p>
      <div class="acts"><button class="btn" data-x="0">取消</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-x="1">${esc(okText)}</button></div>`);
    $$('#modalBody [data-x]').forEach(b => b.onclick = () => { closeModal(); res(b.dataset.x === '1'); });
  });
}

// 极简 Markdown（标题 / 列表 / 粗体 / 引用 / 分割线）
function md(src) {
  const lines = String(src || '').split('\n'); let html = ''; let list = null;
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`(.+?)`/g, '<code>$1</code>');
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of lines) {
    const l = raw.trimEnd();
    let m;
    if (!l.trim()) { close(); continue; }
    if (/^-{3,}$/.test(l.trim())) { close(); html += '<hr>'; continue; }
    if ((m = l.match(/^#{1,4}\s+(.*)/))) { close(); html += `<h3>${inline(m[1])}</h3>`; continue; }
    if ((m = l.match(/^>\s?(.*)/))) { close(); html += `<blockquote>${inline(m[1])}</blockquote>`; continue; }
    if ((m = l.match(/^\s*[-*•]\s+(.*)/))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += `<li>${inline(m[1])}</li>`; continue; }
    if ((m = l.match(/^\s*\d+[.、)]\s*(.*)/))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += `<li>${inline(m[1])}</li>`; continue; }
    close(); html += `<p>${inline(l)}</p>`;
  }
  close(); return `<div class="md">${html}</div>`;
}

const child = () => S.children.find(c => c.id === S.childId) || S.children[0];
async function loadKnowledge() { if (!S.K) S.K = await api('GET', '/api/knowledge'); return S.K; }

// ---------- 图表 ----------
const CI = {};
const TIP = { backgroundColor: '#0D1117', borderColor: '#0D1117', textStyle: { color: '#fff', fontWeight: 700 } };
const AX = { axisLine: { lineStyle: { color: '#D0D5DD' } }, axisLabel: { color: '#4B5563', fontWeight: 700, fontSize: 11 }, axisTick: { show: false } };
function mk(id) {
  if (CI[id]) { try { CI[id].dispose(); } catch {} delete CI[id]; }
  const d = document.getElementById(id); if (!d || !window.echarts) return null;
  return (CI[id] = echarts.init(d, null, { renderer: 'svg' }));
}
window.addEventListener('resize', () => Object.values(CI).forEach(c => c && c.resize()));

// ---------- 登录 / 首次设置 ----------
function renderLogin() {
  $('#app').innerHTML = `<div class="auth-wrap"><div class="auth" style="width:560px">
    <div style="display:flex;align-items:center;gap:10px"><div class="sec-badge">${I('sprout').replace('<svg', '<svg style="width:18px;height:18px"')}</div><h2>成长顾问</h2></div>
    <p>有体系地陪孩子长大：专业方法 + 成长记录。数据存在你自己的设备上，可以同步到你家自己的 GitHub 私有仓库。</p>
    <div class="tabs"><button class="btn active" data-w="new">第一次用</button><button class="btn" data-w="join">加入已有家庭（另一台手机/电脑）</button></div>
    <form id="wNew"><div class="field"><label>你在家里的称呼<span class="req">*</span></label><input class="input" name="display_name" placeholder="如：爸爸、妈妈" required></div>
      <button class="btn btn-primary" style="min-height:42px;margin-top:12px">开始</button></form>
    <form id="wJoin" class="hidden">${syncForm({})}
      <button class="btn btn-primary" style="min-height:42px;margin-top:12px">连接并下载家庭数据</button><div class="hint" id="wErr"></div></form>
  </div></div><div class="cv-mark">© CreamViz by Alin</div>`;
  $$('[data-w]').forEach(b => b.onclick = () => { $$('[data-w]').forEach(x => x.classList.toggle('active', x === b)); $('#wNew').classList.toggle('hidden', b.dataset.w !== 'new'); $('#wJoin').classList.toggle('hidden', b.dataset.w !== 'join'); });
  $('#wNew').onsubmit = async e => { e.preventDefault(); const r = await api('POST', '/api/users', Object.fromEntries(new FormData(e.target))); await GA.kvSet('me', r.id); boot(); };
  $('#wJoin').onsubmit = async e => {
    e.preventDefault(); const btn = e.target.querySelector('.btn-primary'); btn.disabled = true; btn.textContent = '下载中…';
    try { await GA.sync.configure(readSyncForm(e.target)); await GA.sync.run(); renderPickMember(); }
    catch (err) { $('#wErr').textContent = err.message; btn.disabled = false; btn.textContent = '连接并下载家庭数据'; }
  };
}
async function renderPickMember() {
  const us = (await api('GET', '/api/users')).users;
  $('#app').innerHTML = `<div class="auth-wrap"><div class="auth"><h2>你是谁？</h2><p>选择你在家里的称呼，之后你记的内容会署上这个名字。</p>
    <div class="seg">${us.map(u => `<button class="btn" data-me="${u.id}">${esc(u.display_name)}</button>`).join('')}</div>
    <form id="meNew" style="margin-top:12px"><div class="field"><label>都不是？新加一个称呼</label><input class="input" name="display_name" placeholder="如：奶奶" required></div><button class="btn btn-primary" style="margin-top:10px">添加并进入</button></form></div></div>`;
  $$('[data-me]').forEach(b => b.onclick = async () => { await GA.kvSet('me', b.dataset.me); boot(); });
  $('#meNew').onsubmit = async e => { e.preventDefault(); const r = await api('POST', '/api/users', Object.fromEntries(new FormData(e.target))); await GA.kvSet('me', r.id); boot(); };
}
function syncForm(c) {
  return `<div class="form-grid">
    <div class="field"><label>GitHub 用户名<span class="req">*</span></label><input class="input" name="owner" value="${esc(c.owner || '')}" placeholder="你的 GitHub 用户名" required></div>
    <div class="field"><label>数据仓库名<span class="req">*</span></label><input class="input" name="repo" value="${esc(c.repo || 'growth-data')}" required></div>
    <div class="field" style="grid-column:1/-1"><label>访问令牌<span class="req">*</span></label><input class="input" type="password" name="token" placeholder="${c.token ? '已填写（尾号 ' + esc(c.token.slice(-4)) + '），不改请留空' : 'github_pat_…'}" autocomplete="off" ${c.token ? '' : 'required'}>
      <div class="hint">只存在这台设备的浏览器里。令牌只需要 growth-data 这一个仓库的「内容读写」权限。</div></div></div>`;
}
function readSyncForm(form, cur = {}) { const f = Object.fromEntries(new FormData(form)); return { owner: f.owner.trim(), repo: f.repo.trim(), token: (f.token || '').trim() || cur.token }; }
function renderChangePwd() { location.hash = '#/settings'; }

function childForm(c = {}) {
  return `<div class="form-grid">
    <div class="field"><label>名字<span class="req">*</span></label><input class="input" name="name" value="${esc(c.name)}" required></div>
    <div class="field"><label>小名</label><input class="input" name="nickname" value="${esc(c.nickname)}" placeholder="顾问会用小名称呼"></div>
    <div class="field"><label>出生日期（或预产期）<span class="req">*</span></label><input class="input" type="date" name="birth_date" value="${esc(c.birth_date)}" required></div>
    <div class="field"><label>性别</label><select class="select" name="gender">${['', '男孩', '女孩'].map(g => `<option ${c.gender === g ? 'selected' : ''} value="${g}">${g || '暂不填写'}</option>`).join('')}</select></div>
  </div>`;
}

function renderOnboard() {
  $('#app').innerHTML = `<div class="auth-wrap"><form class="auth" id="kidForm" style="width:560px">
    <h2>先认识一下孩子</h2>
    <p>系统会按月龄自动匹配阶段指南、预警检查节点和每周亲子活动。还没出生的话填预产期。</p>
    ${childForm()}
    <button class="btn btn-primary" style="min-height:42px">开始</button>
  </form></div><div class="cv-mark">© CreamViz by Alin</div>`;
  $('#kidForm').onsubmit = async e => {
    e.preventDefault();
    try { const r = await api('POST', '/api/children', Object.fromEntries(new FormData(e.target))); S.childId = r.id; localStorage.setItem('ga_child', r.id); location.hash = '#/system'; boot(); }
    catch (err) { toast(err.message); }
  };
}

// ---------- 骨架 ----------
const NAV = [
  { k: 'system', name: '育儿体系', icon: 'layers' },
  { k: 'home', name: '工作台', icon: 'home' },
  { k: 'records', name: '成长记录', icon: 'camera' },
  { k: 'growth', name: '发育追踪', icon: 'chart' },
  { k: 'ask', name: '问顾问', icon: 'chat' },
  { k: 'library', name: '知识库', icon: 'book' },
  { k: 'settings', name: '设置', icon: 'gear' },
];
function shell() {
  $('#app').innerHTML = `<div class="layout">
    <aside class="side">
      <div class="logo"><div class="logo-mark">${I('sprout').replace('<svg', '<svg style="width:19px;height:19px;color:#fff"')}</div><div><b>成长顾问</b><small>家庭养育顾问 · 成长记录</small></div></div>
      <nav class="nav">${NAV.map(n => `<a href="#/${n.k}" data-k="${n.k}">${I(n.icon)}${n.name}</a>`).join('')}<a href="../" target="_blank">${I('book')}理论学习站</a><a href="../book/" target="_blank">${I('book')}育儿体系知识库</a></nav>
      <div class="foot">v${esc(S.version)} · <span class="cv">© CreamViz by Alin</span></div>
    </aside>
    <div class="main">
      <header class="top"><h1 id="pageTitle"></h1>
        <div class="r">
          <div class="child-pick">${I('user').replace('<svg', '<svg style="width:15px;height:15px"')}<select id="childSel">${S.children.map(c => `<option value="${c.id}" ${c.id === child().id ? 'selected' : ''}>${esc(c.nickname || c.name)} · ${esc(c.ageLabel)}</option>`).join('')}</select></div>
          <span class="sync-dot idle" id="syncDot" title="同步状态"></span><span class="user-chip" id="userChip">${esc(S.me.display_name || S.me.username)}</span>
        </div>
      </header>
      <main class="content" id="view"></main>
    </div>
  </div>
  <nav class="mob-nav">${NAV.filter(n => !['library', 'settings'].includes(n.k)).map(n => `<a href="#/${n.k}" data-k="${n.k}">${I(n.icon)}${n.name}</a>`).join('')}</nav>`;
  $('#childSel').onchange = e => { S.childId = e.target.value; localStorage.setItem('ga_child', S.childId); route(); };
  $('#userChip').onclick = () => { location.hash = '#/settings'; };
}

// 月龄 → 知识库章节（与 book/index.html CONFIG.bands 一致）
const chapOf = m => m == null || m < 0 ? 'c10' : ([[3,'c10'],[6,'c11'],[9,'c12'],[12,'c13'],[18,'c14'],[24,'c15'],[36,'c16'],[72,'c17'],[144,'c18']].find(b => m < b[0]) || [0,'c19'])[1];
const PAGES = {};
async function route() {
  if (!$('#pageTitle')) return; // 骨架还没渲染（建档后跳转瞬间）
  const k = (location.hash.replace('#/', '') || 'home').split('?')[0];
  const page = PAGES[k] ? k : 'home';
  $$('.nav a, .mob-nav a').forEach(a => a.classList.toggle('on', a.dataset.k === page));
  $('#pageTitle').textContent = NAV.find(n => n.k === page).name;
  Object.keys(CI).forEach(id => { try { CI[id].dispose(); } catch {} delete CI[id]; });
  $('#view').innerHTML = '<div class="card"><div class="thinking"><i></i><i></i><i></i>加载中</div></div>';
  try { await PAGES[page]($('#view')); } catch (e) { if (e.message !== '请先登录') $('#view').innerHTML = `<div class="alert red">${I('alert')}${esc(e.message)}</div>`; }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', () => S.me && route());
// 照片：从本机数据库按需取出显示
new MutationObserver(() => $$('img[data-media]:not([src])').forEach(async img => { img.src = await GA.media(img.dataset.media) || ''; })).observe(document.body, { childList: true, subtree: true });
// 后台同步：打开时同步一次；从其他设备拉到新数据时刷新当前页
GA.sync.onChange(st => {
  const el = $('#syncDot'); if (el) { el.className = 'sync-dot ' + st.state; el.title = st.msg; }
  // 拉到其他设备的新数据：没在填表时刷新当前页
  if (st.state === 'ok' && st.changed && S.me && !$('#modal').classList.contains('on') && $('#view')) api('GET', '/api/children').then(cs => { S.children = cs.children; route(); });
});

const secHead = (n, title, meta = '') => `<div class="sec-head"><div class="sec-l"><span class="sec-badge">${n}</span><span class="sec-title">${title}</span></div><div class="sec-meta">${meta}</div></div>`;
const kpi = (color, label, num, unit, desc, icon) => `<div class="kpi-card kc-${color}"><div class="kl">${label}</div><div class="kn">${num}<small>${unit}</small></div><div class="kd">${desc}</div><div class="ki">${I(icon)}</div></div>`;

// ---------- 工作台 ----------
PAGES.home = async v => {
  const d = await api('GET', '/api/dashboard?child=' + child().id);
  const c = d.child, s = d.stage;
  const upcoming = s.upcoming;
  const cp = d.nextCheckpoint;
  const pend = d.pendingChecks.filter(p => p.done < p.total);
  v.innerHTML = `${learnCard(d)}
  <div class="hero"><div class="hero-row">
    <div style="flex:1;min-width:240px">
      <div class="cm">${esc(c.nickname || c.name)}</div>
      <div class="age">${esc(c.ageLabel)}</div>
      <span class="badge bb stage">${upcoming ? '即将到来：' : ''}${esc(s.name)}</span>
      <div class="focus">${esc(s.focus)}</div>
    </div>
    <div class="side-info">
      ${cp != null ? `<div class="info-line">${I('calendar')}下一个发育检查节点：<b style="color:var(--t1)">${cp} 月龄</b></div>` : ''}
      <div class="info-line">${I('shield')}${pend.length ? `<span style="color:var(--amber-text)">有 ${pend.length} 组预警检查未完成</span>` : '预警检查已同步'}</div>
      <div class="info-line">${I('backup')}${d.lastBackup ? '最近同步：' + new Date(d.lastBackup.at).toLocaleString('zh-CN') : '尚未连接同步（数据只在本机）'}</div>
    </div>
  </div></div>
  ${d.concerns ? `<div class="alert red">${I('alert')}<div>发育追踪里有 <b>${d.concerns}</b> 条预警征象标记为“有这个情况”。这提示需要专业评估，不等于有问题——建议尽快带孩子到儿童保健科，向医生说明具体情况。<a href="#/growth">查看详情</a></div></div>` : ''}
  ${s.beyond ? `<div class="card"><div class="ch"><div class="ct">本阶段要点 · ${esc(s.name)}</div></div><div style="font-size:14px;margin:6px 0 10px">${esc(s.focus)}</div><div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn btn-primary" href="../book/#/${s.chapter}" target="_blank">📖 读本阶段完整章节</a><a class="btn" href="../book/#/c20" target="_blank">遇到具体问题：场景手册</a></div><div class="cap" style="margin-top:8px">成长记录、问顾问照常使用。</div></div>` : ''}
  <div class="g4">
    ${kpi('blue', '成长记录', d.counts.records, '条', '每一条都是给未来的礼物', 'camera')}
    ${kpi('yellow', '第一次', d.counts.firsts, '个', '里程碑时刻', 'star')}
    ${kpi('lake', '坚持陪伴', d.counts.streakWeeks, '周', '完成过亲子活动的周数', 'heart')}
    ${kpi('purple', '咨询顾问', d.counts.consults, '次', S.aiReady ? 'AI 顾问已启用' : '<b class="warn">离线知识卡模式</b>', 'chat')}
  </div>
  ${secHead(1, '本周要做的事', d.week)}
  <div class="g64">
    <div class="card"><div class="ch"><div class="ct">本周亲子活动</div><div class="cm">每周 3 个，按月龄自动安排</div></div>
      <div class="cap">不用全部做完。做了就勾上，顺手写一句孩子的反应，会同步进成长记录。</div>
      ${d.actions.length ? d.actions.map(a => `<div class="act ${a.done ? 'done' : ''}">
        <div class="tick ${a.done ? 'on' : ''}" data-act="${a.id}" data-done="${a.done}" data-name="${esc(a.name)}">${a.done ? I('check') : ''}</div>
        <div><div class="nm">${esc(a.name)} <span class="badge ${DOMAIN_BADGE[a.domain] || 'bg'}">${esc(a.domain)}</span></div>
        <div class="how">${esc(a.how)}</div>${a.note ? `<div class="note">${esc(a.note)}</div>` : ''}</div></div>`).join('')
        : `<div class="empty">${I('sprout')}${upcoming ? '孩子出生后，这里会按月龄安排每周活动。' : '本阶段暂无活动'}</div>`}
    </div>
    <div style="display:flex;flex-direction:column;gap:var(--gap-md)">
      ${d.followups.length ? `<div class="card"><div class="ch"><div class="ct">顾问回访</div><div class="cm">一周前的咨询</div></div>
        ${d.followups.map(f => `<div class="follow" style="margin-top:8px"><div class="q">你问过：“${esc(f.question)}”</div><div class="cm">方法用了吗？效果怎么样？</div>
          <div class="seg">${['有效', '一般', '没用', '没试'].map(x => `<button class="btn btn-sm" data-fb="${f.id}" data-v="${x}">${x}</button>`).join('')}</div></div>`).join('')}</div>` : ''}
      <div class="card"><div class="ch"><div class="ct">这个阶段，父母最该做的</div></div>
        <ul class="dots">${(s.parenting || []).map(p => `<li>${esc(p)}</li>`).join('') || '<li>——</li>'}</ul>
      </div>
    </div>
  </div>
  ${!s.beyond ? `${secHead(2, upcoming ? '提前了解：出生后的头三个月' : '本阶段预告', esc(s.name))}
  <div class="g2">
    <div class="card"><div class="ch"><div class="ct">孩子正在发生什么</div><div class="cm">个体差异很大，仅供参考</div></div>
      <div class="dev-grid">${Object.entries(s.development || {}).map(([k, val]) => `<div class="dev-item"><b>${esc(k)}</b><span>${esc(val)}</span></div>`).join('')}</div></div>
    <div class="card"><div class="ch"><div class="ct">日常照护</div><div class="cm">依据卫健委 2022 指南</div></div>
      <ul class="dots">${Object.entries(s.care || {}).map(([k, val]) => `<li><b>${esc(k)}：</b>${esc(val)}</li>`).join('')}</ul>
      ${d.next ? `<div class="cap" style="margin-top:12px">下一个阶段：<b>${esc(d.next.name)}</b>——${esc(d.next.focus)}</div>` : ''}
    </div>
  </div>` : ''}
  ${secHead(s.beyond ? 2 : 3, '最近的成长记录', `<a href="#/records">全部记录 →</a>`)}
  <div class="card">${d.recent.length ? `<div class="tl">${d.recent.map(r => recordHtml(r, true)).join('')}</div>`
    : `<div class="empty">${I('camera')}还没有记录。随手拍一张、写一句话，就是孩子成长的第一页。<button class="btn btn-primary" id="firstRec">${I('plus')}记录第一条</button></div>`}</div>`;

  $$('[data-act]', v).forEach(t => t.onclick = () => actionDone(t));
  $$('[data-fb]', v).forEach(b => b.onclick = async () => { await api('POST', `/api/consults/${b.dataset.fb}/feedback`, { feedback: b.dataset.v }); toast('谢谢反馈，顾问记住了'); route(); });
  bindRecordEvents(v);
  const fr = $('#firstRec'); if (fr) fr.onclick = () => openRecordForm();
};

function actionDone(t) {
  const id = t.dataset.act;
  if (t.dataset.done === '1') { api('POST', `/api/actions/${id}/done`, { done: false }).then(route); return; }
  openModal(`<h3>完成：${esc(t.dataset.name)}</h3>
    <div class="field"><label>孩子的反应（可选）</label><textarea class="textarea" id="actNote" placeholder="例如：第一次自己伸手够到了小球，笑得很开心"></textarea></div>
    <label class="chk"><input type="checkbox" id="actRec" checked>同步到成长记录</label>
    <div class="acts"><button class="btn" id="mx">取消</button><button class="btn btn-primary" id="mok">完成</button></div>`);
  $('#mx').onclick = closeModal;
  $('#mok').onclick = async () => {
    await api('POST', `/api/actions/${id}/done`, { done: true, note: $('#actNote').value.trim(), toRecord: $('#actRec').checked });
    closeModal(); toast('完成了，真棒的陪伴'); route();
  };
}

// ---------- 成长记录 ----------
function recordHtml(r, compact = false) {
  const t = TYPES[r.type] || TYPES.moment;
  const d = new Date(r.date + 'T12:00:00');
  const files = (r.files || []).map(f => `<img data-media="${esc(f.path)}" alt="" data-img="${esc(f.path)}">`).join('');
  return `<div class="rec ${r.type}">
    <div class="when"><div class="d">${d.getMonth() + 1}.${d.getDate()}</div><div class="a">${esc(r.ageLabel || '')}</div></div>
    <div class="card">
      <div class="meta"><span class="badge ${t.badge}">${t.name}</span>${(r.tags || []).map(x => `<span class="badge ${DOMAIN_BADGE[x] || 'bg'}">${esc(x)}</span>`).join('')}
        ${r.private ? `<span class="badge bg">仅珍藏</span>` : ''}${r.author ? `<span class="by">${esc(r.author)}</span>` : ''}</div>
      ${r.sealed ? `<div class="sealed">${I('lock')}这封信封存到 ${r.open_age} 岁再打开</div>`
        : `${r.content ? `<div class="body">${esc(r.content)}</div>` : ''}${files ? `<div class="thumbs">${files}</div>` : ''}`}
      ${!compact ? `<div class="rec-tools"><button class="btn btn-sm" data-edit="${r.id}">${I('edit')}编辑</button><button class="btn btn-sm btn-danger" data-del="${r.id}">${I('trash')}删除</button></div>` : ''}
    </div></div>`;
}
let REC_CACHE = [];
function bindRecordEvents(v) {
  $$('[data-img]', v).forEach(img => img.onclick = () => openModal(`<img src="${img.src}" style="width:100%;border-radius:12px"><div class="acts"><button class="btn" id="mx">关闭</button></div>`) || ($('#mx').onclick = closeModal));
  $$('[data-del]', v).forEach(b => b.onclick = async () => {
    if (!await confirmBox('删除这条记录？', '删除后照片也会一起删除，无法恢复。', '删除', true)) return;
    await api('DELETE', '/api/records/' + b.dataset.del); toast('已删除'); route();
  });
  $$('[data-edit]', v).forEach(b => b.onclick = () => openRecordForm(REC_CACHE.find(r => r.id === b.dataset.edit)));
}

function openRecordForm(rec) {
  const edit = !!rec; let type = rec?.type || 'moment'; let tags = new Set(rec?.tags || []); let files = [];
  openModal(`<h3>${edit ? '编辑记录' : '记录此刻'}</h3>
    <div class="type-pick">${Object.entries(TYPES).map(([k, t]) => `<button type="button" data-t="${k}" class="${k === type ? 'on' : ''}" ${edit && (k === 'letter' || rec.type === 'letter') && k !== rec.type ? 'disabled' : ''}>${I(t.icon)}${t.name}</button>`).join('')}</div>
    <div class="field"><label id="cLabel">发生了什么</label><textarea class="textarea" id="rContent" placeholder="一句话就够了">${esc(rec?.content || '')}</textarea></div>
    <div class="form-grid">
      <div class="field"><label>日期</label><input class="input" type="date" id="rDate" value="${esc(rec?.date || todayStr())}"></div>
      <div class="field" id="openAgeF"><label>封存到几岁打开</label><select class="select" id="rOpen">${[6, 10, 12, 16, 18, 20].map(a => `<option value="${a}" ${a === 18 ? 'selected' : ''}>${a} 岁</option>`).join('')}</select></div>
    </div>
    ${edit ? '' : `<div class="field"><label>照片</label><label class="drop">${I('camera')} 点击选择照片（最多 9 张，自动压缩）<input type="file" id="rFiles" accept="image/*" multiple hidden></label><div class="prev" id="rPrev"></div></div>`}
    <div class="field"><label>领域标签 <span class="hint" style="font-weight:600">${S.aiReady ? '不选的话，AI 会自动打标签' : '可选'}</span></label>
      <div class="seg">${DOMAINS.map(x => `<button type="button" class="btn btn-sm ${tags.has(x) ? 'active' : ''}" data-tag="${x}">${x}</button>`).join('')}</div></div>
    <label class="chk"><input type="checkbox" id="rPrivate" ${rec?.private ? 'checked' : ''}>仅珍藏（不参与 AI 分析和月度小结）</label>
    <div class="acts"><button class="btn" id="mx">取消</button><button class="btn btn-primary" id="mok">保存</button></div>`);
  const sync = () => {
    $$('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === type));
    $('#openAgeF').classList.toggle('hidden', type !== 'letter');
    $('#cLabel').textContent = { moment: '发生了什么', first: '第一次做到了什么', quote: '孩子说了什么（原话）', work: '这是什么作品', letter: '想对孩子说的话' }[type];
  };
  sync();
  $$('[data-t]').forEach(b => b.onclick = () => { type = b.dataset.t; sync(); });
  $$('[data-tag]').forEach(b => b.onclick = () => { tags.has(b.dataset.tag) ? tags.delete(b.dataset.tag) : tags.add(b.dataset.tag); b.classList.toggle('active'); });
  const fi = $('#rFiles');
  if (fi) fi.onchange = () => {
    files = [...fi.files].slice(0, 9);
    $('#rPrev').innerHTML = files.map(f => f.type.startsWith('image') ? `<img src="${URL.createObjectURL(f)}">` : `<span class="badge bl">视频 ${esc(f.name)}</span>`).join('');
  };
  $('#mx').onclick = closeModal;
  $('#mok').onclick = async () => {
    const btn = $('#mok'); btn.disabled = true; btn.textContent = '保存中…';
    try {
      if (edit) {
        await api('PUT', '/api/records/' + rec.id, { content: $('#rContent').value.trim(), date: $('#rDate').value, tags: [...tags], private: $('#rPrivate').checked, type });
      } else {
        const fd = new FormData();
        fd.append('child_id', child().id); fd.append('type', type); fd.append('content', $('#rContent').value.trim());
        fd.append('date', $('#rDate').value); fd.append('tags', JSON.stringify([...tags])); fd.append('private', $('#rPrivate').checked ? '1' : '0');
        fd.append('open_age', $('#rOpen').value);
        files.forEach(f => fd.append('files', f));
        await api('POST', '/api/records', fd);
      }
      closeModal(); toast('已保存'); route();
    } catch (e) { toast(e.message); btn.disabled = false; btn.textContent = '保存'; }
  };
}

let recFilter = { type: '', month: '', q: '' };
PAGES.records = async v => {
  const qs = new URLSearchParams({ child: child().id, ...Object.fromEntries(Object.entries(recFilter).filter(([, x]) => x)) });
  const d = await api('GET', '/api/records?' + qs); REC_CACHE = d.records;
  const groups = {};
  d.records.forEach(r => { (groups[r.date.slice(0, 7)] ||= []).push(r); });
  const month = recFilter.month || todayStr().slice(0, 7);
  v.innerHTML = `
  <div class="card" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
    <div class="seg"><button class="btn btn-sm ${!recFilter.type ? 'active' : ''}" data-ft="">全部</button>${Object.entries(TYPES).map(([k, t]) => `<button class="btn btn-sm ${recFilter.type === k ? 'active' : ''}" data-ft="${k}">${t.name}</button>`).join('')}</div>
    <input class="input" type="month" id="fMonth" value="${esc(recFilter.month)}" style="width:150px">
    <input class="input" id="fQ" placeholder="搜索记录" value="${esc(recFilter.q)}" style="width:160px">
    <div style="margin-left:auto;display:flex;gap:8px"><button class="btn" id="sumBtn">${I('book')}${month.replace('-', ' 年 ')} 月小结</button><button class="btn btn-primary" id="addRec">${I('plus')}记录此刻</button></div>
  </div>
  <div id="sumBox"></div>
  <div class="tl">${Object.keys(groups).length ? Object.entries(groups).map(([m, rs]) => `<div class="tl-month">${m.replace('-', ' 年 ')} 月 · ${rs.length} 条</div>${rs.map(r => recordHtml(r)).join('')}`).join('')
    : `<div class="card"><div class="empty">${I('camera')}${recFilter.type || recFilter.month || recFilter.q ? '没有符合条件的记录' : '还没有记录。日常一句话、一个“第一次”、一句童言童语，都值得留下来。'}<button class="btn btn-primary" id="addRec2">${I('plus')}记录此刻</button></div></div>`}</div>`;
  $$('[data-ft]', v).forEach(b => b.onclick = () => { recFilter.type = b.dataset.ft; route(); });
  $('#fMonth').onchange = e => { recFilter.month = e.target.value; route(); };
  $('#fQ').onkeydown = e => { if (e.key === 'Enter') { recFilter.q = e.target.value.trim(); route(); } };
  $('#addRec').onclick = () => openRecordForm();
  const a2 = $('#addRec2'); if (a2) a2.onclick = () => openRecordForm();
  bindRecordEvents(v);
  const showSum = (content, m) => { $('#sumBox').innerHTML = `<div class="card"><div class="ch"><div class="ct">${m.replace('-', ' 年 ')} 月成长小结</div><button class="btn btn-sm" id="regen">重新生成</button></div>${md(content)}</div>`; $('#regen').onclick = gen; };
  const gen = async () => {
    $('#sumBox').innerHTML = `<div class="card"><div class="thinking"><i></i><i></i><i></i>正在整理这个月的点点滴滴…</div></div>`;
    try { const r = await api('POST', '/api/summary', { child_id: child().id, month }); showSum(r.content, month); }
    catch (e) { $('#sumBox').innerHTML = `<div class="alert amber">${I('info')}${esc(e.message)}</div>`; }
  };
  $('#sumBtn').onclick = async () => {
    const r = await api('GET', `/api/summary?child=${child().id}&month=${month}`);
    r.summary ? showSum(r.summary.content, month) : gen();
  };
};

// ---------- 发育追踪 ----------
PAGES.growth = async v => {
  const [ck, ms] = await Promise.all([api('GET', '/api/checks?child=' + child().id), api('GET', '/api/measures?child=' + child().id)]);
  const m = ck.months;
  const map = {}; ck.checks.forEach(x => { map[x.age + '|' + x.item] = x.status; });
  const cur = ck.groups.find(g => g.age >= m) || ck.groups[ck.groups.length - 1];
  const concerns = ck.checks.filter(x => x.status === 'no');
  v.innerHTML = `
  <div class="alert blue">${I('info')}<div>下面的预警征象逐字来自国家基本公卫《儿童心理行为发育问题预警征象筛查表》，和儿保体检用的是同一张表。<b>它是筛查，不是诊断</b>：到了对应月龄，出现任何一条（标记“有这个情况”），都提示需要专业评估，请到儿童保健科就诊，不要“再等等看”。</div></div>
  ${concerns.length ? `<div class="alert red">${I('alert')}<div>目前有 ${concerns.length} 条标记为“有这个情况”：${concerns.map(x => `${x.age}月龄·${esc(x.item)}`).join('；')}。建议尽快带孩子到儿童保健科，把这些具体表现告诉医生。</div></div>` : ''}
  ${secHead(1, '预警征象检查', `当前 ${m < 0 ? '孕期' : m + ' 月龄'}`)}
  <div class="g2">${ck.groups.map(g => {
    const due = m >= g.age - 0.5; const isCur = g === cur;
    return `<div class="ck-group ${isCur ? 'cur' : ''} ${!due && !isCur ? 'future' : ''}">
      <div class="ck-head"><b>${g.age < 24 ? g.age + ' 月龄' : (g.age / 12) + ' 岁'}</b>
        ${isCur ? '<span class="badge bl">当前节点</span>' : due ? '<span class="badge bg">已过</span>' : '<span class="badge bg">未到</span>'}</div>
      ${g.items.map(it => { const st = map[g.age + '|' + it]; return `<div class="ck-item"><span>${esc(it)}</span>
        <div class="ck-btns"><button class="btn ok ${st === 'ok' ? 'active' : ''}" data-ck="${g.age}" data-it="${esc(it)}" data-st="ok" ${due || isCur ? '' : 'disabled'}>没有</button>
        <button class="btn no ${st === 'no' ? 'active' : ''}" data-ck="${g.age}" data-it="${esc(it)}" data-st="no" ${due || isCur ? '' : 'disabled'}>有这个情况</button></div></div>`; }).join('')}
    </div>`; }).join('')}</div>
  ${secHead(2, '生长测量', '身长/身高、体重、头围')}
  <div class="g46">
    <div class="card"><div class="ch"><div class="ct">新增测量</div><div class="cm">建议在儿保体检后录入</div></div>
      <form id="msForm" class="form-grid" style="margin-top:8px">
        <div class="field"><label>日期</label><input class="input" type="date" name="date" value="${todayStr()}"></div>
        <div class="field"><label>身长/身高（cm）</label><input class="input" type="number" step="0.1" name="height"></div>
        <div class="field"><label>体重（kg）</label><input class="input" type="number" step="0.01" name="weight"></div>
        <div class="field"><label>头围（cm）</label><input class="input" type="number" step="0.1" name="head"></div>
        <div class="field" style="grid-column:1/-1"><label>备注</label><input class="input" name="note" placeholder="如：6 月龄儿保"></div>
        <button class="btn btn-primary" style="grid-column:1/-1">${I('plus')}保存</button>
      </form>
      <div class="cap" style="margin-top:10px">家庭自我监测：按卫健委指南，体重、身长低于第 3 百分位或高于第 97 百分位，或生长速度变平、下降、突增时，应及时就诊。百分位请对照儿保手册上的生长曲线图（v2 会内置标准曲线）。</div>
    </div>
    <div class="card"><div class="ch"><div class="ct">生长记录</div><div class="cm">${ms.measures.length} 次测量</div></div>
      ${ms.measures.length ? `<div id="chW" class="chart" style="height:220px"></div><div id="chH" class="chart" style="height:220px"></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>日期</th><th>月龄</th><th style="text-align:right">身长 cm</th><th style="text-align:right">体重 kg</th><th style="text-align:right">头围 cm</th><th>备注</th><th></th></tr></thead>
      <tbody>${[...ms.measures].reverse().map(x => `<tr><td>${x.date}</td><td>${x.months}</td><td class="num">${x.height ?? '—'}</td><td class="num">${x.weight ?? '—'}</td><td class="num">${x.head ?? '—'}</td><td>${esc(x.note)}</td><td><button class="btn btn-sm btn-danger" data-dm="${x.id}">删除</button></td></tr>`).join('')}</tbody></table></div>`
      : `<div class="empty">${I('chart')}还没有测量数据。每次儿保体检后录一次，就能看到成长曲线。</div>`}
    </div>
  </div>`;
  $$('[data-ck]', v).forEach(b => b.onclick = async () => {
    const st = b.classList.contains('active') ? 'clear' : b.dataset.st;
    await api('POST', '/api/checks', { child_id: child().id, age: Number(b.dataset.ck), item: b.dataset.it, status: st });
    route();
  });
  $('#msForm').onsubmit = async e => {
    e.preventDefault();
    try { await api('POST', '/api/measures', { child_id: child().id, ...Object.fromEntries(new FormData(e.target)) }); toast('已保存'); route(); }
    catch (err) { toast(err.message); }
  };
  $$('[data-dm]', v).forEach(b => b.onclick = async () => { if (await confirmBox('删除这次测量？', '删除后无法恢复。', '删除', true)) { await api('DELETE', '/api/measures/' + b.dataset.dm); route(); } });
  if (ms.measures.length) {
    const line = (id, key, unit, color, grad) => {
      const pts = ms.measures.filter(x => x[key] != null);
      const ch = mk(id); if (!ch) return;
      ch.setOption({
        tooltip: { ...TIP, trigger: 'axis', valueFormatter: val => val + ' ' + unit },
        grid: { left: 44, right: 20, top: 40, bottom: 30 },
        title: { text: (key === 'weight' ? '体重' : '身长/身高') + `（${unit}）`, left: 0, top: 0, textStyle: { fontSize: 13, fontWeight: 900, color: '#0D1117' } },
        xAxis: { type: 'category', data: pts.map(x => x.months + '月'), ...AX },
        yAxis: { type: 'value', scale: true, ...AX, splitLine: { lineStyle: { color: '#F3F4F6' } } },
        series: [{ type: 'line', smooth: true, symbol: 'circle', symbolSize: 8, data: pts.map(x => x[key]), lineStyle: { width: 3, color }, itemStyle: { color },
          areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: grad }, { offset: 1, color: 'rgba(255,255,255,0)' }] } },
          label: { show: true, position: 'top', fontWeight: 800, color, formatter: p => p.value + unit } }],
      });
    };
    line('chW', 'weight', 'kg', '#5470c6', 'rgba(84,112,198,.22)');
    line('chH', 'height', 'cm', '#9a60b4', 'rgba(154,96,180,.18)');
  }
};

// ---------- 问顾问 ----------
PAGES.ask = async v => {
  const [d, K] = await Promise.all([api('GET', '/api/consults?child=' + child().id), loadKnowledge()]);
  const c = child();
  const quick = ['晚上总是醒好几次怎么办', '一不顺心就发脾气', '不好好吃饭，要追着喂', '这个月可以陪他玩什么', '说话好像比较晚', '要去上班了，孩子离不开我'];
  const cardName = id => K.methods.cards.find(x => x.id === id)?.title || id;
  const list = [...d.consults].reverse();
  v.innerHTML = `
  ${S.aiReady ? '' : `<div class="alert amber">${I('info')}<div>当前是<b>离线知识卡模式</b>：会按问题匹配方法卡回答。${S.me.role === 'admin' ? '到 <a href="#/settings">设置</a> 填入 DeepSeek API Key 后，' : '管理员配置 AI Key 后，'}顾问会结合 ${esc(c.nickname || c.name)} 的月龄和成长记录给出个性化回答。</div></div>`}
  <div class="chat" id="chat">${list.length ? list.map(qa => qaHtml(qa, cardName)).join('') : `<div class="card"><div class="empty">${I('chat')}<div>遇到具体情况就来问：描述发生了什么、孩子多大、你试过什么。<br>顾问会按“为什么 → 怎么做 → 怎么说 → 别做什么 → 何时就医”回答，一周后还会回访效果。</div></div></div>`}</div>
  <div class="ask-box"><div class="card">
    <div class="ask-row"><textarea class="textarea" id="askQ" placeholder="例如：最近一放下就哭，必须抱着才睡，怎么办？"></textarea><button class="btn btn-primary" id="askBtn" style="min-height:52px">发送</button></div>
    <div class="quick">${quick.map(q => `<button data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <div class="cap" style="margin:8px 0 0">顾问提供养育方法参考，不能替代医生诊断。孩子发热、受伤、精神差等情况请直接就医，紧急情况拨打 120。</div>
  </div></div>`;
  bindFeedback(v);
  setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 50);
  $$('[data-q]', v).forEach(b => b.onclick = () => { $('#askQ').value = b.dataset.q; $('#askQ').focus(); });
  const send = async () => {
    const q = $('#askQ').value.trim(); if (q.length < 2) return toast('描述一下遇到的情况');
    const btn = $('#askBtn'); btn.disabled = true;
    const box = $('#chat'); const emp = $('.empty', box); if (emp) box.innerHTML = '';
    box.insertAdjacentHTML('beforeend', `<div class="qa" id="pending"><div class="q">${esc(q)}</div><div class="card a"><div class="thinking"><i></i><i></i><i></i>顾问正在思考…</div></div></div>`);
    window.scrollTo(0, document.body.scrollHeight);
    try {
      const r = await api('POST', '/api/ask', { child_id: c.id, question: q });
      $('#pending').outerHTML = qaHtml({ id: r.id, question: q, answer: r.answer, cards: JSON.stringify(r.cards), mode: r.mode, created_at: '刚刚' }, cardName);
      $('#askQ').value = ''; bindFeedback(v);
    } catch (e) { $('#pending .a').innerHTML = `<div class="alert red">${I('alert')}${esc(e.message)}</div>`; $('#pending').removeAttribute('id'); }
    btn.disabled = false;
  };
  $('#askBtn').onclick = send;
  $('#askQ').onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); };
};
function qaHtml(qa, cardName) {
  let cards = []; try { cards = JSON.parse(qa.cards || '[]'); } catch {}
  return `<div class="qa"><div class="q">${esc(qa.question)}</div><div class="card a">${md(qa.answer)}
    <div class="a-meta"><span class="badge ${qa.mode === 'ai' ? 'bb' : 'ba'}">${qa.mode === 'ai' ? 'AI 顾问' : '离线知识卡'}</span>
    ${cards.map(id => `<span class="badge bp">${esc(cardName(id))}</span>`).join('')}
    <span class="cm" style="margin-left:auto">${esc(qa.author || '')} ${esc(qa.created_at || '')}</span></div>
    <div class="seg" style="margin-top:8px" data-fbrow="${qa.id}">${qa.feedback ? `<span class="badge ${qa.feedback === '有效' ? 'bb' : qa.feedback === '没用' ? 'br' : 'bg'}">反馈：${esc(qa.feedback)}</span>`
      : `<span class="cm" style="align-self:center">用过之后，效果如何？</span>${['有效', '一般', '没用'].map(x => `<button class="btn btn-sm" data-fb2="${qa.id}" data-v="${x}">${x}</button>`).join('')}`}</div>
  </div></div>`;
}
function bindFeedback(v) {
  $$('[data-fb2]', v).forEach(b => b.onclick = async () => {
    await api('POST', `/api/consults/${b.dataset.fb2}/feedback`, { feedback: b.dataset.v });
    $(`[data-fbrow="${b.dataset.fb2}"]`).innerHTML = `<span class="badge bb">反馈：${esc(b.dataset.v)}</span>`;
    toast('已记录');
  });
}

// ---------- 知识库 ----------
let libTab = 'stage', libStage = null;
// ---------- 育儿体系 ----------
const GRADE = { A: ['bb', 'A 证据强'], B: ['bl', 'B 证据中'], C: ['bp', 'C 经验/理论'], X: ['br', 'X 被高估'], 官方: ['bb', '官方指南'] };
const gradeBadge = g => { const x = GRADE[g] || ['bg', g]; return `<span class="badge ${x[0]}">${x[1]}</span>`; };
const READ_ST = { want: '想读', reading: '在读', done: '读完' };
function learnCard(d) {
  if (!d.system) return '';
  const done = d.reading.overview?.status === 'done', st = d.system.stage;
  if (!done) return `<div class="alert blue" style="margin-bottom:14px">${I('layers')}<div><b>先花 10 分钟读懂这套育儿体系。</b>工作台上的活动、记录和建议，都是从这套体系推出来的。<a href="#/system">现在去看 →</a></div></div>`;
  const books = d.system.books.slice(0, 3);
  return `<div class="card" style="margin-bottom:14px"><div class="ch"><div class="ct">${esc(st.key)} · 这个阶段你要学什么</div><a class="cm" href="#/system?tab=stage">完整路线 →</a></div>
    <div class="cap">${esc(st.learn.what)}　·　练习：${esc(st.learn.practice)}</div>
    <div class="seg">${books.map(b => `<a class="btn btn-sm ${d.reading[b.id]?.status === 'done' ? 'active' : ''}" href="#/system?tab=books&book=${b.id}">${b.type === 'official' ? '📄' : '📖'} ${esc(b.title.split('：')[0])}${d.reading[b.id] ? ' · ' + READ_ST[d.reading[b.id].status] : ''}</a>`).join('')}</div></div>`;
}
function bookCard(b, sys, my, fam, open) {
  const mine = my[b.id]; const others = (fam[b.id] || []).filter(r => r.member_id !== S.me.id && r.status === 'done');
  const th = b.theories.map(id => sys.theories.find(t => t.id === id)).filter(Boolean);
  return `<div class="card book" id="book-${b.id}" style="margin-bottom:12px">
    <div class="ch"><div class="ct">${b.type === 'official' ? '📄' : '📖'} ${esc(b.title)}</div>${gradeBadge(b.grade)}</div>
    <div class="cap">${b.original ? esc(b.original) + ' · ' : ''}${esc(b.author)} · ${esc(b.cn)}${b.url ? ` · <a href="${esc(b.url)}" target="_blank" rel="noopener">免费阅读原文</a>` : ''}</div>
    <div style="font-size:14px;margin:6px 0">${esc(b.core)}</div>
    ${open ? `<div class="g2" style="margin-top:8px">
      <div><div class="ct" style="font-size:13px">核心观点</div><ul class="dots">${b.ideas.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div><div class="ct" style="font-size:13px">在家怎么用</div><ul class="dots">${b.use.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="alert amber" style="margin-top:8px;font-size:12.5px">${I('info')}<div><b>局限：</b>${esc(b.limits)}</div></div></div></div>
      <div class="cap" style="margin-top:6px">对应理论：${th.map(t => `<a href="#/system?tab=theory&t=${t.id}">${esc(t.name)}</a>`).join('、') || '—'}　·　适合阶段：${b.stages.map(id => sys.stages.find(x => x.id === id)?.key).join('、')}</div>
      <div class="field" style="margin-top:8px"><label>我的读书笔记：我家要改的一个做法</label><textarea class="textarea" data-note="${b.id}" placeholder="读完写一句，比如：孩子哭闹时先说出他的感受，不急着讲道理">${esc(mine?.note || '')}</textarea></div>` : ''}
    <div class="toolbar" style="margin-top:10px;margin-bottom:0">${Object.entries(READ_ST).map(([k, n]) => `<button class="btn btn-sm ${mine?.status === k ? 'active' : ''}" data-rs="${b.id}" data-v="${k}">${n}</button>`).join('')}
      ${others.length ? `<span class="cm">${others.map(o => esc(o.who)).join('、')} 已读完</span>` : ''}<span class="grow"></span>
      ${open ? '' : `<a class="btn btn-sm" href="#/system?tab=books&book=${b.id}">展开读书卡</a>`}</div></div>`;
}
let sysTab = 'overview';
PAGES.system = async v => {
  const qs = new URLSearchParams(location.hash.split('?')[1] || '');
  if (qs.get('tab')) sysTab = qs.get('tab');
  const d = await api('GET', '/api/system?child=' + (child()?.id || ''));
  const sys = d.system, my = d.reading, fam = d.family;
  const cur = sys.stages.find(x => x.id === d.current);
  const tabs = [['overview', '体系总览'], ['stage', '阶段路线'], ['theory', '理论库'], ['books', '书单'], ['mine', '我的学习']];
  let body = '';
  if (sysTab === 'overview') {
    body = `<a class="card" href="../book/" target="_blank" style="display:block;margin-bottom:14px;background:var(--accent-grad);color:#fff"><div style="font-size:16px;font-weight:900">📖 育儿体系知识库：24 章完整阅读</div><div style="font-size:13px;opacity:.92;margin-top:4px">七个核心方法（含研究证据）、0–3 岁按月龄 7 章、3–18 岁分阶段、高频场景手册</div></a><div class="card"><div class="ct">为什么需要一套体系</div><div style="font-size:14px;margin:8px 0">${esc(sys.intro.why)}</div>
      <ol class="dots" style="padding-left:20px">${sys.intro.path.map(x => `<li>${esc(x)}</li>`).join('')}</ol><div class="cap">${esc(sys.intro.promise)}</div></div>
    ${secHead(1, '六层主干', '从上往下推，每一层回答一个问题')}
    <div class="g3">${sys.overview.layers.map(l => `<div class="card"><div class="ch"><div class="ct">${l.n}. ${esc(l.name)}</div></div><div class="cap">${esc(l.q)}</div><div style="font-size:13.5px">${esc(l.text)}</div></div>`).join('')}</div>
    ${secHead(2, sys.overview.core.name)}
    <div class="card"><div style="font-size:14px">${esc(sys.overview.core.text)}</div><div class="cap" style="margin-top:8px">为什么选它当主轴：${sys.overview.core.why.map(esc).join('；')}</div></div>
    ${secHead(3, '四条护栏', '任何阶段、任何方法都不能突破')}
    <div class="card"><ol class="dots" style="padding-left:20px">${sys.overview.guardrails.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
    <div class="toolbar" style="margin-top:14px">${my.overview?.status === 'done' ? `<span class="badge bb">已读完体系总览</span>` : `<button class="btn btn-primary" data-rs="overview" data-v="done">我读完了，去看孩子当前阶段</button>`}</div>`;
  } else if (sysTab === 'stage') {
    body = `<div class="seg" style="margin-bottom:12px">${sys.stages.map(x => `<a class="btn btn-sm ${x.id === (qs.get('s') || d.current) ? 'active' : ''}" href="#/system?tab=stage&s=${x.id}">${esc(x.key)}${x.id === d.current ? ' · 当前' : ''}</a>`).join('')}</div>`;
    const st = sys.stages.find(x => x.id === (qs.get('s') || d.current)) || sys.stages[0];
    const bk = id => sys.books.find(b => b.id === id);
    body += `<div class="card"><div class="ch"><div class="ct">${esc(st.key)} · ${esc(st.front)}</div><span class="badge bl">${esc(st.share)}</span></div>
      <div style="font-size:15px;font-weight:800;margin:6px 0">${esc(st.task)}</div>
      <div class="cap">主要依据：${st.theories.map(id => sys.theories.find(t => t.id === id)).map(t => `<a href="#/system?tab=theory&t=${t.id}">${esc(t.name)}</a>`).join('、')}</div></div>
    <div class="g2" style="margin-top:14px">
      <div class="card"><div class="ct">父母要做的事</div><ul class="dots">${st.actions.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="cap" style="margin-top:8px"><b>不必焦虑：</b>${esc(st.notWorry)}</div>
        <div class="alert red" style="margin-top:8px;font-size:12.5px">${I('alert')}<div><b>需要求助的信号：</b>${esc(st.seekHelp)}</div></div></div>
      <div class="card"><div class="ct">父母要学的</div><div style="font-size:14px;margin:6px 0">${esc(st.learn.what)}</div>
        <div class="cap"><b>必读：</b></div>${st.learn.read.map(bk).map(b => `<a class="btn btn-sm ${my[b.id]?.status === 'done' ? 'active' : ''}" style="margin:0 6px 6px 0" href="#/system?tab=books&book=${b.id}">${b.type === 'official' ? '📄' : '📖'} ${esc(b.title.split('：')[0])}${my[b.id] ? ' · ' + READ_ST[my[b.id].status] : ''}</a>`).join('')}
        <div class="cap" style="margin-top:6px"><b>选读：</b></div>${st.learn.optional.map(bk).map(b => `<a class="btn btn-sm" style="margin:0 6px 6px 0" href="#/system?tab=books&book=${b.id}">📖 ${esc(b.title.split('：')[0])}</a>`).join('')}
        <div class="cap" style="margin-top:8px"><b>本阶段练习：</b>${esc(st.learn.practice)}</div><div class="cap"><b>怎么算学会了：</b>${esc(st.learn.check)}</div></div></div>
    <a class="btn btn-primary" style="margin-top:12px" href="../book/#/${st.id === d.current ? chapOf(child().months) : ['c10','c14','c17','c18','c19'][sys.stages.indexOf(st)] || 'c00'}" target="_blank">📖 读本阶段完整章节：做什么、怎么做、怎么说</a>
    ${st.sub.length ? `<div class="cap" style="margin-top:10px">细分月龄段的发展特点和亲子游戏，见 <a href="#/library">知识库 → 阶段指南</a>。</div>` : ''}`;
  } else if (sysTab === 'theory') {
    const tid = qs.get('t');
    body = sys.theories.map(t => `<div class="card" id="th-${t.id}" style="margin-bottom:12px;${t.id === tid ? 'box-shadow:0 0 0 2px var(--accent)' : ''}">
      <div class="ch"><div class="ct">${esc(t.name)}</div>${gradeBadge(t.grade)}</div><div class="cap">${esc(t.people)} · 适用：${esc(t.ages)}</div>
      <div style="font-size:14px;margin:6px 0">${esc(t.core)}</div>
      <div class="cap"><b>父母怎么做：</b>${t.doing.map(esc).join('；')}</div>
      <div class="cap">${t.books.length ? '<b>相关书：</b>' + t.books.map(id => sys.books.find(b => b.id === id)).map(b => `<a href="#/system?tab=books&book=${b.id}">${esc(b.title.split('：')[0])}</a>`).join('、') : ''}${t.evidence.length ? '　<b>证据：</b>' + t.evidence.map(e => `<a href="../#/evidence" target="_blank">${e}</a>`).join(' ') : ''}</div></div>`).join('');
  } else if (sysTab === 'books') {
    const open = qs.get('book');
    const stageFilter = qs.get('s') || '';
    const list = sys.books.filter(b => !stageFilter || b.stages.includes(stageFilter));
    body = `<div class="seg" style="margin-bottom:12px"><a class="btn btn-sm ${!stageFilter ? 'active' : ''}" href="#/system?tab=books">全部 ${sys.books.length}</a>${sys.stages.map(x => `<a class="btn btn-sm ${stageFilter === x.id ? 'active' : ''}" href="#/system?tab=books&s=${x.id}">${esc(x.key)}</a>`).join('')}</div>
      <div class="cap" style="margin-bottom:10px">每本书的观点由成长顾问用自己的话提炼，不替代原书；标注「证据中/弱」的书，读的时候取方法、看清局限。</div>
      ${list.map(b => bookCard(b, sys, my, fam, b.id === open)).join('')}`;
  } else {
    const rows = sys.books.map(b => ({ b, r: my[b.id] })).filter(x => x.r);
    const done = rows.filter(x => x.r.status === 'done').length;
    body = `<div class="g3">${kpi('blue', '读完', done, '本', '共 ' + sys.books.length + ' 本', 'book')}${kpi('lake', '在读', rows.filter(x => x.r.status === 'reading').length, '本', '', 'book')}${kpi('purple', '读书笔记', rows.filter(x => x.r.note).length, '条', '每条是一个要改的做法', 'edit')}</div>
      <div class="card" style="margin-top:14px"><div class="ct">我的书架与笔记</div>${rows.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>书</th><th>状态</th><th>我家要改的做法</th></tr></thead><tbody>${rows.map(x => `<tr><td><a href="#/system?tab=books&book=${x.b.id}">${esc(x.b.title.split('：')[0])}</a></td><td><span class="badge ${x.r.status === 'done' ? 'bb' : 'bl'}">${READ_ST[x.r.status] || ''}</span></td><td>${esc(x.r.note || '')}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty"><div class="ico">📚</div>还没开始读书<a class="btn btn-primary" href="#/system?tab=stage">看当前阶段该读什么</a></div>`}</div>`;
  }
  v.innerHTML = `${cur ? `<div class="cap" style="margin-bottom:8px">${esc(child().nickname || child().name)} 现在处于 <b>${esc(cur.key)}</b>（${esc(cur.front)}）</div>` : ''}
    <div class="tabs">${tabs.map(([k, n]) => `<a class="btn ${sysTab === k ? 'active' : ''}" href="#/system?tab=${k}">${n}</a>`).join('')}</div>${body}`;
  $$('[data-rs]', v).forEach(b => b.onclick = async () => {
    await api('POST', '/api/reading', { book_id: b.dataset.rs, status: b.dataset.v });
    if (b.dataset.rs === 'overview') { toast('好，接下来看孩子当前阶段'); location.hash = '#/system?tab=stage'; return; }
    toast(b.dataset.v === 'done' ? '读完了！写一条读书笔记吧' : '已标记'); route();
  });
  $$('[data-note]', v).forEach(t => t.onchange = async () => { await api('POST', '/api/reading', { book_id: t.dataset.note, note: t.value.trim() }); toast('笔记已保存'); });
  const tgt = qs.get('book') ? $('#book-' + qs.get('book')) : qs.get('t') ? $('#th-' + qs.get('t')) : null;
  if (tgt) setTimeout(() => tgt.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
};

PAGES.library = async v => {
  const K = await loadKnowledge();
  const st = K.stages.stages;
  const m = child().months;
  if (!libStage) libStage = (st.find(s => m >= s.from && m < s.to) || st[0]).id;
  const s = st.find(x => x.id === libStage);
  let body = '';
  if (libTab === 'stage') {
    body = `<div class="k-stage-nav">${st.map(x => `<button class="btn btn-sm ${x.id === libStage ? 'active' : ''}" data-st="${x.id}">${x.from}–${x.to} 月</button>`).join('')}</div>
    <div class="hero"><div class="age" style="font-size:22px">${esc(s.name)}</div><div class="focus">${esc(s.focus)}</div></div>
    <div class="g2">
      <div class="card"><div class="ch"><div class="ct">发展特点</div></div><div class="dev-grid">${Object.entries(s.development).map(([k, x]) => `<div class="dev-item"><b>${k}</b><span>${esc(x)}</span></div>`).join('')}</div></div>
      <div class="card"><div class="ch"><div class="ct">养育要点</div></div><ul class="dots">${s.parenting.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
    </div>
    <div class="card"><div class="ch"><div class="ct">亲子游戏</div><div class="cm">每周会从这里轮换安排</div></div>
      <div class="g2">${s.games.map(g => `<div class="dev-item"><b>${esc(g.name)} <span class="badge ${DOMAIN_BADGE[g.domain] || 'bg'}">${esc(g.domain)}</span></b><span>${esc(g.how)}</span></div>`).join('')}</div></div>
    <div class="g2">
      <div class="card"><div class="ch"><div class="ct">日常照护</div></div><ul class="dots">${Object.entries(s.care).map(([k, x]) => `<li><b>${k}：</b>${esc(x)}</li>`).join('')}</ul></div>
      <div class="card"><div class="ch"><div class="ct">${s.warnings.age} 月龄预警征象</div><div class="cm">任何一条 → 到儿童保健科</div></div><ul class="dots warn">${s.warnings.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    </div>`;
  } else if (libTab === 'method') {
    body = `<div class="g2">${K.methods.cards.map(c => `<div class="card"><div class="ch"><div class="ct">${esc(c.title)}</div><div class="cm">${c.ages[0]}–${c.ages[1]} 月龄</div></div>
      <div class="cap">${esc(c.why)}</div>
      <b style="font-size:12.5px;color:var(--accent)">怎么做</b><ol style="padding-left:18px;font-size:13px;margin:4px 0 8px">${c.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
      <b style="font-size:12.5px;color:var(--accent)">可以这样说</b><ul class="dots" style="margin:4px 0 8px">${c.say.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <b style="font-size:12.5px;color:var(--red)">别这样做</b><ul class="dots warn" style="margin:4px 0 8px">${c.avoid.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      ${c.refer ? `<div class="alert amber" style="padding:8px 12px;font-size:12px">${I('info')}${esc(c.refer)}</div>` : ''}
      <div class="src" style="margin-top:6px">依据：${esc(c.basis)}</div></div>`).join('')}</div>`;
  } else {
    body = `<div class="card"><div class="ch"><div class="ct">养育原则</div><div class="cm">贯穿所有阶段</div></div><ul class="dots">${K.stages.principles.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
    <div class="card"><div class="ch"><div class="ct">方法论</div><div class="cm">顾问回答所依据的循证方法</div></div>
      <div class="g2">${K.methods.frameworks.map(f => `<div class="dev-item"><b>${esc(f.name)}</b><span>${esc(f.core)}</span></div>`).join('')}</div></div>
    <div class="card"><div class="ch"><div class="ct">知识来源</div><div class="cm">知识库版本 ${esc(K.stages.version)}</div></div>
      <ul class="dots">${K.stages.sources.map(x => `<li>${esc(x.name)}</li>`).join('')}</ul><div class="src" style="margin-top:8px">${esc(K.stages.sourcesNote)}</div></div>`;
  }
  v.innerHTML = `<div class="tabs">${[['stage', '阶段指南'], ['method', '情境方法'], ['basis', '原则与来源']].map(([k, n]) => `<button class="btn ${libTab === k ? 'active' : ''}" data-lt="${k}">${n}</button>`).join('')}</div>${body}`;
  $$('[data-lt]', v).forEach(b => b.onclick = () => { libTab = b.dataset.lt; route(); });
  $$('[data-st]', v).forEach(b => b.onclick = () => { libStage = b.dataset.st; route(); });
};

// ---------- 设置 ----------
const STYLE_PRESETS = ['重视诚实与担当', '重视好奇心与探索', '重视情绪表达与共情', '重视自律与坚持', '重视善良与合作', '少说教，多用游戏和故事'];
PAGES.settings = async v => {
  const [st, us, sc] = await Promise.all([api('GET', '/api/settings'), api('GET', '/api/users'), GA.sync.cfg()]);
  const c = child();
  let n = 0;
  v.innerHTML = `
  ${secHead(++n, '孩子档案')}
  <div class="card"><form id="kidEdit">${childForm(c)}<div style="display:flex;gap:10px;margin-top:14px"><button class="btn btn-primary">保存</button><button type="button" class="btn" id="addKid">${I('plus')}添加另一个孩子</button></div></form></div>
  ${secHead(++n, 'AI 顾问', st.ai.ready ? '<span class="badge bb">已启用</span>' : '<span class="badge ba">未配置</span>')}
  <div class="card"><div class="cap">默认使用 DeepSeek（兼容 OpenAI 接口，也可换成其他服务商）。Key 只保存在这台设备的浏览器里，不会同步到仓库。浏览器直接调用 AI 接口如被拦截，会自动改用离线知识卡。</div>
    <form id="aiForm" class="form-grid">
      <div class="field"><label>API Key</label><input class="input" type="password" name="apiKey" placeholder="${st.ai.keyTail ? '已配置（尾号 ' + esc(st.ai.keyTail) + '），不改请留空' : 'sk-…'}" autocomplete="off"></div>
      <div class="field"><label>模型</label><input class="input" name="model" value="${esc(st.ai.model)}"></div>
      <div class="field" style="grid-column:1/-1"><label>接口地址</label><input class="input" name="baseUrl" value="${esc(st.ai.baseUrl)}"></div>
      <button class="btn btn-primary" style="grid-column:1/-1;justify-self:start">保存</button>
    </form></div>
  ${secHead(++n, '家庭风格', '只影响顾问的语气和侧重，不会突破专业底线')}
  <div class="card"><div class="seg" style="margin-bottom:10px">${STYLE_PRESETS.map(p => `<button class="btn btn-sm" data-sp="${p}">${p}</button>`).join('')}</div>
    <textarea class="textarea" id="styleTxt" placeholder="写下你们家最看重的品质、希望顾问怎样和你们说话。">${esc(st.family_style)}</textarea>
    <button class="btn btn-primary" id="styleSave" style="margin-top:10px">保存</button></div>
  ${secHead(++n, '家庭成员', '每个人在自己的设备上选自己的称呼')}
  <div class="card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>称呼</th><th></th></tr></thead><tbody>
    ${us.users.map(u => `<tr><td>${esc(u.display_name)}${u.id === S.me.id ? ' <span class="badge bb">本设备</span>' : ''}</td><td>${u.id !== S.me.id ? `<button class="btn btn-sm btn-danger" data-du="${u.id}">删除</button>` : `<button class="btn btn-sm" id="switchMe">切换身份</button>`}</td></tr>`).join('')}
  </tbody></table></div><button class="btn" id="addUser" style="margin-top:10px">${I('plus')}添加家人</button></div>
  ${secHead(++n, '同步与备份', `<span id="syncBadge"></span>`)}
  <div class="card"><div class="cap">数据先保存在这台设备上，断网也能用。连接你家的 <b>GitHub 私有仓库</b> 后，会自动同步到你和家人的所有设备，并在 GitHub 留下每一次的历史版本。</div>
    <form id="syncForm">${syncForm(sc || {})}
    <div style="display:flex;gap:10px;margin-top:12px;flex-wrap:wrap;align-items:center"><button class="btn btn-primary">保存并同步</button>${sc ? `<button type="button" class="btn" id="syncNow">${I('backup')}立即同步</button>` : ''}<span class="cm" id="syncInfo"></span></div></form>
    <div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap;border-top:1px solid var(--line-soft);padding-top:12px"><button class="btn" id="exp">${I('backup')}导出全部数据</button><label class="btn">导入备份文件<input type="file" id="imp" accept="application/json" hidden></label><span class="cm">导出文件包含所有记录和照片，建议每月存一份到电脑或网盘。</span></div></div>`;

  const syncInfo = async () => { const p = await GA.sync.pending(); const st = GA.sync.status; const el = $('#syncInfo'); if (!el) return; el.innerHTML = st.state === 'error' ? `<span style="color:var(--red)">${esc(st.msg)}</span>` : (p ? `待同步 ${p} 项` : (sc ? '已全部同步' : '')) + (st.state === 'syncing' ? ' · ' + esc(st.msg) : ''); };
  syncInfo(); GA.sync.onChange(syncInfo);
  $('#syncForm').onsubmit = async e => { e.preventDefault(); await GA.sync.configure(readSyncForm(e.target, sc || {})); toast('已保存，开始同步'); try { await GA.sync.run(); toast('同步完成'); } catch (err) { toast(err.message); } route(); };
  if ($('#syncNow')) $('#syncNow').onclick = async () => { try { await GA.sync.run(); toast('同步完成'); } catch (err) { toast(err.message); } syncInfo(); };
  $('#exp').onclick = async () => { const blob = await GA.exportAll(); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `成长档案_${todayStr()}.json`; a.click(); toast('已导出'); };
  $('#imp').onchange = async e => { try { const n = await GA.importAll(e.target.files[0]); toast(`已导入 ${n} 条`); boot(); } catch (err) { toast(err.message); } };
  $('#switchMe').onclick = () => renderPickMember();
  $('#kidEdit').onsubmit = async e => { e.preventDefault(); await api('PUT', '/api/children/' + c.id, Object.fromEntries(new FormData(e.target))); toast('已保存'); boot(); };
  $('#addKid').onclick = () => {
    openModal(`<h3>添加孩子</h3><form id="kf">${childForm()}<div class="acts"><button type="button" class="btn" id="mx">取消</button><button class="btn btn-primary">保存</button></div></form>`);
    $('#mx').onclick = closeModal;
    $('#kf').onsubmit = async e => { e.preventDefault(); const r = await api('POST', '/api/children', Object.fromEntries(new FormData(e.target))); S.childId = r.id; localStorage.setItem('ga_child', r.id); closeModal(); boot(); };
  };
  $('#aiForm').onsubmit = async e => {
    e.preventDefault();
    const r = await api('PUT', '/api/ai', Object.fromEntries(new FormData(e.target)));
    S.aiReady = r.ready; toast(r.ready ? 'AI 顾问已启用' : '已保存'); route();
  };
  $$('[data-sp]', v).forEach(b => b.onclick = () => { const t = $('#styleTxt'); t.value = (t.value ? t.value.trim() + '；' : '') + b.dataset.sp; });
  $('#styleSave').onclick = async () => { await api('PUT', '/api/settings', { family_style: $('#styleTxt').value }); toast('已保存'); };
  $$('[data-du]', v).forEach(b => b.onclick = async () => { if (await confirmBox('删除这个家庭成员？', '已写的记录会保留。', '删除', true)) { await api('DELETE', '/api/users/' + b.dataset.du); route(); } });
  $('#addUser').onclick = () => {
    openModal(`<h3>添加家人</h3><form id="uf" class="form-grid">
      <div class="field"><label>称呼<span class="req">*</span></label><input class="input" name="display_name" placeholder="如：妈妈、奶奶" required></div>
      <div class="hint" style="grid-column:1/-1">家人在自己的手机上打开成长顾问，选择「加入已有家庭」，连接同一个数据仓库后选这个称呼即可。</div>
      <div class="acts" style="grid-column:1/-1"><button type="button" class="btn" id="mx">取消</button><button class="btn btn-primary">添加</button></div></form>`);
    $('#mx').onclick = closeModal;
    $('#uf').onsubmit = async e => { e.preventDefault(); try { await api('POST', '/api/users', Object.fromEntries(new FormData(e.target))); closeModal(); toast('已添加'); route(); } catch (err) { toast(err.message); } };
  };
};

// ---------- 启动 ----------
async function boot() {
  const me = await api('GET', '/api/me');
  S.me = me.user; S.aiReady = me.aiReady; S.version = me.version;
  if (!S.me) return renderLogin();
  const cs = await api('GET', '/api/children'); S.children = cs.children;
  if (!S.children.length) return renderOnboard();
  if (!S.children.some(c => c.id === S.childId)) { S.childId = S.children[0].id; localStorage.setItem('ga_child', S.childId); }
  shell(); route();
  GA.sync.run().catch(() => {});
}
boot();
})();
