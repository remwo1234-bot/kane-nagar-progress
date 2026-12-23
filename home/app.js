// Main page: every app, what is due today, and the latest site entries.
const APP = { mr: 'Kane Nagar मुख्य पान', en: 'Kane Nagar main page', ic: '🏠', ver: 'v1.0', home: 1 };
const APPS = [
  ['tender', '📜', ['निविदा व नियम', 'Tender and rules'], ['अटी, मुदती, हक्क आणि प्रत्येक पत्राचा प्रवास', 'Conditions, time limits, rights and the journey of each letter'], '../tender/', ['अट उघडा, काम झाल्यावर "पूर्ण" करा, अडथळा आल्यास टप्पा जोडा.', 'Open a condition, mark it done when finished, add a step when there is an obstacle.'], ['मुदती आणि इशारे इथूनच या मुख्य पानावर येतात.', 'The time limits and alerts on this main page come from here.']],
  ['progress', '📊', ['काम प्रगती', 'Work progress'], ['रोजचे काम, फोटो, Gantt', 'Daily work, photos, Gantt chart'], '../', ['साईटवर झालेले काम, फोटो आणि साहित्य रोज नोंदवा.', 'Record site work, photos and material each day.'], ['मोजमाप, बिल आणि मुदतवाढ यांना याचा पुरावा लागतो.', 'Measurement, bills and extension of time need this as evidence.']],
  ['rate', '🧮', ['दर, मोजमाप व बिल', 'Rates, measurement and bill'], ['DSR/DAR विश्लेषण, मोजमाप पुस्तक, बिल', 'DSR/DAR analysis, measurement book, bill'], '../rate-analysis/', ['झालेल्या कामाचे मोजमाप भरा; बिल त्यातून तयार होते.', 'Enter measurements of finished work; the bill is made from them.'], ['मोजमाप नसेल तर बिल तयार होत नाही.', 'Without measurements no bill can be made.']],
  ['letters', '✉️', ['पत्रव्यवहार व मुदती', 'Letters and time limits'], ['पत्र मसुदे, मुदतवाढ, extra items', 'Draft letters, extension of time, extra items'], 2],
  ['buy', '🛒', ['खरेदी व vendor', 'Purchase and vendors'], ['चौकशी, दर तुलना, PO, challan', 'Enquiry, rate comparison, PO, challan'], 3],
  ['acc', '💰', ['हिशेब व payment', 'Accounts and payment'], ['येणे-देणे, कर, PG/SD परतावा', 'Receivables, tax, return of PG and SD'], 4],
  ['lab', '👷', ['कामगार व सुरक्षा', 'Labour and safety'], ['हजेरी, बँकेतून वेतन, EPF/ESIC', 'Attendance, wages by bank, EPF/ESIC'], 5],
  ['aud', '🔎', ['Audit', 'Audit'], ['BOQ, खरेदी, बसवलेले, मोजलेले, बिल यांतील फरक', 'Differences between BOQ, purchase, installed, measured and billed'], 6],
  ['drw', '📐', ['Drawing व 3D', 'Drawings and 3D'], ['Drawings, आवृत्त्या, मंजुरी', 'Drawings, revisions, approval'], 7]
];
HELP.app = k => { const a = APPS.find(x => x[0] === k), live = typeof a[4] === 'string'; return [X(a[2]), [[T('हे काय आहे', 'What this is'), X(a[3])], [T('यात काय करायचे', 'What to do in it'), live ? X(a[5]) : T('हे app अजून बनायचे आहे. तोपर्यंत नोंदी "निविदा व नियम" आणि "काम प्रगती" मध्ये ठेवा.', 'This app is not built yet. Until then keep records in "Tender and rules" and "Work progress".')], [T('उपयोग', 'Use'), live ? X(a[6]) : T(`टप्पा ${a[4]} मध्ये येईल.`, `Planned as stage ${a[4]}.`)]]]; };
const K = {
  due: ['⏳', ['करारानुसार उरलेले दिवस', 'Days left under the contract'], ['LOA नुसार काम पूर्ण करण्याची तारीख. मुदतवाढ मंजूर झाल्यावर "निविदा माहिती" मध्ये नवीन तारीख भरा.', 'Completion date as per the LOA. After an extension is granted, enter the new date in "Tender facts".']],
  red: ['🔴', ['तातडीचे', 'Urgent'], ['मुदत गेलेली किंवा 2 दिवसांत संपणारी कामे. आधी ही करा.', 'Work past its limit or due within 2 days. Do these first.']],
  yel: ['🟡', ['7 दिवसांत', 'Within 7 days'], ['3 ते 7 दिवसांत मुदत संपणारी कामे. तयारी सुरू करा.', 'Work due in 3 to 7 days. Start preparing.']],
  stop: ['⛔', ['अडलेले', 'Held up'], ['प्रवासात अडथळा आला आहे आणि तो अजून सुटलेला नाही. सुटल्यावर त्या अटीत "अडथळा सुटला" टप्पा जोडा.', 'The journey has an obstacle that is not solved. When solved, add an "Obstacle solved" step to that condition.']]
};
HELP.k = k => [X(K[k][1]), [[T('हे काय आहे', 'What this is'), X(K[k][2])]]];
// step names as in the Work progress app
const STEP = {"submit":["मेक / TDS सादर","Make / TDS submitted"],"approve":["CPWD मंजुरी","CPWD approval"],"rate":["दर निश्चित","Rate finalised"],"order":["खरेदी ऑर्डर","Order placed"],"fab":["फॅब्रिकेशन","Fabrication"],"finsp":["कारखाना तपासणी","Inspection at works"],"deliver":["साइटवर आले","Received at site"],"inspect":["साहित्य तपासणी","Material inspection"],"dismantle":["जुने काढून जमा","Old removed, handed over"],"found":["फाउंडेशन","Foundation"],"install":["बसवणे","Installation"],"earth":["अर्थिंग","Earthing"],"paint":["रंगकाम","Painting"],"remove":["मोटर काढणे","Motor removed"],"shop":["वर्कशॉपला दिली","Sent to workshop"],"rewind":["रिवाइंडिंग","Rewinding"],"stest":["वर्कशॉप चाचणी","Workshop test"],"back":["साइटवर परत","Returned to site"],"eorder":["लेखी आदेश","Written order"],"test":["चाचणी व चालू","Testing and commissioning"],"measure":["मोजमाप नोंद","Measurement recorded"]};
let recent = null;
function draw() {
  const C = D.cards.filter(c => !c.del), L = { red: C.filter(c => level(c) === 'red'), yel: C.filter(c => level(c) === 'yel'), stop: C.filter(stuck) }, due = D.facts.find(f => f.id === 'due').v, n = days(today(), due);
  const val = { due: n, red: L.red.length, yel: L.yel.length, stop: L.stop.length }, list = [...new Set([...L.red, ...L.yel, ...L.stop])].sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1);
  $('#nav').innerHTML = `<a class="on" href="#">🏠 ${T('मुख्य पान', 'Main page')}</a>` + APPS.filter(a => typeof a[4] === 'string').map(a => `<a href="${a[4]}">${a[1]} ${H(a[2])}</a>`).join('');
  $('#main').innerHTML = `<div class="kp">${Object.keys(K).map(k => `<div class="card"><span class="ic">${K[k][0]}</span><strong class="num">${val[k]}</strong>${hp('k|' + k)}<small>${H(K[k][1])}${k === 'due' ? ` · ${dmy(due)}` : ''}</small></div>`).join('')}</div>
<div class="ap">${APPS.map(a => { const live = typeof a[4] === 'string'; return `<div class="card ${live ? '' : 'soon'}"><span class="ic">${a[1]}</span>${live ? `<a class="go" href="${a[4]}">${H(a[2])}</a>` : `<h3>${H(a[2])}</h3>`}<span class="row">${live ? '' : `<span class="tag">${T('टप्पा', 'Stage')} ${a[4]}</span>`}${hp('app|' + a[0])}</span><p>${H(a[3])}</p></div>`; }).join('')}</div>
<div class="g2"><div class="card"><h2>📌 ${T('आता करायचे', 'To do now')}</h2>${list.length ? `<ul class="todo">${list.map(c => `<li>${tag(c)}<a href="../tender/#/rules/${c.id}">${H(c.n)}</a><b class="num">${dmy(c.due)}</b><small>${H(c.do)}</small></li>`).join('')}</ul>` : `<p class="mut">${T('7 दिवसांत मुदत संपणारे काम नाही.', 'Nothing is due in the next 7 days.')}</p>`}</div>
<div class="card"><h2>🕘 ${T('साईटवरील शेवटच्या नोंदी', 'Latest site entries')}</h2>${recent === null ? `<p class="mut">${T('नोंदी आणत आहे…', 'Getting the entries…')}</p>` : recent.length ? `<div class="tw"><table><tr><th>${T('तारीख', 'Date')}</th><th>BOQ</th><th>${T('टप्पा', 'Step')}</th><th>${T('नोंद करणारा', 'Entered by')}</th></tr>${recent.map(r => `<tr><td class="num">${dmy((r.WorkDate || '').slice(0, 10))}</td><td>${esc(r.BoqItem)}</td><td>${esc(X(STEP[r.WorkStep] || r.WorkStep || r.EntryKind))}</td><td>${esc(r.EnteredBy || T('कागदपत्रांवरून', 'From documents'))}</td></tr>`).join('')}</table></div>` : `<p class="mut">${T('नोंदी मिळाल्या नाहीत. "काम प्रगती" app उघडून पहा.', 'No entries were found. Open the Work progress app to check.')}</p>`}</div></div>`;
  if (recent === null && !draw.b) { draw.b = 1; latest().catch(() => []).then(r => { recent = r; draw(); }); }
}
async function latest() {
  let u = `/lists/${encodeURIComponent(KN.list)}/items?$select=id&$expand=fields($select=Title,WorkDate,BoqItem,WorkStep,EntryKind,EnteredBy)&$top=500`, all = [];
  while (u) { const r = await (await SP.call(u)).json(); all.push(...r.value.map(i => i.fields)); u = r['@odata.nextLink']; }
  return all.filter(f => f.Title?.startsWith('log/') && f.BoqItem && f.WorkDate && f.EntryKind !== 'cfg').sort((a, b) => b.WorkDate.localeCompare(a.WorkDate)).slice(0, 6);
}
boot();
