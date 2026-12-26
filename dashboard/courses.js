// courses: how far to study, and plan A / plan B (For students and parents tab)
(function () {
const AJ = window.AJ;
const L = (t, s) => AJ.line(t, s);
const money = (v) => '$' + d3.format(',')(Math.round(v)), num = d3.format(','), f2 = d3.format('.2f'), f0 = d3.format('.0f');
const ii = (v) => [f0(v), 'num' + (+v >= 50 ? ' top' : '')]; // halfway or more in green
const ok = (el, ids) => { for (const id of ids) { const d = dash.data(id); if (d.status !== 'ok' || !d.data.length) { AJ.fail(el, d, 'the data for this chart'); return false; } } return true; };
const button = (sel, key, fn) => document.querySelectorAll('.aj [' + sel + ']').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.aj [' + sel + ']').forEach((x) => x.setAttribute('aria-pressed', x.dataset[key] === b.dataset[key] ? 'true' : 'false')); fn(b.dataset[key]);
}));
const table = (el, src, heads) => {
  const t = document.createElement('table'); t.setAttribute('data-source', src); t.setAttribute('data-row-key', 'job');
  const hr = t.createTHead().insertRow(); heads.forEach(([s, n]) => { const th = document.createElement('th'); th.textContent = s; if (n) th.className = 'num'; hr.appendChild(th); });
  const tb = t.createTBody(); el.appendChild(t);
  return (cells, cls) => { const tr = tb.insertRow(); if (cls) tr.className = cls; cells.forEach(([v, k, span]) => { const td = tr.insertCell(); td.textContent = v; if (k) td.className = k; if (span) td.colSpan = span; }); return tr; };
};
const HIGHS = ['High', 'Moderate', 'Minimal', 'Not exposed'];

// ---------- how far to study ----------
const LEVELS = [{ z: 2, name: 'School leaver', long: 'School leaver, some training on the job' }, { z: 3, name: 'Diploma or training', long: 'Diploma, training, apprenticeship' }, { z: 4, name: 'First degree', long: 'First degree' }, { z: 5, name: 'Postgraduate', long: 'Postgraduate study' }];
const zl = (z) => Math.max(2, +z), at = (jobs, z) => jobs.filter((r) => zl(r.zone) === z);
Object.assign(AJ.state, { lvx: 'pay', lv: 3, lvall: false, course: 'Accounting', abx: 'exposure' });
dash.calc('lv_sum', {
  title: 'Study level: salary, AI exposure and outlook',
  description: 'For each usual study level (O*NET job zones 1-2, 3, 4 and 5): US jobs, median salary and its middle half, average exposure score, highly exposed jobs, average II-Build and II-Assure, and jobs at 50 or more on each. Growing and shrinking come from the 75 dashboard jobs that have a job zone.',
  inputs: ['subjects', 'world_occ', 'nearest_jobs'],
  fn: (jobs, occ, near) => {
    const zone = new Map(near.map((r) => [r.job, zl(r.zone)]));
    return LEVELS.map(({ z, name }) => { const g = at(jobs, z), p = g.map((r) => +r.pay).sort(d3.ascending), w = occ.filter((o) => zone.get(o.occupation) === z);
      return { zone: z, level: name, jobs: g.length, pay: d3.median(p), q1: d3.quantile(p, 0.25), q3: d3.quantile(p, 0.75), exposure: d3.mean(g, (r) => +r.exposure), high: g.filter((r) => r.band === 'High').length,
        ii_build: d3.mean(g, (r) => +r.ii_build), ii_assure: d3.mean(g, (r) => +r.ii_assure), b50: g.filter((r) => +r.ii_build >= 50).length, a50: g.filter((r) => +r.ii_assure >= 50).length,
        listed: w.length, growing: w.filter((o) => o.wef === 'growing').length, declining: w.filter((o) => o.wef === 'declining').length }; });
  }
});
dash.calc('lv_tk', {
  title: 'Study level: key takeaways',
  description: 'Median salary, average exposure and highly exposed jobs by study level; diploma-level jobs that pay at least as much as the typical first-degree job and how many of those have little or no exposure; postgraduate jobs that pay less than it.',
  inputs: ['subjects', 'lv_sum'],
  fn: (jobs, s) => {
    const o = {}; s.forEach((r) => { const k = 'z' + r.zone; o[k + 'p'] = r.pay; o[k + 'e'] = r.exposure; o[k + 'h'] = r.high; o[k + 'n'] = r.jobs; o[k + 'd'] = r.declining; o[k + 'w'] = r.listed; o[k + 'b'] = r.b50; o[k + 'a'] = r.a50; });
    const up = at(jobs, 3).filter((r) => +r.pay >= o.z4p); o.up = up.length; o.uplow = up.filter((r) => r.band === 'Minimal' || r.band === 'Not exposed').length; o.pgless = at(jobs, 5).filter((r) => +r.pay < o.z4p).length;
    return [o];
  }
});
[['l-p2', 'z2p', num], ['l-p3', 'z3p', num], ['l-p4', 'z4p', num], ['l-p5', 'z5p', num], ['l-e2', 'z2e', f2], ['l-e3', 'z3e', f2], ['l-e4', 'z4e', f2], ['l-e5', 'z5e', f2], ['l-h4', 'z4h'], ['l-n4', 'z4n'], ['l-h3', 'z3h'], ['l-n3', 'z3n'], ['l-n3b', 'z3n'],
 ['l-up', 'up'], ['l-uplow', 'uplow'], ['l-pgless', 'pgless'], ['l-n5', 'z5n'], ['l-d2', 'z2d'], ['l-w2', 'z2w'], ['l-d4', 'z4d'], ['l-w4', 'z4w'], ['l-b2', 'z2b'], ['l-b3', 'z3b'], ['l-b4', 'z4b'], ['l-a3', 'z3a'], ['l-a4', 'z4a'], ['l-n4b', 'z4n'], ['l-n3c', 'z3n'],
 ['k-dip', 'up'], ['k-dipn', 'z3n'], ['k-diplow', 'uplow'], ['t-dip', 'up'], ['t-dipn', 'z3n'], ['t-diplow', 'uplow'], ['t-pg', 'pgless'], ['t-pgn', 'z5n']].forEach(([n, f, m]) => AJ.val(n, 'lv_tk', f, m));

dash.draw('lvchart', (el) => {
  if (!ok(el, ['subjects', 'lv_sum'])) return;
  el.replaceChildren();
  const jobs = dash.data('subjects').data, sum = dash.data('lv_sum').data, pay = AJ.state.lvx === 'pay', X = AJ.ACROSS[AJ.state.lvx], k = pay ? 'pay' : X.f, isx = k === 'exposure', W = Math.max(320, el.clientWidth), small = W < 560, r = small ? 2.4 : 3.8, lw = small ? 0 : 150, top = 26;
  const v = jobs.map((q) => +q[k]), x = (pay ? d3.scaleLog() : d3.scaleLinear()).domain(pay ? [d3.min(v) * 0.95, d3.max(v) * 1.06] : isx ? [d3.min(v) - 0.02, d3.max(v) + 0.02] : [0, 100]).range([lw + 12, W - 14]);
  const svg = d3.select(el).append('svg'), rows = []; let y0 = top;
  sum.forEach((s) => { // pack the dots: each goes as close to the row's middle as it can without touching another
    const put = []; at(jobs, s.zone).map((q) => ({ q, x: x(+q[k]) })).sort((a, b) => a.x - b.x).forEach((p) => {
      const near = put.filter((o) => p.x - o.x < 2 * r); let best = 0;
      for (let i = 0; i < 400; i++) { const c = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * r * 0.5; if (near.every((o) => (o.x - p.x) ** 2 + (o.o - c) ** 2 >= (2 * r) ** 2 * 0.98)) { best = c; break; } }
      p.o = best; put.push(p);
    });
    const half = Math.max(small ? 24 : 26, d3.max(put, (p) => Math.abs(p.o)) + r + 6), cap = small ? 18 : 4; rows.push({ s, put, y: y0 + cap + half, half, t: y0, h: cap + half * 2 }); y0 += cap + half * 2 + 6;
  });
  const H = y0 + 26; svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const tk = (pay ? [20000, 30000, 50000, 75000, 100000, 150000, 200000, 300000, 400000] : x.ticks(small ? 5 : 8)).filter((t) => t >= x.domain()[0] && t <= x.domain()[1] && !(small && [75000, 150000, 300000].includes(t)));
  svg.append('g').selectAll('rect').data(rows).join('rect').attr('class', 'clickable').attr('x', 0).attr('width', W).attr('y', (q) => q.t).attr('height', (q) => q.h).attr('rx', 4).style('fill', (q) => q.s.zone === AJ.state.lv ? 'var(--color-border-line)' : 'transparent').style('fill-opacity', 0.4).on('click', (ev, q) => AJ.selLevel(q.s.zone));
  svg.append('g').attr('class', 'grid').selectAll('line').data(tk).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H - 24);
  svg.append('g').attr('class', 'axis').selectAll('text').data(tk).join('text').attr('x', x).attr('y', 14).attr('text-anchor', 'middle').text((t) => pay ? '$' + t / 1000 + 'k' : X.fmt(t));
  svg.append('text').attr('class', 'muted').attr('x', W - 14).attr('y', H - 6).attr('text-anchor', 'end').text(pay ? 'Median US salary (each gridline is a bigger step) →' : X.axis);
  if (!pay && !isx) { svg.append('line').attr('x1', x(50)).attr('x2', x(50)).attr('y1', top - 4).attr('y2', H - 24).style('stroke', 'var(--color-fg)').style('stroke-dasharray', '4 3').style('stroke-opacity', 0.6); }
  const lab = svg.append('g').style('pointer-events', 'none');
  rows.forEach((q) => { const g = lab.append('text').attr('x', small ? 6 : 8).attr('y', small ? q.t + 13 : q.y - 2).style('font-weight', 600).text(q.s.level); if (small) g.append('tspan').attr('class', 'muted').style('font-weight', 400).text('  ' + q.s.jobs + ' jobs'); else lab.append('text').attr('class', 'muted').attr('x', 8).attr('y', q.y + 14).style('font-size', '11px').text(q.s.jobs + ' jobs'); });
  const tip = AJ.tip(el), next = sum.find((s) => s.zone === AJ.state.lv + 1), dots = rows.flatMap((q) => q.put.map((p) => ({ ...p, y: q.y + p.o, s: q.s }))), beat = (p) => pay && next && p.s.zone === AJ.state.lv && +p.q.pay >= next.pay;
  svg.append('g').selectAll('circle').data(dots).join('circle').attr('class', 'clickable').attr('cx', (p) => p.x).attr('cy', (p) => p.y).attr('r', r).style('fill', (p) => AJ.bandColor(p.q.band)).style('stroke', (p) => beat(p) ? 'var(--color-fg)' : 'var(--color-bg)').style('stroke-width', (p) => beat(p) ? 1.6 : 0.6)
    .on('click', (ev, p) => AJ.selLevel(p.s.zone)).on('mouseleave', () => { tip.hidden = true; })
    .on('mousemove', (ev, p) => AJ.tipShow(el, tip, ev, [L('b', p.q.job), L('span', 'Median US salary: ' + money(p.q.pay)), L('span', 'Exposure to AI tools: ' + p.q.band + ' (score ' + f2(p.q.exposure) + ')'), L('span', 'II-Build ' + f0(p.q.ii_build) + ', II-Assure ' + f0(p.q.ii_assure)), L('span', 'Usual study level: ' + p.s.level)]));
  const m = svg.append('g').style('pointer-events', 'none');
  rows.forEach((q) => { const c = x(q.s[k]); m.append('line').attr('x1', c).attr('x2', c).attr('y1', q.y - q.half + 2).attr('y2', q.y + q.half - 2).style('stroke', 'var(--color-fg)').style('stroke-width', 2.5);
    m.append('text').attr('class', 'halo').attr('x', c + 5).attr('y', q.y - q.half + 11).style('font-size', '12px').style('font-weight', 600).text(pay ? money(q.s.pay) : X.fmt(q.s[k])); });
});
dash.draw('lvsum', (el) => {
  if (!ok(el, ['lv_sum'])) return;
  el.replaceChildren();
  const row = table(el, 'lv_sum', [['Usual study level'], ['Jobs', 1], ['Median US salary', 1], ['Middle half of jobs'], ['Average exposure score', 1], ['Highly exposed', 1], ['II-Build 50+', 1], ['II-Assure 50+', 1], ['Expected to shrink*'], ['Expected to grow*']]);
  dash.data('lv_sum').data.forEach((s) => { const tr = row([[s.level], [s.jobs, 'num'], [money(s.pay), 'num'], [money(s.q1) + ' to ' + money(s.q3)], [f2(s.exposure), 'num'], [s.high + ' (' + Math.round(s.high / s.jobs * 100) + '%)', 'num'], [s.b50 + ' (' + Math.round(s.b50 / s.jobs * 100) + '%)', 'num'], [s.a50 + ' (' + Math.round(s.a50 / s.jobs * 100) + '%)', 'num'], [s.declining + ' of ' + s.listed, s.declining ? 'down' : ''], [s.growing + ' of ' + s.listed, s.growing ? 'up' : '']]);
    tr.style.cursor = 'pointer'; tr.addEventListener('click', () => AJ.selLevel(s.zone)); });
});
AJ.selLevel = (z) => { AJ.state.lv = z; AJ.state.lvall = false; ['lvchart', 'lvpick', 'lvtab'].forEach((n) => dash.draw(n)); };
dash.draw('lvpick', (el) => {
  const d = dash.data('lv_sum'); el.replaceChildren(); if (d.status !== 'ok') return;
  el.className = 'controls';
  const lab = document.createElement('label'), s = document.createElement('select'); lab.className = 'ctl'; s.className = 'dash-select'; s.setAttribute('aria-label', 'Study level');
  LEVELS.forEach((l) => { const o = document.createElement('option'); o.value = l.z; o.textContent = l.long; o.selected = l.z === AJ.state.lv; s.appendChild(o); });
  s.addEventListener('change', () => AJ.selLevel(+s.value)); lab.append(L('span', 'Study level'), s); el.appendChild(lab);
  const me = d.data.find((r) => r.zone === AJ.state.lv), next = d.data.find((r) => r.zone === AJ.state.lv + 1), n = next ? at(dash.data('subjects').data, me.zone).filter((r) => +r.pay >= next.pay).length : 0;
  const p = L('span', next ? n + ' of ' + me.jobs + ' jobs pay at least as much as the typical job one level up (' + money(next.pay) + ').' : 'This is the highest level.'); p.className = 'note'; el.appendChild(p);
});
dash.draw('lvtab', (el) => {
  if (!ok(el, ['subjects', 'lv_sum'])) return;
  el.replaceChildren();
  const next = dash.data('lv_sum').data.find((r) => r.zone === AJ.state.lv + 1), a = at(dash.data('subjects').data, AJ.state.lv).sort((p, q) => q.pay - p.pay);
  const row = table(el, 'subjects', [['Job (US title), highest salary first'], ['Median US salary', 1], ['Exposure to AI tools'], ['II-Build', 1], ['II-Assure', 1], ['Against the typical job one level up']]);
  (AJ.state.lvall ? a : a.slice(0, 12)).forEach((r) => row([[r.job], [money(r.pay), 'num'], [r.band + ' (' + f2(r.exposure) + ')'], ii(r.ii_build), ii(r.ii_assure), [!next ? '—' : +r.pay >= next.pay ? 'Pays as much or more' : 'Pays less', next && +r.pay >= next.pay ? 'up' : '']]));
  if (a.length > 12) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = AJ.state.lvall ? 'Show the first 12' : 'Show all ' + a.length + ' jobs'; b.addEventListener('click', () => { AJ.state.lvall = !AJ.state.lvall; dash.draw('lvtab'); }); el.appendChild(b); }
});
button('data-abx', 'abx', (v) => { AJ.state.abx = v; dash.draw('abmap'); });
button('data-lvx', 'lvx', (v) => { AJ.state.lvx = v; dash.draw('lvchart'); });

// ---------- plan A, plan B ----------
const CLOSE = 0.7;
const split = (rows, c) => { const g = rows.filter((r) => r.course === c); return { A: g.filter((r) => r.plan === 'A').sort((p, q) => q.pay - p.pay), B: g.filter((r) => r.plan === 'B' && +r.sim >= CLOSE), weak: g.filter((r) => r.plan === 'B' && +r.sim < CLOSE) }; };
dash.calc('crs_sum', {
  title: 'Courses: plan A jobs and close other jobs',
  description: 'For each course: the jobs the official US table links to it (plan A), their median salary, average exposure score, II-Build and II-Assure, and the jobs outside it with a likeness of 0.7 or more that need no more study (plan B), with how many of those are less exposed than plan A on average.',
  inputs: ['courses'],
  fn: (rows) => [...new Set(rows.map((r) => r.course))].map((c) => { const { A, B } = split(rows, c), e = d3.mean(A, (r) => +r.exposure);
    return { course: c, group: A[0].group, a: A.length, pay: d3.median(A, (r) => +r.pay), exposure: e, ii_build: d3.mean(A, (r) => +r.ii_build), ii_assure: d3.mean(A, (r) => +r.ii_assure), doors: B.length, b_pay: B.length ? d3.median(B, (r) => +r.pay) : null, b_exposure: B.length ? d3.mean(B, (r) => +r.exposure) : null, lower: B.filter((r) => +r.exposure < e).length }; })
});
dash.calc('crs_tk', {
  title: 'Plan A, plan B: key takeaways',
  description: 'Close other jobs for selected courses, courses with one or none, and the typical number for courses whose plan A jobs are less or more exposed than the average degree-level job.',
  inputs: ['crs_sum', 'subjects'],
  fn: (s, jobs) => {
    const g = (c) => s.find((r) => r.course === c) || {}, typ = d3.mean(jobs.filter((r) => +r.zone >= 4), (r) => +r.exposure), eng = ['Mechanical engineering', 'Electrical engineering', 'Chemical engineering'].map(g), med = (a) => d3.median(a, (r) => r.doors);
    return [{ n: s.length, typ, typ_b: d3.mean(jobs.filter((r) => +r.zone >= 4), (r) => +r.ii_build), typ_a: d3.mean(jobs.filter((r) => +r.zone >= 4), (r) => +r.ii_assure),
      eb_lo: d3.min(eng, (r) => r.ii_build), eb_hi: d3.max(eng, (r) => r.ii_build), law_a: g('Law').ii_assure, arc_a: g('Architecture').ii_assure, pha_a: g('Pharmacy').ii_assure, stat: g('Statistics').doors, data: g('Data science').doors, one: s.filter((r) => r.doors <= 1).length, lo: med(s.filter((r) => r.exposure < typ)), hi: med(s.filter((r) => r.exposure >= typ)), eng_lo: d3.min(eng, (r) => r.doors), eng_hi: d3.max(eng, (r) => r.doors),
      fin_l: g('Finance & banking').lower, fin: g('Finance & banking').doors, acc_l: g('Accounting').lower, acc: g('Accounting').doors, acc_a: g('Accounting').pay, acc_b: g('Accounting').b_pay }];
  }
});
[['p-stat', 'stat'], ['p-data', 'data'], ['p-one', 'one'], ['p-n', 'n'], ['p-lo', 'lo'], ['p-hi', 'hi'], ['p-el', 'eng_lo'], ['p-eh', 'eng_hi'], ['p-finl', 'fin_l'], ['p-fin', 'fin'], ['p-accl', 'acc_l'], ['p-acc', 'acc'], ['p-acca', 'acc_a', num], ['p-accb', 'acc_b', num], ['p-eb1', 'eb_lo', f0], ['p-eb2', 'eb_hi', f0], ['p-lawa', 'law_a', f0], ['p-arca', 'arc_a', f0], ['p-phaa', 'pha_a', f0]].forEach(([n, f, m]) => AJ.val(n, 'crs_tk', f, m));

AJ.selCourse = (c) => { AJ.state.course = c; ['abpick', 'abline', 'abnet', 'abtab', 'abmap'].forEach((n) => dash.draw(n)); };
dash.draw('abpick', (el) => {
  const d = dash.data('crs_sum'); el.replaceChildren(); if (d.status !== 'ok') return;
  el.className = 'controls';
  const lab = document.createElement('label'), s = document.createElement('select'); lab.className = 'ctl'; s.className = 'dash-select'; s.setAttribute('aria-label', 'Pick a course');
  d3.group(d.data, (r) => r.group).forEach((rs, g) => { const og = document.createElement('optgroup'); og.label = g; rs.forEach((r) => { const o = document.createElement('option'); o.value = r.course; o.textContent = r.course; o.selected = r.course === AJ.state.course; og.appendChild(o); }); s.appendChild(og); });
  s.addEventListener('change', () => AJ.selCourse(s.value)); lab.append(L('span', 'Pick a course'), s); el.appendChild(lab);
});
dash.draw('abline', (el) => {
  const d = dash.data('crs_sum'); if (d.status !== 'ok') { el.textContent = '—'; return; }
  const r = d.data.find((q) => q.course === AJ.state.course), j = (n) => n + (n === 1 ? ' job' : ' jobs');
  el.textContent = r.course + '. Plan A: ' + j(r.a) + ', median US salary ' + money(r.pay) + ', average exposure ' + f2(r.exposure) + ', II-Build ' + f0(r.ii_build) + ', II-Assure ' + f0(r.ii_assure) + '. Plan B: ' + (r.doors ? j(r.doors) + ' with close skills and no longer study, median US salary ' + money(r.b_pay) + ', average exposure ' + f2(r.b_exposure) + '; ' + r.lower + (r.lower === 1 ? ' is' : ' are') + ' less exposed than plan A.' : 'no job on this list is close enough without further study.');
});
dash.draw('abnet', (el) => {
  if (!ok(el, ['courses', 'crs_sum'])) return;
  el.replaceChildren();
  const W = Math.max(320, el.clientWidth), small = W < 560, { A, B, weak } = split(dash.data('courses').data, AJ.state.course), full = [...B, ...weak].sort((p, q) => q.sim - p.sim), cut = small ? 10 : 14, b = full.slice(0, cut), via = (r) => r.via.split('|').filter(Boolean);
  // order plan A by where its links go, so that fewer lines cross
  const mid = (a) => { const i = b.map((r, n) => via(r).includes(a.job) ? n : -1).filter((n) => n >= 0); return i.length ? d3.mean(i) : 99; }, a = A.slice().sort((p, q) => mid(p) - mid(q));
  const rowH = 28, top = 34, n = Math.max(a.length, b.length, 3), H = top + n * rowH + (full.length > cut ? 22 : 6), lw = W * (small ? 0.4 : 0.36), xa = lw, xb = W - lw, ya = (i) => top + (n - a.length) * rowH / 2 + i * rowH + rowH / 2, yb = (i) => top + (n - Math.max(1, b.length)) * rowH / 2 + i * rowH + rowH / 2;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H), tip = AJ.tip(el), head = (x, an, s) => svg.append('text').attr('x', x).attr('y', 14).attr('text-anchor', an).style('font-weight', 600).text(s);
  head(xa + 6, 'end', small ? 'Plan A' : 'Plan A: jobs this course leads to'); head(xb - 6, 'start', small ? 'Plan B' : 'Plan B: other jobs with close skills');
  const links = b.flatMap((r, j) => via(r).map((v) => ({ i: a.findIndex((q) => q.job === v), j, r }))).filter((l) => l.i >= 0);
  const line = svg.append('g').attr('fill', 'none').selectAll('path').data(links).join('path').attr('d', (l) => { const m = (xa + xb) / 2; return `M${xa + 8},${ya(l.i)}C${m},${ya(l.i)} ${m},${yb(l.j)} ${xb - 8},${yb(l.j)}`; })
    .style('stroke', (l) => AJ.bandColor(l.r.band)).style('stroke-width', (l) => +l.r.sim >= CLOSE ? 2 + (l.r.sim - CLOSE) * 14 : 1.5).style('stroke-dasharray', (l) => +l.r.sim >= CLOSE ? null : '4 3').style('stroke-opacity', 0.55);
  const nodes = [...a.map((r, i) => ({ r, x: xa, y: ya(i), A: true, i })), ...b.map((r, j) => ({ r, x: xb, y: yb(j), j }))];
  const joined = (p, q) => p === q || links.some((l) => p.A ? l.i === p.i && !q.A && l.j === q.j : l.j === p.j && q.A && l.i === q.i);
  const g = svg.append('g').selectAll('g').data(nodes).join('g').on('mouseleave', () => { tip.hidden = true; line.style('stroke-opacity', 0.55); g.style('opacity', 1); })
    .on('mouseenter', (ev, p) => { line.style('stroke-opacity', (l) => (p.A ? l.i === p.i : l.j === p.j) ? 0.9 : 0.08); g.style('opacity', (q) => joined(p, q) ? 1 : 0.35); })
    .on('mousemove', (ev, p) => AJ.tipShow(el, tip, ev, [L('b', p.r.job), L('span', 'Median US salary: ' + money(p.r.pay)), L('span', 'Exposure to AI tools: ' + p.r.band + ' (score ' + f2(p.r.exposure) + ')'), L('span', 'II-Build ' + f0(p.r.ii_build) + ', II-Assure ' + f0(p.r.ii_assure)), ...(p.A ? [] : [L('span', 'Closest to: ' + via(p.r)[0] + ' (likeness ' + f2(p.r.sim) + (+p.r.sim >= CLOSE ? ')' : ', weak)'))])]));
  g.append('rect').attr('x', (p) => p.A ? 0 : p.x - 8).attr('width', lw + 8).attr('y', (p) => p.y - rowH / 2).attr('height', rowH).style('fill', 'transparent');
  g.append('circle').attr('cx', (p) => p.x).attr('cy', (p) => p.y).attr('r', 7).style('fill', (p) => AJ.bandColor(p.r.band)).style('stroke', (p) => Math.max(p.r.ii_build, p.r.ii_assure) >= 50 ? 'var(--color-ok)' : 'none').style('stroke-width', 2.5);
  const t = g.append('text').attr('x', (p) => p.x + (p.A ? -12 : 12)).attr('y', (p) => p.y + (small ? -1 : 0)).attr('text-anchor', (p) => p.A ? 'end' : 'start').style('font-size', small ? '10.5px' : '12px').text((p) => p.r.job); AJ.fit(t, lw - 14);
  g.append('text').attr('class', 'muted').attr('x', (p) => p.x + (p.A ? -12 : 12)).attr('y', (p) => p.y + 12).attr('text-anchor', (p) => p.A ? 'end' : 'start').style('font-size', '10.5px').text((p) => money(p.r.pay) + (p.A || +p.r.sim >= CLOSE ? '' : ' · weak match'));
  if (!b.length) svg.append('text').attr('class', 'muted').attr('x', xb - 6).attr('y', yb(0)).style('font-size', '12px').text(small ? 'No close match' : 'No close match without further study');
  if (full.length > cut) svg.append('text').attr('class', 'muted').attr('x', xb + 12).attr('y', H - 6).style('font-size', '11px').text('and ' + (full.length - cut) + ' more in the table');
});
dash.draw('abtab', (el) => {
  if (!ok(el, ['courses'])) return;
  el.replaceChildren();
  const { A, B, weak } = split(dash.data('courses').data, AJ.state.course), Z = { 5: 'Postgraduate', 4: 'First degree', 3: 'Diploma or training' };
  const row = table(el, 'courses', [['Job (US title)'], ['Median US salary', 1], ['Exposure to AI tools'], ['II-Build', 1], ['II-Assure', 1], ['Usual study level'], ['Close to'], ['Likeness', 1], ['On O*NET\u2019s related list']]);
  const put = (r) => row([[r.job], [money(r.pay), 'num'], [r.band + ' (' + f2(r.exposure) + ')'], ii(r.ii_build), ii(r.ii_assure), [Z[r.zone]], [r.via ? r.via.split('|').slice(0, 2).join('; ') : '—'], [r.plan === 'A' ? '—' : f2(r.sim) + (+r.sim >= CLOSE ? '' : ' (weak)'), 'num'], [r.plan === 'A' ? '—' : r.onet ? 'Yes' : 'No']]);
  row([['Plan A: jobs that ' + AJ.state.course + ' leads to', 'sub', 9]]); A.forEach(put);
  if (B.length) { row([['Plan B: other jobs with close skills', 'sub', 9]]); B.forEach(put); }
  if (weak.length) { row([['Next closest, but the match is weak', 'sub', 9]]); weak.forEach(put); }
});
dash.draw('abmap', (el) => {
  if (!ok(el, ['crs_sum', 'crs_tk'])) return;
  el.replaceChildren();
  const rows = dash.data('crs_sum').data, X = AJ.ACROSS[AJ.state.abx], k = X.f, isx = k === 'exposure', tk0 = dash.data('crs_tk').data[0], typ = isx ? tk0.typ : k === 'ii_build' ? tk0.typ_b : tk0.typ_a, W = Math.max(320, el.clientWidth), small = W < 560, H = small ? 480 : Math.min(640, W * 0.58), m = { l: 34, r: 14, t: 30, b: 44 }, sel = AJ.state.course;
  const x = d3.scaleLinear().domain(isx ? [0.1, 0.62] : [0, 100]).range([m.l + 6, W - m.r]), y = d3.scaleLinear().domain([-1.2, d3.max(rows, (r) => r.doors) + 1.5]).range([H - m.b, m.t]), svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const xt = isx ? [0.1, 0.2, 0.3, 0.4, 0.5, 0.6] : [0, 20, 40, 60, 80, 100], yt = [0, 5, 10, 15, 20, 25].filter((v) => v <= y.domain()[1]);
  const gr = svg.append('g').attr('class', 'grid'); gr.selectAll('.x').data(xt).join('line').attr('x1', x).attr('x2', x).attr('y1', m.t).attr('y2', H - m.b); gr.selectAll('.y').data(yt).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y);
  const ax = svg.append('g').attr('class', 'axis'); ax.selectAll('.x').data(xt).join('text').attr('x', x).attr('y', H - m.b + 16).attr('text-anchor', 'middle').text(X.fmt); ax.selectAll('.y').data(yt).join('text').attr('x', m.l - 6).attr('y', (v) => y(v) + 4).attr('text-anchor', 'end').text(String);
  svg.append('line').attr('x1', x(typ)).attr('x2', x(typ)).attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--color-fg)').style('stroke-dasharray', '4 3').style('stroke-opacity', 0.6);
  const cap = svg.append('g'), c = (tx, ty, an, s) => cap.append('text').attr('class', 'muted').attr('x', tx).attr('y', ty).attr('text-anchor', an).style('font-size', '11px').text(s);
  c(0, 12, 'start', '↑ Close other jobs (plan B)'); c(W - m.r, H - 6, 'end', small ? X.axis.replace(/ \(.*\)/, '') : 'Plan A jobs: ' + X.axis[0].toLowerCase() + X.axis.slice(1)); c(m.l + 8, m.t + 13, 'start', small ? 'Many doors' : 'Many doors, ' + X.lo); if (!small) c(W - m.r - 6, m.t + 13, 'end', 'Many doors, ' + X.hi);
  const pts = rows.map((r) => ({ row: r, x: x(r[k]), y: y(r.doors), r: r.course === sel ? 9 : 6 })), tip = AJ.tip(el);
  svg.append('g').selectAll('circle').data(pts).join('circle').attr('class', 'clickable').attr('cx', (p) => p.x).attr('cy', (p) => p.y).attr('r', (p) => p.r).style('fill', (p) => p.row.course === sel ? 'var(--color-fg)' : '#4a7fc1').style('fill-opacity', 0.8).style('stroke', 'var(--color-bg)')
    .on('mousemove', (ev, p) => AJ.tipShow(el, tip, ev, [L('b', p.row.course), L('span', 'Plan A: ' + p.row.a + (p.row.a === 1 ? ' job' : ' jobs') + ', average exposure ' + f2(p.row.exposure)), L('span', 'II-Build ' + f0(p.row.ii_build) + ', II-Assure ' + f0(p.row.ii_assure)), L('span', 'Close other jobs: ' + p.row.doors), L('span', 'Median US salary, plan A: ' + money(p.row.pay))])).on('mouseleave', () => { tip.hidden = true; })
    .on('click', (ev, p) => AJ.selCourse(p.row.course));
  const lab = pts.slice().sort((p, q) => (q.row.course === sel) - (p.row.course === sel) || q.row.doors - p.row.doors).map((p) => ({ x: p.x, y: p.y, r: p.r, dot: p, text: small ? p.row.course.replace(/ \(.*| & .*| engineering| medicine/, '') : p.row.course }));
  AJ.placeLabels(svg, lab, pts, [m.l + 2, m.t + 16, W - 2, H - m.b - 2], cap.selectAll('text').nodes());
});

// show one chart, its notes and its takeaways
button('data-eduview', 'eduview', (v) => {
  const b = document.querySelector('.aj [data-eduview="' + v + '"]'), y0 = b.getBoundingClientRect().top;
  document.querySelectorAll('.aj [data-edu-note]').forEach((n) => { n.hidden = n.dataset.eduNote !== v; });
  window.scrollBy(0, b.getBoundingClientRect().top - y0);
  document.querySelectorAll('#edu .chart[data-draw]').forEach((n) => { if (!n.closest('[hidden]')) dash.draw(n.dataset.draw); });
});
})();
