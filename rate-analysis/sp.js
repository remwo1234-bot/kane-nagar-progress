// Reads and saves the rate analysis files in SharePoint through Microsoft Graph, as the signed-in person.
{
const C = window.KN, SITE = `https://graph.microsoft.com/v1.0/sites/${C.siteId}`, RW = ['Sites.ReadWrite.All'], ROOT = '15 Site Execution - Kane Nagar Pump/11 Rate Analysis - DSR DAR';
let app, acc; const enc = s => s.split('/').map(encodeURIComponent).join('/');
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
// a path that starts with ../ is a neighbour of the rate analysis folder
const at = p => `/drive/root:/${enc(p.startsWith('../') ? ROOT.replace(/\/[^/]*$/, '/') + p.slice(3) : ROOT + '/' + p)}`;
window.SP = {
  raw: (u, o) => call(u, o), at,
  // the administrator's own OneDrive: the key and the sign-in records stay there
  mine: (p, o, q = '') => call('https://graph.microsoft.com/v1.0/me/drive/root:/' + enc(p) + ':/content' + q, o),
  async start() {
    app = new msal.PublicClientApplication({ auth: { clientId: C.clientId, authority: 'https://login.microsoftonline.com/' + C.tenant, redirectUri: location.origin + location.pathname.replace(/rate-analysis\/.*$/, '') }, cache: { cacheLocation: 'localStorage' } });
    await app.initialize(); const r = await app.handleRedirectPromise(); acc = r?.account || app.getAllAccounts()[0]; return acc && { name: acc.name, id: acc.username };
  },
  signIn: () => app.loginRedirect({ scopes: RW }),
  json: async p => JSON.parse((await (await call(at(p) + ':/content')).text()).replace(/^\ufeff/, '')),
  blob: async p => (await call(at(p) + ':/content')).blob(),
  link: async p => (await (await call(at(p) + '?$select=webUrl')).json()).webUrl,
  list: async p => { try { return (await (await call(at(p) + ':/children?$select=name,webUrl,lastModifiedDateTime&$top=200')).json()).value; } catch (e) { if (e.status === 404) return []; throw e; } },
  // a shared record: read with its tag, change it, and save only if nobody else saved meanwhile
  async shared(p, make, change) {
    for (let n = 0; ; n++) {
      let d, tag; try { tag = (await (await call(at(p) + '?$select=id,eTag')).json()).eTag; d = await this.json(p); } catch (e) { if (e.status !== 404) throw e; d = make(); }
      if (!change) return d; const r = change(d); if (r === false) return d;
      try { await call(at(p) + ':/content' + (tag ? '' : '?@microsoft.graph.conflictBehavior=fail'), { method: 'PUT', headers: { 'Content-Type': 'application/json', ...(tag ? { 'If-Match': tag } : {}) }, body: JSON.stringify(d) }); window.KNlog?.did('save', p.split('/').pop()); return d; }
      catch (e) { if ((e.status !== 412 && e.status !== 409) || n > 4) throw e; await new Promise(q => setTimeout(q, 400 * (n + 1))); }
    }
  },
  pdf: async p => (await call(at(p) + ':/content?format=pdf')).blob(),
  put: async (p, b, type) => { const r = await (await call(at(p) + ':/content', { method: 'PUT', headers: { 'Content-Type': type }, body: b })).json(); if (!p.includes('/Convert/')) window.KNlog?.did('file', p.split('/').pop()); return r; },
  note: async (name, text) => (await call(`/drive/root:/${enc(C.noteFolder + '/' + name)}:/content`, { method: 'PUT', headers: { 'Content-Type': 'text/plain; charset=utf-8' }, body: '\ufeff' + text })).json()
};
}
