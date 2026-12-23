// Charts, and Word / PDF files made from one list of blocks: h, p, kpi, table, svg, mm (Mermaid), break, sign, photo
const FT = 'Nirmala UI, Mukta, Noto Sans Devanagari, sans-serif', SER = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17'], xe = esc;
const inLang = (l, f) => { const o = en; en = l; try { return f(); } finally { en = o; } };
// parts: [name, value, colour, link]
function donut(P, mid, money = true) {
  P = P.filter(p => p[1] > 0); const S = P.reduce((a, p) => a + p[1], 0) || 1, r = 74, c = 2 * Math.PI * r; let at = 0; const h = Math.max(200, P.length * 40 + 24);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 ${h}" width="560" height="${h}" font-family="${FT}" role="img"><g transform="translate(110 ${h / 2}) rotate(-90)">${P.map(p => { const f = p[1] / S, d = Math.max(.5, f * c - 2.5), o = `<circle r="${r}" fill="none" stroke="${p[2]}" stroke-width="36" stroke-dasharray="${d} ${c - d}" stroke-dashoffset="${-at * c}" data-tip="${xe(p[0])}: ${money ? '₹' : ''}${R(p[1], 0)} (${(f * 100).toFixed(1)}%)"/>`; at += f; return o; }).join('')}</g><text x="110" y="${h / 2 - 3}" text-anchor="middle" font-size="20" font-weight="800" fill="#16202b">${mid[0]}</text><text x="110" y="${h / 2 + 17}" text-anchor="middle" font-size="13" fill="#536273">${xe(mid[1])}</text>${P.map((p, k) => { const y = h / 2 - P.length * 20 + k * 40 + 12; return `<rect x="232" y="${y}" width="14" height="14" rx="4" fill="${p[2]}"/><text x="255" y="${y + 9}" font-size="14.5" font-weight="600" fill="#16202b">${xe(p[0])}</text><text x="255" y="${y + 26}" font-size="13" fill="#536273">${money ? '₹' : ''}${R(p[1], 0)} · ${(p[1] / S * 100).toFixed(1)}%</text>`; }).join('')}</svg>`;
}
function hbars(L, unit = '%') { // [name, value]
  const m = Math.max(1, ...L.map(l => Math.abs(l[1]))), n = Math.max(0, ...L.map(l => -l[1])), w = 250 / (m + n) , z = 270 + n * w, h = L.length * 28 + 8;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 ${h}" width="640" height="${h}" font-family="${FT}" role="img">${L.map((l, k) => { const y = 4 + k * 28, b = Math.abs(l[1]) * w; return `<text x="0" y="${y + 16}" font-size="13.5" fill="#16202b">${xe(l[0].length > 34 ? l[0].slice(0, 33) + '…' : l[0])}</text><rect x="${l[1] < 0 ? z - b : z}" y="${y + 3}" width="${Math.max(1, b)}" height="17" rx="3" fill="${l[1] < 0 ? SER[1] : SER[0]}"/><text x="${z + (l[1] < 0 ? 0 : b) + 7}" y="${y + 16}" font-size="13" font-weight="700" fill="#16202b">${l[1] > 0 && unit === '%' && n ? '+' : ''}${(unit !== '%' && Number.isInteger(+l[1]) ? String(+l[1]) : (+l[1]).toFixed(1)).replace('-', '−')}${unit}</text>`; }).join('')}<line x1="${z}" x2="${z}" y1="0" y2="${h}" stroke="#8fa0b3"/></svg>`;
}
function mixBars(L) { // [name, calc]
  const h = L.length * 28 + 34; let lx = 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 ${h}" width="720" height="${h}" font-family="${FT}" role="img">${HEAD.map((q, k) => { const t = X(q[2]), x = lx; lx += 30 + [...t].length * 6.6; return `<rect x="${x}" y="3" width="12" height="12" rx="3" fill="${SER[k]}"/><text x="${x + 17}" y="14" font-size="12" fill="#16202b">${xe(t)}</text>`; }).join('')}${L.map((l, i) => { let x = 270; const y = 30 + i * 28; return `<text x="0" y="${y + 14}" font-size="13.5" fill="#16202b">${xe(l[0].length > 34 ? l[0].slice(0, 33) + '…' : l[0])}</text>` + HEAD.map((q, k) => { const w = l[1][q[0]] / l[1].tot * 440, o = w > .4 ? `<rect x="${x}" y="${y}" width="${Math.max(1, w - 2)}" height="18" rx="2" fill="${SER[k]}" data-tip="${xe(X(q[2]))}: ${(w / 4.4).toFixed(1)}%"/>` : ''; x += w; return o; }).join(''); }).join('')}</svg>`;
}
// ---------- blocks on the screen ----------
function blockHtml(b) {
  if (b.t === 'h') return `<h3>${esc(b.x)}</h3>`; if (b.t === 'p') return `<p${b.b ? ' style="font-weight:800"' : ''}>${esc(b.x)}</p>`; if (b.t === 'svg') return `<div>${b.x}</div>`; if (b.t === 'mm') return `<div class="mm" data-mm="${esc(b.x)}">…</div>`;
  if (b.t === 'kpi') return `<div class="kk">${b.x.map(k => `<div><small>${esc(k[0])}</small><b class="num">${esc(k[1])}</b></div>`).join('')}</div>`;
  if (b.t === 'table') return `<div class="tw"><table>${b.head ? `<thead><tr>${b.head.map((c, k) => `<th class="${b.n?.includes(k) ? 'n' : ''}">${esc(c)}</th>`).join('')}</tr></thead>` : ''}<tbody>${b.rows.map(r => `<tr class="${r.k || ''}">${(r.c || r).map((c, k) => `<td class="${b.n?.includes(k) ? 'n' : ''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  if (b.t === 'sign') return `<div class="sg">${b.x.map(s => `<span>${esc(s)}</span>`).join('')}</div>`; return '';
}
const mmFill = () => document.querySelectorAll('[data-mm]').forEach(e => { const s = e.dataset.mm; e.removeAttribute('data-mm'); flow(s, e); });
// ---------- pictures for Word ----------
const imgOf = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture')); i.src = u; });
async function png(svg, z = 2) {
  const m = /viewBox="([\d.\- ]+)"/.exec(svg), [, , w, h] = m[1].split(' ').map(Number), s = svg.replace(/<svg([^>]*?)>/, (a, q) => `<svg${q.replace(/\s(width|height|style)="[^"]*"/g, '')} width="${w}" height="${h}">`);
  const i = await imgOf('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s)), c = document.createElement('canvas'), k = Math.min(z, 6000 / w); c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
  return { data: new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer()), w, h };
}
let mx = 0;
async function mmSvg(src) {
  if (!window.mermaid) await lib('https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js');
  mermaid.initialize({ startOnLoad: false, securityLevel: 'loose', theme: 'base', themeVariables: { fontFamily: FT, fontSize: '15px', lineColor: '#536273' }, flowchart: { htmlLabels: false, useMaxWidth: false, nodeSpacing: 24, rankSpacing: 30 } });
  const { svg } = await mermaid.render('x' + ++mx, src.split('\n').filter(l => !l.startsWith('click ')).join('\n')); return svg;
}
let LHD; const lhead = () => LHD ??= Promise.all(['letterhead_header.png', 'letterhead_footer.png'].map(f => SP.blob('App Data/' + f))).then(async b => ({ u: b.map(x => URL.createObjectURL(x)), d: await Promise.all(b.map(async x => new Uint8Array(await x.arrayBuffer()))) })).catch(e => { LHD = null; throw e; });
async function mkDocx(B, o) {
  await lib('https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js'); const d = docx, l = o.lh ? await lhead() : null, TW = l ? 9639 : 10000, fo = o.lang ? 'Calibri' : 'Nirmala UI', F = { ascii: fo, hAnsi: fo, cs: 'Nirmala UI', eastAsia: fo }, Z = 19;
  const run = (t, p = {}) => new d.TextRun({ text: String(t ?? ''), font: F, size: Z, sizeComplexScript: p.size || Z, ...p, boldComplexScript: p.bold }), par = (t, p = {}, q = {}) => new d.Paragraph({ children: [run(t, p)], spacing: { after: 50 }, ...q }), RT = d.AlignmentType.RIGHT, CT = d.AlignmentType.CENTER;
  const table = b => {
    const n = (b.head || b.rows[0].c || b.rows[0]).length, w = b.w || Array(n).fill(1), s = w.reduce((a, x) => a + x, 0), cw = w.map(x => Math.round(x / s * TW)), sz = b.s || 18;
    const mk = (r, H) => { const k = r.k || '', dark = H || k === 'tot'; return new d.TableRow({ tableHeader: H, cantSplit: true, children: (r.c || r).map((c, i) => new d.TableCell({ width: { size: cw[i], type: d.WidthType.DXA }, verticalAlign: d.VerticalAlign.CENTER, margins: { top: 30, bottom: 30, left: 70, right: 70 }, shading: dark ? { fill: '1757AC', type: d.ShadingType.CLEAR } : k === 'sum' ? { fill: 'E8F0FB', type: d.ShadingType.CLEAR } : undefined, children: [new d.Paragraph({ alignment: b.n?.includes(i) ? RT : undefined, children: [run(c, { size: sz, bold: !!(dark || k), color: dark ? 'FFFFFF' : '16202B' })] })] })) }); };
    return new d.Table({ width: { size: TW, type: d.WidthType.DXA }, columnWidths: cw, layout: d.TableLayoutType.FIXED, rows: [...(b.head ? [mk(b.head, true)] : []), ...b.rows.map(r => mk(r, false))] });
  };
  const pict = (p, mw = 640, mh = 780) => { const k = Math.min(1, mw / p.w, mh / p.h); return new d.Paragraph({ alignment: CT, spacing: { before: 60, after: 80 }, children: [new d.ImageRun({ data: p.data, transformation: { width: Math.round(p.w * k), height: Math.round(p.h * k) } })] }); };
  const ch = []; let brk = false;
  for (const b of B) {
    const q = brk ? { pageBreakBefore: true } : {}, was = brk; brk = false;
    if (b.t === 'break') brk = true;
    else if (b.t === 'title') ch.push(par(b.x, { bold: true, size: 24, color: '0F4A96' }, { heading: d.HeadingLevel.HEADING_1, alignment: b.c ? CT : undefined, spacing: { after: 80 }, ...q }));
    else if (b.t === 'h') ch.push(par(b.x, { bold: true, size: 22, color: '0F4A96' }, { heading: d.HeadingLevel.HEADING_2, keepNext: true, spacing: { before: 160, after: 70 }, ...q }));
    else if (b.t === 'p') ch.push(par(b.x, { bold: !!b.b, size: b.s || Z }, { alignment: b.r ? RT : undefined, ...q }));
    else { if (was) ch.push(par('', { size: 4 }, { ...q, spacing: { after: 0 } }));
      if (b.t === 'kpi') ch.push(table({ head: b.x.map(k => k[0]), rows: [{ c: b.x.map(k => k[1]), k: 'sum' }] }), par('', { size: 8 }));
      else if (b.t === 'table') ch.push(table(b), par('', { size: 8 }, { spacing: { after: 0 } }));
      else if (b.t === 'svg') ch.push(pict(await png(b.x), 560)); else if (b.t === 'mm') ch.push(pict(await png(await mmSvg(b.x)), 640, 700));
      else if (b.t === 'photo') { const u = URL.createObjectURL(b.x), i = await imgOf(u); ch.push(pict({ data: new Uint8Array(await b.x.arrayBuffer()), w: i.width, h: i.height }, 460, 330), par(b.cap, { size: 18 }, { alignment: CT })); URL.revokeObjectURL(u); }
      else if (b.t === 'sign') ch.push(par('', { size: 40 }), par('', { size: 40 }), new d.Table({ width: { size: TW, type: d.WidthType.DXA }, columnWidths: b.x.map(() => Math.round(TW / b.x.length)), rows: [new d.TableRow({ children: b.x.map(s => new d.TableCell({ width: { size: Math.round(TW / b.x.length), type: d.WidthType.DXA }, borders: Object.fromEntries(['top', 'bottom', 'left', 'right'].map(k => [k, { style: d.BorderStyle.NONE, size: 0, color: 'FFFFFF' }])), children: [new d.Paragraph({ alignment: CT, children: [run(s, { size: 18, bold: true })] })] })) })] })); }
  }
  const pg = new d.Paragraph({ alignment: RT, spacing: { after: 20 }, children: [new d.TextRun({ font: F, size: 16, children: [o.lang ? 'Page ' : 'पान ', d.PageNumber.CURRENT, ' / ', d.PageNumber.TOTAL_PAGES] })] }), fl = (x, y) => ({ horizontalPosition: { relative: d.HorizontalPositionRelativeFrom.COLUMN, offset: x }, verticalPosition: { relative: d.VerticalPositionRelativeFrom.PARAGRAPH, offset: y } });
  const doc = new d.Document({ creator: 'REMWO', title: o.name, sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: l ? { top: 1843, right: 991, bottom: 1985, left: 1276, header: 708, footer: 66 } : { top: 900, bottom: 900, left: 953, right: 953 } } }, headers: l ? { default: new d.Header({ children: [new d.Paragraph({ children: [new d.ImageRun({ data: l.d[0], transformation: { width: 777, height: 112 }, floating: fl(-428625, -408305) })] })] }) } : undefined, footers: { default: new d.Footer({ children: l ? [pg, new d.Paragraph({ indent: { left: -420 }, children: [new d.ImageRun({ data: l.d[1], transformation: { width: 698, height: 108 } })] })] : [pg] }) }, children: ch }] });
  return d.Packer.toBlob(doc);
}
const DT = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
// Word or PDF to this device; with a folder, both files are kept in SharePoint as well
async function give(kind, B, o) {
  toast(T('फाइल तयार होत आहे…', 'Preparing the file…')); const w = await mkDocx(B, o); if (kind === 'docx') return down(w, o.name + '.docx');
  const p = kind === 'save' ? `${o.dir}/${o.name}.docx` : `App Data/Convert/${me.id.split('@')[0]}.docx`; await SP.put(p, w, DT); const f = await SP.pdf(p);
  if (kind === 'pdf') return down(f, o.name + '.pdf'); await SP.put(`${o.dir}/${o.name}.pdf`, f, 'application/pdf'); toast(T('SharePoint वर जतन झाले', 'Saved in SharePoint') + ': ' + o.dir.replace('../', '')); return true;
}
async function savedList(el, dir) { try { const L = (await SP.list(dir)).filter(f => /\.(pdf|docx|xlsx)$/.test(f.name)).sort((a, b) => b.lastModifiedDateTime < a.lastModifiedDateTime ? -1 : 1); if (el?.isConnected) el.innerHTML = L.length ? L.slice(0, 30).map(f => `<a class="dc" style="margin-bottom:7px;text-decoration:none;color:inherit" target="_blank" rel="noopener" href="${esc(f.webUrl)}"><span style="${f.name.endsWith('pdf') ? '' : 'background:linear-gradient(#3b82d6,#1757ac)'}">${f.name.split('.').pop().toUpperCase().slice(0, 4)}</span><b>${esc(f.name.replace(/\.\w+$/, ''))}</b></a>`).join('') : `<p class="mut" style="margin:0">${T('अजून काही जतन केलेले नाही.', 'Nothing saved yet.')}</p>`; } catch (e) { if (el?.isConnected) el.textContent = e.message; } }
