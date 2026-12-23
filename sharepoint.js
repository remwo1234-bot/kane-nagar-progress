// Connects the Work Progress page to SharePoint through Microsoft Graph, as the signed-in person.
{
const C = window.KN, G = 'https://graph.microsoft.com/v1.0', SITE = `${G}/sites/${C.siteId}`, RW = ['Sites.ReadWrite.All'];
const ready = /^[0-9a-f-]{36}$/i.test(C.clientId);
let app, acc, listId, cache = {}, subs = [], loaded = false, timer;
const box = html => { document.querySelector('#main').innerHTML = `<div class="card" style="max-width:640px;margin:auto">${html}</div>`; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

async function token(scopes = RW) {
  try { return (await app.acquireTokenSilent({ scopes, account: acc })).accessToken; }
  catch (e) {
    if (!(e instanceof msal.InteractionRequiredAuthError)) throw e;
    await app.acquireTokenRedirect({ scopes, account: acc }); return new Promise(() => {});
  }
}
async function call(url, opt = {}, scopes) {
  const t = await token(scopes);
  for (let n = 0; ; n++) {
    const r = await fetch(url.startsWith('http') ? url : SITE + url, { ...opt, headers: { Authorization: 'Bearer ' + t, ...(opt.json ? { 'Content-Type': 'application/json' } : {}), ...opt.headers }, body: opt.json ? JSON.stringify(opt.json) : opt.body });
    if ((r.status === 429 || r.status === 503) && n < 3) { await new Promise(q => setTimeout(q, 1000 * (+r.headers.get('Retry-After') || 2 ** n))); continue; }
    if (r.ok) return r;
    const e = new Error((await r.json().catch(() => null))?.error?.message || 'HTTP ' + r.status); e.status = r.status; throw e;
  }
}
const js = async (...a) => (await call(...a)).json();

async function findList() {
  const r = await js(`/lists?$select=id,displayName&$top=200`);
  listId = r.value.find(l => l.displayName === C.list)?.id; return listId;
}
async function pull() {
  const next = {}; let u = `/lists/${listId}/items?$select=id&$expand=fields($select=Title,DataJson)&$top=500`;
  while (u) { const r = await js(u); for (const i of r.value) { try { const p = i.fields.Title, d = JSON.parse(i.fields.DataJson); if (!next[p] || +i.id > +next[p].iid) next[p] = { iid: i.id, d }; } catch (e) {} } u = r['@odata.nextLink']; }
  const changed = !loaded || JSON.stringify(next) !== JSON.stringify(cache); cache = next; loaded = true; if (changed) subs.forEach(s => s());
}
const snap = n => ({ docs: Object.entries(cache).filter(([k]) => k.startsWith(n + '/')).map(([k, v]) => ({ id: k.slice(n.length + 1), data: () => v.d })) });
const fieldsOf = (p, d) => { const f = { Title: p, DataJson: JSON.stringify(d) }; if (p.startsWith('log/')) Object.assign(f, { WorkDate: d.date || '', BoqItem: d.item || '', WorkStep: d.step || '', EntryKind: d.kind || '', EnteredBy: d.by_name || '' }); return f; };
async function put(p, d) {
  const o = cache[p];
  if (o) await call(`/lists/${listId}/items/${o.iid}/fields`, { method: 'PATCH', json: fieldsOf(p, d) });
  else { const r = await js(`/lists/${listId}/items`, { method: 'POST', json: { fields: fieldsOf(p, d) } }); cache[p] = { iid: r.id }; }
  cache[p] = { iid: cache[p].iid, d: JSON.parse(JSON.stringify(d)) }; subs.forEach(s => s());
  window.KNlog?.did('save', [p.split('/')[0], d.kind, d.code || d.item, d.step, latin(d.name) ? d.name : d.en, d.date].filter(x => typeof x === 'string' && x).join(' · '));
}
const db = {
  collection: n => ({ limit() { return this; }, onSnapshot(f) { subs.push(() => f(snap(n))); if (loaded) setTimeout(() => f(snap(n))); } }),
  doc: p => ({ set: d => put(p, d) })
};

// photos go to the site's document library; the item id is kept in the entry
const enc = s => s.split('/').map(encodeURIComponent).join('/'), urls = {};
const share = u => `${G}/shares/u!${btoa(unescape(encodeURIComponent(u))).replace(/=+$/, '').replace(/\//g, '_').replace(/\+/g, '-')}/driveItem`;
const item = id => { const m = /^d:([^:]+):(.+)$/.exec(id); return m ? `${G}/drives/${m[1]}/items/${m[2]}` : /^https:/.test(id) ? share(id) : `${SITE}/drive/items/${encodeURIComponent(id)}`; };
const src = id => id.startsWith('thumb:') ? item(id.slice(6)) + '/thumbnails/0/large/content' : id.startsWith('d:') ? item(id) + '/content' : /^https:/.test(id) ? share(id) + '/content' : `/drive/items/${encodeURIComponent(id)}/content`;
window.KNphoto = async id => !id ? '' : urls[id] ??= call(src(id)).then(r => r.blob()).then(b => URL.createObjectURL(b)).catch(() => { delete urls[id]; return ''; });
const videoUrl = async id => (await js(item(id)))['@microsoft.graph.downloadUrl'] || '';
new MutationObserver(() => {
  document.querySelectorAll('[data-photo]').forEach(async e => {
    const id = e.dataset.photo; e.removeAttribute('data-photo');
    let u = await window.KNphoto(id);
    if (!u && id.startsWith('thumb:d:')) { await new Promise(q => setTimeout(q, 6000)); u = await window.KNphoto(id); } // the picture of a new file takes a few seconds
    if (u) e.tagName === 'A' ? e.href = u : e.src = u;
  });
  document.querySelectorAll('[data-video]').forEach(async e => { const id = e.dataset.video; e.removeAttribute('data-video'); const u = await videoUrl(id).catch(() => ''); if (u) e.src = u; });
}).observe(document.documentElement, { childList: true, subtree: true });

// every file goes to its own folder on the site
const safe = s => String(s || '').replace(/[\\/:*?"<>|#%&~]/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.+$/, ''), latin = s => /^[\x20-\x7e]+$/.test(s || '');
function place(m) {
  if (m.cat !== 'photo' && m.cat !== 'video') return C.folders[m.cat] || C.folders.other;
  if (/^X\d/i.test(m.item || '')) return C.folders.extra;
  const [l, f] = C.folders[m.stage] || C.folders.during;
  return [l, m.sector ? f + '/' + (latin(m.sector) ? safe(m.sector).replace(/^Sector (\d)/, 'Sector-$1') : 'Other Areas') : f];
}
window.KNfolder = m => { const [l, f] = place(m); return [l === 'Shared Documents' ? 'Documents' : l.replace(/ 25HP.*/, ''), ...f.split('/').filter(Boolean)]; };
let drives;
async function drive(lib) {
  drives ??= js('/drives?$select=id,webUrl&$top=100').then(r => Object.fromEntries(r.value.map(d => [decodeURIComponent(d.webUrl.split('/').pop()), d.id]))).catch(e => { drives = null; throw e; });
  const id = (await drives)[lib]; if (!id) throw new Error('Library not found: ' + lib); return id;
}
const ext = (b, m) => (/\.(\w{2,5})$/.exec(m.file || '')?.[1] || (b.type || 'image/jpeg').split('/')[1]).toLowerCase().replace('jpeg', 'jpg').replace('quicktime', 'mov');
let seq = 0; // files sent in the same moment still get different names
function fileName(b, m) {
  const x = b.type === 'image/jpeg' ? 'jpg' : ext(b, m), d = (m.date || new Date().toLocaleDateString('en-CA')), orig = safe((m.file || '').replace(/\.\w+$/, ''));
  if (m.cat === 'photo' || m.cat === 'video') return safe([m.item && (/^X/i.test(m.item) ? 'Extra Item ' : 'BOQ ') + m.item, m.step || (latin(m.name) ? m.name : m.cat === 'video' ? 'Video' : 'Photo'), d.split('-').reverse().join('-'), Date.now().toString(36) + (seq = (seq + 1) % 36).toString(36)].filter(Boolean).join(' ')) + '.' + x;
  return safe(d.replace(/-/g, '') + ' - ' + (latin(m.name) ? m.name : latin(orig) ? orig : 'Document') + (latin(m.ref) && !(m.name || '').includes(m.ref) ? ' - ' + m.ref.replace(/\//g, '-') : '')) + '.' + x;
}
const assets = { async upload(b, m = {}) {
  const [lib, dir] = place(m), did = await drive(lib), name = fileName(b, m), base = `${G}/drives/${did}/root:/${enc((dir ? dir + '/' : '') + name)}:`;
  let r;
  if (b.size <= 4e6) r = await js(base + '/content?@microsoft.graph.conflictBehavior=rename', { method: 'PUT', headers: { 'Content-Type': b.type || 'application/octet-stream' }, body: b });
  else { // large files go in parts, so a video survives a weak connection
    const { uploadUrl } = await js(base + '/createUploadSession', { method: 'POST', json: { item: { '@microsoft.graph.conflictBehavior': 'rename' } } }), P = 5242880;
    for (let a = 0; a < b.size; a += P) {
      const z = Math.min(b.size, a + P); m.on?.(Math.round(a / b.size * 100));
      for (let n = 0; ; n++) {
        const q = await fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Range': `bytes ${a}-${z - 1}/${b.size}` }, body: b.slice(a, z) }).catch(() => null);
        if (q?.ok) { if (q.status !== 202) r = await q.json(); break; }
        if (n > 4 || q && q.status < 500 && q.status !== 429) throw new Error('Upload stopped' + (q ? ' (' + q.status + ')' : ''));
        await new Promise(w => setTimeout(w, 2000 * 2 ** n));
      }
    }
    if (!r) throw new Error('Upload not completed');
  }
  window.KNlog?.did('file', name);
  return { id: `d:${did}:${r.id}`, url: r.webUrl, folder: window.KNfolder(m).join(' > ') };
} };
// file names and the text inside files, on this site only
// brings in photos packed as "Photo Import N.bin" and files each one in its own folder; continues where it stopped
let importing;
window.KNimport = async on => {
  const lost = () => (cache['meta/library']?.d.list || []).filter(x => ['photo', 'video'].includes(x.cat) && /^(photos|video)\//.test(x.file || '') && !x.url);
  if (importing || !loaded || !isAdmin() || !lost().length) return;
  importing = true; const got = {}; let fail, n = 0, done = 0; const total = lost().length;
  const save = async () => { const L = JSON.parse(JSON.stringify(cache['meta/library'].d)); for (const x of L.list) if (got[x.id]) Object.assign(x, got[x.id]); await put('meta/library', L); };
  try {
    const dir = C.noteFolder.split('/').slice(0, -1).join('/'), fs = (await js(`/drive/root:/${enc(dir)}:/children?$select=id,name&$top=200`)).value.filter(f => /^Photo Import \d+\.bin$/.test(f.name));
    for (const f of fs) {
      const b = await (await call(`/drive/items/${f.id}/content`)).arrayBuffer(), k = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, k)));
      // packed as photos/before-s1-145216.jpg, listed as photos/b01.jpg with the id b-s1-145216
      const same = (x, f) => x.file === f || /^b-/.test(x.id) && f === 'photos/before-' + x.id.slice(2) + '.jpg';
      const Q = H.map(q => ({ ...q, x: lost().find(x => same(x, q.f) && !got[x.id]) })).filter(q => q.x), Q0 = Q.length;
      await Promise.all([0, 1, 2].map(async () => { for (let q; q = Q.shift();) {
        const { x } = q, sec = cache['sectors/' + x.sector]?.d.en || '', send = () => assets.upload(new Blob([new Uint8Array(b, 4 + k + q.o, q.l)], { type: q.t }), { cat: x.cat, stage: x.stage, sector: sec, date: x.date, name: (x.en || '').replace(/(\d\d):(\d\d)/, '$1$2'), item: x.items?.[0] || '', file: q.f });
        let a; for (let z = 0; !a; z++) try { a = await send(); } catch (e) { if (z < 2) { await new Promise(w => setTimeout(w, 1500 * (z + 1))); continue; } fail = e; break; }
        if (!a) continue; // one file that fails does not stop the others
        got[x.id] = { file: a.id, url: a.url, ...(x.cat === 'video' ? { thumb: 'thumb:' + a.id } : {}) }; on(++done, total); if (++n % 15 === 0) await save();
      } }));
      if (Q0) await save();
    }
    if (fail) on(done, total, fail);
  } catch (e) { if (Object.keys(got).length) await save().catch(() => {}); on(done, total, e); }
  importing = false;
};
let site;
window.KNfind = async q => {
  await boot; site ??= (await js(SITE + '?$select=webUrl')).webUrl;
  const words = q.replace(/["():]/g, ' ').split(/\s+/).filter(Boolean).map(w => /^[\p{L}\p{M}\p{N}]+$/u.test(w) ? w + '*' : `"${w}"`).join(' ');
  const r = await js(G + '/search/query', { method: 'POST', json: { requests: [{ entityTypes: ['driveItem'], query: { queryString: `${words} path:"${site}"` }, from: 0, size: 50 }] } });
  return (r.value?.[0]?.hitsContainers?.[0]?.hits || []).map(x => x.resource).filter(x => x?.webUrl && !/\/App Suggestions\/|\/SitePages\//.test(decodeURI(x.webUrl))).map(x => ({ name: x.name, url: x.webUrl, date: (x.lastModifiedDateTime || '').slice(0, 10), folder: decodeURIComponent(x.webUrl.slice(site.length + 1).split('/').slice(0, -1).join(' > ')).replace(/ 25HP Submersible Pump Kane Nagar Antop Hill/, '') }));
};
const downloads = { async save({ filename, data }) { window.KNlog?.did('download', filename); const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } };
const isAdmin = () => C.admins.map(a => a.toLowerCase()).includes(acc.username.toLowerCase());
const user = { id: async () => acc.username, canEdit: async () => isAdmin(), can: async () => true, profiles: async ids => Object.fromEntries(ids.map(i => [i, { name: i === acc.username ? acc.name : (i.includes('@') ? i : '') }])) };

// suggestions: a plain text file per note in the library, and one status file that carries the replies
const nd = () => C.noteFolder;
window.KNnotes = {
  async save(n, imgs) {
    const d = new Date(n.at), p = x => String(x).padStart(2, '0'), base = `Suggestion ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}${p(d.getMinutes())} ${n.id}`, files = [];
    for (let i = 0; i < imgs.length; i++) { const f = `${base} picture ${i + 1}.jpg`; await call(`/drive/root:/${enc(nd() + '/' + f)}:/content`, { method: 'PUT', headers: { 'Content-Type': imgs[i].type || 'image/jpeg' }, body: imgs[i] }); files.push(f); }
    const t = ['ID: ' + n.id, 'Date: ' + d.toLocaleString('en-IN'), 'From: ' + (n.by_name || '') + ' <' + n.by + '>', 'Kind: ' + n.typeName, 'Page: ' + (n.page || ''), 'Place: ' + (n.place || '-'), 'App version: ' + n.version, 'Screen: ' + n.screen, 'Language: ' + n.lang, 'Pictures: ' + (files.join('; ') || '-'), '', n.text].join('\r\n');
    await call(`/drive/root:/${enc(nd() + '/' + base + '.txt')}:/content`, { method: 'PUT', headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: '\ufeff' + t });
  },
  async status() { await boot; try { return JSON.parse((await (await call(`/drive/root:/${enc(nd() + '/Suggestion Status.json')}:/content`)).text()).replace(/^\ufeff/, '')); } catch (e) { return e.status === 404 ? {} : null; } }
};

// first run: the administrator makes the list and brings in the backup file
function setup() {
  if (!isAdmin()) return box('<h2>यादी अजून तयार नाही</h2><p>Ramesh Shingan यांनी एकदा सेटअप करावा लागेल.</p>');
  box('<h2>पहिला सेटअप</h2><p>SharePoint वर "' + esc(C.list) + '" यादी तयार होईल आणि Backup मधील नोंदी त्यात जातील.</p><label for="sf">Backup फाइल (.json)</label><input type="file" id="sf" accept=".json"><p id="sm" role="status"></p><button class="btn p" id="sb">यादी तयार करा</button>');
  document.querySelector('#sb').onclick = async ev => {
    const m = document.querySelector('#sm'), f = document.querySelector('#sf').files[0]; if (!f) { m.textContent = 'आधी Backup फाइल निवडा.'; return; }
    ev.target.disabled = true;
    try {
      const b = JSON.parse(await f.text()); if (!b.meta?.due || !Array.isArray(b.items) || !b.items.length || !Array.isArray(b.log) || !Array.isArray(b.sectors)) throw new Error('ही योग्य Backup फाइल नाही');
      if (!listId) {
        const q = { scopes: ['Sites.Manage.All'], account: acc }, t = await app.acquireTokenSilent(q).catch(() => app.acquireTokenPopup(q)), tx = n => ({ name: n, text: {} });
        const r = await fetch(SITE + '/lists', { method: 'POST', headers: { Authorization: 'Bearer ' + t.accessToken, 'Content-Type': 'application/json' }, body: JSON.stringify({ displayName: C.list, list: { template: 'genericList' }, columns: [tx('WorkDate'), tx('BoqItem'), tx('WorkStep'), tx('EntryKind'), tx('EnteredBy'), { name: 'DataJson', text: { allowMultipleLines: true, textType: 'plain' } }] }) }), j = await r.json();
        if (!r.ok) throw new Error(j.error?.message || r.status); listId = j.id;
      }
      await pullQuiet();
      const strip = ({ id, ...o }) => o, all = [...b.sectors.map(s => ['sectors/' + s.id, strip(s)]), ...b.log.map(s => ['log/' + s.id, strip(s)]), ...b.items.map(s => ['items/' + s.id, strip(s)]), ...['extras', 'lists', 'docs', 'notes'].flatMap(c => (b[c] || []).map(({ extra, ...s }) => [c + '/' + s.id, strip(s)])), ...(b.library?.length ? [['meta/library', { list: b.library }]] : []), ['meta/main', strip(b.meta)]];
      let n = 0; for (const [p, d] of all) { m.textContent = `${++n} / ${all.length} नोंदी…`; if (!cache[p]) await put(p, d); }
      location.reload();
    } catch (e) { m.textContent = 'झाले नाही: ' + e.message + ' पुन्हा दाबल्यास उरलेल्या नोंदी जातील.'; ev.target.disabled = false; }
  };
}
const pullQuiet = async () => { const s = subs; subs = []; try { await pull(); } finally { subs = s; loaded = false; } };

const boot = (async () => {
  if (!ready) { box('<h2>सेटअप बाकी आहे</h2><p>config.js मध्ये Application (client) ID भरा.</p>'); return new Promise(() => {}); }
  app = new msal.PublicClientApplication({ auth: { clientId: C.clientId, authority: 'https://login.microsoftonline.com/' + C.tenant, redirectUri: location.origin + location.pathname.replace(/index\.html$/, '') }, cache: { cacheLocation: 'localStorage' } });
  await app.initialize(); const r = await app.handleRedirectPromise(); acc = r?.account || app.getAllAccounts()[0];
  if (!acc) { box('<h2>काम प्रगती – Kane Nagar 25 HP पंप</h2><p>REMWO च्या Microsoft खात्याने sign in करा.</p><p style="font-size:14px;color:#536273">सुरक्षेसाठी App च्या वापराची नोंद ठेवली जाते: नाव, वेळ, IP पत्ता आणि केलेले काम.</p><button class="btn p" id="si">Microsoft ने sign in करा</button>'); document.querySelector('#si').onclick = () => app.loginRedirect({ scopes: RW }); return new Promise(() => {}); }
  if (!await findList()) { setup(); return new Promise(() => {}); }
  window.KNlog?.start(call, { name: acc.name, id: acc.username }, 'Work Progress', document.querySelector('.ver')?.textContent || '');
  await pull(); if (!cache['meta/main']) { loaded = false; setup(); return new Promise(() => {}); }
  const again = () => document.visibilityState === 'visible' && pull().catch(() => {});
  timer = setInterval(again, C.refreshSeconds * 1000); document.addEventListener('visibilitychange', again);
  return { db, assets, downloads, user };
})();
boot.catch(e => box('<h2>SharePoint शी जोडणी झाली नाही</h2><p>' + esc(e.message) + '</p><button class="btn" onclick="location.reload()">पुन्हा प्रयत्न करा</button>'));
window.KNhost = { use: async n => { try { return (await boot)[n] ?? null; } catch (e) { return new Promise(() => {}); } } };
}
