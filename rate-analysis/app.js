// Rate analysis page: BOQ items against DSR / DAR and specifications. All rates come from SharePoint; none are kept in this file.
const VER = 'v1.0', $ = (s, r = document) => r.querySelector(s), main = $('#main');
let D, me, en = 0, F = { q: '', src: 'all', merge: false }, W = null, saved = null;
try { en = +localStorage.raLang || 0; } catch (e) {}
const T = (m, e) => en ? e : m, X = a => Array.isArray(a) ? a[en] : a ?? '';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), H = a => esc(X(a));
const R = (n, d = 2) => n == null || isNaN(n) ? '–' : (+n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d }), r0 = n => '₹' + R(n, 0), Q = n => +(+n).toFixed(3) + '';
const pic = (k, s = '') => `<span class="pic ${s}"><svg viewBox="0 0 64 64" aria-hidden="true">${PIC[k] || PIC.box}</svg></span>`;
const MT = { exact: ['DSR शी जुळतो', 'Matches DSR'], near: ['जवळचा DSR आयटम', 'Near DSR item'], parts: ['फक्त भागांचे दर', 'Rates for parts only'], none: ['DSR मध्ये नाही', 'Not in DSR'] };
const HEAD = [['mat', '--s1', ['साहित्य', 'Material']], ['cart', '--s2', ['वाहतूक 1%', 'Cartage 1%']], ['lab', '--s3', ['मजुरी', 'Labour']], ['ohp', '--s4', ['Overhead व नफा 15%', 'Overhead and profit 15%']], ['cess', '--s5', ['कामगार सेस 1%', 'Labour cess 1%']], ['gst', '--s6', ['GST 18%', 'GST 18%']]];
const KD = { doc: ['📄', '#1757ac'], chk: ['🔍', '#6a4ce2'], buy: ['🛒', '#0b7285'], off: ['⛔', '#c62f2f'], work: ['🔧', '#b25f00'], test: ['✅', '#1c8a4c'], bill: ['🧾', '#536273'] };
// one method for every analysis: material, cartage, labour, overhead and profit, cess, GST
function calc(d) {
  const base = d.M.reduce((a, m) => a + m.q * m.r, 0), ex = []; let mat = base;
  for (const [n, p] of d.pct || []) { const v = mat * p / 100; ex.push([n, v]); mat += v; }
  const cart = mat * .01, lab = d.L.reduce((a, m) => a + m.q * m.r, 0), itc = (mat + cart) * (d.itc || 0) / 100, a = mat + cart + lab + itc, ohp = a * .15, cess = (a + ohp) * .01, gst = (a + ohp + cess) * .18, tot = a + ohp + cess + gst;
  return { base, ex, mat, cart, lab: lab + itc, itc, a, ohp, cess, gst, tot, rate: tot / d.per };
}
const it = c => D.items.find(i => i.c === c), one = i => ['exact', 'near'].includes(i.m) && i.c !== '1', dif = i => (i.est / i.dsr[0].rate - 1) * 100;
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 4500); };
const lib = u => lib[u] ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { delete lib[u]; no(new Error(T('इंटरनेट तपासा', 'Check the internet connection'))); }; document.head.append(s); });
const doc = (p, h) => `<button class="dc" data-doc="${esc(p)}"><span>PDF</span><b>${h || esc(p.split('/').pop().replace(/\.pdf$/, ''))}</b></button>`;
const TABS = [['home', '🏠', ['डॅशबोर्ड', 'Dashboard']], ['items', '📋', ['BOQ आयटम', 'BOQ items']], ['bom', '📦', ['साहित्य व मजुरी', 'Materials and labour']], ['seq', '🔀', ['कामाचा क्रम', 'Work sequence']], ['calc', '🧮', ['दर तयार करा', 'Make a rate']], ['rules', '⚖️', ['नियम व मुदती', 'Rules and time limits']], ['docs', '📚', ['कागदपत्रे', 'Documents']]];

// ---------- charts ----------
function chDiff() {
  const L = D.items.filter(one), mx = Math.max(...L.map(dif)), k = 60 / mx; // 25% of the width is zero
  return `<div class="card"><h2>${T('BOQ दर DSR पेक्षा किती जास्त / कमी', 'BOQ rate above or below the DSR rate')}</h2>${L.map(i => { const v = dif(i), w = Math.abs(v) * k; return `<div class="dv"><a href="#/item/${i.c}" style="color:inherit">${i.c} ${H(i.n)}</a><div class="ax" tabindex="0" data-tip="${esc(`BOQ ${r0(i.est)} · DSR ${r0(i.dsr[0].rate)}`)}"><u class="${v < 0 ? 'neg' : ''}" style="${v < 0 ? `right:75%` : 'left:25%'};width:${w}%"></u><em style="${v < 0 ? 'left:25%' : `left:${25 + w}%`}">${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}%</em></div></div>`; }).join('')}<p class="mut" style="margin:8px 0 0">${T('DSR दर दिल्लीचे आहेत; BOQ दर बाजारभावावर आहेत (Schedule F). केबल (4.1) चा DSR आयटम जवळचा आहे, तोच नाही.', 'DSR rates are for Delhi; BOQ rates are market rates (Schedule F). For the cable (4.1) the DSR item is near, not the same.')}</p></div>`;
}
const legend = () => `<div class="lg">${HEAD.map(h => `<span style="--c:var(${h[1]})">${H(h[2])}</span>`).join('')}</div>`;
const stack = c => `<div class="sk">${HEAD.map(h => { const p = c[h[0]] / c.tot * 100; return p > .05 ? `<u tabindex="0" style="width:${p}%;background:var(${h[1]})" data-tip="${esc(X(h[2]))}: ${p.toFixed(1)}%"></u>` : ''; }).join('')}</div>`;
const chMix = () => `<div class="card"><h2>${T('DSR दरात कशाचा किती वाटा', 'What makes up the DSR rate')}</h2>${legend()}${D.items.filter(one).map(i => `<div class="dv"><a href="#/item/${i.c}" style="color:inherit">${i.c} ${H(i.n)}</a>${stack(calc(i.dsr[0]))}</div>`).join('')}</div>`;
function water(d) {
  const c = calc(d); let at = 0; const p = d.per;
  return HEAD.filter(h => c[h[0]] > 0).map(h => { const v = c[h[0]] / p, s = at; at += v; const x = h[0] === 'lab' && c.itc && !d.L.length ? ['ITC 4% (मजुरी वेगळी नाही)', 'ITC 4% (no separate labour)'] : h[2]; return `<div class="wf"><span>${H(x)}</span><div class="tr" tabindex="0" data-tip="${esc(X(x))}: ₹${R(v)} (${(v / c.rate * 100).toFixed(1)}%)"><u style="left:${s / c.rate * 100}%;width:${v / c.rate * 100}%;background:var(${h[1]})"></u></div><span class="num">₹${R(v)}</span></div>`; }).join('') + `<div class="wf" style="font-weight:800"><span>${T('एकूण दर', 'Total rate')}</span><div class="tr"><u style="left:0;width:100%;background:var(--deep)"></u></div><span class="num">₹${R(c.rate)}</span></div>`;
}
// ---------- mermaid ----------
let mn = 0;
async function flow(src, el) {
  try {
    if (!window.mermaid) { await lib('https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js'); }
    mermaid.initialize({ startOnLoad: false, securityLevel: 'loose', theme: 'base', themeVariables: { fontFamily: 'Mukta, Nirmala UI, sans-serif', fontSize: '15px', lineColor: '#536273' }, flowchart: { curve: 'basis', useMaxWidth: true, nodeSpacing: 28, rankSpacing: 38 } });
    await document.fonts.load('600 15px Mukta', 'अA').catch(() => {}); const { svg } = await mermaid.render('m' + ++mn, src); if (el.isConnected) el.innerHTML = svg;
  } catch (e) { if (el.isConnected) el.innerHTML = `<p class="mut">${T('आकृती उघडली नाही', 'The diagram did not open')}: ${esc(e.message)}</p>`; }
}
const CL = 'classDef a fill:#dbe9fb,stroke:#1757ac,color:#16202b\nclassDef b fill:#fde9dc,stroke:#d9580f,color:#16202b\nclassDef c fill:#d8f5ee,stroke:#008f73,color:#16202b\nclassDef d fill:#fff1c9,stroke:#c98a00,color:#16202b\nclassDef e fill:#fbe3ee,stroke:#c94f82,color:#16202b\nclassDef f fill:#dcf1df,stroke:#008a17,color:#16202b\nclassDef t fill:#0f4a96,stroke:#0f4a96,color:#fff\nclassDef g fill:#eef1f5,stroke:#7a8a9c,color:#16202b\nclassDef r fill:#fbdede,stroke:#c62f2f,color:#16202b';
const ml = s => X(s).replace(/["()#;]/g, ' ');
function rateFlow(d) {
  const c = calc(d), p = d.per, v = x => '₹' + R(x / p);
  return `flowchart LR\n${CL}\nM["📦 ${T('साहित्य', 'Material')}<br/>${v(c.mat)}"]:::a-->C["🚚 ${T('वाहतूक 1%', 'Cartage 1%')}<br/>${v(c.cart)}"]:::b-->A["➕ ${T('एकूण', 'Sum')}<br/>${v(c.a)}"]:::g\nL["👷 ${d.L.length ? T('मजुरी', 'Labour') : 'ITC 4%'}<br/>${v(c.lab)}"]:::c-->A\nA-->O["🏢 ${T('Overhead व नफा 15%', 'Overhead, profit 15%')}<br/>${v(c.ohp)}"]:::d-->S["🦺 ${T('सेस 1%', 'Cess 1%')}<br/>${v(c.cess)}"]:::e-->G["🏛 GST 18%<br/>${v(c.gst)}"]:::f-->Z["💰 ${T('दर', 'Rate')}<br/>₹${R(c.rate)}"]:::t`;
}
function workFlow() {
  const n = c => `${c} ${ml(it(c).n)}`;
  return `flowchart TB\n${CL}\nA["📄 ${T('make व TDS ची मंजुरी', 'Approval of makes and TDS')}"]:::a-->B["📏 ${T('साईटवर नेमके प्रमाण मोजणे', 'Measure exact quantity at site')}"]:::a-->C["🛒 ${T('खरेदी, बिले व चाचणी प्रमाणपत्रे', 'Purchase, bills and test certificates')}"]:::a-->D["🔁 ${T('standby पंप / पॅनेलची व्यवस्था', 'Arrange standby pump / panel')}"]:::r
D-->E
subgraph P["💧 ${T('पंप व पाईपलाईन', 'Pump and pipeline')}"]
E["⛔ ${T('पाणी बंद; जुना पंप काढणे', 'Water shutdown; remove old pump')}"]:::r-->I51["🔧 ${n('5.1')}"]:::b-->I52["🔧 ${n('5.2')}"]:::b-->I61["🔧 ${n('6.1')}"]:::b-->I71["🔧 ${n('7.1')}"]:::b-->I41["🔌 ${n('4.1')}"]:::b-->I1["💧 ${n('1')}"]:::b
end
subgraph W["🏭 ${T('वर्कशॉप', 'Workshop')}"]
I1-->|"${T('नवीन पंप चालू झाल्यावर', 'after the new pump runs')}"|I31["🌀 ${n('3.1')}"]:::d
I21["🌀 ${n('2.1')}"]:::d
end
D-->I21
subgraph L["⚡ ${T('विद्युत काम', 'Electrical work')}"]
K["🧱 ${T('पिलर फाउंडेशन', 'Pillar foundation')}"]:::c-->I8["🗄 ${n('8')}"]:::c-->I91["💡 ${n('9.1')}"]:::c
I101["⏲ ${n('10.1')}"]:::c-->I11["📟 ${n('11')}"]:::c-->I12["🔴 ${n('12')}"]:::c
end
D-->K
D-->I101
I1-->T1["✅ ${T('चाचणी: प्रवाह, हेड, करंट, गळती, अर्थ', 'Tests: discharge, head, current, leaks, earth')}"]:::f
I31-->T1
I21-->T1
I91-->T1
I12-->T1
T1-->Y["📐 ${T('मोजमाप व फोटो', 'Measurement and photos')}"]:::g-->Z["🧾 ${T('बिल', 'Bill')}"]:::t
${D.items.map(i => `click I${i.c.replace('.', '')} href "#/item/${i.c}"`).join('\n')}`;
}
// ---------- pages ----------
const card = i => `<a class="card ic2" href="#/item/${i.c}">${pic(i.ic)}<div><div class="row"><span class="cd">${i.c}</span><span class="mut">${Q(i.q)} ${H(i.u)}</span></div><h3 style="margin:5px 0 2px">${H(i.n)}</h3><div class="num">BOQ ${r0(i.est)}${one(i) ? ` · DSR ${r0(i.dsr[0].rate)}` : ''}</div><div class="tg"><span class="tag ${i.m}">${H(MT[i.m])}</span></div></div></a>`;
const V = {
  home() {
    const n = m => D.items.filter(i => i.m === m).length, k = (ic, v, t, c = '') => `<div class="card ${c}"><span class="ic">${ic}</span><strong class="num">${v}</strong><span class="mut">${t}</span></div>`;
    return `<div class="kp">${k('💰', r0(D.ecpt), T('अंदाजित रक्कम (ECPT)', 'Estimated cost (ECPT)'), 'hero')}${k('📋', D.items.length, T('BOQ आयटम', 'BOQ items'))}${k('✅', n('exact'), T('DSR शी जुळतात', 'match the DSR'))}${k('🔎', n('near') + n('parts'), T('जवळचे / भागांचे दर', 'near or part rates'))}${k('🧮', n('none'), T('बाजारभाव विश्लेषण लागेल', 'need market analysis'))}</div>
<div class="card warn"><b>${T('लक्षात ठेवा', 'Note')}:</b> ${T('या निविदेत Schedule F नुसार "Market Rates" आहेत. DSR/DAR विश्लेषण हे तुलना व समज यासाठी आहे, BOQ दराचा आधार म्हणून नाही.', 'Schedule F of this tender says "Market Rates". The DSR/DAR analysis is for comparison and understanding, not the basis of the BOQ rates.')}</div>
<div class="g2">${chDiff()}${chMix()}</div><h2 style="margin:4px 0 0">${T('BOQ आयटम', 'BOQ items')}</h2><div class="g3">${D.items.map(card).join('')}</div>`;
  },
  items() {
    return `<div class="card"><h2>${T('BOQ आणि DSR तुलना', 'BOQ and DSR compared')}</h2><div class="tw"><table><thead><tr><th>${T('आयटम', 'Item')}</th><th class="n">${T('प्रमाण', 'Qty')}</th><th class="n">${T('BOQ दर', 'BOQ rate')}</th><th class="n">${T('BOQ रक्कम', 'BOQ amount')}</th><th>DSR</th><th class="n">${T('DSR दर', 'DSR rate')}</th><th class="n">${T('फरक', 'Difference')}</th><th>${T('स्थिती', 'Status')}</th></tr></thead><tbody>${D.items.map(i => `<tr><td><span class="nm">${pic(i.ic, 's')}<a href="#/item/${i.c}"><b>${i.c}</b> ${H(i.n)}</a></span></td><td class="n">${Q(i.q)} ${H(i.u)}</td><td class="n">${R(i.est, 0)}</td><td class="n">${R(i.est * i.q, 0)}</td><td>${i.dsr.map(d => d.code).join(', ') || '–'}</td><td class="n">${one(i) ? R(i.dsr[0].rate, 0) : '–'}</td><td class="n">${one(i) ? (dif(i) > 0 ? '+' : '−') + Math.abs(dif(i)).toFixed(1) + '%' : '–'}</td><td><span class="tag ${i.m}">${H(MT[i.m])}</span></td></tr>`).join('')}<tr class="tot"><td colspan="3">${T('एकूण', 'Total')}</td><td class="n">${R(D.ecpt, 0)}</td><td colspan="4"></td></tr></tbody></table></div><p class="mut" style="margin:8px 0 0">${T('सर्व दर GST सह, रुपयांत.', 'All rates in rupees, including GST.')}</p></div><div class="g3">${D.items.map(card).join('')}</div>`;
  },
  item(c) {
    const i = it(c); if (!i) return V.items(); const k = D.items.indexOf(i), p = D.items[k - 1], n = D.items[k + 1];
    return `<div class="card"><div class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:14px">${pic(i.ic)}<div class="sp"><div class="row"><span class="cd">BOQ ${i.c}</span><span class="tag ${i.m}">${H(MT[i.m])}</span></div><h1 style="margin:6px 0 4px">${H(i.n)}</h1><div class="num"><b>${Q(i.q)} ${H(i.u)}</b> × ₹${R(i.est, 0)} = <b>₹${R(i.q * i.est, 0)}</b> <span class="mut">(${T('BOQ, GST सह', 'BOQ, incl. GST')})</span></div><div class="mut">Make: ${esc(i.makes)}</div></div></div><div class="row np" style="margin-top:12px">${p ? `<a class="btn" href="#/item/${p.c}">◀ ${p.c}</a>` : ''}${n ? `<a class="btn" href="#/item/${n.c}">${n.c} ▶</a>` : ''}<span class="sp"></span><button class="btn p" data-a="use" data-c="${i.c}">🧮 ${T('या आयटमवरून दर तयार करा', 'Make a rate from this item')}</button><button class="btn" data-a="xitem" data-c="${i.c}">⬇ Excel</button><button class="btn" data-a="print">🖨 ${T('छापा / PDF', 'Print / PDF')}</button></div></div>
<div class="g2"><div class="card"><h2>📜 ${T('BOQ मजकूर', 'BOQ description')}</h2><p style="margin:0" lang="en">${esc(i.boq)}</p></div><div class="card"><h2>⚖️ ${T('BOQ आणि DSR', 'BOQ and DSR')}</h2><p style="margin:0 0 8px">${H(i.why)}</p>${i.dsr.map(d => `<div class="row" style="padding:6px 0;border-top:1px solid var(--line)"><b>DSR ${d.code}</b><span class="sp" lang="en">${esc(d.t)}</span><b class="num">${r0(d.rate)} / ${H(d.u)}</b></div>`).join('')}${one(i) ? `<p style="margin:8px 0 0"><b>${T('फरक', 'Difference')}: ${dif(i) > 0 ? '+' : '−'}${Math.abs(dif(i)).toFixed(1)}%</b> (₹${R(i.est - i.dsr[0].rate, 0)} / ${H(i.u)})</p>` : ''}${i.dsr[0]?.slip ? `<p class="card warn" style="margin:10px 0 0;box-shadow:none">⚠ ${H(i.dsr[0].slip)}</p>` : ''}</div></div>
${i.dsr.map((d, x) => ana(i, d, x)).join('')}
<div class="card"><h2>📦 ${T('साहित्य यादी (Bill of Material)', 'Bill of material')} – ${Q(i.q)} ${H(i.u)}</h2>${bomTable(rowsOf(i), true)}<p class="mut" style="margin:8px 0 0">${srcNote()}</p></div>
<div class="g2"><div class="card"><h2>🔢 ${T('काम करण्याचा क्रम', 'Order of work')}</h2><ol class="st">${i.seq.map(s => `<li style="--c:${KD[s[0]][1]}"><span class="e">${KD[s[0]][0]}</span><div>${esc(s[1 + en])}<small>${s[3] ? T('आधार', 'Source') + ': ' + esc(s[3]) : T('साईटवरील चांगली पद्धत', 'Good site practice')}</small></div></li>`).join('')}</ol></div>
<div style="display:grid;gap:12px;align-content:start"><div class="card"><h2>📐 ${T('Specification नुसार तपासा', 'Check against the specification')}</h2><ul class="sl">${i.spec.map(s => `<li><span>☑️</span><div>${H(s[0])} ${s[2] ? `<button class="ref" data-doc="${esc(s[2])}">${esc(s[1])}</button>` : `<span class="ref">${esc(s[1])}</span>`}</div></li>`).join('')}</ul></div><div class="card np"><h2>📚 ${T('मूळ पाने', 'Source pages')}</h2><div style="display:grid;gap:8px">${i.docs.map(p => doc(p)).join('')}</div></div></div></div>`;
  },
  bom() {
    return `<div class="card"><div class="row np" style="margin-bottom:10px"><h2 style="margin:0">📦 ${T('सर्व साहित्य व मजुरी', 'All materials and labour')}</h2><span class="sp"></span>${[['all', ['सर्व', 'All']], ['mat', ['साहित्य', 'Material']], ['lab', ['मजुरी', 'Labour']], ['todo', ['प्रमाण ठरवायचे', 'Quantity to fix']]].map(f => `<button class="pill ${F.src === f[0] ? 'on' : ''}" data-a="fsrc" data-v="${f[0]}">${H(f[1])}</button>`).join('')}<button class="pill ${F.merge ? 'on' : ''}" data-a="merge">🔗 ${T('सारखे एकत्र', 'Combine same')}</button><button class="btn" data-a="xbom">⬇ Excel</button></div><input id="bq" class="np" type="search" aria-label="${T('शोधा', 'Search')}" placeholder="${T('साहित्य शोधा: फ्लँज, MCB, फिटर…', 'Search: flange, MCB, fitter…')}" value="${esc(F.q)}" style="margin-bottom:10px"><div id="bt"></div><p class="mut" style="margin:8px 0 0">${srcNote()}</p></div>`;
  },
  seq() {
    return `<div class="card"><h2>🔀 ${T('संपूर्ण कामाचा क्रम', 'Sequence of the whole work')}</h2><p class="mut" style="margin:0 0 8px">${T('आयटमवर दाबल्यास त्याचे पान उघडते. हा सुचवलेला क्रम आहे; साईटची स्थिती व Engineer-in-Charge च्या सूचनेनुसार बदलू शकतो.', 'Press an item to open its page. This is a suggested order; it can change with site conditions and the instructions of the Engineer-in-Charge.')}</p><div class="mm big" id="wf">…</div></div>
<div class="g3">${D.items.map(i => `<div class="card"><div class="row" style="margin-bottom:8px">${pic(i.ic, 's')}<a href="#/item/${i.c}"><b>${i.c}</b> ${H(i.n)}</a></div><div style="display:grid;gap:3px;font-size:14.5px">${i.seq.map((s, x) => `<div>${KD[s[0]][0]} ${x + 1}. ${esc(s[1 + en])}</div>`).join('')}</div></div>`).join('')}</div>`;
  },
  rules() {
    const x = D.contract * 1.5;
    return `<div class="card"><h2>⚖️ ${T('नियमांनुसार हक्क व मुदती', 'Rights and time limits under the rules')}</h2><p class="mut" style="margin:0">GCC 2023 Maintenance Works, Clause 12 (OM ${T('दिनांक', 'dated')} 18-12-2023)</p><div class="mm" id="rf">…</div></div><div class="g3">${D.rules.map(r => `<div class="card rl"><span class="e">${r.ic}</span><h3>${H(r.n)}</h3><strong>${H(r.lim)}</strong><button class="ref" style="justify-self:start" data-doc="${esc(r.doc)}">${esc(r.ref)}</button><p>${H(r.t)}</p></div>`).join('')}</div>
<div class="g2"><div class="card"><h2>⏱ ${T('Extra item मुदत मोजा', 'Work out the extra item dates')}</h2><label>${T('आदेश मिळाल्याची / काम उद्भवल्याची तारीख', 'Date of order or occurrence')}<input type="date" id="xd"></label><div id="xo" style="margin-top:10px"></div></div><div class="card"><h2>📅 ${T('मुदतवाढ मोजा', 'Work out the extension of time')}</h2><label>${T('जादा कामाची रक्कम (₹, GST सह)', 'Value of additional work (₹, incl. GST)')}<input type="number" id="ex" min="0" inputmode="decimal"></label><div id="eo" style="margin-top:10px"></div></div></div>
<div class="card"><h2>🧱 ${T('कराराची मर्यादा', 'Contract limit')}</h2><p style="margin:0" class="num">${T('करार रक्कम', 'Contract amount')} ₹${R(D.contract)} × 1.5 = <b>₹${R(x)}</b></p></div>`;
  },
  docs() {
    const g = { '01': ['DSR पाने', 'DSR pages'], '02': ['DAR पाने', 'DAR pages'], '03': ['Specifications व नियम', 'Specifications and rules'] };
    return Object.keys(g).map(k => `<div class="card"><h2>📚 ${H(g[k])}</h2><div class="g3" style="gap:8px">${D.docs.filter(d => d.startsWith(k)).map(d => doc(d)).join('')}</div></div>`).join('') + `<p class="mut" style="margin:0">${T('पाने SharePoint वरील "11 Rate Analysis - DSR DAR" फोल्डरमधून उघडतात. लागू ओळ पिवळ्या रंगात आहे.', 'Pages open from the SharePoint folder "11 Rate Analysis - DSR DAR". The line that applies is marked yellow.')}</p>`;
  },
  calc(id) { return calcPage(id); }
};
function ana(i, d, x) {
  const c = calc(d), p = d.per, tr = (a, b, q, r, v, k = '') => `<tr class="${k}"><td>${a}</td><td>${b}</td><td class="n">${q}</td><td class="n">${r}</td><td class="n">${R(v)}</td></tr>`;
  return `<details class="card" ${x && i.m !== 'parts' ? '' : x ? '' : 'open'}><summary style="cursor:pointer"><b style="font-size:18px">🧮 ${T('दर विश्लेषण', 'Rate analysis')} – DAR ${d.code}</b> <span class="mut">${T(p > 1 ? `${p} मीटरसाठी` : 'एका नगासाठी', p > 1 ? `for ${p} m` : 'for one')} · ${esc(en ? d.pdar.replace('भाग', 'Part').replace(/पान/g, 'page') : d.pdar)}${d.use ? ` · ${T('BOQ मध्ये', 'in BOQ')} ${d.use} ${T('नग', 'nos.')}` : ''}</span></summary><div class="mm" data-flow="${i.c}|${x}" style="margin:12px 0">…</div><div class="g2"><div><div class="tw"><table><thead><tr><th>${T('साहित्य / मजुरी', 'Material / labour')}</th><th>${T('कोड', 'Code')}</th><th class="n">${T('प्रमाण', 'Qty')}</th><th class="n">${T('दर', 'Rate')}</th><th class="n">${T('रक्कम ₹', 'Amount ₹')}</th></tr></thead><tbody>${d.M.map(m => tr(`<span class="nm">${pic(m.ic, 's')}${H(m.n)}</span>`, m.icd, Q(m.q) + ' ' + H(m.u), R(m.r), m.q * m.r)).join('')}${c.ex.map(e => tr(H(e[0]), '', '', '', e[1])).join('')}${tr(T('साहित्य एकूण', 'Material total'), '', '', '', c.mat, 'sum')}${tr(T('वाहतूक 1%', 'Cartage 1%'), '', '', '', c.cart)}${d.L.map(m => tr(`<span class="nm">${pic('man', 's')}${H(m.n)}</span>`, m.icd, Q(m.q) + ' ' + H(m.u), R(m.r), m.q * m.r)).join('')}${c.itc ? tr('ITC 4%', '', '', '', c.itc) : ''}${tr(T('एकूण', 'Total'), '', '', '', c.a, 'sum')}${tr(T('Overhead व नफा 15%', 'Overhead and profit 15%'), '', '', '', c.ohp)}${tr(T('कामगार सेस 1%', 'Labour cess 1%'), '', '', '', c.cess)}${tr('GST 18%', '', '', '', c.gst)}${p > 1 ? tr(`${p} ${T('मीटरची किंमत', 'm cost')}`, '', '', '', c.tot, 'sum') : ''}<tr class="tot"><td colspan="4">${T('दर', 'Rate')} / ${H(d.u)} (${T('DSR मध्ये', 'DSR says')} ₹${R(d.rate, 0)})</td><td class="n">${R(c.rate)}</td></tr></tbody></table></div></div><div><h3 style="margin-bottom:8px">${T('दर कसा तयार होतो', 'How the rate builds up')} (/ ${H(d.u)})</h3>${water(d)}</div></div></details>`;
}
// material and labour rows of one item, for the full BOQ quantity
function rowsOf(i) {
  const o = [];
  if (i.m !== 'parts') for (const d of i.dsr.slice(0, 1)) {
    const f = i.q / d.per, w = (d.pct || []).find(x => /Wastage/.test(x[0][1]));
    if (i.c !== '1') { for (const m of d.M) o.push({ i, k: 'mat', n: m.n, u: m.u, q: m.q * f * (w && m === d.M[0] ? 1 + w[1] / 100 : 1), r: m.r, ic: m.ic, src: 'DAR', icd: m.icd, note: w && m === d.M[0] ? ['वेस्टेज 5% धरून', 'Including 5% wastage'] : null }); }
    for (const m of d.L) o.push({ i, k: 'lab', n: m.n, u: m.u, q: m.q * f, r: m.r, ic: 'man', src: 'DAR', icd: m.icd });
  }
  for (const b of i.bom || []) o.push({ i, k: 'mat', n: b.n, u: b.u, q: b.q == null ? null : b.q * (i.q === 1 || b.src === 'x' ? 1 : i.q), r: null, ic: b.ic, src: b.src, note: b.note });
  return o;
}
const SRC = { DAR: 'DAR', BOQ: 'BOQ', PRACT: ['सुचवलेले', 'Suggested'] };
const srcNote = () => T('DAR = पुस्तकातील प्रमाण व दिल्लीचे मूळ दर (GST शिवाय). BOQ = निविदेच्या मजकुरातून. सुचवलेले = साईटवर लागू शकते; खात्री करा. "मोजा" = साईटवर मोजून ठरवा.', 'DAR = quantity from the book and Delhi basic rate (without GST). BOQ = from the tender text. Suggested = may be needed at site; please confirm. "Measure" = fix the quantity at site.');
function bomTable(L, solo) {
  const sum = k => L.filter(r => r.k === k && r.q != null && r.r).reduce((a, r) => a + r.q * r.r, 0), sec = (k, t) => { const g = L.filter(r => r.k === k); return g.length ? `<tr class="sum"><td colspan="${solo ? 6 : 7}">${t} (${g.length})</td></tr>` + g.map(r => `<tr class="${r.q == null ? '' : ''}"><td><span class="nm">${pic(r.ic, 's')}<span><button class="lk" data-a="mat" data-n="${esc(r.n[1])}">${H(r.n)}</button>${r.note ? `<br><span class="mut">${H(r.note)}</span>` : ''}</span></span></td>${solo ? '' : `<td>${r.its ? r.its.map(c => `<a href="#/item/${c}">${c}</a>`).join(', ') : `<a href="#/item/${r.i.c}">${r.i.c}</a>`}</td>`}<td class="n">${r.q == null ? `<b style="color:var(--hold)">📏 ${T('मोजा', 'Measure')}</b>` : '<b>' + Q(r.q) + '</b>'}</td><td>${H(r.u)}</td><td class="n">${r.r ? R(r.r) : '–'}</td><td class="n">${r.r && r.q != null ? R(r.q * r.r) : '–'}</td><td><span class="ref">${H(SRC[r.src] || r.src)}</span></td></tr>`).join('') : ''; };
  return `<div class="tw"><table><thead><tr><th>${T('नाव', 'Name')}</th>${solo ? '' : '<th>BOQ</th>'}<th class="n">${T('प्रमाण', 'Qty')}</th><th>${T('एकक', 'Unit')}</th><th class="n">${T('DAR मूळ दर', 'DAR basic rate')}</th><th class="n">${T('रक्कम ₹', 'Amount ₹')}</th><th>${T('आधार', 'Source')}</th></tr></thead><tbody>${sec('mat', '📦 ' + T('साहित्य', 'Material'))}${sec('lab', '👷 ' + T('मजुरी', 'Labour'))}${L.length ? '' : `<tr><td colspan="7">${T('काही सापडले नाही', 'Nothing found')}</td></tr>`}${sum('mat') || sum('lab') ? `<tr class="tot"><td colspan="${solo ? 4 : 5}">${T('DAR दराने: साहित्य', 'At DAR rates: material')} ₹${R(sum('mat'))} + ${T('मजुरी', 'labour')} ₹${R(sum('lab'))}</td><td class="n">${R(sum('mat') + sum('lab'))}</td><td></td></tr>` : ''}</tbody></table></div>`;
}
function bomRows() {
  let L = D.items.flatMap(rowsOf); const q = F.q.trim().toLowerCase();
  if (F.src === 'mat' || F.src === 'lab') L = L.filter(r => r.k === F.src); if (F.src === 'todo') L = L.filter(r => r.q == null);
  if (q) L = L.filter(r => (r.n.join(' ') + ' ' + (r.icd || '') + ' ' + r.i.c + ' ' + r.i.n.join(' ')).toLowerCase().includes(q));
  if (F.merge) { const m = new Map(); for (const r of L) { const k = (r.icd ? r.icd + r.k : r.n[1]) + r.u[1] + (r.q == null), o = m.get(k); if (o) { if (r.q != null) o.q += r.q; if (!o.its.includes(r.i.c)) o.its.push(r.i.c); } else m.set(k, { ...r, its: [r.i.c] }); } L = [...m.values()]; }
  return L;
}
// ---------- make a rate ----------
const nw = () => ({ id: Date.now().toString(36), name: '', unit: '', qty: 1, per: 1, extra: true, ci: 0, date: '', cart: 1, ohp: 15, cess: 1, gst: 18, M: [{}, {}], L: [{ n: 'Fitter' }, { n: 'Khallasi' }] });
const nf = x => +x || 0;
function wcalc(w) {
  const mat = w.M.reduce((a, m) => a + nf(m.q) * nf(m.r) * (m.src === 'DAR' ? 1 + nf(w.ci) / 100 : 1), 0), cart = mat * nf(w.cart) / 100, lab = w.L.reduce((a, m) => a + nf(m.q) * nf(m.r), 0), a = mat + cart + lab, ohp = a * nf(w.ohp) / 100, cess = (a + ohp) * nf(w.cess) / 100, gst = (a + ohp + cess) * nf(w.gst) / 100, tot = a + ohp + cess + gst, rate = tot / (nf(w.per) || 1), f = w.extra && D.contract < D.ecpt ? D.contract / D.ecpt : 1;
  return { mat, cart, lab, a, ohp, cess, gst, tot, rate, f, fin: rate * f, amt: rate * f * nf(w.qty) };
}
function calcPage(id) {
  W ??= nw(); const w = W, row = (k, m, x) => `<tr data-k="${k}" data-x="${x}"><td><input data-f="n" aria-label="${T('नाव', 'Name')}" value="${esc(m.n)}"></td><td><input class="rt" data-f="u" aria-label="${T('एकक', 'Unit')}" value="${esc(m.u)}"></td><td><input class="q" type="number" step="any" data-f="q" aria-label="${T('प्रमाण', 'Qty')}" value="${esc(m.q)}"></td><td><input class="rt" type="number" step="any" data-f="r" aria-label="${T('दर', 'Rate')}" value="${esc(m.r)}"></td>${k === 'M' ? `<td><select data-f="src" aria-label="${T('आधार', 'Source')}"><option value="BILL" ${m.src !== 'DAR' ? 'selected' : ''}>${T('बिल / बाजार', 'Bill / market')}</option><option value="DAR" ${m.src === 'DAR' ? 'selected' : ''}>DAR</option></select></td>` : ''}<td class="n" data-am></td><td class="np"><button class="btn" data-a="wdel" aria-label="${T('ओळ काढा', 'Remove row')}">✕</button></td></tr>`;
  const tb = (k, t) => `<div class="card"><div class="row" style="margin-bottom:8px"><h2 style="margin:0">${t}</h2><span class="sp"></span><button class="btn np" data-a="wadd" data-k="${k}">➕ ${T('ओळ', 'Row')}</button></div><div class="tw"><table class="ws"><thead><tr><th style="min-width:190px">${T('नाव', 'Name')}</th><th>${T('एकक', 'Unit')}</th><th>${T('प्रमाण', 'Qty')}</th><th>${T('दर ₹', 'Rate ₹')}</th>${k === 'M' ? `<th>${T('आधार', 'Source')}</th>` : ''}<th class="n">${T('रक्कम', 'Amount')}</th><th class="np"></th></tr></thead><tbody>${w[k].map((m, x) => row(k, m, x)).join('')}</tbody></table></div></div>`;
  const nI = (k, t, a = '') => `<label>${t}<input type="number" step="any" data-w="${k}" value="${esc(w[k])}" ${a}></label>`;
  return `<div class="card"><h2>🧮 ${T('दर तयार करा', 'Make a rate')}</h2><p class="mut" style="margin:0 0 10px">${T('Extra item किंवा DSR मध्ये नसलेल्या आयटमचा दर DAR पद्धतीने तयार करा. साहित्याचे दर tax-paid बिलातील GST शिवाय दर भरा.', 'Build the rate of an extra item, or one not in the DSR, by the DAR method. Enter material rates from tax-paid bills, without GST.')}</p><div class="row np" style="margin-bottom:10px"><select id="wb" style="width:auto;flex:1 1 220px" aria-label="${T('यावरून सुरू करा', 'Start from')}"><option value="">${T('यावरून सुरू करा…', 'Start from…')}</option>${D.items.map(i => `<option value="${i.c}">${i.c} ${H(i.n)}</option>`).join('')}</select><button class="btn" data-a="wnew">📄 ${T('नवीन कोरे', 'New blank')}</button><button class="btn g" data-a="wsave">💾 ${T('SharePoint वर जतन करा', 'Save to SharePoint')}</button><button class="btn" data-a="wx">⬇ Excel</button><button class="btn" data-a="print">🖨 ${T('छापा / PDF', 'Print / PDF')}</button></div>
<div class="f4"><label style="grid-column:span 2">${T('आयटमचे वर्णन', 'Description of item')}<input data-w="name" value="${esc(w.name)}"></label><label>${T('एकक', 'Unit')}<input data-w="unit" value="${esc(w.unit)}"></label>${nI('qty', T('कामाचे प्रमाण', 'Quantity of work'))}${nI('per', T('विश्लेषण किती एककांसाठी', 'Analysis is for how many units'))}${nI('ci', T('DAR साहित्यावर cost index %', 'Cost index % on DAR material'))}<label>${T('आदेश / उद्भवल्याची तारीख', 'Date of order / occurrence')}<input type="date" data-w="date" value="${esc(w.date)}"></label><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-w="extra" ${w.extra ? 'checked' : ''}> ${T('Extra item, Cl. 12.2 (a) गुणक लावा', 'Extra item: apply Cl. 12.2 (a) multiplier')}</label></div><div id="wd" style="margin-top:8px"></div></div>
${tb('M', '📦 ' + T('साहित्य', 'Material'))}${tb('L', '👷 ' + T('मजुरी (दिवस)', 'Labour (days)'))}<div class="g2"><div class="card"><h2>💰 ${T('दर', 'Rate')}</h2><div class="f4" style="margin-bottom:10px">${nI('cart', T('वाहतूक %', 'Cartage %'))}${nI('ohp', T('Overhead+नफा %', 'Overhead+profit %'))}${nI('cess', T('सेस %', 'Cess %'))}${nI('gst', 'GST %')}</div><div id="wo"></div></div><div class="card np"><h2>🗂 ${T('जतन केलेले', 'Saved')}</h2><div id="wl">…</div></div></div>`;
}
const addD = (d, n) => { const x = new Date(d + 'T00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString(en ? 'en-GB' : 'mr-IN', { day: 'numeric', month: 'long', year: 'numeric' }); };
const dates = d => d ? `<div class="row"><span class="tag" style="background:var(--late)">⏱ ${T('विश्लेषण द्यायची शेवटची तारीख', 'Submit the analysis by')}: ${addD(d, 15)}</span><span class="tag">🏛 ${T('त्या दिवशी दिल्यास निर्णय', 'Decision, if given that day')}: ${addD(d, 75)}</span></div>` : '';
function wshow() {
  if (!$('#wo')) return; const c = wcalc(W); $('#wd').innerHTML = W.extra ? dates(W.date) : '';
  document.querySelectorAll('.ws tr[data-k]').forEach(t => { const m = W[t.dataset.k][t.dataset.x]; $('[data-am]', t).textContent = nf(m.q) * nf(m.r) ? R(nf(m.q) * nf(m.r) * (t.dataset.k === 'M' && m.src === 'DAR' ? 1 + nf(W.ci) / 100 : 1)) : '–'; });
  const l = (a, b, k = '') => `<tr class="${k}"><td>${a}</td><td class="n">${b}</td></tr>`;
  $('#wo').innerHTML = `${c.tot ? legend() + stack(c) : ''}<div class="tw" style="margin-top:10px"><table>${l(T('साहित्य', 'Material'), R(c.mat))}${l(T('वाहतूक', 'Cartage'), R(c.cart))}${l(T('मजुरी', 'Labour'), R(c.lab))}${l(T('Overhead व नफा', 'Overhead and profit'), R(c.ohp))}${l(T('सेस', 'Cess'), R(c.cess))}${l('GST', R(c.gst))}${l(T('विश्लेषणाचा दर', 'Analysed rate') + (W.unit ? ' / ' + esc(W.unit) : ''), R(c.rate), 'sum')}${W.extra ? l(`× ${c.f.toFixed(4)} (${T('करार ÷ अंदाज', 'contract ÷ estimate')})`, R(c.fin), 'sum') : ''}${l(`${T('रक्कम', 'Amount')} (${Q(nf(W.qty))} ${esc(W.unit)})`, '₹' + R(c.amt), 'tot')}</table></div>`;
}
async function wlist() {
  const el = $('#wl'); if (!el) return;
  try { saved = (await SP.list('App Data/Worksheets')).filter(f => f.name.endsWith('.json')); if (el.isConnected) el.innerHTML = saved.length ? saved.map(f => `<button class="dc" style="margin-bottom:8px" data-a="wopen" data-f="${esc(f.name)}"><span style="background:linear-gradient(#28a862,#1c8a4c)">₹</span><b>${esc(f.name.replace(/ [a-z0-9]+\.json$/, ''))}</b></button>`).join('') : `<p class="mut" style="margin:0">${T('अजून काही जतन केलेले नाही.', 'Nothing saved yet.')}</p>`; }
  catch (e) { if (el.isConnected) el.textContent = e.message; }
}
function from(c) {
  const i = it(c), d = i.m === 'parts' ? null : i.dsr[0], w = nw(); w.name = i.n[1]; w.unit = i.u[1]; w.qty = i.q; w.per = d?.per || 1; w.extra = false;
  if (d && i.c !== '1') { w.M = d.M.map(m => ({ n: m.n[1], u: m.u[1], q: m.q, r: m.r, src: 'DAR' })); let b = d.M.reduce((a, m) => a + m.q * m.r, 0); for (const [n, p] of d.pct || []) { const v = b * p / 100; w.M.push({ n: n[1], u: 'lump sum', q: 1, r: +v.toFixed(2), src: 'DAR' }); b += v; } if (d.itc) w.M.push({ n: 'ITC 4% (as in DAR)', u: 'lump sum', q: 1, r: +(b * .04).toFixed(2), src: 'DAR' }); w.L = d.L.map(m => ({ n: m.n[1], u: 'day', q: m.q, r: m.r })); }
  else { w.M = i.bom.map(b => ({ n: b.n[1], u: b.u[1], q: b.q ?? '', r: '' })); w.L = [{ n: i.ic === 'pump' || i.ic === 'motor' ? 'Fitter' : 'Wireman', u: 'day' }, { n: 'Khallasi', u: 'day' }]; }
  return w;
}
// ---------- Excel ----------
const xl = () => lib('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
const fn = s => String(s || 'Item').replace(/[^\w .-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70);
function sheet(rows, cols) { const s = XLSX.utils.aoa_to_sheet(rows.map(r => r.map(c => c && c.f ? { t: 'n', f: c.f, v: c.v, z: '#,##0.00' } : c ?? ''))); s['!cols'] = cols.map(w => ({ wch: w })); return s; }
// rows with live formulas: material, cartage, labour, overhead and profit, cess, GST
function rateSheet(o) {
  const a = [[o.title], [o.sub], [], ['Code', 'Description', 'Unit', 'Qty', 'Rate', 'Amount']], sums = [], F_ = (f, v) => ({ f, v }), ln = () => a.length; let mat = 0;
  a.push(['', 'MATERIAL']); const m0 = ln() + 1; for (const m of o.M) { const v = nf(m.q) * nf(m.r); mat += v; a.push([m.c || '', m.n, m.u || '', nf(m.q), nf(m.r), F_(`D${ln() + 1}*E${ln() + 1}`, v)]); } let top = ln();
  for (const [n, p] of o.pct || []) { const v = mat * p / 100; a.push(['', n, '%', p, '', F_(`SUM(F${m0}:F${top})*D${ln() + 1}/100`, v)]); mat += v; top = ln(); }
  a.push(['', 'Total of material', '', '', '', F_(`SUM(F${m0}:F${top})`, mat)]); const rm = ln(); a.push(['', 'Cartage', '%', o.cart, '', F_(`F${rm}*D${ln() + 1}/100`, mat * o.cart / 100)]); const rc = ln();
  a.push(['', 'LABOUR']); const l0 = ln() + 1; let lab = 0; for (const m of o.L) { const v = nf(m.q) * nf(m.r); lab += v; a.push([m.c || '', m.n, m.u || 'day', nf(m.q), nf(m.r), F_(`D${ln() + 1}*E${ln() + 1}`, v)]); }
  if (o.itc) { const v = (mat * 1.01) * o.itc / 100; lab += v; a.push(['', 'ITC', '%', o.itc, '', F_(`(F${rm}+F${rc})*D${ln() + 1}/100`, v)]); }
  if (ln() < l0) a.push(['', '-', '', 0, 0, 0]); const l1 = ln(); let t = mat * (1 + o.cart / 100) + lab; a.push(['', 'Total', '', '', '', F_(`F${rm}+F${rc}+SUM(F${l0}:F${l1})`, t)]); let rt = ln();
  for (const [n, p] of [['Overhead and profit', o.ohp], ['Labour cess', o.cess], ['GST', o.gst]]) { const v = t * p / 100; a.push(['', n, '%', p, '', F_(`F${rt}*D${ln() + 1}/100`, v)]); t += v; a.push(['', 'Total', '', '', '', F_(`F${rt}+F${ln()}`, t)]); rt = ln(); }
  a.push(['', 'Analysis is for (units)', '', o.per, '', '']); a.push(['', 'Rate per ' + (o.unit || 'unit'), '', '', '', F_(`F${rt}/D${ln()}`, t / o.per)]);
  if (o.f && o.f !== 1) { const r = ln(); a.push(['', 'Multiplier: contract amount / estimated cost, Clause 12.2 (a)', '', o.f, '', '']); a.push(['', 'Rate for extra item', '', '', '', F_(`F${r}*D${ln()}`, t / o.per * o.f)]); }
  const rr = ln(), fin = t / o.per * (o.f || 1); if (o.qty) a.push(['', 'Amount for quantity', o.unit || '', nf(o.qty), '', F_(`F${rr}*D${ln() + 1}`, fin * nf(o.qty))]);
  a.push([], [o.foot]); return sheet(a, [9, 58, 11, 11, 12, 15]);
}
const wsheet = w => rateSheet({ title: 'Rate Analysis - ' + (w.name || 'Item'), sub: `CPWD NIT ${D.nit} - Kane Nagar pump houses`, M: w.M.filter(m => m.n || nf(m.r)).map(m => ({ ...m, r: +(nf(m.r) * (m.src === 'DAR' ? 1 + nf(w.ci) / 100 : 1)).toFixed(4) })), L: w.L.filter(m => m.n || nf(m.r)), cart: nf(w.cart), ohp: nf(w.ohp), cess: nf(w.cess), gst: nf(w.gst), per: nf(w.per) || 1, unit: w.unit, qty: w.qty, f: wcalc(w).f, foot: 'Material rates without GST. ' + (nf(w.ci) ? `DAR material rates include cost index ${w.ci}%.` : '') });
const bsheet = L => sheet([['BOQ item', 'Type', 'Name', 'Quantity', 'Unit', 'DAR basic rate', 'Amount', 'Source'], ...L.map((r, x) => [(r.its || [r.i.c]).join(', '), r.k === 'mat' ? 'Material' : 'Labour', r.n[1], r.q == null ? 'Measure at site' : +r.q.toFixed(3), r.u[1], r.r ?? '', r.r && r.q != null ? { f: `D${x + 2}*F${x + 2}`, v: r.q * r.r } : '', r.src === 'PRACT' ? 'Suggested' : r.src])], [12, 10, 58, 14, 10, 14, 14, 14]);
const down = (b, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); };
const XT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', blobX = wb => new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })], { type: XT });
async function xitem(i) {
  await xl(); const wb = XLSX.utils.book_new(); for (const d of i.dsr) XLSX.utils.book_append_sheet(wb, rateSheet({ title: `BOQ ${i.c} - ${i.n[1]} - DAR E&M 2025 item ${d.code}`, sub: d.t, M: d.M.map(m => ({ c: m.icd, n: m.n[1], u: m.u[1], q: m.q, r: m.r })), pct: (d.pct || []).map(p => [p[0][1], p[1]]), L: d.L.map(m => ({ c: m.icd, n: m.n[1], u: m.u[1], q: m.q, r: m.r })), itc: d.itc, cart: 1, ohp: 15, cess: 1, gst: 18, per: d.per, unit: d.u[1], foot: `DSR E&M 2025 rate: Rs. ${d.rate}. Delhi rates; for comparison only.` }), 'DAR ' + d.code);
  XLSX.utils.book_append_sheet(wb, bsheet(rowsOf(i)), 'Bill of Material'); XLSX.utils.book_append_sheet(wb, sheet([['No.', 'Work step', 'Source'], ...i.seq.map((s, x) => [x + 1, s[2], s[3] || 'Good site practice'])], [6, 80, 24]), 'Work Sequence'); down(blobX(wb), `BOQ ${i.c} - ${fn(i.n[1])} - Rate Analysis.xlsx`);
}
// ---------- preview window ----------
let pvU; const pv = $('#pv');
function win(t, body, link) { pv.innerHTML = `<div class="h"><b>${esc(t)}</b>${link ? `<button data-a="pvo" data-p="${esc(link)}" title="${T('SharePoint मध्ये उघडा', 'Open in SharePoint')}" aria-label="Open">↗</button>` : ''}<button data-a="pvm" title="${T('मोठे / लहान', 'Larger / smaller')}" aria-label="Larger">⤢</button><button data-a="pvx" title="${T('बंद करा', 'Close')}" aria-label="Close">✕</button></div>${body}`; pv.classList.add('on'); }
async function openDoc(p) {
  const t = p.split('/').pop(); win(t, `<div class="b">${T('पान उघडत आहे…', 'Opening the page…')}</div>`, p);
  try { const b = await SP.blob(p); if (pvU) URL.revokeObjectURL(pvU); pvU = URL.createObjectURL(new Blob([b], { type: 'application/pdf' })); if ($('#pv .b')) $('#pv .b').outerHTML = `<iframe title="${esc(t)}" src="${pvU}#view=FitH"></iframe>`; }
  catch (e) { if ($('#pv .b')) $('#pv .b').innerHTML = `${T('पान उघडले नाही', 'The page did not open')}: ${esc(e.message)}`; }
}
pv.addEventListener('pointerdown', e => { const h = e.target.closest('.h'); if (!h || e.target.closest('button') || pv.classList.contains('max')) return; const r = pv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; h.setPointerCapture(e.pointerId); h.onpointermove = m => Object.assign(pv.style, { left: Math.max(0, Math.min(innerWidth - 90, m.clientX - x)) + 'px', top: Math.max(0, Math.min(innerHeight - 50, m.clientY - y)) + 'px', right: 'auto', bottom: 'auto' }); h.onpointerup = () => h.onpointermove = null; });
// ---------- routing and actions ----------
const route = () => (location.hash.slice(2) || 'home').split('/').map(decodeURIComponent);
function draw(keep) {
  if (!D) return; const [p, a] = route(), y = scrollY; document.documentElement.lang = en ? 'en' : 'mr'; $('#ttl').textContent = T('दर विश्लेषण – Kane Nagar 25 HP पंप', 'Rate Analysis – Kane Nagar 25 HP Pump'); document.title = $('#ttl').textContent;
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = e.dataset.t.split('|')[en]); $('#nav').innerHTML = TABS.map(t => `<a href="#/${t[0]}" class="${p === t[0] || p === 'item' && t[0] === 'items' ? 'on' : ''}">${t[1]} ${H(t[2])}</a>`).join('');
  main.innerHTML = (V[p] || V.home)(a); $('#tip').style.display = 'none'; keep ? scrollTo(0, y) : scrollTo(0, 0);
  if (p === 'bom') btab(); if (p === 'seq') flow(workFlow(), $('#wf')); if (p === 'calc') { wshow(); wlist(); }
  if (p === 'rules') { flow(`flowchart LR\n${CL}\nA["📝 ${T('आदेश / काम उद्भवणे', 'Order / occurrence')}"]:::a-->B["🧮 ${T('दर विश्लेषण व tax-paid बिले<br/>15 दिवसांत', 'Rate analysis and tax-paid bills<br/>within 15 days')}"]:::r-->C["🏛 ${T('Engineer-in-Charge चा निर्णय<br/>60 दिवसांत', 'Decision of Engineer-in-Charge<br/>within 60 days')}"]:::d-->E["✖ ${T('करार ÷ अंदाज', 'Contract ÷ estimate')}<br/>${(D.contract / D.ecpt).toFixed(4)}"]:::e-->Z["💰 ${T('Extra item चा दर', 'Rate of extra item')}"]:::t\nB-->P["🧾 ${T('तोपर्यंत invoice वर<br/>तात्पुरता दर', 'Provisional rate<br/>on invoice until then')}"]:::f`, $('#rf')); }
  document.querySelectorAll('details').forEach(d => { const f = () => { const e = $('[data-flow]', d); if (d.open && e) { const [c, x] = e.dataset.flow.split('|'); e.removeAttribute('data-flow'); flow(rateFlow(it(c).dsr[x]), e); } }; d.addEventListener('toggle', f); f(); });
}
const btab = () => { $('#bt').innerHTML = bomTable(bomRows()); };
const A = {
  back: () => history.back(), fwd: () => history.forward(), lang() { en = en ? 0 : 1; try { localStorage.raLang = en; } catch (e) {} draw(true); },
  full: () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(), print: () => { document.querySelectorAll('main details').forEach(d => d.open = true); setTimeout(() => print(), 700); },
  use(b) { W = from(b.dataset.c); location.hash = '#/calc'; }, xitem: b => xitem(it(b.dataset.c)),
  async xbom() { await xl(); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, bsheet(bomRows()), 'Bill of Material'); down(blobX(wb), 'Kane Nagar Pump - Bill of Material.xlsx'); },
  fsrc(b) { F.src = b.dataset.v; draw(true); }, merge() { F.merge = !F.merge; draw(true); },
  mat(b) { const n = b.dataset.n, L = D.items.flatMap(rowsOf).filter(r => r.n[1] === n); win(X(L[0].n), `<div class="b"><div class="row" style="margin-bottom:10px">${pic(L[0].ic)}<b>${H(L[0].n)}</b></div>${L.map(r => `<div class="row" style="padding:7px 0;border-top:1px solid var(--line)"><a href="#/item/${r.i.c}"><b>${r.i.c}</b> ${H(r.i.n)}</a><span class="sp"></span><b>${r.q == null ? T('साईटवर मोजा', 'Measure at site') : Q(r.q) + ' ' + H(r.u)}</b></div>`).join('')}</div>`); },
  wnew() { W = nw(); draw(true); }, wadd(b) { W[b.dataset.k].push({}); draw(true); }, wdel(b) { const t = b.closest('tr'); W[t.dataset.k].splice(+t.dataset.x, 1); draw(true); },
  async wx() { await xl(); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, wsheet(W), 'Rate Analysis'); down(blobX(wb), `Rate Analysis - ${fn(W.name)}.xlsx`); },
  async wsave(b) {
    if (!W.name.trim()) { toast(T('आधी आयटमचे वर्णन भरा', 'Enter the description first')); return $('[data-w=name]').focus(); } b.disabled = true;
    try { await xl(); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, wsheet(W), 'Rate Analysis'); const n = `${fn(W.file || W.name)} ${W.id}`; W.file = W.file || W.name; W.by = me.id; W.at = new Date().toISOString(); await SP.put(`App Data/Worksheets/${n}.json`, JSON.stringify(W), 'application/json'); await SP.put(`04 Item Rate Analysis/Rate Analysis - ${n}.xlsx`, blobX(wb), XT); toast(T('जतन झाले: 04 Item Rate Analysis', 'Saved in 04 Item Rate Analysis')); wlist(); }
    finally { b.disabled = false; }
  },
  async wopen(b) { W = await SP.json('App Data/Worksheets/' + b.dataset.f); draw(); },
  pvx() { pv.classList.remove('on', 'max'); }, pvm() { pv.classList.toggle('max'); }, async pvo(b) { const w = open('', '_blank'), u = await SP.link(b.dataset.p); w ? w.location = u : location.href = u; },
  note() { const d = $('#dlg'); d.innerHTML = `<h2>✎ ${T('सूचना / चूक कळवा', 'Send a suggestion or correction')}</h2><label>${T('काय बदलायचे आहे?', 'What should change?')}<textarea id="nt" rows="5"></textarea></label><div class="row" style="margin-top:12px"><button class="btn g" data-a="nsave">${T('पाठवा', 'Send')}</button><button class="btn" data-a="nx">${T('बंद करा', 'Close')}</button></div>`; d.showModal(); }, nx: () => $('#dlg').close(),
  async nsave(b) { const t = $('#nt').value.trim(); if (!t) return; b.disabled = true; try { const d = new Date(), p = x => String(x).padStart(2, '0'), id = 'ra' + d.getTime().toString(36); await SP.note(`Suggestion ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}${p(d.getMinutes())} ${id}.txt`, ['ID: ' + id, 'Date: ' + d.toLocaleString('en-IN'), `From: ${me.name} <${me.id}>`, 'Kind: Suggestion', 'App: Rate Analysis', 'Page: ' + location.hash, 'App version: ' + VER, `Screen: ${innerWidth}x${innerHeight}`, 'Language: ' + (en ? 'en' : 'mr'), '', t].join('\r\n')); $('#dlg').close(); toast(T('सूचना जतन झाली', 'Suggestion saved')); } finally { b.disabled = false; } },
  signin: () => SP.signIn()
};
document.addEventListener('click', async e => { const d = e.target.closest('[data-doc]'); if (d) return openDoc(d.dataset.doc); const b = e.target.closest('[data-a]'); if (b) try { await A[b.dataset.a]?.(b); } catch (x) { toast(T('झाले नाही', 'Not done') + ': ' + x.message); } });
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'bq') { F.q = t.value; return btab(); }
  if (t.id === 'xd') return $('#xo').innerHTML = dates(t.value);
  if (t.id === 'ex') { const v = nf(t.value), a = v / D.contract * D.days; return $('#eo').innerHTML = v ? `<p style="margin:0" class="num">₹${R(v, 0)} ÷ ₹${R(D.contract, 0)} × ${D.days} ${T('दिवस', 'days')} = ${a.toFixed(1)}<br>+ 25% = ${(a / 4).toFixed(1)}<br><b style="font-size:20px">${T('एकूण सुमारे', 'About')} ${(a * 1.25).toFixed(1)} ${T('दिवस', 'days')}</b></p>` : ''; }
  if (t.dataset.w) { W[t.dataset.w] = t.type === 'checkbox' ? t.checked : t.value; wshow(); }
  if (t.dataset.f && t.closest('tr[data-k]')) { const r = t.closest('tr'); W[r.dataset.k][r.dataset.x][t.dataset.f] = t.value; wshow(); }
});
document.addEventListener('change', e => { if (e.target.id === 'wb' && e.target.value) { W = from(e.target.value); draw(true); } });
const tip = $('#tip'), show = (t, x, y) => { tip.textContent = t; tip.style.display = 'block'; tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, x + 12) + 'px'; tip.style.top = Math.max(6, y - tip.offsetHeight - 12) + 'px'; };
document.addEventListener('pointermove', e => { const t = e.target.closest?.('[data-tip]'); t ? show(t.dataset.tip, e.clientX, e.clientY) : tip.style.display = 'none'; });
document.addEventListener('focusin', e => { const t = e.target.closest?.('[data-tip]'); if (t) { const r = t.getBoundingClientRect(); show(t.dataset.tip, r.left, r.top); } });
addEventListener('hashchange', () => draw());
(async () => {
  const box = h => main.innerHTML = `<div class="card" style="max-width:620px;margin:20px auto">${h}</div>`;
  try {
    me = await SP.start(); if (!me) return box(`<h1>🧮 दर विश्लेषण – Kane Nagar 25 HP पंप</h1><p>REMWO च्या Microsoft खात्याने sign in करा.</p><button class="btn p" data-a="signin">Microsoft ने sign in करा</button>`);
    D = await SP.json('App Data/rate_analysis_data.json'); draw();
  } catch (e) { box(`<h2>SharePoint शी जोडणी झाली नाही</h2><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">पुन्हा प्रयत्न करा</button>`); }
})();
