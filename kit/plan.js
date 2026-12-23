// The whole tender on one line: the date by the rules, the actual date, and what is happening now. Used by the main page and the tender app.
// A step has either a fixed date (p), or a base step with days or months after it (b, n, m); f = take the date from a tender fact.
const STG = { t: ['निविदा', 'Tender'], k: ['करार व सुरुवात', 'Contract and start'], w: ['काम', 'Work'], b: ['पूर्णत्व व बिल', 'Completion and bill'], r: ['रक्कम परत', 'Money returned'] };
const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const addMonths = (d, m) => { const [y, q, r] = d.split('-').map(Number), e = new Date(Date.UTC(y, q + m, 0)).getUTCDate(); return new Date(Date.UTC(y, q - 1 + m, Math.min(r, e))).toISOString().slice(0, 10); };
const step = id => D.plan.find(e => e.id === id);
const actual = e => e.fa ? fact(e.fa) : e.a || '';
function byRule(e) {
  if (e.f) return fact(e.f); if (e.p) return e.p; if (!e.b) return '';
  const L = e.b.map(x => { const b = step(x.id), d = actual(b) || byRule(b); return d && (x.m ? addMonths(d, x.m) : addDays(d, x.n || 0)); }).filter(Boolean);
  return L.length ? L.sort()[e.last ? L.length - 1 : 0] : '';
}
const firm = e => !!(e.f || e.p || e.b?.every(x => actual(step(x.id)))); // false = still a forecast
function look(e) { // ok, red, yel, open, info
  if (actual(e)) return 'ok'; if (e.nt) return 'info'; const p = byRule(e); if (!p || !firm(e)) return 'open';
  const n = days(today(), p); return n <= 2 ? 'red' : n <= 7 ? 'yel' : 'open';
}
const steps = () => D.plan.filter(e => !e.del);
const stageNow = () => { const S = Object.keys(STG); return S.find(k => steps().some(e => e.s === k && !actual(e) && !e.nt && !e.side)) || S.at(-1); };
