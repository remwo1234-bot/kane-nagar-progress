"use strict"; // keeps the names below inside this file
// One look and one top bar for all Kane Nagar apps, after the Pratishtha Bhavan app.
// Each app calls PB.nav({app, cur, badge}) when it draws. A new page is added in GROUPS below.
{
const KEY = { t: 'tender/', p: '', r: 'rate-analysis/', h: 'home/', n: 'notes/' };
const ROOT = location.pathname.replace(/(home|tender|rate-analysis|notes)\/.*$/, '').replace(/index\.html$/, '');
const AN = { h: ['मुख्य पान', 'Main page'], t: ['निविदा व नियम', 'Tender and rules'], p: ['काम प्रगती', 'Work progress'], r: ['दर, मोजमाप व बिल', 'Rates, measurement and bill'], n: ['सूचना व बदल', 'Notes and changes'] };
// group: [icon, name, [[app, page, icon, name, admin only], ...]]
const GROUPS = [
  ['house', ['मुख्य पान', 'Main page'], [['h', '', 'house', ['मुख्य पान', 'Main page']]]],
  ['scroll-text', ['निविदा व पत्रे', 'Tender and letters'], [['t', 'dash', 'house', ['डॅशबोर्ड', 'Dashboard']], ['t', 'plan', 'calendar-days', ['संपूर्ण कालरेषा', 'Full timeline']], ['t', 'trips', 'route', ['पत्रांचा प्रवास', 'Journey of letters']], ['t', 'facts', 'clipboard-list', ['निविदा माहिती', 'Tender facts']], ['t', 'people', 'users', ['अधिकारी व स्पर्धक', 'Officers and bidders']]]],
  ['chart-column', ['काम प्रगती', 'Work progress'], [['p', 'dash', 'house', ['डॅशबोर्ड', 'Dashboard']], ['p', 'work', 'list-checks', ['काम नोंद', 'Work entry']], ['p', 'flow', 'map', ['कामाचा नकाशा', 'Work map']], ['p', 'days', 'calendar-days', ['दिवसानुसार', 'Day by day']], ['p', 'gantt', 'chart-gantt', ['Gantt', 'Gantt']], ['p', 'hold', 'pause', ['थांबलेले', 'On hold']], ['p', 'rep', 'file-text', ['प्रगती अहवाल', 'Progress reports']]]],
  ['ruler', ['मोजमाप व फोटो', 'Measurement and photos'], [['r', 'mb', 'ruler', ['मोजमाप नोंद', 'Record measurement']], ['r', 'mb/book', 'book-open', ['मोजमाप पुस्तक', 'Measurement book']], ['p', 'media', 'camera', ['फोटो व व्हिडिओ', 'Photos and videos']], ['r', 'mb/set', 'settings', ['मोजमाप सेटिंग', 'Measurement settings']]]],
  ['receipt-text', ['बिले, दर व साहित्य', 'Bills, rates and materials'], [['r', 'home', 'house', ['दर डॅशबोर्ड', 'Rates dashboard']], ['r', 'mb/bill', 'receipt-text', ['बिल', 'Bill']], ['r', 'items', 'clipboard-list', ['BOQ आयटम', 'BOQ items']], ['r', 'bom', 'package', ['साहित्य व मजुरी', 'Materials and labour']], ['p', 'res', 'wrench', ['साहित्य व साधने', 'Materials and tools']], ['r', 'calc', 'calculator', ['दर तयार करा', 'Make a rate']], ['r', 'rep', 'file-text', ['दर अहवाल', 'Rate reports']]]],
  ['library', ['नियम व कागदपत्रे', 'Rules and documents'], [['t', 'rules', 'scale', ['अटी व मुदती', 'Conditions and time limits']], ['r', 'rules', 'book-text', ['दर व बिलाचे नियम', 'Rules for rates and bills']], ['r', 'seq', 'git-branch', ['कामाचा क्रम', 'Work sequence']], ['p', 'docs', 'folder-open', ['पत्रे व कागदपत्रे', 'Letters and documents']], ['r', 'docs', 'library', ['DSR/DAR पाने', 'DSR/DAR pages']]]],
  ['settings', ['ॲप: सूचना व स्थिती', 'App: notes and status'], [['n', '', 'message-square-text', ['सूचना व बदल', 'Notes and changes']], ['p', 'set', 'settings', ['सेटिंग', 'Settings']], ['p', 'lists', 'list', ['याद्या', 'Lists']], ['p', 'log', 'history', ['कामाचा लॉग', 'Work log']], ['t', 'log', 'history', ['निविदा बदल नोंद', 'Tender change record']], ['p', 'help', 'circle-question-mark', ['मदत', 'Help']], ['t', 'store', 'database', ['माहिती साठा', 'Data storage'], 1], ['r', 'log', 'shield-check', ['प्रवेश नोंद', 'Access record'], 1]]]
];
const q = (s, r = document) => r.querySelector(s), e_ = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ic = n => PBI[n] ? `<svg class="lic" viewBox="0 0 24 24" aria-hidden="true">${PBI[n]}</svg>` : '';
const en = () => document.documentElement.lang === 'en' ? 1 : 0, tx = a => Array.isArray(a) ? a[en()] || a[0] || '' : a ?? '', L = (m, e) => en() ? e : m;
let last, who = '', data = null, down = matchMedia('(max-width:700px)');
const boss = () => (window.KN?.admins || []).includes(who), here = i => i[0] === last.app && i[1] === last.cur, url = i => ROOT + KEY[i[0]] + (i[1] ? '#/' + i[1] : ''), pages = () => GROUPS.flatMap(g => g[2].filter(i => !i[4] || boss()).map(i => [g, i]));

function nav(o) {
  if (o) last = o; if (!last || !q('#nav')) return; const n = q('#nav'), open = GROUPS.find(g => g[2].some(here)) || GROUPS.find(g => g[2].some(i => i[0] === last.app));
  // a page of this same app opens without loading again
  const link = (i, cls, body, t) => `<a href="${url(i)}" class="${cls}" title="${e_(t)}"${here(i) && cls.startsWith('s') ? ' aria-current="page"' : ''}${i[0] === 'p' && last.app === 'p' ? ` data-a="tab" data-v="${i[1]}"` : ''}>${body}</a>`;
  n.className = 'pbn'; n.setAttribute('aria-label', L('मुख्य मेनू', 'Main menu'));
  n.innerHTML = GROUPS.map(g => {
    const bg = i => i[0] === 'n' ? window.NT?.count() || 0 : i[0] === last.app && last.badge?.[i[1]] || 0, S = g[2].filter(i => !i[4] || boss()), on = g === open, one = g[2].length === 1;
    const b = S.reduce((s, i) => s + bg(i), 0);
    return link(S[0], 'g' + (on ? ' gon' : '') + (one ? ' one' : ''), `${one ? ic(g[0]) : `<i class="car">${on ? '▾' : '▸'}</i>`}${e_(tx(g[1]))}${one ? '' : `<b class="gn">${S.length}</b>`}${b && !on ? `<em>${b}</em>` : ''}`, tx(g[1]))
      + (on && !one ? S.map(i => link(i, 's' + (here(i) ? ' on' : ''), `${ic(i[2])}<span>${e_(tx(i[3]))}</span>${bg(i) ? `<em>${bg(i)}</em>` : ''}`, tx(i[3]))).join('') : '');
  }).join('');
  fit(); bar(); alertBox();
}
function fit() {
  const n = q('#nav'); if (!n) return; const S = [...n.querySelectorAll('a.s')]; S.forEach(x => x.classList.remove('min'));
  // when the row is too long, names of the last pages give way to their icons
  if (!down.matches) for (const x of S.reverse()) { if (n.scrollWidth <= n.clientWidth + 1) break; if (!x.classList.contains('on')) x.classList.add('min'); }
  const a = q('a.on', n) || q('a.gon', n); if (a) n.scrollLeft = Math.max(0, a.offsetLeft - n.clientWidth / 2 + a.offsetWidth / 2);
  document.documentElement.style.setProperty('--hd', q('header').offsetHeight + 'px');
}
const swap = (b, n, t) => { if (b && !q('svg', b)) b.innerHTML = ic(n) + (t || ''); };
function bar() {
  const r = q('.r1'); if (!r) return; const h = q('b', r); h.innerHTML = `${ic('droplet')}<span>${L('Kane Nagar 25 HP पंप', 'Kane Nagar 25 HP pump')}</span>`;
  document.title = `${tx(AN[last.app])} – Kane Nagar 25 HP`; const v = q('.ver', r); v.title = tx(AN[last.app]) + ' · ' + v.textContent;
  if (!q('#pbq', r)) {
    v.insertAdjacentHTML('afterend', `<div id="pbs" role="search">${ic('search')}<input id="pbq" type="search" autocomplete="off" spellcheck="false"><kbd>Ctrl K</kbd><div id="pbd" hidden></div></div>`); q('.pn', r).insertAdjacentHTML('beforebegin', '<a id="pbc" hidden></a>');
  }
  const s = q('#pbq', r); s.placeholder = L('पान, अट, अधिकारी शोधा…', 'Find a page, condition, officer…'); s.setAttribute('aria-label', s.placeholder);
  // line icons in place of the older symbols
  const P = [['back', 'arrow-left'], ['fwd', 'arrow-right'], ['note', 'message-square-text'], ['notes', 'message-square-text']]; for (const [a, n] of P) { const b = q(`.pn [data-a=${a}] b`, r); swap(b, n); }
  swap(q('[data-a=full]', r), 'maximize'); const l = q('[data-a=lang]', r); if (l && !q('small', l)) l.innerHTML = '<span>अ</span><small>A</small>'; clock(); window.NT?.badge();
}

// ---------- days left and alerts, from the tender data in SharePoint ----------
const day = 864e5, iso = () => new Date().toLocaleDateString('en-CA'), left = d => Math.round((Date.parse(d) - Date.parse(iso())) / day);
function clock() {
  const c = q('#pbc'), d = data?.facts.find(f => f.id === 'due')?.v; if (!c || !d) return; const n = left(d); c.hidden = false; c.href = ROOT + 'tender/#/plan'; c.className = n <= 7 ? 'hot' : '';
  c.title = L('काम पूर्ण करायची तारीख: ', 'Date to finish: ') + d.split('-').reverse().join('-'); c.innerHTML = `<i></i><b>${Math.abs(n)}</b><span>${n < 0 ? L('दिवस उशीर', 'days late') : L('दिवस उरले', 'days left')}</span>`;
}
const due = () => (data?.cards || []).filter(c => !c.del && c.due && !['done', 'info'].includes(c.st) && left(c.due) <= 7).sort((a, b) => a.due < b.due ? -1 : 1);
let shut = down.matches ? 1 : 0; try { shut = +(sessionStorage.pbShut ?? shut); } catch (e) {}
function alertBox() {
  let b = q('#pba'); const D = due(); if (!D.length) return b?.remove(); const late = D.filter(c => left(c.due) < 0).length, soon = D.length - late;
  if (!b) { b = document.createElement('div'); b.id = 'pba'; document.body.append(b); try { const p = JSON.parse(localStorage.pbAt || 'null'); if (p) put(b, p[0] * innerWidth, p[1] * innerHeight); } catch (e) {} drag(b); }
  b.className = shut ? 'dot' : ''; b.innerHTML = shut ? `<button data-pb="open" title="${L('मुदतीचे इशारे', 'Time limit alerts')}" aria-label="${L('मुदतीचे इशारे', 'Time limit alerts')}: ${D.length}">${D.length}</button>`
    : `<i></i><a href="${ROOT}tender/#/rules/${e_(D[0].id)}"><b>${L(`${D.length} मुदती जवळ`, `${D.length} time limits`)}</b><small>${[late && L(`${late} उलटून गेल्या`, `${late} past`), soon && L(`${soon} सात दिवसांत`, `${soon} within 7 days`)].filter(Boolean).join(' · ')}</small></a><button data-pb="shut" title="${L('लहान करा', 'Make small')}" aria-label="${L('लहान करा', 'Make small')}">–</button>`;
}
function put(b, x, y) { b.style.left = Math.max(4, Math.min(innerWidth - 60, x)) + 'px'; b.style.top = Math.max(4, Math.min(innerHeight - 44, y)) + 'px'; b.style.right = b.style.bottom = 'auto'; }
function drag(b) {
  let s, moved; b.onpointerdown = e => { const r = b.getBoundingClientRect(); s = [e.clientX - r.left, e.clientY - r.top, e.clientX, e.clientY]; moved = 0; };
  addEventListener('pointermove', e => { if (!s) return; if (!moved && Math.hypot(e.clientX - s[2], e.clientY - s[3]) < 6) return; moved = 1; put(b, e.clientX - s[0], e.clientY - s[1]); });
  addEventListener('pointerup', () => { if (s && moved) try { const r = b.getBoundingClientRect(); localStorage.pbAt = JSON.stringify([r.left / innerWidth, r.top / innerHeight]); } catch (e) {} s = null; }); addEventListener('pointercancel', () => s = null);
  b.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = 0; return; } const k = e.target.closest('[data-pb]')?.dataset.pb; if (k) { shut = k === 'shut' ? 1 : 0; try { sessionStorage.pbShut = shut; } catch (x) {} alertBox(); } }, true); b.addEventListener('dragstart', e => e.preventDefault());
}

// ---------- search: pages, conditions, facts, officers ----------
function found(s) {
  const w = s.toLowerCase().split(/\s+/).filter(Boolean), has = t => { t = t.toLowerCase(); return w.every(x => t.includes(x)); }, all = a => Array.isArray(a) ? a.join(' ') : a ?? '', R = [];
  for (const [g, i] of pages()) if (has(all(g[1]) + ' ' + all(i[3]))) R.push([url(i), i[2], tx(i[3]), tx(g[1])]);
  if (data && w.length) {
    for (const c of data.cards || []) if (!c.del && has([c.n, c.do, c.next].map(all).join(' '))) R.push([ROOT + 'tender/#/rules/' + c.id, 'scale', tx(c.n), L('अट', 'Condition') + (c.due ? ' · ' + c.due.split('-').reverse().join('-') : '')]);
    for (const f of data.facts || []) if (has(all(f.n) + ' ' + all(f.v))) R.push([ROOT + 'tender/#/facts', 'clipboard-list', tx(f.n), /^\d{4}-\d\d-\d\d$/.test(f.v) ? f.v.split('-').reverse().join('-') : tx(f.v)]);
    for (const p of data.posts || []) if (has(all(p.post) + ' ' + (p.hold || []).map(x => all(x.n)).join(' '))) R.push([ROOT + 'tender/#/people', 'user', tx(p.post), [(p.hold || []).filter(x => !x.to).at(-1)?.n, L('अधिकारी', 'Officer')].filter(Boolean).join(' · ')]);
  }
  return R.slice(0, 14);
}
function list() {
  const d = q('#pbd'), s = q('#pbq').value.trim(), R = found(s); d.hidden = false;
  d.innerHTML = R.length ? R.map((r, i) => `<a href="${e_(r[0])}"${i ? '' : ' class="cur"'}>${ic(r[1])}<span>${e_(r[2])}</span><small>${e_(r[3])}</small></a>`).join('') : `<p>${L('काही सापडले नाही. दुसरा शब्द वापरून पहा.', 'Nothing found. Try another word.')}</p>`;
}
document.addEventListener('input', e => { if (e.target.id === 'pbq') { e.stopPropagation(); list(); } }, true);
document.addEventListener('focusin', e => { if (e.target.id === 'pbq') list(); });
document.addEventListener('pointerdown', e => { if (!e.target.closest?.('#pbs') && q('#pbd')) q('#pbd').hidden = true; });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && q('#pbq')) { e.preventDefault(); q('#pbq').focus(); q('#pbq').select(); return; }
  if (e.key === 'F8' && !document.querySelector('#ntv')) { const b = q('.pn [data-a=note],.pn [data-a=notes]'); if (b) { e.preventDefault(); b.click(); } return; }
  if (e.target.id !== 'pbq') return; const A = [...document.querySelectorAll('#pbd a')], i = A.findIndex(a => a.className === 'cur');
  if (e.key === 'Escape') { q('#pbd').hidden = true; e.target.blur(); } else if (e.key === 'Enter') { e.preventDefault(); A[Math.max(0, i)]?.click(); }
  else if (/^Arrow(Up|Down)$/.test(e.key) && A.length) { e.preventDefault(); const j = (i + (e.key === 'ArrowDown' ? 1 : -1) + A.length) % A.length; A.forEach((a, k) => a.className = k === j ? 'cur' : ''); A[j].scrollIntoView({ block: 'nearest' }); }
});
document.addEventListener('click', e => { if (e.target.closest?.('#pbd a')) { q('#pbd').hidden = true; q('#pbq').value = ''; } });
// both older language settings stay the same in every app
document.addEventListener('click', e => { if (e.target.closest?.('[data-a=lang]')) setTimeout(() => { try { localStorage.raLang = en(); localStorage.kn_lang = en() ? 'en' : 'mr'; } catch (x) {} }, 0); });

// ---------- symbols become line icons on coloured tiles ----------
const EM = { '🏠': 'house', '📜': 'scroll-text', '📊': 'chart-column', '🧮': 'calculator', '✉': 'mail', '🛒': 'shopping-cart', '💰': 'wallet', '👷': 'hard-hat', '🔎': 'search', '🔍': 'search', '📐': 'ruler', '📏': 'ruler', '📌': 'pin', '🚀': 'rocket', '🕘': 'history', '⚖': 'scale', '📅': 'calendar-days', '🛣': 'route', '📋': 'clipboard-list', '👥': 'users', '👤': 'user', '🗂': 'archive', '🗄': 'database', '🗃': 'archive', '🏛': 'landmark', '🏢': 'building-2', '⚠': 'triangle-alert', '⛔': 'ban', '🚨': 'siren', '✅': 'circle-check', '🏁': 'flag', '🚩': 'flag', '💡': 'lightbulb', '🧾': 'receipt-text', '📦': 'package', '🔧': 'wrench', '🛠': 'wrench', '🔒': 'lock', '🔓': 'lock-open', '💾': 'save', '📄': 'file-text', '📑': 'file-text', '📝': 'file-text', '📚': 'library', '📖': 'book-open', '🗑': 'trash-2', '🔀': 'git-branch', '🔁': 'refresh-cw', '🔄': 'refresh-cw', '⏱': 'timer', '⏳': 'hourglass', '⏲': 'timer', '➕': 'plus', '✎': 'pencil', '✏': 'pencil', '✍': 'pencil', '⬇': 'download', '🖨': 'printer', '🔢': 'hash', '☑': 'square-check', '🛡': 'shield-check', '⚙': 'settings', '📷': 'camera', '🚚': 'truck', '🏭': 'factory', '⚡': 'zap', '🔌': 'zap', '💧': 'droplet', '🌐': 'globe', '🔗': 'link', '➡': 'arrow-right', '📁': 'folder-open', '🧱': 'boxes', '🦺': 'hard-hat', '📂': 'folder-open', '🤝': 'handshake', '➖': 'minus', '📈': 'trending-up' };
const TONE = { 'triangle-alert': 'red', ban: 'red', siren: 'red', 'circle-check': 'grn', flag: 'grn', 'shield-check': 'grn', 'square-check': 'grn', wallet: 'amb', 'receipt-text': 'amb', hourglass: 'amb', timer: 'amb', 'calendar-days': 'amb', route: 'vio', users: 'vio', scale: 'vio', library: 'vio', calculator: 'grn', search: 'gry', history: 'gry', archive: 'gry' };
const RX = new RegExp('^\\s*(' + Object.keys(EM).join('|') + ')\\ufe0f?\\s*', 'u');
function dress(root) {
  for (const e of root.querySelectorAll('.ic,h1,h2,h3,.btn,.pill,.ref,.lock>span')) {
    const t = e.firstChild; if (!t || t.nodeType !== 3 || e.closest('.a4')) continue; const m = t.data.match(RX); if (!m) continue;
    t.data = t.data.slice(m[0].length); e.insertAdjacentHTML('afterbegin', ic(EM[m[1]])); if (e.classList.contains('ic')) e.classList.add('tl_', TONE[EM[m[1]]] || 'blu');
  }
}
let job; const see = new MutationObserver(() => job ||= requestAnimationFrame(() => { job = 0; see.disconnect(); go(); watch(); })), go = () => document.querySelectorAll('#main,#dlg').forEach(dress), watch = () => document.querySelectorAll('#main,#dlg').forEach(x => see.observe(x, { childList: true, subtree: true }));
go(); watch(); addEventListener('resize', fit); document.fonts?.ready.then(fit);

window.PB = { nav,
  // called once after sign-in with the app's own SharePoint caller
  async go(call, me) {
    who = String(me?.id || '').toLowerCase(); nav(); window.NT?.start(call, me);
    const get = async () => { data = JSON.parse((await (await call('/drive/root:/' + '15 Site Execution - Kane Nagar Pump/13 Tender and Rules/App Data/tender_data.json'.split('/').map(encodeURIComponent).join('/') + ':/content', { cache: 'no-store' })).text()).replace(/^\ufeff/, '')); clock(); alertBox(); fit(); };
    try { await get(); } catch (e) { console.warn('Alerts not loaded: ' + e.message); }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') get().catch(() => {}); });
  }, set(d) { data = d; clock(); alertBox(); }
};
}
