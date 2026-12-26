// outlook to 2035: how burnt is each job, openings, courses, cooler jobs for burnt ones, and the scorecard
(function () {
const AJ = window.AJ, L = (t, s) => AJ.line(t, s);
const f0 = d3.format('.0f'), f2 = d3.format('.2f'), num = d3.format(','), money = (v) => '$' + num(Math.round(v));
const pc = (v) => (+v > 0 ? '+' : +v < 0 ? '−' : '') + d3.format('.1f')(Math.abs(+v)) + '%', people = (k) => k >= 1000 ? d3.format('.1f')(k / 1000) + ' million' : num(Math.round(k * 1000));
const LV = {
  burnt: { name: 'Most likely to get burnt', color: 'var(--color-bad)', say: 'AI could do much of it, people already use AI for it, and the number of jobs is expected to fall.' },
  heat: { name: 'Feeling the heat', color: '#e0a526', say: 'Some signals point to pressure, but not all of them.' },
  change: { name: 'Changing, still growing', color: '#4a7fc1', say: 'AI could do much of the work, yet more people are expected to do this job.' },
  other: { name: 'Shrinking for other reasons', color: '#8a8578', say: 'The number of jobs is expected to fall, but AI tools that read and write can do little of this work.' },
  cool: { name: 'Cooler for now', color: 'color-mix(in oklab, var(--color-ok) 45%, var(--color-bg))', say: 'No strong sign of pressure from AI tools in this evidence.' }
};
const KEYS = Object.keys(LV), nm = (r) => { if (r.own) return r.own; const s = String(r.job).replace(/, (Except|Including).*$/, '').replace(/, All Other$/, ' (other)'); return s[0] + s.slice(1).toLowerCase(); }, S = AJ.state;
Object.assign(S, { ojob: 'Customer Service Representatives', oview: 'burnt', oedu: 'deg', oentry: true });
const ok = (el, ids) => { for (const id of ids) { const d = dash.data(id); if (d.status !== 'ok' || !d.data.length) { AJ.fail(el, d, 'the data for this chart'); return false; } } return true; };
const rows = () => dash.data('outlook').data;
const press = (sel, key, fn) => document.querySelectorAll('.aj [' + sel + ']').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.aj [' + sel + ']').forEach((x) => x.setAttribute('aria-pressed', x.dataset[key] === b.dataset[key] ? 'true' : 'false')); fn(b.dataset[key]); }));
const EDU = { 'No formal educational credential': 'none', 'High school diploma or equivalent': 'none', 'Some college, no degree': 'dip', 'Postsecondary nondegree award': 'dip', "Associate's degree": 'dip', "Bachelor's degree": 'deg', "Master's degree": 'pg', 'Doctoral or professional degree': 'pg' };
const table = (el, src, heads) => {
  const t = document.createElement('table'); t.setAttribute('data-source', src); t.setAttribute('data-row-key', 'job');
  const hr = t.createTHead().insertRow(); heads.forEach(([s, n]) => { const th = document.createElement('th'); th.textContent = s; if (n) th.className = 'num'; hr.appendChild(th); });
  const tb = t.createTBody(); el.appendChild(t);
  return (cells) => { const tr = tb.insertRow(); cells.forEach(([v, k]) => { const td = tr.insertCell(); if (v instanceof Node) td.appendChild(v); else td.textContent = v; if (k) td.className = k; }); return tr; };
};
const chip = (k) => { const s = document.createElement('span'), w = document.createElement('span'); w.className = 'sw'; w.style.background = LV[k].color; s.append(w, ' ' + LV[k].name); s.style.whiteSpace = 'nowrap'; return s; };
const tipFor = (r) => [L('b', nm(r)), L('span', LV[r.level].name), L('span', 'What AI could do: ' + r.band + ' (' + f2(r.exposure) + ')'), L('span', 'Chatbot use: ' + (+r.used ? 'in the top third' : 'not in the top third')), L('span', 'US jobs to 2035: ' + pc(r.pct)), L('span', people(+r.e25) + ' US jobs in 2025')];
const pick = (job) => { S.ojob = job; ['ojob', 'oburnt'].forEach((n) => dash.draw(n)); };

// ---------- figures for the text ----------
dash.calc('out_tk', {
  title: 'Jobs outlook to 2035: key figures',
  description: 'Counts, US employment, openings and projected change by outlook level; highly exposed jobs that shrink or grow; openings by usual entry education; and the closest cooler jobs of the jobs most likely to get burnt.',
  inputs: ['outlook', 'outlook_checks', 'courses'],
  fn: (o, chk, crs) => {
    const by = (k) => o.filter((r) => r.level === k), sum = (a, f) => d3.sum(a, (r) => +r[f]), g = (a) => (sum(a, 'e35') / sum(a, 'e25') - 1) * 100, hi = o.filter((r) => r.band === 'High'), b = by('burnt'), t = { n: o.length };
    KEYS.forEach((k) => { const a = by(k); t[k + '_n'] = a.length; t[k + '_g'] = g(a); t[k + '_e'] = sum(a, 'e25'); t[k + '_o'] = sum(a, 'open'); });
    const E = (k) => o.filter((r) => EDU[r.edu] === k), sh = (a, k) => sum(a.filter((r) => r.level === k), 'open') / sum(a, 'open') * 100, R = Object.fromEntries(chk.map((c) => [c.what, c])), job = new Map(o.map((r) => [r.job, r]));
    const first = (r) => r.moves ? job.get(r.moves.split('|')[0].split('~')[0]) : null, wef = o.filter((r) => r.wef), rule = chk.filter((c) => c.what.startsWith('rule'));
    return [Object.assign(t, { hi: hi.length, hi_sh: hi.filter((r) => +r.pct <= -1).length, hi_gr: hi.filter((r) => +r.pct >= 1).length, all_g: g(o), loss: sum(b, 'e25') - sum(b, 'e35'), pay: d3.median(b, (r) => +r.pay), pay_all: d3.median(o, (r) => +r.pay),
      open: sum(o, 'open'), open_sh: sum(o.filter((r) => +r.pct <= -1), 'open'), nodeg: b.filter((r) => +r.zone <= 3).length, deg_change: sh(E('deg'), 'change'), deg_burnt: sh(E('deg'), 'burnt'), dip_burnt: sh(E('dip'), 'burnt'), none_burnt: sh(E('none'), 'burnt'), none_o: sum(E('none'), 'open'), deg_o: sum(E('deg'), 'open'),
      ways: b.filter((r) => r.moves).length, noway: b.filter((r) => !r.moves).length, better: b.filter((r) => first(r) && +first(r).pay > +r.pay).length, more: b.filter((r) => first(r) && +first(r).zone > +r.zone).length, targets: new Set(b.flatMap((r) => r.moves ? r.moves.split('|').map((m) => m.split('~')[0]) : [])).size,
      p1: R.poster1.rho, p2: R.poster2.rho, p3: R.poster3.rho, p4: R.poster4.rho, n1: R.poster1.n, n2: R.poster2.n, n3: R.poster3.n, n4: R.poster4.n, x: R.exposure.rho, u: R.use.rho, lo: d3.min(rule, (c) => +c.n), hi_n: d3.max(rule, (c) => +c.n),
      w_n: wef.filter((r) => r.wef === 'declining').length, w_ok: wef.filter((r) => r.wef === 'declining' && +r.pct <= -1).length, w_g: wef.filter((r) => r.wef === 'growing').length, w_gok: wef.filter((r) => r.wef === 'growing' && +r.pct >= 1).length })];
  }
});
dash.calc('out_courses', {
  title: 'Courses: US jobs to 2035',
  description: 'For each course, the jobs it leads to (plan A) with their projected US change to 2035; the change of all of them together; openings a year; and how many are most likely to get burnt or feeling the heat.',
  inputs: ['outlook', 'courses'],
  fn: (o, crs) => { const job = new Map(o.map((r) => [r.job, r]));
    return d3.groups(crs.filter((r) => r.plan === 'A' && job.has(r.job)), (r) => r.course).map(([course, a]) => { const j = a.map((r) => job.get(r.job)), s = (f) => d3.sum(j, (r) => +r[f]);
      return { course, group: a[0].group, jobs: j.length, growth: (s('e35') / s('e25') - 1) * 100, open: s('open'), burnt: j.filter((r) => r.level === 'burnt').length, heat: j.filter((r) => r.level === 'heat').length, list: j.map((r) => r.job).join('|') }; }).sort((x, y) => y.growth - x.growth); }
});
dash.calc('out_ctk', {
  title: 'Courses to 2035: key figures', description: 'Courses whose jobs together are expected to grow or shrink, courses with a job most likely to get burnt, and the fastest growing course.', inputs: ['out_courses'],
  fn: (c) => { const g = (n) => (c.find((r) => r.course === n) || {}), one = c.filter((r) => +r.jobs === 1).length;
    return [{ n: c.length, up: c.filter((r) => r.growth > 0).length, down: c.filter((r) => r.growth <= 0).length, any: c.filter((r) => r.burnt > 0).length, one, acc: g('Accounting').growth, acc_b: g('Accounting').burnt, acc_n: g('Accounting').jobs, cs: g('Computer science').growth, nur: g('Nursing').growth, mat: g('Mathematics').growth, jou: g('Journalism').growth, ba_o: g('Business administration').open }]; }
});
const mn = (v) => String(v).replace('-', '−'), K = (f) => people(f), one = (v) => pc(v);
[['o-n', 'n'], ['o-b', 'burnt_n'], ['o-b2', 'burnt_n'], ['o-b3', 'burnt_n'], ['o-b4', 'burnt_n'], ['o-b5', 'burnt_n'], ['o-b6', 'burnt_n'], ['o-be', 'burnt_e', K], ['o-bg', 'burnt_g', one], ['o-bg2', 'burnt_g', one], ['o-allg', 'all_g', one], ['o-loss', 'loss', K], ['o-bo', 'burnt_o', K], ['o-bo2', 'burnt_o', K], ['o-c', 'change_n'], ['o-c2', 'change_n'], ['o-cg', 'change_g', one], ['o-h', 'hi'],
 ['o-hsh', 'hi_sh'], ['o-hgr', 'hi_gr'], ['o-ot', 'other_n'], ['o-lo', 'lo'], ['o-hin', 'hi_n'], ['o-open', 'open', K], ['o-opensh', 'open_sh', K], ['o-nodeg', 'nodeg'], ['o-degc', 'deg_change', f0], ['o-degb', 'deg_burnt', f0], ['o-dipb', 'dip_burnt', f0], ['o-noneb', 'none_burnt', f0], ['o-noneo', 'none_o', K], ['o-dego', 'deg_o', K],
 ['o-ways', 'ways'], ['o-noway', 'noway'], ['o-better', 'better'], ['o-more', 'more'], ['o-tg', 'targets'], ['o-pay', 'pay', money], ['o-payall', 'pay_all', money], ['o-p1', 'p1', mn], ['o-p2', 'p2', mn], ['o-p3', 'p3', mn], ['o-p4', 'p4', mn], ['o-n1', 'n1'], ['o-n2', 'n2'], ['o-n3', 'n3'], ['o-n4', 'n4'], ['o-x', 'x'], ['o-x2', 'x'], ['o-u', 'u'], ['o-wn', 'w_n'], ['o-wok', 'w_ok'], ['o-wg', 'w_g'], ['o-wgok', 'w_gok'], ['k-out', 'burnt_n'], ['k-oute', 'burnt_e', K]].forEach(([n, f, m]) => AJ.val(n, 'out_tk', f, m));
[['oc-n', 'n'], ['oc-up', 'up'], ['oc-down', 'down'], ['oc-any', 'any'], ['oc-one', 'one'], ['oc-acc', 'acc', one], ['oc-accb', 'acc_b'], ['oc-accn', 'acc_n'], ['oc-cs', 'cs', one], ['oc-nur', 'nur', one], ['oc-mat', 'mat', one], ['oc-jou', 'jou', one]].forEach(([n, f, m]) => AJ.val(n, 'out_ctk', f, m));

// ---------- one intro for each view; words between * are marked ----------
const INTRO = {
  burnt: () => 'Four viral posters asked how likely AI is to take your job. Each gave one number, and none could really answer. This view puts three separate kinds of evidence side by side: what AI tools could do, what people already use them for, and where the number of jobs is heading by 2035. Only when all three point the same way is a job called *most likely to get burnt*.',
  ways: (t) => 'If your job is one of the ' + t.burnt_n + ' most likely to get burnt, moving on does not have to mean starting again. This view looks for *cooler jobs with close skills*, so that much of what you already know still counts.',
  new: () => 'New work starts small, and official lists notice it late. This view describes ten jobs that are not on the US job list yet, the jobs of today they would grow out of, how their chances were set, and what other AI models said. They are *predictions from an AI model*, each with a chance and a date to check it.',
  join: () => 'New jobs often start where two old ones meet. This view shows *where very different jobs already share a title*, which is measured, and six more pairs that could be next, which are predictions from an AI model.',
  open: () => 'Even a shrinking job needs new people, because workers retire and move on. This view shows *where the openings are expected to be* each year and how much study it usually takes to get in, and then *which jobs are growing fast right now*.',
  course: (t, n) => 'Students choose a course, but they will live with the jobs behind it. This view follows ' + n + ' courses to the jobs they lead to, and shows *whether those jobs are expected to grow or shrink* by 2035.',
  score: () => 'Predictions are easy to make and rarely checked. This view shows where the sources disagree today. It also lists *predictions made on this tab*, with their date, how they will be checked and when.' };
dash.draw('ointro', (el) => {
  const d = dash.data('out_tk'), c = dash.data('out_courses'); if (d.status !== 'ok' || c.status !== 'ok' || !d.data.length) return;
  el.replaceChildren(...INTRO[S.oview](d.data[0], c.data.length).split('*').map((x, i) => i % 2 ? L('b', x) : x));
});

// ---------- find your job ----------
dash.draw('ojob', (el) => {
  if (!ok(el, ['outlook'])) return;
  el.replaceChildren();
  const all = rows(), r = all.find((q) => q.job === S.ojob) || all[0], lab = document.createElement('label'), i = document.createElement('input'), dl = document.createElement('datalist'); lab.className = 'ctl csearch'; dl.id = 'ojobs';
  all.forEach((q) => { dl.appendChild(new Option('', q.job)); if (q.own && q.own !== q.job) dl.appendChild(new Option('', q.own)); });
  i.type = 'search'; i.setAttribute('list', 'ojobs'); i.placeholder = 'Type a job, for example nurse'; i.setAttribute('aria-label', 'Find your job'); const msg = document.createElement('span'); msg.className = 'note'; msg.setAttribute('role', 'status');
  const find = () => { const t = i.value.trim().toLowerCase(); if (!t) return; const hit = all.find((q) => q.job.toLowerCase() === t || q.own.toLowerCase() === t) || all.filter((q) => (q.job + ' ' + q.own).toLowerCase().includes(t)).sort((a, b) => b.e25 - a.e25)[0]; if (hit) pick(hit.job); else msg.textContent = 'No job with that name. Try a shorter word.'; };
  i.addEventListener('change', find); lab.append(L('span', 'Find your job'), i, dl); el.append(lab, msg);
  const box = document.createElement('div'); box.className = 'callout ocard'; box.style.borderLeft = '6px solid ' + LV[r.level].color; const d = document.createElement('div'); d.className = 'otext';
  const h = L('h3', nm(r) + ': ' + LV[r.level].name.toLowerCase()); d.append(h, L('p', LV[r.level].say));
  const row = table(d, 'outlook', [['Signal'], ['What it says']]);
  row([['What AI tools could do'], [r.band + ' (score ' + f2(r.exposure) + ' of 1)']]); row([['What people already use a chatbot for'], [+r.used ? 'In the top third of all jobs' : 'Not in the top third']]);
  row([['US jobs, 2025 to 2035'], [pc(r.pct) + ' (all ' + all.length + ' jobs here: ' + pc((d3.sum(all, (q) => +q.e35) / d3.sum(all, (q) => +q.e25) - 1) * 100) + ')']]); row([['Employers, to 2030'], [r.wef === 'declining' ? 'On the list of jobs expected to shrink' : r.wef === 'growing' ? 'On the list of jobs expected to grow' : 'Not on either list']]); row([['US openings a year'], [people(+r.open) + ', for new places and to replace people who leave']]);
  if (r.level !== 'cool') row([['Closest cooler jobs'], [r.moves ? r.moves.split('|').map((m) => { const q = all.find((x) => x.job === m.split('~')[0]); return nm(q) + ' (' + pc(q.pct) + ')'; }).join('; ') : 'None is close enough by skill']]);
  box.appendChild(d); el.appendChild(box);
});

// ---------- how burnt is your job ----------
dash.draw('oburnt', (el) => {
  if (!ok(el, ['outlook'])) return;
  el.replaceChildren();
  const all = rows(), W = Math.max(320, el.clientWidth), small = W < 560, H = small ? 560 : Math.min(720, W * 0.66), m = { l: small ? 30 : 44, r: 10, t: 30, b: 44 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H), sc = (v) => Math.sign(v) * Math.sqrt(Math.abs(v)); // square-root steps, so that the crowded middle spreads out
  const X = d3.scaleLinear().domain([sc(-37), sc(44)]).range([m.l, W - m.r]), x = (v) => X(sc(v)), y = d3.scaleLinear().domain([0.06, 0.74]).range([H - m.b, m.t]), rad = d3.scaleSqrt().domain([0, 4000]).range([small ? 1.6 : 2.4, small ? 15 : 25]);
  const zone = svg.append('g'); zone.append('rect').attr('x', m.l).attr('y', m.t - 6).attr('width', x(-1) - m.l).attr('height', y(0.49) - m.t + 6).style('fill', 'var(--color-bad)').style('fill-opacity', 0.07);
  svg.append('g').attr('class', 'grid').selectAll('line').data([-30, -20, -10, -5, 5, 10, 20, 40]).join('line').attr('x1', x).attr('x2', x).attr('y1', m.t - 6).attr('y2', H - m.b);
  svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', m.t - 6).attr('y2', H - m.b).style('stroke', 'var(--color-fg)').style('stroke-opacity', 0.5);
  svg.append('g').attr('class', 'axis').selectAll('text').data(small ? [-30, -10, 0, 10, 40] : [-30, -20, -10, -5, 0, 5, 10, 20, 40]).join('text').attr('x', x).attr('y', H - m.b + 16).attr('text-anchor', 'middle').text((v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%');
  svg.append('g').attr('class', 'axis').selectAll('text').data([0.1, 0.3, 0.5, 0.7]).join('text').attr('x', m.l - 6).attr('y', (v) => y(v) + 4).attr('text-anchor', 'end').text(d3.format('.1f'));
  const cap = svg.append('g').style('pointer-events', 'none'), put = (tx, ty, s, a, c) => cap.append('text').attr('class', c || 'muted').attr('x', tx).attr('y', ty).attr('text-anchor', a).style('font-size', '12px').text(s);
  put(m.l, 12, small ? '↑ AI could do more of it' : '↑ AI tools could do more of the work', 'start'); put(W - m.r, H - 6, small ? 'More US jobs by 2035 →' : 'More US jobs by 2035 than in 2025 →', 'end'); put(m.l, H - 6, '← Fewer', 'start');
  put(m.l + 6, m.t + 10, 'Getting burnt', 'start', ''); put(W - m.r - 4, m.t + 10, 'Changing, still growing', 'end', ''); put(m.l + 6, H - m.b - 8, small ? 'Other reasons' : 'Shrinking for other reasons', 'start', ''); put(W - m.r - 4, H - m.b - 8, 'Cooler for now', 'end', '');
  const order = { cool: 0, other: 1, change: 2, heat: 3, burnt: 4 }, pts = all.map((r) => ({ row: r, x: x(+r.pct), y: y(+r.exposure), r: rad(+r.e25) })).sort((a, b) => order[a.row.level] - order[b.row.level] || b.r - a.r), tip = AJ.tip(el), me = (p) => p.row.job === S.ojob;
  const dots = svg.append('g').selectAll('circle').data(pts).join('circle').attr('class', 'clickable').attr('cx', (p) => p.x).attr('cy', (p) => p.y).attr('r', (p) => p.r).style('fill', (p) => LV[p.row.level].color).style('fill-opacity', (p) => p.row.level === 'cool' || p.row.level === 'other' ? 0.55 : 0.85).style('stroke', (p) => me(p) ? 'var(--color-fg)' : 'var(--color-bg)').style('stroke-width', (p) => me(p) ? 3 : 0.7)
    .on('mousemove', (ev, p) => AJ.tipShow(el, tip, ev, tipFor(p.row))).on('mouseleave', () => { tip.hidden = true; }).on('click', (ev, p) => pick(p.row.job));
  dots.filter(me).raise();
  const top = (k, n, by) => pts.filter((p) => p.row.level === k).sort((a, b) => by(b.row) - by(a.row)).slice(0, n), size = (r) => +r.e25, far = (r) => Math.abs(+r.pct);
  const named = [...new Set([...pts.filter(me), ...top('burnt', small ? 4 : 9, size), ...top('burnt', small ? 1 : 6, far), ...top('change', small ? 3 : 7, size), ...top('change', 1, far), ...(small ? [] : [...top('heat', 5, size), ...top('cool', 9, size), ...top('cool', 2, far), ...top('other', 4, size)])])];
  AJ.placeLabels(svg, named.map((p) => ({ x: p.x, y: p.y, r: Math.min(p.r, 12), dot: p, text: nm(p.row) })), named, [m.l + 2, m.t - 4, W - 2, H - m.b - 2], cap.selectAll('text').nodes());
});
dash.draw('oblist', (el) => {
  if (!ok(el, ['outlook'])) return;
  el.replaceChildren();
  const row = table(el, 'outlook', [['Job (US title)'], ['What AI could do', 1], ['US jobs to 2035', 1], ['US openings a year', 1], ['Employers to 2030'], ['Closest cooler job']]);
  rows().filter((r) => r.level === 'burnt').sort((a, b) => a.pct - b.pct).forEach((r) => row([[r.job], [f2(r.exposure), 'num'], [pc(r.pct), 'num'], [people(+r.open), 'num'], [r.wef === 'declining' ? 'Expected to shrink' : r.wef === 'growing' ? 'Expected to grow' : 'Not listed'], [r.moves ? r.moves.split('~')[0] : 'None close enough']]));
});

// ---------- openings ----------
dash.draw('oopen', (el) => {
  if (!ok(el, ['outlook'])) return;
  el.replaceChildren();
  const q = rows().filter((r) => EDU[r.edu] === S.oedu && (!S.oentry || +r.entry)).sort((a, b) => b.open - a.open).slice(0, 20), W = Math.max(320, el.clientWidth), small = W < 560, rowH = 24, top = 8, H = top + q.length * rowH + 28;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H), lw = Math.min(AJ.measure(svg, q.map(nm)), W * 0.42), right = small ? 62 : 130, x = d3.scaleLinear().domain([0, d3.max(q, (r) => +r.open)]).range([lw + 10, W - right]), tip = AJ.tip(el);
  const g = svg.append('g').selectAll('g').data(q).join('g').on('mousemove', (ev, r) => AJ.tipShow(el, tip, ev, [...tipFor(r), L('span', people(+r.open) + ' openings a year'), L('span', 'Median US salary: ' + money(r.pay))])).on('mouseleave', () => { tip.hidden = true; });
  const yy = (i) => top + i * rowH;
  g.append('rect').attr('x', 0).attr('width', W).attr('y', (r, i) => yy(i)).attr('height', rowH).style('fill', 'transparent');
  AJ.fit(g.append('text').attr('x', lw).attr('y', (r, i) => yy(i) + 16).attr('text-anchor', 'end').text(nm), lw);
  g.append('rect').attr('x', x(0)).attr('width', (r) => Math.max(1, x(+r.open) - x(0))).attr('y', (r, i) => yy(i) + 4).attr('height', rowH - 8).attr('rx', 2).style('fill', (r) => LV[r.level].color);
  g.append('text').attr('class', 'muted').attr('x', (r) => x(+r.open) + 6).attr('y', (r, i) => yy(i) + 16).style('font-size', '11px').text((r) => small ? pc(r.pct) : people(+r.open) + ', ' + pc(r.pct));
  svg.append('text').attr('class', 'muted').attr('x', W - 4).attr('y', H - 6).attr('text-anchor', 'end').text(small ? 'Openings a year; change to 2035 beside the bar' : 'US openings a year, 2025 to 2035. Beside each bar: change in the number of jobs');
});

// ---------- courses ----------
const jobMap = () => new Map(rows().map((r) => [r.job, r]));
dash.draw('ocourse', (el) => {
  if (!ok(el, ['outlook', 'out_courses'])) return;
  el.replaceChildren();
  const c = dash.data('out_courses').data, job = jobMap(), W = Math.max(320, el.clientWidth), small = W < 560, rowH = 22, top = 24, H = top + c.length * rowH + 28, svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const lw = Math.min(AJ.measure(svg, c.map((r) => r.course)), W * 0.38), right = small ? 48 : 60, sc = (v) => Math.sign(v) * Math.sqrt(Math.abs(v)), X = d3.scaleLinear().domain([sc(-17), sc(42)]).range([lw + 16, W - right]), x = (v) => X(sc(v)), rad = d3.scaleSqrt().domain([0, 4000]).range([2.5, small ? 8 : 11]), y = (i) => top + i * rowH + rowH / 2, tip = AJ.tip(el);
  const tk = small ? [-10, 0, 10, 40] : [-15, -5, 0, 5, 10, 20, 40];
  svg.append('g').attr('class', 'grid').selectAll('line').data(tk).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H - 24);
  svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', top - 4).attr('y2', H - 24).style('stroke', 'var(--color-fg)').style('stroke-opacity', 0.5);
  svg.append('g').attr('class', 'axis').selectAll('text').data(tk).join('text').attr('x', x).attr('y', 14).attr('text-anchor', 'middle').text((v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%');
  const g = svg.append('g').selectAll('g').data(c).join('g');
  AJ.fit(g.append('text').attr('x', lw).attr('y', (r, i) => y(i) + 4).attr('text-anchor', 'end').text((r) => r.course), lw);
  g.append('text').attr('class', 'muted').attr('x', W - 2).attr('y', (r, i) => y(i) + 4).attr('text-anchor', 'end').style('font-size', '11px').text((r) => pc(r.growth));
  const pts = c.flatMap((r, i) => r.list.split('|').map((n) => ({ r: job.get(n), c: r, i }))).sort((a, b) => b.r.e25 - a.r.e25);
  svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', (p) => x(+p.r.pct)).attr('cy', (p) => y(p.i)).attr('r', (p) => rad(+p.r.e25)).style('fill', (p) => LV[p.r.level].color).style('fill-opacity', 0.8).style('stroke', 'var(--color-bg)').style('stroke-width', 0.8)
    .on('mousemove', (ev, p) => AJ.tipShow(el, tip, ev, tipFor(p.r))).on('mouseleave', () => { tip.hidden = true; });
  svg.append('g').selectAll('line').data(c).join('line').attr('x1', (r) => x(r.growth)).attr('x2', (r) => x(r.growth)).attr('y1', (r, i) => y(i) - 9).attr('y2', (r, i) => y(i) + 9).style('stroke', 'var(--color-fg)').style('stroke-width', 2).style('pointer-events', 'none');
  svg.append('text').attr('class', 'muted').attr('x', W - 4).attr('y', H - 6).attr('text-anchor', 'end').text(small ? 'US jobs, 2025 to 2035 →' : 'Change in US jobs, 2025 to 2035. Black line and figure: all the course\'s jobs together');
});

// ---------- if your job is burnt: cooler jobs with close skills ----------
dash.draw('oways', (el) => {
  if (!ok(el, ['outlook'])) return;
  el.replaceChildren();
  const job = jobMap(), A = rows().filter((r) => r.level === 'burnt').sort((a, b) => a.pct - b.pct), W = Math.max(320, el.clientWidth), small = W < 560;
  const links = A.flatMap((r) => r.moves ? r.moves.split('|').slice(0, small ? 1 : 3).map((m) => { const [t, s] = m.split('~'); return { a: r, b: job.get(t), sim: +s }; }) : []), n = d3.rollup(links, (v) => v.length, (l) => l.b.job), left = small ? A.filter((r) => r.moves) : A;
  const ia = new Map(left.map((r, i) => [r.job, i])), B = [...n.keys()].map((k) => job.get(k)).sort((p, q) => d3.mean(links.filter((l) => l.b === p), (l) => ia.get(l.a.job)) - d3.mean(links.filter((l) => l.b === q), (l) => ia.get(l.a.job)));
  const rowH = 25, top = 26, H = top + Math.max(left.length, B.length) * rowH + 6, ya = (i) => top + (i + 0.5) * (H - top - 6) / left.length, yb = (i) => top + (i + 0.5) * (H - top - 6) / B.length, svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const lab = (r) => nm(r) + (small ? '' : ' (' + pc(r.pct) + ')'), wa = Math.min(AJ.measure(svg, left.map(lab)), W * 0.4), wb = Math.min(AJ.measure(svg, B.map(lab)), W * 0.4), x1 = wa + 14, x2 = W - wb - 14, ib = new Map(B.map((r, i) => [r.job, i])), tip = AJ.tip(el);
  svg.append('text').attr('x', wa).attr('y', 12).attr('text-anchor', 'end').style('font-weight', 600).text(small ? 'Likely burnt' : 'Most likely to get burnt'); svg.append('text').attr('x', x2 + 14).attr('y', 12).style('font-weight', 600).text(small ? 'Closest cooler' : 'Cooler jobs with close skills');
  const path = svg.append('g').attr('fill', 'none').selectAll('path').data(links).join('path').attr('d', (l) => { const p = ya(ia.get(l.a.job)), q = yb(ib.get(l.b.job)), c = (x1 + x2) / 2; return `M${x1},${p}C${c},${p} ${c},${q} ${x2},${q}`; }).style('stroke', (l) => LV[l.b.level].color).style('stroke-width', (l) => 1 + (l.sim - 0.6) * 22).style('stroke-opacity', 0.55);
  const on = (f) => path.style('stroke-opacity', (l) => !f || f(l) ? (f ? 0.95 : 0.55) : 0.08);
  const side = (data, x, yy, anchor, key) => { const g = svg.append('g').selectAll('g').data(data).join('g').on('mouseleave', () => { tip.hidden = true; on(null); }).on('mousemove', (ev, r) => { on((l) => l[key] === r); AJ.tipShow(el, tip, ev, [...tipFor(r), L('span', 'Median US salary: ' + money(r.pay))]); });
    g.append('circle').attr('cx', anchor === 'end' ? x1 - 5 : x2 + 5).attr('cy', (r, i) => yy(i)).attr('r', 4.5).style('fill', (r) => LV[r.level].color); AJ.fit(g.append('text').attr('x', x).attr('y', (r, i) => yy(i) + 4).attr('text-anchor', anchor).text(lab), anchor === 'end' ? wa : wb); };
  side(left, wa, ya, 'end', 'a'); side(B, x2 + 14, yb, 'start', 'b');
});

// ---------- where the sources disagree ----------
dash.draw('odis', (el) => {
  if (!ok(el, ['outlook'])) return;
  el.replaceChildren();
  const q = rows().filter((r) => r.wef).sort((a, b) => a.pct - b.pct), W = Math.max(320, el.clientWidth), small = W < 560, rowH = 24, top = 26, H = top + q.length * rowH + 28, svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const lw = Math.min(AJ.measure(svg, q.map(nm)), W * 0.42) + 18, x = d3.scaleLinear().domain([small ? -52 : -31, 36]).range([lw + 8, W - 46]), y = (i) => top + i * rowH, tip = AJ.tip(el), agree = (r) => r.wef === 'declining' ? +r.pct <= -1 : +r.pct >= 1, against = (r) => r.wef === 'declining' ? +r.pct >= 1 : +r.pct <= -1, col = (r) => agree(r) ? 'var(--color-fg-muted)' : against(r) ? '#e0a526' : 'var(--cds-chart-muted)';
  svg.append('g').attr('class', 'grid').selectAll('line').data([-20, -10, 10, 20, 30]).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H - 24); svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', top - 4).attr('y2', H - 24).style('stroke', 'var(--color-fg)').style('stroke-opacity', 0.5);
  svg.append('g').attr('class', 'axis').selectAll('text').data(small ? [-20, 0, 20] : [-20, -10, 0, 10, 20, 30]).join('text').attr('x', x).attr('y', 14).attr('text-anchor', 'middle').text((v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%');
  const g = svg.append('g').selectAll('g').data(q).join('g').on('mousemove', (ev, r) => AJ.tipShow(el, tip, ev, [...tipFor(r), L('span', 'Employers to 2030: expected to ' + (r.wef === 'declining' ? 'shrink' : 'grow'))])).on('mouseleave', () => { tip.hidden = true; });
  g.append('rect').attr('x', 0).attr('width', W).attr('y', (r, i) => y(i)).attr('height', rowH).style('fill', 'transparent');
  AJ.fit(g.append('text').attr('x', lw - 18).attr('y', (r, i) => y(i) + 16).attr('text-anchor', 'end').text(nm), lw - 18);
  g.append('text').attr('x', lw - 6).attr('y', (r, i) => y(i) + 16).attr('text-anchor', 'middle').style('font-size', '11px').style('fill', (r) => AJ.wefColor(r.wef)).text((r) => r.wef === 'declining' ? '▼' : '▲');
  g.append('rect').attr('x', (r) => Math.min(x(0), x(+r.pct))).attr('width', (r) => Math.max(1.5, Math.abs(x(+r.pct) - x(0)))).attr('y', (r, i) => y(i) + 5).attr('height', rowH - 10).attr('rx', 2).style('fill', col);
  g.append('text').attr('class', 'muted').attr('x', (r) => +r.pct < 0 ? x(+r.pct) - 4 : x(+r.pct) + 4).attr('y', (r, i) => y(i) + 16).attr('text-anchor', (r) => +r.pct < 0 ? 'end' : 'start').style('font-size', '11px').text((r) => pc(r.pct));
  svg.append('text').attr('class', 'muted').attr('x', W - 4).attr('y', H - 6).attr('text-anchor', 'end').text('Official projection: US jobs, 2025 to 2035');
});

// ---------- controls ----------
document.querySelectorAll('.aj .sw[data-lv]').forEach((s) => { s.style.background = LV[s.dataset.lv].color; });
const CH = { burnt: ['oburnt'], open: ['oopen', 'grow'], course: ['ocourse'], ways: ['oways'], new: ['njtk', 'nj', 'chance', 'others', 'nj2'], join: ['cvtk', 'cv'], score: ['odis', 'njscore'] };
press('data-oview', 'oview', (v) => {
  const b = document.querySelector('.aj [data-oview="' + v + '"]'), y0 = b.getBoundingClientRect().top; S.oview = v;
  document.querySelectorAll('.aj [data-out-note]').forEach((n) => { n.hidden = n.dataset.outNote !== v; });
  dash.draw('ointro'); window.scrollBy(0, b.getBoundingClientRect().top - y0); CH[v].forEach((n) => dash.draw(n));
});
press('data-oedu', 'oedu', (v) => { S.oedu = v; dash.draw('oopen'); });
document.querySelectorAll('.aj #o-entry').forEach((c) => c.addEventListener('change', () => { S.oentry = c.checked; dash.draw('oopen'); }));
if ((location.hash || '') === '#outlook') { const t = document.querySelector('.aj .tab[data-tab="outlook"]'); if (t) t.click(); }
})();
