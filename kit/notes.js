"use strict"; // keeps the names below inside this file
// Notes, after the Pratishtha Bhavan app: a screenshot, marked parts, numbered notes, status and history.
// One store for all apps and all staff, in SharePoint: Project App/App Notes. Nothing is erased; removed notes stay in the file.
{
// one line for every note finished in a release: id: [version, Marathi, English]
const DONE = {};
const DIR = '15 Site Execution - Kane Nagar Pump/Project App/App Notes', FILE = DIR + '/Kane Nagar App Notes - Current.json';
const TY = { chg: ['बदल', 'Change', '#1757ac'], sug: ['सूचना', 'Suggestion', '#6a1b9a'], err: ['त्रुटी', 'Error', '#c62828'], q: ['प्रश्न', 'Question', '#c25500'] };
const ST = { open: ['प्रलंबित', 'Pending', '#c25500'], done: ['झाले', 'Done', '#1757ac'], ok: ['तपासले – बरोबर', 'Verified', '#0a7a58'], no: ['रद्द', 'Dropped', '#5f6f80'] };
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const en = () => document.documentElement.lang === 'en', L = (m, e) => en() ? e : m, N = a => en() ? a[1] : a[0], ic = n => `<svg class="lic" viewBox="0 0 24 24" aria-hidden="true">${PBI[n] || ''}</svg>`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), now = () => new Date().toISOString(), enc = s => s.split('/').map(encodeURIComponent).join('/'), ver = () => $('.ver')?.textContent.trim() || '';
const when = s => { const d = new Date(s), z = n => String(n).padStart(2, '0'); return `${z(d.getDate())}-${z(d.getMonth() + 1)}-${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`; };
const say = t => { const e = $('#toast'); if (!e) return; e.textContent = t; e.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => e.classList.remove('on'), 4500); };
let call, me = {}, F = { shots: [], notes: [] }, ready, host, cur, hot, filt = 'all', adding = false, tab = 0; const boss = () => (window.KN?.admins || []).includes(String(me.id || '').toLowerCase());
const live = () => F.notes.filter(n => !n.del), shots = () => { const u = new Set(live().map(n => n.shot)); return F.shots.filter(s => u.has(s.id)).sort((a, b) => a.ts < b.ts ? 1 : -1); };

// ---------- store: read with its tag, change, save only if nobody else saved meanwhile ----------
const get = async () => { try { return JSON.parse((await (await call('/drive/root:/' + enc(FILE) + ':/content', { cache: 'no-store' })).text()).replace(/^\ufeff/, '')); } catch (e) { if (e.status === 404) return null; throw e; } };
let line = Promise.resolve();
const change = f => { const p = line.then(() => change1(f)); line = p.catch(() => {}); return p; };
async function change1(f) {
  for (let n = 0; ; n++) {
    let tag = null; try { tag = (await (await call('/drive/root:/' + enc(FILE) + '?$select=id,eTag', { cache: 'no-store' })).json()).eTag; } catch (e) { if (e.status !== 404) throw e; }
    const d = (tag && await get()) || { app: 'Kane Nagar 25 HP pump: main page, tender, work progress, rates', guide: 'Each note has a rectangle (x, y, width, height as fractions of the picture) on the screenshot with the same "shot" id; pictures are in Screenshots. Status: open, done, ok (verified), no (dropped). Do not work on notes with a "del" date. For every note finished in a release add its id to DONE in kit/notes.js.', shots: [], notes: [] };
    f(d);
    try { await call('/drive/root:/' + enc(FILE) + ':/content' + (tag ? '' : '?@microsoft.graph.conflictBehavior=fail'), { method: 'PUT', headers: { 'Content-Type': 'application/json', ...(tag ? { 'If-Match': tag } : {}) }, body: JSON.stringify(d, null, 1) }); F = d; show(); return d; }
    catch (e) { if (![409, 412].includes(e.status) || n > 4) throw e; await new Promise(q => setTimeout(q, 400 * (n + 1))); }
  }
}
const step = (n, s, c, v) => { n.hist = n.hist || []; n.hist.push({ s, ts: now(), ver: v || ver(), by: me.name, ...(c ? { c } : {}) }); };
const finished = d => d.notes.filter(n => DONE[n.id] && n.status === 'open' && !n.del && !(n.hist || []).some(h => h.s === 'done' && h.ver === DONE[n.id][0]));
async function load() { const d = await get(); if (d) F = d; if (finished(F).length) await change(d => finished(d).forEach(n => { n.status = 'done'; step(n, 'done', DONE[n.id].slice(1).join(' / '), DONE[n.id][0]); })); show(); }
const count = () => live().filter(n => n.status === 'open').length;
function show() { badge(); window.PB?.nav(); if (host) page(); }
function badge() { const b = $('.pn [data-a=note],.pn [data-a=notes]'); if (!b) return; b.title = L('या पानाचा screenshot घेऊन नोंद लिहा (F8)', 'Take a screenshot of this page and write a note (F8)'); }

// ---------- pictures ----------
const urls = {}, pic = id => urls[id] ||= call('/drive/root:/' + enc(`${DIR}/Screenshots/${id}.jpg`) + ':/content').then(r => r.blob()).then(b => URL.createObjectURL(b)).catch(e => { delete urls[id]; throw e; });
const fill = r => $$('img[data-shot]', r).forEach(async i => { const id = i.dataset.shot; i.removeAttribute('data-shot'); try { i.src = await pic(id); } catch (e) { i.alt = L('चित्र उघडले नाही', 'The picture did not open'); } wires(); });
const script = u => new Promise((y, n) => { if (window.modernScreenshot) return y(); const s = document.createElement('script'); s.src = u; s.onload = y; s.onerror = () => n(new Error('screenshot.js')); document.head.append(s); });
const KIT = document.currentScript.src.replace(/notes\.js.*$/, '');
let FONT; // the page's own font goes inside the picture; without it words overlap
async function font() {
  if (FONT == null) try {
    const css = await (await fetch($('link[href*="fonts.googleapis.com/css"]').href)).text(), F = [...css.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face\s*\{[^}]*\})/g)].filter(m => ['devanagari', 'latin'].includes(m[1])), got = {};
    const data = u => got[u] ||= fetch(u).then(r => r.blob()).then(b => new Promise((y, n) => { const f = new FileReader(); f.onload = () => y(f.result); f.onerror = n; f.readAsDataURL(b); }));
    FONT = (await Promise.all(F.map(async m => { const u = /url\(([^)]+)\)/.exec(m[2])[1].replace(/["']/g, ''); return m[2].replace(/url\([^)]+\)/, `url(${await data(u)})`); }))).join('\n');
  } catch (e) { FONT = ''; }
  return { font: FONT ? { cssText: FONT } : false };
}
const OUT = new Set(['toast', 'ntv', 'ntb', 'tip', 'ntw']), svg_ = e => e.tagName.toLowerCase() === 'svg';
async function drawSvg(s, g) {
  const r = s.getBoundingClientRect(), c = s.cloneNode(true), A = [s, ...s.querySelectorAll('*')], B = [c, ...c.querySelectorAll('*')]; if (!r.width || !s.childElementCount) return;
  A.forEach((a, i) => { const q = getComputedStyle(a); for (const p of ['fill', 'stroke', 'stroke-width', 'opacity']) B[i].style.setProperty(p, q.getPropertyValue(p)); });
  c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', r.width); c.setAttribute('height', r.height); c.style.position = 'static'; const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); await im.decode(); g.drawImage(im, r.left, r.top);
}
// what is written where, so a mark can say what it points at
function places() {
  const P = [], txt = e => (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim();
  for (const e of $$('header a,header button,main .card,main button,main a,main tr,main li,main h2,main h3,main label,dialog[open] label,dialog[open] button,dialog[open] h2,dialog[open] h3,.hw')) {
    if (e.closest('#ntv')) continue; const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4 || r.bottom < 0 || r.top > innerHeight) continue; const c = e.closest('.card,.hw,dialog,header'), hd = c && c.tagName !== 'HEADER' ? txt(c.querySelector('h1,h2,h3,.hh span,.dh b') || {}).slice(0, 80) : c ? L('वरचा bar', 'Top bar') : '';
    P.push([r.left, r.top, r.width, r.height, hd, (txt(e) || e.title || '').slice(0, 90)]); if (P.length > 900) break;
  }
  return P;
}
// words that stand on one line stay on one line in the picture too (screens with 110% or 125% scaling round widths)
function oneLine() {
  const O = []; for (const e of $$('body *')) {
    if (e.closest('svg,#ntv,script') || ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue; const b = e.getBoundingClientRect(); if (!b.height || b.bottom < 0 || b.top > innerHeight) continue;
    const c = getComputedStyle(e), h = c.display === 'inline' ? b.height : b.height - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) - parseFloat(c.borderTopWidth) - parseFloat(c.borderBottomWidth), t = document.createRange(); t.selectNodeContents(e); const y = [...t.getClientRects()].map(q => q.top + q.height / 2);
    if (c.whiteSpace === 'normal' && y.length && Math.max(...y) - Math.min(...y) < parseFloat(c.fontSize) * .8 && h) O.push([e, e.style.whiteSpace]);
  }
  O.forEach(([e]) => e.style.whiteSpace = 'nowrap'); return () => O.forEach(([e, v]) => e.style.whiteSpace = v);
}
async function grab() { await script(KIT + 'screenshot.js?v=410'); const back = oneLine(); try { return await grab1(); } finally { back(); } }
async function grab1() {
  const M = window.modernScreenshot, W = innerWidth, H = innerHeight, X = scrollX, Y = scrollY, bg = getComputedStyle(document.documentElement).getPropertyValue('--bg') || '#fff', fo = await font();
  const on = e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return !OUT.has(e.id) && c.display !== 'none' && c.visibility !== 'hidden' && ['fixed', 'sticky'].includes(c.position) && r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < H; };
  const D = $$('dialog[open]').filter(e => !OUT.has(e.id)), up = $$('.hw,#wires'), LY = [...document.body.children].filter(e => !['SCRIPT', 'DIALOG'].includes(e.tagName) && !up.includes(e) && on(e)).sort((a, b) => (+getComputedStyle(a).zIndex || 0) - (+getComputedStyle(b).zIndex || 0));
  const skip = new Set([...D, ...up]), keep = n => !(n.id && OUT.has(n.id)) && n.tagName !== 'SCRIPT' && n.tagName !== 'IFRAME', out = document.createElement('canvas'), k = Math.min(1.5, Math.max(1, devicePixelRatio || 1)); out.width = W * k; out.height = H * k;
  const g = out.getContext('2d'); g.scale(k, k); g.fillStyle = bg; g.fillRect(0, 0, W, H); const spots = places();
  const old = LY.map(e => [e, e.style.visibility]); old.forEach(([e]) => e.style.visibility = 'hidden'); let base;
  try { base = await M.domToCanvas(document.body, { width: W, height: H, scale: k, backgroundColor: bg, filter: n => keep(n) && !skip.has(n), style: { transform: `translate(${-X}px,${-Y}px)`, transformOrigin: '0 0', margin: 0, width: document.body.clientWidth + 'px' }, timeout: 25000, ...fo }); } finally { old.forEach(([e, v]) => e.style.visibility = v); }
  g.drawImage(base, 0, 0, W, H);
  const layer = async (e, f) => { if (svg_(e)) return drawSvg(e, g).catch(() => {}); try { const r = e.getBoundingClientRect(), c = await M.domToCanvas(e, { scale: k, filter: n => keep(n) && (n === e || !skip.has(n)), timeout: 15000, features: { restoreScrollPosition: true }, style: { margin: 0, overflow: 'hidden', width: r.width + 'px', height: r.height + 'px', maxWidth: 'none', maxHeight: 'none' }, ...fo }); g.drawImage(c, r.left, r.top, r.width, r.height); } catch (x) { console.warn('Note layer', e.id || e.tagName, x); } };
  for (const e of LY) await layer(e); for (const e of D) { g.fillStyle = '#0b1a2e99'; g.fillRect(0, 0, W, H); await layer(e); } for (const e of up) await layer(e);
  return { img: out.toDataURL('image/jpeg', .84), w: out.width, h: out.height, spots, k };
}
async function capture() {
  if (!call) return say(L('आधी sign in करा', 'Sign in first')); if ($('#ntv') || $('#ntb')) return; const b = document.createElement('div'); b.id = 'ntb'; b.setAttribute('role', 'status'); b.textContent = L('Screenshot घेत आहे…', 'Taking the screenshot…'); ($('dialog[open]') || document.body).append(b);
  const a = $('#nav .on') || $('#nav .gon'), view = (a?.title || document.title).trim(); let g;
  try { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); g = await grab(); } catch (e) { console.error(e); b.remove(); return say(L('Screenshot घेता आला नाही. Win+Shift+S ने घ्या आणि "सूचना व बदल" पानावर Ctrl+V दाबा.', 'The screenshot failed. Take it with Win+Shift+S and press Ctrl+V on the "Notes and changes" page.')); }
  b.remove(); mark({ id: uid(), ts: now(), view, url: location.pathname.split('/').slice(2).join('/') + location.hash, lang: en() ? 'en' : 'mr', ver: ver(), img: g.img, w: g.w, h: g.h, src: 'app', by: me.name, spots: g.spots, box: [0, 0, innerWidth, innerHeight], scroll: Math.round(scrollY), screen: innerWidth + 'x' + innerHeight });
}
function fromFile(b) {
  if (!b?.type.startsWith('image/')) return; const u = URL.createObjectURL(b), im = new Image(); im.onload = () => { const k = Math.min(1, 1920 / im.naturalWidth), c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); mark({ id: uid(), ts: now(), view: L('बाहेरून आणलेले चित्र', 'Picture from outside'), url: '', lang: en() ? 'en' : 'mr', ver: ver(), img: c.toDataURL('image/jpeg', .84), w: c.width, h: c.height, src: 'file', by: me.name }); };
  im.onerror = () => say(L('हे चित्र उघडले नाही', 'This picture did not open')); im.src = u;
}

// ---------- marking window ----------
const box = (r, n, t, cls = '') => `<i class="ntr ${cls} ${r[2] ? '' : 'pt'}" style="left:${r[0] * 100}%;top:${r[1] * 100}%;width:${r[2] * 100}%;height:${r[3] * 100}%;--c:${TY[t]?.[2] || '#1757ac'}">${n ? `<em>${n}</em>` : ''}</i>`;
const at = (s, r) => { if (!s.spots) return; const x = s.box[0] + (r[0] + r[2] / 2) * s.box[2], y = s.box[1] + (r[1] + r[3] / 2) * s.box[3], h = s.spots.filter(p => x >= p[0] && x <= p[0] + p[2] && y >= p[1] && y <= p[1] + p[3]).sort((a, b) => a[2] * a[3] - b[2] * b[3])[0]; return h && { head: h[4], text: h[5] === h[4] ? '' : h[5] }; };
function mark(s, first = 1) {
  const d = document.createElement('dialog'), pend = []; let mode = 'rect', full, busy; d.id = 'ntv'; d.className = 'nt';
  d.innerHTML = `<div class="ntbar"><div class="ntm" role="group">${[['rect', 'square-dashed-mouse-pointer', L('भाग', 'Area')], ['pt', 'crosshair', L('बिंदू', 'Point')], ...(first === 1 ? [['crop', 'crop', L('कापा', 'Crop')]] : [])].map(m => `<button data-m="${m[0]}" aria-pressed="${m[0] === mode}">${ic(m[1])}${m[2]}</button>`).join('')}</div><button data-o="full" hidden>${ic('maximize')}${L('पूर्ण चित्र', 'Whole picture')}</button><span class="nth"></span><b class="ntn"></b><button class="g" data-o="save">${ic('check')}${L('जतन करा', 'Save')}</button><button data-o="x" aria-label="${L('बंद करा', 'Close')}">${ic('x')}</button></div><div class="nts"><div class="nti"><img alt="" draggable="false"><div class="ntrs"></div></div></div>`;
  document.body.append(d); d.showModal(); const W = $('.nti', d), im = $('img', W), R = $('.ntrs', W), HT = { rect: L('सूचना असलेल्या भागावर चौकट ओढा', 'Drag a box over the part'), pt: L('नेमक्या जागेवर दाबा', 'Press the exact spot'), crop: L('ठेवायचा तुकडा ओढून निवडा', 'Drag over the piece to keep') };
  const size = () => { const a = s.w / s.h, S = $('.nts', d), w = S.clientWidth - 24, h = S.clientHeight - 24; W.style.width = (innerWidth < 700 ? Math.max(w, 0) : Math.min(w, h * a)) + 'px'; }, tell = t => { $('.nth', d).textContent = t || HT[mode]; }, set = m => { mode = m; $$('[data-m]', d).forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); tell(); }, paint = () => { R.innerHTML = pend.map(n => box(n.rect, n.n, n.type)).join(''); $('.ntn', d).textContent = pend.length ? L(`${pend.length} नोंदी`, `${pend.length} notes`) : ''; };
  if (s.img) im.src = s.img; else pic(s.id).then(u => im.src = u).catch(() => {}); size(); tell(); addEventListener('resize', size);
  const leave = async () => { if ((pend.length || $('.ntf textarea', W)?.value.trim()) && !await ask(L('लिहिलेल्या नोंदी जतन न करता बंद करायचे?', 'Close without saving the notes you wrote?'), 0, L('जतन न करता बंद करा', 'Close without saving'))) return; removeEventListener('resize', size); d.close(); d.remove(); };
  d.addEventListener('cancel', e => { e.preventDefault(); $('.ntf', W) ? drop() : leave(); });
  const drop = () => { $('.ntf', W)?.remove(); paint(); };
  function form(r) {
    drop(); R.insertAdjacentHTML('beforeend', box(r, first + pend.length, 'chg', 'live')); const f = document.createElement('div'); f.className = 'ntf';
    f.innerHTML = `<div class="ntt">${Object.entries(TY).map(([k, t], i) => `<label style="--c:${t[2]}"><input type="radio" name="ntt" value="${k}" ${i ? '' : 'checked'}>${esc(N(t))}</label>`).join('')}</div><textarea rows="3" aria-label="${L('नोंद', 'Note')}" placeholder="${L('येथे काय बदल हवा ते लिहा', 'Write what should change here')}"></textarea><div class="ntfb"><button data-f="ok" class="g">${ic('plus')}${L('जोडा', 'Add')}</button><button data-f="x">${L('रद्द', 'Cancel')}</button></div>`;
    W.append(f); const w = W.clientWidth, h = W.clientHeight, y = (r[1] + r[3]) * h + 10; f.style.left = Math.max(0, Math.min(w - f.offsetWidth, r[0] * w)) + 'px'; f.style.top = Math.max(0, y + f.offsetHeight > h ? Math.min(h - f.offsetHeight, r[1] * h - f.offsetHeight - 10) : y) + 'px'; $('textarea', f).focus(); f.scrollIntoView({ block: 'nearest' });
    f.onpointerdown = e => e.stopPropagation(); const add = () => { const t = $('textarea', f).value.trim(), k = $('input:checked', f).value; if (!t) { $('textarea', f).focus(); return tell(L('आधी नोंद लिहा', 'Write the note first')); } pend.push({ id: uid(), shot: s.id, n: first + pend.length, rect: r.map(v => +v.toFixed(4)), text: t, type: k, status: 'open', ts: now(), ver: ver(), by: me.name, at: at(s, r), hist: [{ s: 'open', ts: now(), ver: ver(), by: me.name }] }); drop(); tell(); return true; }; f.add = add;
    f.onclick = e => { const k = e.target.closest('[data-f]')?.dataset.f; if (k === 'x') drop(); if (k === 'ok') add(); }; f.onkeydown = e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) add(); };
  }
  let st, c; const pos = e => { const r = im.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
  W.onpointerdown = e => { if (e.button || $('.ntf textarea', W)?.value.trim()) return; e.preventDefault(); drop(); st = pos(e); c = null; W.setPointerCapture(e.pointerId); };
  W.onpointermove = e => { if (!st || mode === 'pt') return; const p = pos(e); c = [Math.min(st[0], p[0]), Math.min(st[1], p[1]), Math.abs(p[0] - st[0]), Math.abs(p[1] - st[1])]; $('.live', R)?.remove(); R.insertAdjacentHTML('beforeend', box(c, '', 'chg', 'live ' + (mode === 'crop' ? 'crop' : ''))); };
  W.onpointercancel = () => { st = null; paint(); };
  W.onpointerup = async () => {
    if (!st) return; const p = st; st = null; const tiny = !c || c[2] < .008 || c[3] < .008; if (mode !== 'crop') return form(mode === 'pt' || tiny ? [...p, 0, 0] : c); paint(); if (tiny) return;
    full ||= { img: s.img, w: s.w, h: s.h, box: s.box }; const i = new Image(); i.src = s.img; await i.decode(); const q = document.createElement('canvas'); q.width = Math.round(c[2] * s.w); q.height = Math.round(c[3] * s.h); q.getContext('2d').drawImage(i, c[0] * s.w, c[1] * s.h, q.width, q.height, 0, 0, q.width, q.height);
    if (s.box) s.box = [s.box[0] + c[0] * s.box[2], s.box[1] + c[1] * s.box[3], c[2] * s.box[2], c[3] * s.box[3]]; s.img = q.toDataURL('image/jpeg', .88); s.w = q.width; s.h = q.height; im.src = s.img; $('[data-o=full]', d).hidden = false; size(); set('rect');
  };
  d.onclick = async e => {
    const m = e.target.closest('[data-m]')?.dataset.m, o = e.target.closest('[data-o]')?.dataset.o; if (m) { if (m === 'crop' && pend.length) return tell(L('नोंद लिहिल्यावर कापता येत नाही. आधी कापा.', 'Crop before writing notes.')); return set(m); }
    if (o === 'x') return leave(); if (o === 'full') { if (pend.length) return tell(L('नोंद लिहिल्यावर बदलता येत नाही', 'Not possible after writing notes')); Object.assign(s, full); im.src = s.img; e.target.closest('button').hidden = true; size(); }
    if (o !== 'save' || busy) return; const f = $('.ntf', W); if (f && $('textarea', f).value.trim()) f.add(); if (!pend.length) return tell(L('आधी एखादा भाग निवडा आणि नोंद लिहा', 'Mark a part and write a note first'));
    busy = 1; const b = $('[data-o=save]', d); b.disabled = true; tell(L('SharePoint वर जतन करत आहे…', 'Saving to SharePoint…'));
    try {
      if (s.img) { const j = Uint8Array.from(atob(s.img.split(',')[1]), x => x.charCodeAt(0)); await call('/drive/root:/' + enc(`${DIR}/Screenshots/${s.id}.jpg`) + ':/content', { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: new Blob([j], { type: 'image/jpeg' }) }); }
      const { img, spots, ...rec } = s; await change(x => { if (img && !x.shots.some(q => q.id === s.id)) x.shots.push(rec); if (!img) { const top = Math.max(0, ...x.notes.filter(n => n.shot === s.id).map(n => n.n)); pend.forEach((n, i) => n.n = top + i + 1); } for (const n of pend) if (!x.notes.some(q => q.id === n.id)) x.notes.push(n); }); window.KNlog?.did('save', pend.length + ' notes'); cur = s.id; const k = pend.length; pend.length = 0; removeEventListener('resize', size); d.close(); d.remove(); if (host) page(); say(L(`${k} नोंदी SharePoint वर जतन झाल्या`, `${k} notes saved in SharePoint`));
    } catch (x) { busy = 0; b.disabled = false; tell(L('जतन झाले नाही, नोंदी इथेच आहेत. पुन्हा "जतन करा" दाबा. ', 'Not saved; your notes are still here. Press Save again. ') + x.message); }
  };
}
// a small question; with text, gives the words typed ('' allowed when optional)
function ask(t, text, yes) { return new Promise(res => { const d = document.createElement('dialog'); d.className = 'nt nta'; d.innerHTML = `<h2>${esc(t)}</h2>${text ? `<textarea rows="3" aria-label="${esc(t)}"></textarea>` : ''}<div class="ntfb"><button class="g" value="1">${esc(yes)}</button><button value="">${L('नको', 'Cancel')}</button></div>`; document.body.append(d); d.showModal(); const end = v => { d.close(); d.remove(); res(v); }; d.oncancel = e => { e.preventDefault(); e.stopPropagation(); end(null); }; d.onclick = e => { const b = e.target.closest('button'); if (b) end(b.value ? text ? $('textarea', d).value.trim() : true : null); }; }); }

// ---------- page "Notes and changes" ----------
const tagT = n => `<em class="ntg" style="--c:${TY[n.type][2]}">${esc(N(TY[n.type]))}</em>`, tagS = s => `<em class="ntg s" style="--c:${ST[s][2]}">${esc(N(ST[s]))}</em>`;
const card = n => `<div class="ntc ${hot === n.id ? 'hot' : ''}" data-n="${n.id}" style="--c:${TY[n.type][2]}"><div class="row"><b class="ntd">${n.n}</b>${tagT(n)}${tagS(n.status)}</div><p>${esc(n.text)}</p>${n.at ? `<small>${ic('pin')}${esc([n.at.head, n.at.text].filter(Boolean).join(' › '))}</small>` : ''}<small>${esc(n.by || '')} · ${when(n.ts)} · ${esc(n.ver)}</small>${(n.hist || []).length > 1 ? `<ol>${n.hist.slice(1).map(h => `<li><b>${h.s === 'note' ? L('टिप्पणी', 'Comment') : esc(N(ST[h.s]))}</b> ${when(h.ts)} · ${esc([h.by, h.ver].filter(Boolean).join(' · '))}${h.c ? `<br>${esc(h.c)}` : ''}</li>`).join('')}</ol>` : ''}
<div class="row">${boss() ? { open: `<button class="btn" data-s="done">${ic('check')}${L('झाले', 'Done')}</button><button class="btn" data-s="no">${L('रद्द करा', 'Drop')}</button>`, done: `<button class="btn g" data-s="ok">${ic('check')}${L('तपासले – बरोबर', 'Verified')}</button><button class="btn" data-s="open">${L('पुन्हा उघडा', 'Reopen')}</button>`, ok: `<button class="btn" data-s="open">${L('पुन्हा उघडा', 'Reopen')}</button>`, no: `<button class="btn" data-s="open">${L('पुन्हा उघडा', 'Reopen')}</button>` }[n.status] : ''}<button class="btn" data-s="note">${ic('message-square-plus')}${L('टिप्पणी', 'Comment')}</button><button class="btn" data-s="del" title="${L('काढा', 'Remove')}" aria-label="${L('काढा', 'Remove')}">${ic('trash-2')}</button></div></div>`;
function page() {
  const A = live(), S = shots(), c = k => A.filter(n => n.status === k).length, all = A.length - c('no'), pct = all ? Math.round((c('done') + c('ok')) / all * 100) : 0, G = F.notes.filter(n => n.del).sort((a, b) => a.del < b.del ? 1 : -1); if (!S.some(s => s.id === cur)) cur = S[0]?.id;
  const s = S.find(x => x.id === cur), M = A.filter(n => n.shot === cur).sort((a, b) => a.n - b.n), V = M.filter(n => filt === 'all' || n.status === filt), top = $('.ntx', host)?.scrollLeft;
  host.innerHTML = `<div class="card"><div class="row"><h2>${ic('message-square-text')}${L('सूचना व बदल', 'Notes and changes')}</h2><span class="sp"></span><button class="btn" data-k="file">${ic('upload')}${L('चित्र आणा (किंवा Ctrl+V)', 'Bring a picture (or Ctrl+V)')}</button><input type="file" id="ntfile" accept="image/*" hidden><button class="btn" data-k="exp">${ic('download')}${L('Claude साठी निर्यात', 'Export for Claude')}</button><button class="btn" data-k="imp">${ic('upload')}${L('आयात', 'Import')}</button><input type="file" id="ntimp" accept=".json,application/json" hidden></div>
<p class="mut">${L('कोणत्याही पानावर "सूचना" बटण किंवा F8 दाबा. त्या पानाचा screenshot उघडतो; भाग निवडा, लिहा आणि जतन करा.', 'On any page press Note or F8. A screenshot of that page opens; mark a part, write, and save.')}</p>
<div class="ntk">${[[A.length, L('एकूण', 'Total'), '#0b2545'], ...Object.keys(ST).map(k => [c(k), k === 'done' ? L('झाले, तपासणी बाकी', 'Done, to be verified') : N(ST[k]), ST[k][2]])].map(x => `<div style="--c:${x[2]}"><b class="num">${x[0]}</b><span>${esc(x[1])}</span></div>`).join('')}<div class="ntp"><span>${L('पूर्णत्व', 'Completion')} <b class="num">${pct}%</b></span><div class="bar"><i style="width:${pct}%"></i></div></div></div></div>
${s ? `<div class="ntg3"><div class="ntx">${S.map(x => `<button class="ntth ${x.id === cur ? 'on' : ''}" data-shot-id="${x.id}"><img data-shot="${x.id}" alt=""><b>${esc(x.view)}</b><small>${when(x.ts)} · ${A.filter(n => n.shot === x.id && n.status === 'open').length} ${L('प्रलंबित', 'pending')}</small></button>`).join('')}</div>
<div class="card"><div class="row"><b>${esc(s.view)}</b><small class="mut">${esc([s.by, when(s.ts), s.ver, s.screen].filter(Boolean).join(' · '))}</small><span class="sp"></span>${s.src === 'app' ? `<a class="btn" href="../${esc(s.url)}">${ic('external-link')}${L('ते पान उघडा', 'Open that page')}</a>` : ''}<button class="btn p" data-k="more">${ic('plus')}${L('आणखी भाग निवडा', 'Mark another part')}</button></div><div class="nti big"><img data-shot="${s.id}" alt="${esc(s.view)}" style="aspect-ratio:${s.w}/${s.h}"><div class="ntrs">${M.map(n => box(n.rect, n.n, n.type, n.status + (hot === n.id ? ' hot' : '')).replace('<i ', `<i data-n="${n.id}" `)).join('')}</div></div></div>
<div class="card"><div class="row" style="margin-bottom:8px">${['all', ...Object.keys(ST)].map(k => `<button class="pill ${filt === k ? 'on' : ''}" data-fl="${k}">${k === 'all' ? L('सर्व', 'All') : esc(N(ST[k]))}</button>`).join('')}</div><div class="ntl">${V.map(card).join('') || `<p class="mut">${L('या स्थितीची नोंद नाही.', 'No notes with this status.')}</p>`}</div></div></div>
<div class="card"><h2>${ic('list')}${L('सर्व नोंदींची यादी', 'List of all notes')}</h2><div class="tw"><table><tr><th>${L('नोंद', 'Note')}</th><th>${L('पान', 'Page')}</th><th>${L('प्रकार', 'Type')}</th><th>${L('कोणी, केव्हा', 'By, when')}</th><th>${L('स्थिती', 'Status')}</th></tr>${A.slice().sort((a, b) => a.ts < b.ts ? 1 : -1).map(n => { const x = F.shots.find(q => q.id === n.shot), h = (n.hist || []).filter(q => q.s !== 'note').at(-1); return `<tr><td><button class="ntgo" data-go="${n.id}">${n.n}. ${esc(n.text)}</button></td><td>${esc(x?.view || '')}</td><td>${tagT(n)}</td><td>${esc(n.by || '')}<br><small class="mut num">${when(n.ts)}</small></td><td>${tagS(n.status)}${h && h.s !== 'open' ? `<br><small class="mut num">${when(h.ts)} · ${esc(h.ver)}</small>` : ''}</td></tr>`; }).join('')}</table></div></div>` : `<div class="card"><p>${L('अजून एकही नोंद नाही. ज्या पानावर बदल हवा ते उघडा आणि F8 दाबा.', 'No notes yet. Open the page that needs a change and press F8.')}</p></div>`}
${G.length ? `<div class="card"><h2>${ic('trash-2')}${L('काढलेल्या नोंदी', 'Removed notes')} (${G.length})</h2>${G.map(n => `<div class="row" style="padding:7px 0;border-top:1px solid var(--line)"><span style="flex:1">${esc(n.text)} <small class="mut">${when(n.del)}</small></span><button class="btn" data-back="${n.id}">${L('परत आणा', 'Restore')}</button></div>`).join('')}</div>` : ''}`;
  if (top) $('.ntx', host).scrollLeft = top; fill(host); wires();
}
function wires() {
  let w = $('#ntw'); if (!host || innerWidth < 1100) { w?.remove(); return; } if (!w) { w = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); w.id = 'ntw'; document.body.append(w); }
  const top = $('header').offsetHeight, l = $('.ntl', host)?.getBoundingClientRect(); w.innerHTML = $$('.big .ntr[data-n]', host).map(r => { const c = $(`.ntc[data-n="${r.dataset.n}"]`, host); if (!c) return ''; const a = r.getBoundingClientRect(), b = c.getBoundingClientRect(), y1 = a.top + a.height / 2, y2 = b.top + 24; if (y1 < top || y1 > innerHeight || y2 < Math.max(top, l.top) || y2 > Math.min(innerHeight, l.bottom)) return ''; const x1 = a.right, x2 = b.left, m = Math.max(34, (x2 - x1) * .5); return `<path class="${hot === r.dataset.n ? 'hot' : ''}" style="stroke:${r.style.getPropertyValue('--c')}" d="M${x1} ${y1}C${x1 + m} ${y1} ${x2 - m} ${y2} ${x2} ${y2}"/>`; }).join('');
}
addEventListener('scroll', () => host && wires(), { passive: true, capture: true }); addEventListener('resize', () => host && wires());
const act = async (id, s) => {
  const n = F.notes.find(x => x.id === id); let c = ''; if (s === 'note') { c = await ask(L('टिप्पणी लिहा (स्थिती बदलत नाही)', 'Write a comment (the status does not change)'), 1, L('जोडा', 'Add')); if (!c) return; }
  if (s === 'no' && !await ask(L('ही नोंद रद्द करायची? फक्त माहिती जोडायची असेल तर "टिप्पणी" वापरा.', 'Drop this note? To only add detail, use Comment.'), 0, L('रद्द करा', 'Drop'))) return; if (s === 'del' && !await ask(L('ही नोंद "काढलेल्या" यादीत हलवायची? नंतर परत आणता येते.', 'Move this note to the Removed list? It can be restored.'), 0, L('काढा', 'Remove'))) return;
  if (s === 'open') { c = await ask(L('काय बाकी आहे?', 'What is still pending?'), 1, L('पुन्हा उघडा', 'Reopen')); if (c === null) return; }
  await change(d => { const q = d.notes.find(x => x.id === n.id); if (!q) return; if (s === 'del') { q.del = now(); return; } if (s === 'back') { delete q.del; return; } if (s !== 'note') q.status = s; step(q, s, c); });
};
const last = n => [n.ts, n.del, ...(n.hist || []).map(h => h.ts)].filter(Boolean).sort().at(-1);
async function bring(f) { // newer activity decides the status; both histories are kept
  const d = JSON.parse(await f.text()), okN = n => n && typeof n.id === 'string' && typeof n.text === 'string' && TY[n.type] && ST[n.status] && Array.isArray(n.rect) && n.rect.length === 4 && n.rect.every(Number.isFinite) && Number.isFinite(n.n) && !isNaN(Date.parse(n.ts)), okS = s => s && /^[a-z0-9]+$/.test(s.id) && !isNaN(Date.parse(s.ts)) && s.w > 0 && s.h > 0; const NS = (d.notes || []).filter(okN), SS = (d.shots || []).filter(okS); if (!NS.length) throw new Error(L('या फाइलमध्ये नोंदी नाहीत', 'There are no notes in this file'));
  for (const s of SS) if (/^data:image\/jpeg/.test(s.img || '') && !F.shots.some(q => q.id === s.id)) await call('/drive/root:/' + enc(`${DIR}/Screenshots/${s.id}.jpg`) + ':/content', { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: await (await fetch(s.img)).blob() });
  await change(x => { for (const { img, ...s } of SS) if (!x.shots.some(q => q.id === s.id)) x.shots.push(s); for (const n of NS) { const i = x.notes.findIndex(q => q.id === n.id); if (i < 0) { x.notes.push(n); continue; } const o = x.notes[i], seen = new Set(), hist = [...(o.hist || []), ...(n.hist || [])].filter(h => { const k = h.s + h.ts + (h.c || ''); return !seen.has(k) && seen.add(k); }).sort((a, b) => a.ts < b.ts ? -1 : 1); x.notes[i] = { ...(last(n) > last(o) ? n : o), hist }; } });
}
document.addEventListener('click', async e => {
  const t = e.target; if (t.closest?.('.pn [data-a=note],.pn [data-a=notes]')) { e.preventDefault(); e.stopImmediatePropagation(); return capture(); }
  if (!host?.contains(t)) return; const q = s => t.closest(s); let b;
  try {
    if (b = q('[data-s]')) await act(q('.ntc').dataset.n, b.dataset.s); else if (b = q('[data-back]')) await act(b.dataset.back, 'back');
    else if (b = q('[data-shot-id]')) { cur = b.dataset.shotId; hot = null; page(); } else if (b = q('[data-fl]')) { filt = b.dataset.fl; page(); }
    else if (b = q('[data-go]')) { const n = F.notes.find(x => x.id === b.dataset.go); cur = n.shot; hot = n.id; filt = 'all'; page(); scrollTo(0, $('.ntg3', host).offsetTop - $('header').offsetHeight - 10); $('.ntc.hot', host)?.scrollIntoView({ block: 'nearest' }); }
    else if (b = q('[data-k]')) { const k = b.dataset.k; if (k === 'file') $('#ntfile').click(); if (k === 'imp') $('#ntimp').click(); if (k === 'more') { const { ...s } = F.shots.find(x => x.id === cur); mark(s, Math.max(0, ...F.notes.filter(n => n.shot === cur).map(n => n.n)) + 1); }
      if (k === 'exp') { b.disabled = true; const o = { ...F, exported: now(), shots: [] }; for (const s of F.shots) { let img = ''; try { const bl = await (await fetch(await pic(s.id))).blob(); img = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(bl); }); } catch (x) {} o.shots.push({ ...s, img }); } const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o, null, 1)], { type: 'application/json' })); a.download = `Kane Nagar App Notes ${now().slice(0, 10)}.json`; a.click(); b.disabled = false; } }
    else if (b = q('[data-n]')) { hot = hot === b.dataset.n ? null : b.dataset.n; $$('[data-n]', host).forEach(x => x.classList.toggle('hot', x.dataset.n === hot)); if (b.classList.contains('ntr')) $(`.ntc[data-n="${b.dataset.n}"]`, host)?.scrollIntoView({ block: 'nearest' }); wires(); }
  } catch (x) { say(L('जतन झाले नाही: ', 'Not saved: ') + x.message); }
}, true);
document.addEventListener('change', async e => { const f = e.target.files?.[0]; if (!f || !host) return; if (e.target.id === 'ntfile') fromFile(f); if (e.target.id === 'ntimp') try { await bring(f); say(L('आयात झाले', 'Imported')); } catch (x) { say(L('आयात झाले नाही: ', 'Not imported: ') + x.message); } e.target.value = ''; });
document.addEventListener('paste', e => { if (!host || $('#ntv') || e.target.closest?.('textarea,input')) return; const i = [...(e.clipboardData?.items || [])].find(x => x.type.startsWith('image/')); if (i) { e.preventDefault(); fromFile(i.getAsFile()); } });
window.NT = { count, badge, start(c, who) { call = c; me = who || {}; ready = load().catch(e => console.warn('Notes not loaded: ' + e.message)); setInterval(() => document.visibilityState === 'visible' && !$('#ntv') && !$('.nta') && get().then(d => { if (d && JSON.stringify(d) !== JSON.stringify(F)) { F = d; show(); } }).catch(() => {}), 60000); }, page(h) { host = h; page(); } };
}
