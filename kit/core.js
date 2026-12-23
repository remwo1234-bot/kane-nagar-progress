// Shared parts for the light Kane Nagar apps: sign-in, SharePoint, help windows with a flexible line, journeys, header.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let en = 0, me; try { en = +localStorage.raLang || 0; } catch (e) {}
const T = (m, e) => en ? e : m, X = a => Array.isArray(a) ? a[en] || a[0] : a ?? '', H = a => esc(X(a));
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 4500); };
const today = () => new Date().toLocaleDateString('en-CA'), days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5), dmy = d => d ? d.split('-').reverse().join('-') : '–';
// yellow from 7 days before, red from 2 days before (Ramesh, 23-12-2026)
const level = c => c.st === 'done' ? 'ok' : c.st === 'info' ? 'info' : !c.due ? 'open' : days(today(), c.due) <= 2 ? 'red' : days(today(), c.due) <= 7 ? 'yel' : 'open';
function dueText(c) {
  if (c.st === 'done') return T('पूर्ण', 'Done'); if (c.st === 'info') return T('माहिती', 'Information'); if (!c.due) return T('करायचे आहे', 'To do');
  const n = days(today(), c.due); return n < 0 ? T(`${-n} दिवस उशीर`, `${-n} days late`) : n === 0 ? T('आज शेवटचा दिवस', 'Last day today') : T(`${n} दिवस उरले`, `${n} days left`);
}
const tag = c => `<span class="tag ${{ ok: 'ok', red: 'red', yel: 'yel', open: 'blu' }[level(c)] || ''}">${dueText(c)}</span>`;

// ---------- SharePoint ----------
{
const C = window.KN, G = 'https://graph.microsoft.com/v1.0', SITE = `${G}/sites/${C.siteId}`, RW = ['Sites.ReadWrite.All'], BASE = '15 Site Execution - Kane Nagar Pump/';
let app, acc; const enc = s => s.split('/').map(encodeURIComponent).join('/'), at = p => `/drive/root:/${enc(BASE + p)}`;
async function token() {
  try { return (await app.acquireTokenSilent({ scopes: RW, account: acc })).accessToken; }
  catch (e) { if (!(e instanceof msal.InteractionRequiredAuthError)) throw e; await app.acquireTokenRedirect({ scopes: RW, account: acc }); return new Promise(() => {}); }
}
async function call(u, o = {}) {
  const t = await token();
  for (let n = 0; ; n++) {
    const r = await fetch(u.startsWith('http') ? u : SITE + u, { ...o, headers: { Authorization: 'Bearer ' + t, ...o.headers } });
    if ((r.status === 429 || r.status === 503) && n < 3) { await new Promise(q => setTimeout(q, 1000 * (+r.headers.get('Retry-After') || 2 ** n))); continue; }
    if (r.ok) return r;
    const e = new Error((await r.json().catch(() => null))?.error?.message || 'HTTP ' + r.status); e.status = r.status; throw e;
  }
}
const json = async p => JSON.parse((await (await call(at(p) + ':/content', { cache: 'no-store' })).text()).replace(/^\ufeff/, ''));
window.SP = {
  call, json,
  async start() {
    app = new msal.PublicClientApplication({ auth: { clientId: C.clientId, authority: 'https://login.microsoftonline.com/' + C.tenant, redirectUri: location.origin + location.pathname.replace(/(home|tender|notes)\/.*$/, '') }, cache: { cacheLocation: 'localStorage' } });
    await app.initialize(); const r = await app.handleRedirectPromise(); acc = r?.account || app.getAllAccounts()[0]; return acc && { name: acc.name, id: acc.username };
  },
  signIn: () => app.loginRedirect({ scopes: RW }),
  // read with its tag, change, and save only if nobody else saved meanwhile
  async change(p, f) {
    for (let n = 0; ; n++) {
      const tag = (await (await call(at(p) + '?$select=id,eTag', { cache: 'no-store' })).json()).eTag, d = await json(p); f(d);
      try { await call(at(p) + ':/content', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'If-Match': tag }, body: JSON.stringify(d) }); return d; }
      catch (e) { if ((e.status !== 412 && e.status !== 409) || n > 4) throw e; await new Promise(q => setTimeout(q, 400 * (n + 1))); }
    }
  },
  // the signed-in person's own OneDrive, and facts about a file
  mine: async p => JSON.parse((await (await call(`${G}/me/drive/root:/${enc(p)}:/content`, { cache: 'no-store' })).text()).replace(/^\ufeff/, '')),
  async info(p) { const i = await (await call(at(p) + '?$select=id,size,lastModifiedDateTime,lastModifiedBy', { cache: 'no-store' })).json(), v = await (await call(at(p) + ':/versions?$select=id')).json(); return { size: i.size, at: i.lastModifiedDateTime, by: i.lastModifiedBy?.user?.displayName, ver: v.value.length }; },
  file: async u => (await call(`${G}/shares/u!${btoa(unescape(encodeURIComponent(u))).replace(/=+$/, '').replace(/\//g, '_').replace(/\+/g, '-')}/driveItem/content`)).blob(),
  note: (name, text) => call(`/drive/root:/${enc(C.noteFolder + '/' + name)}:/content`, { method: 'PUT', headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: '\ufeff' + text })
};
}

// ---------- help windows: hover shows, press pins, drag moves, a flexible S line stays joined ----------
const HELP = {}; // key -> () => [title, [[heading, text], ...]]
const hp = k => `<button type="button" class="hp" data-h="${esc(k)}" aria-label="${T('मदत', 'Help')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9.6 9.6a2.45 2.45 0 1 1 3.5 2.2c-.8.4-1.1.9-1.1 1.7"/><path d="M12 16.4v.01" stroke-width="2.4"/></svg></button>`;
{
const open = new Map(); let wires, raf; // key -> {el, src, pin}
const line = () => {
  raf = 0; if (!wires) return; let h = '';
  for (const [k, w] of open) {
    let s = w.src; if (!s.isConnected) { s = $$('.hp').find(e => e.dataset.h === k); if (!s) { w.el.remove(); open.delete(k); continue; } w.src = s; }
    const a = s.getBoundingClientRect(), b = w.el.getBoundingClientRect(), x1 = a.left + a.width / 2, y1 = a.top + a.height / 2, side = b.left > x1 ? b.left : b.right < x1 ? b.right : null;
    let d;
    if (side != null) { const x2 = side, y2 = Math.min(b.bottom - 18, b.top + 24), m = Math.max(46, Math.abs(x2 - x1) * .6) * (x2 > x1 ? 1 : -1); d = `M${x1} ${y1}C${x1 + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}`; }
    else { const x2 = b.left + b.width / 2, y2 = b.top > y1 ? b.top : b.bottom, m = Math.max(34, Math.abs(y2 - y1) * .6) * (y2 > y1 ? 1 : -1); d = `M${x1} ${y1}C${x1} ${y1 + m} ${x2} ${y2 - m} ${x2} ${y2}`; }
    h += `<path d="${d}"/>` + (matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : `<circle r="2.6"><animateMotion dur="2.2s" repeatCount="indefinite" path="${d}"/></circle>`);
  }
  wires.innerHTML = h;
};
const redraw = () => raf ||= requestAnimationFrame(line);
const close = k => { open.get(k)?.el.remove(); open.delete(k); redraw(); };
const pin = (k, on = true) => { const w = open.get(k); if (w) { w.pin = on; const b = $('[data-pin]', w.el); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } };
function show(src) {
  const k = src.dataset.h; clearTimeout(open.get(k)?.t); if (open.has(k)) return; const c = HELP[k.split('|')[0]]?.(k.split('|')[1]); if (!c) return;
  for (const [q, w] of open) if (!w.pin) close(q);
  // inside a dialog the window must live in the dialog, or it stays behind it
  const host = src.closest('dialog') || document.body; if (!wires || wires.parentNode !== host) { wires ??= document.createElementNS('http://www.w3.org/2000/svg', 'svg'); wires.id = 'wires'; host.append(wires); }
  const el = document.createElement('div'); el.className = 'hw'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', c[0]);
  el.innerHTML = `<div class="hh"><span>${esc(c[0])}</span><button type="button" data-pin aria-pressed="false" title="${T('उघडे ठेवा', 'Keep open')}">📌</button><button type="button" data-x title="${T('बंद करा', 'Close')}" aria-label="${T('बंद करा', 'Close')}">✕</button></div>${c[2] || ''}<dl>${c[1].filter(r => r && r[1]).map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>`;
  host.append(el); const a = src.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, right = a.right + 56 + w < innerWidth, left = a.left - 56 - w > 0;
  let x = right ? a.right + 56 : left ? a.left - 56 - w : Math.max(10, Math.min(innerWidth - w - 10, a.left - w / 2)), y = right || left ? a.top + 30 : a.bottom + 44 + h < innerHeight ? a.bottom + 44 : a.top - 44 - h;
  const put = (l, t) => { el.style.left = Math.max(4, Math.min(innerWidth - w - 4, l)) + 'px'; el.style.top = Math.max(4, Math.min(innerHeight - Math.min(h, 60), t)) + 'px'; redraw(); };
  put(x, Math.max(8, Math.min(innerHeight - h - 8, y)));
  const o = { el, src, pin: false }; open.set(k, o);
  el.onpointerenter = () => clearTimeout(o.t); el.onpointerleave = e => e.pointerType === 'mouse' && later(k);
  $('[data-x]', el).onclick = () => { close(k); src.focus(); }; $('[data-pin]', el).onclick = () => pin(k, !o.pin);
  $('.hh', el).onpointerdown = e => {
    if (e.target.closest('button')) return; const r = el.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; pin(k); e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.onpointermove = m => put(m.clientX - dx, m.clientY - dy); e.currentTarget.onpointerup = m => { m.currentTarget.onpointermove = null; };
  };
}
const later = k => { const w = open.get(k); if (w && !w.pin) { clearTimeout(w.t); w.t = setTimeout(() => { if (!w.pin) close(k); }, 450); } };
document.addEventListener('pointerover', e => { const s = e.target.closest?.('.hp'); if (s && e.pointerType === 'mouse') show(s); });
document.addEventListener('pointerout', e => { const s = e.target.closest?.('.hp'); if (s && e.pointerType === 'mouse') later(s.dataset.h); });
document.addEventListener('click', e => { const s = e.target.closest?.('.hp'); if (!s) return; e.preventDefault(); e.stopPropagation(); const k = s.dataset.h; if (open.get(k)?.pin) close(k); else { show(s); pin(k); } }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && open.size) { e.preventDefault(); [...open.keys()].forEach(close); } });
addEventListener('scroll', redraw, { passive: true, capture: true }); addEventListener('resize', redraw);
window.helpRedraw = redraw; window.helpClose = () => [...open.keys()].forEach(close);
}

// ---------- a sum shown step by step, so a number explains itself ----------
const sum = (steps, bar) => `<div class="sum">${steps.map(s => `<div class="${s[3] || ''}"><span>${esc(s[0])}</span><b class="num">${esc(s[1])}</b>${s[2] ? `<small>${esc(s[2])}</small>` : ''}</div>`).join('')}${bar ? `<div class="bar" role="img" aria-label="${esc(bar[1])}"><i style="width:${Math.max(0, Math.min(100, bar[0]))}%"></i></div><small class="mut">${esc(bar[1])}</small>` : ''}</div>`;
const fact = id => D.facts.find(f => f.id === id).v;
// how the days left are worked out: from the start date to the limit
function dayBox(start, limit, why) {
  const all = days(start, limit), used = days(start, today()), left = days(today(), limit);
  return sum([...why, [T('आजची तारीख', 'Today'), dmy(today()), T(`${used} दिवस गेले`, `${used} days used`)], [left < 0 ? T('उशीर', 'Late by') : T('उरलेले दिवस', 'Days left'), Math.abs(left), '', 'res']], [used / all * 100, T(`एकूण ${all} दिवस: ${used} गेले, ${Math.max(0, left)} उरले`, `${all} days in all: ${used} used, ${Math.max(0, left)} left`)]);
}
const loaBox = () => dayBox(fact('start'), fact('due'), [[T('LOA ची तारीख', 'Date of LOA'), dmy(fact('loa'))], [T('सुरुवात', 'Start'), dmy(fact('start')), T('LOA नंतरचा 10 वा दिवस', '10th day after the LOA')], [T('शेवटची तारीख', 'Last date'), dmy(fact('due')), T('सुरुवातीपासून 2 महिने', '2 months from the start')]]);
const admin = () => (KN.admins || []).includes(String(me?.id).toLowerCase());

// ---------- journey: start, steps, obstacles, solved, finish ----------
const JK = { start: ['🚩', '#1757ac', ['सुरुवात', 'Start']], step: ['➡️', '#4d6a8c', ['पुढचा टप्पा', 'Step']], stop: ['⛔', '#c62f2f', ['अडथळा', 'Obstacle']], ok: ['🔓', '#a85a00', ['अडथळा सुटला', 'Obstacle solved']], end: ['🏁', '#1c8a4c', ['पूर्ण', 'Finish']] };
const jsort = c => (c.j || []).map((s, i) => ({ ...s, i })).filter(s => !s.del).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.i - b.i);
const stuck = c => { const L = jsort(c); let o = 0; for (const s of L) o = s.k === 'stop' ? 1 : ['ok', 'end'].includes(s.k) ? 0 : o; return !!o && c.st !== 'done'; };
const journey = c => { const L = jsort(c); return L.length ? `<div class="jr" data-jr>${L.map((s, i) => `<button class="jn" style="--c:${JK[s.k][1]}" data-a="step" data-id="${c.id}" data-i="${s.i}"><span class="o">${JK[s.k][0]}</span><b class="num">${dmy(s.d)}</b>${i && days(L[i - 1].d, s.d) ? `<small class="mut" style="background:#fff;position:relative">+${days(L[i - 1].d, s.d)} ${T('दिवस', 'days')}</small>` : ''}<span>${H(s.t)}</span></button>`).join('')}</div>` : ''; };
function roads() {
  $$('[data-jr]').forEach(j => {
    j.querySelector('svg')?.remove(); const r = j.getBoundingClientRect(), O = $$('.o', j).map(o => { const b = o.getBoundingClientRect(); return [b.left - r.left + 23, b.top - r.top + 23, o.parentNode.style.getPropertyValue('--c')]; });
    j.insertAdjacentHTML('afterbegin', `<svg aria-hidden="true">${O.slice(1).map((b, i) => { const a = O[i], m = b[0] > a[0] ? (b[0] - a[0]) / 2 : 0; return `<path stroke="${b[2]}" stroke-opacity=".55" d="${m ? `M${a[0]} ${a[1]}C${a[0] + m} ${a[1]} ${b[0] - m} ${b[1]} ${b[0]} ${b[1]}` : `M${a[0]} ${a[1]}C${a[0] + 60} ${a[1] + (b[1] - a[1]) * .55} ${b[0] - 60} ${b[1] - (b[1] - a[1]) * .55} ${b[0]} ${b[1]}`}"/>`; }).join('')}</svg>`);
  });
}
addEventListener('resize', () => roads());

// ---------- page frame ----------
const dlg = (h, big) => { const d = $('#dlg'); helpClose(); d.className = big ? 'big' : ''; d.innerHTML = h; if (!d.open) d.showModal(); return d; };
async function openFile(u, page, name) {
  if (innerWidth < 800) return window.open(u + (u.includes('?') ? '&' : '?') + 'web=1', '_blank');
  dlg(`<div class="row" style="margin-bottom:8px"><h2>${esc(name)}</h2><span class="sp"></span><a class="btn" target="_blank" rel="noopener" href="${esc(u)}?web=1">${T('SharePoint वर उघडा', 'Open in SharePoint')}</a><button class="btn" data-a="x">${T('बंद करा', 'Close')}</button></div><div id="fv" class="mut">${T('कागदपत्र उघडत आहे…', 'Opening the document…')}</div>`, 1);
  try { const b = URL.createObjectURL(new Blob([await SP.file(u)], { type: 'application/pdf' })); if ($('#fv')) $('#fv').innerHTML = `<iframe title="${esc(name)}" src="${b}#page=${page || 1}"></iframe>`; window.KNlog?.did('open', name); }
  catch (e) { if ($('#fv')) $('#fv').textContent = T('कागदपत्र उघडले नाही: ', 'The document did not open: ') + e.message; }
}
const ACT = {
  signin: () => SP.signIn(), back: () => history.back(), fwd: () => history.forward(), x: () => { helpClose(); $('#dlg').close(); },
  lang: () => { en = 1 - en; try { localStorage.raLang = en; } catch (e) {} frame(); draw(); },
  full: () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(),
  file: b => openFile(b.dataset.u, b.dataset.p, b.dataset.n),
  note: () => dlg(`<h2>✎ ${T('सूचना', 'Suggestion')}</h2><p class="mut" style="margin:6px 0">${T('चूक, बदल किंवा नवीन कल्पना लिहा. ती पुढच्या आवृत्तीसाठी जतन होते.', 'Write a mistake, a change or a new idea. It is kept for the next version.')}</p><textarea id="nt" rows="5" aria-label="${T('सूचना', 'Suggestion')}"></textarea><div class="row" style="margin-top:10px"><button class="btn p" data-a="nsave">${T('जतन करा', 'Save')}</button><button class="btn" data-a="x">${T('रद्द', 'Cancel')}</button></div>`),
  async nsave(b) {
    const t = $('#nt').value.trim(); if (!t) return; b.disabled = true;
    try { const d = new Date(), p = x => String(x).padStart(2, '0'), id = 'ap' + d.getTime().toString(36); await SP.note(`Suggestion ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}${p(d.getMinutes())} ${id}.txt`, ['ID: ' + id, 'Date: ' + d.toLocaleString('en-IN'), `From: ${me.name} <${me.id}>`, 'Kind: Suggestion', 'App: ' + APP.en, 'Page: ' + location.hash, 'App version: ' + APP.ver, `Screen: ${innerWidth}x${innerHeight}`, 'Language: ' + (en ? 'en' : 'mr'), '', t].join('\r\n')); $('#dlg').close(); toast(T('सूचना जतन झाली', 'Suggestion saved')); }
    finally { b.disabled = false; }
  }
};
document.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b) return; try { await ACT[b.dataset.a]?.(b); } catch (x) { toast(T('झाले नाही: ', 'Not done: ') + x.message); } });
function frame() {
  document.documentElement.lang = en ? 'en' : 'mr'; const b = (a, c, i, t) => `<button data-a="${a}" title="${t}" aria-label="${t}">${c}</button>`;
  $('header').innerHTML = `<div class="r1"><b>${APP.ic} ${T(APP.mr, APP.en)}</b><span class="ver">${APP.ver}</span><i></i><div class="pn">${b('back', '<b>◀</b> ' + T('मागे', 'Back'), 0, T('मागे', 'Back'))}${b('fwd', T('पुढे', 'Forward') + ' <b>▶</b>', 0, T('पुढे', 'Forward'))}${b('note', '<b>✎</b> ' + T('सूचना', 'Note'), 0, T('सूचना', 'Note'))}</div>${APP.home ? '' : `<a class="gb" href="../home/" title="${T('मुख्य पान', 'Main page')}" aria-label="${T('मुख्य पान', 'Main page')}">🏠</a>`}<button class="gb fs" data-a="full" title="${T('पूर्ण स्क्रीन', 'Full screen')}" aria-label="${T('पूर्ण स्क्रीन', 'Full screen')}">⛶</button><button class="gb" data-a="lang" style="font-size:12px" title="मराठी / English" aria-label="मराठी / English">अ/A</button></div><nav id="nav"></nav>`;
}
const DATA = '13 Tender and Rules/App Data/tender_data.json'; let D;
async function boot() {
  frame(); const box = h => $('#main').innerHTML = `<div class="card" style="max-width:620px;margin:20px auto;display:grid;gap:10px;justify-items:start">${h}</div>`;
  try {
    me = await SP.start(); if (!me) return box(`<h2>${APP.ic} ${T(APP.mr, APP.en)}</h2><p>${T('REMWO च्या Microsoft खात्याने sign in करा.', 'Sign in with your REMWO Microsoft account.')}</p><p class="mut">${T('सुरक्षेसाठी App च्या वापराची नोंद ठेवली जाते: नाव, वेळ, IP पत्ता आणि केलेले काम.', 'For security, use of this app is recorded: name, time, IP address and work done.')}</p><button class="btn p" data-a="signin">${T('Microsoft ने sign in करा', 'Sign in with Microsoft')}</button>`);
    window.KNlog?.start(SP.call, me, APP.en, APP.ver); D = await SP.json(DATA); draw();
    // another person's changes show when this page comes back into view
    document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && !$('#dlg').open) try { const n = await SP.json(DATA); if (JSON.stringify(n) !== JSON.stringify(D)) { D = n; draw(); } } catch (e) {} });
  } catch (e) { box(`<h2>${T('SharePoint शी जोडणी झाली नाही', 'Could not connect to SharePoint')}</h2><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">${T('पुन्हा प्रयत्न करा', 'Try again')}</button>`); }
}
