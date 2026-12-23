// Access record for the Kane Nagar apps: who opened, when, how long, which pages, what was saved, and the IP address.
// Each record is locked with the administrator's public key before it is saved, so only the administrator can read it.
{
const C = window.KN, LIST = '/lists/' + encodeURIComponent(C.logList || 'App Access Log'), IDLE = 120000, TICK = 5000, SAVE = 60000;
const b64 = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); };
let call, S, key, wrap, iid, dirty = false, busy = false, seen = Date.now(), at = 0;
const device = () => {
  const u = navigator.userAgent, os = /Windows/.test(u) ? 'Windows' : /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iPhone / iPad' : /Mac OS/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'Other';
  return os + ', ' + (/Edg/.test(u) ? 'Edge' : /OPR/.test(u) ? 'Opera' : /SamsungBrowser/.test(u) ? 'Samsung Internet' : /Firefox/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'Browser') + ', ' + screen.width + 'x' + screen.height;
};
const page = () => { const e = document.querySelector('#nav .on') || document.querySelector('#nav .gon'); return e ? [...e.childNodes].filter(n => n.nodeType === 3 || !/^(EM|SVG)$/i.test(n.nodeName)).map(n => n.textContent).join('').trim().slice(0, 60) : '-'; };
async function lock(o) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(o)));
  return JSON.stringify({ v: 1, k: wrap, i: b64(iv), d: b64(d) });
}
async function save() {
  if (!dirty || busy || !S) return; busy = true; dirty = false;
  try {
    const body = await lock(S), o = m => ({ method: m, headers: { 'Content-Type': 'application/json' }, keepalive: body.length < 50000 });
    if (iid) await call(LIST + '/items/' + iid + '/fields', { ...o('PATCH'), body: JSON.stringify({ DataJson: body }) });
    else iid = (await (await call(LIST + '/items', { ...o('POST'), body: JSON.stringify({ fields: { Title: S.id, DataJson: body } }) })).json()).id;
  } catch (e) { dirty = true; console.warn('Access record not saved: ' + e.message); }
  busy = false;
}
function tick() {
  const n = Date.now(), d = Math.min(n - at, TICK * 2); at = n; if (document.visibilityState !== 'visible' || n - seen > IDLE) return;
  const p = page(); S.a += d / 1000; S.p[p] = (S.p[p] || 0) + d / 1000; S.l = new Date(n).toISOString(); dirty = true;
}
window.KNlog = {
  async start(caller, who, app, ver) {
    window.PB?.go(caller, who);
    if (S || !C.logKey) return;
    try {
      call = caller; key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
      const pub = await crypto.subtle.importKey('jwk', C.logKey, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']); wrap = b64(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, await crypto.subtle.exportKey('raw', key)));
      const t = new Date().toISOString(), ip = await fetch('https://api64.ipify.org?format=json', { signal: AbortSignal.timeout(4000) }).then(r => r.json()).then(r => r.ip).catch(() => '');
      S = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), n: who.name, u: who.id, app, v: ver, ip, b: device(), s: t, l: t, a: 0, p: {}, e: [] }; dirty = true; at = Date.now(); save();
      for (const k of ['pointerdown', 'keydown', 'wheel', 'touchmove', 'pointermove']) addEventListener(k, () => seen = Date.now(), { passive: true, capture: true });
      setInterval(tick, TICK); setInterval(save, SAVE); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(); else at = Date.now(); });
    } catch (e) { console.warn('Access record not started: ' + e.message); }
  },
  // kind: save, file, open, download; text: what it was about
  did(kind, text) { if (!S) return; const q = S.e.at(-1); if (q && q[1] === kind && q[2] === text && Date.now() - Date.parse(q[0]) < 60000) return; if (S.e.length < 400) S.e.push([new Date().toISOString(), kind, String(text || '').slice(0, 140)]); dirty = true; }
};
}
