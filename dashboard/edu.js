// edu: "For students and parents" tab
(function () {
const AJ = window.AJ;
const L = (t, s) => AJ.line(t, s);
AJ.state.strack = AJ.state.strack || 'build';
AJ.state.fsel = AJ.state.fsel || null;

AJ.fieldJobs = () => {
  const occ = new Map((dash.data('world_occ').data || []).map((r) => [r.occupation, r]));
  return (dash.data('study_fields').data || []).filter((r) => r.occupation && occ.has(r.occupation))
    .map((r) => Object.assign({}, occ.get(r.occupation), { field: r.field, ge_pct: +r.ge_pct }));
};

dash.calc('field_sum', {
  title: 'Fields of study: jobs, AI exposure and AI readiness',
  description: 'For each field of study, the graduate jobs mapped to it: how many are highly exposed, how many employers expect to grow or shrink, the median II scores, and MOHE\'s 2024 graduate employment rate.',
  inputs: ['study_fields', 'world_occ'],
  fn: (fields, occ) => {
    const byOcc = new Map(occ.map((r) => [r.occupation, r]));
    const names = [...new Set(fields.map((r) => r.field))];
    return names.map((f) => {
      const fr = fields.filter((r) => r.field === f);
      const jobs = fr.filter((r) => r.occupation && byOcc.has(r.occupation)).map((r) => byOcc.get(r.occupation));
      const sc = jobs.filter((r) => AJ.has(r.ii_build));
      return { field: f, ge_pct: +fr[0].ge_pct, ge_total: +fr[0].ge_total, jobs: jobs.length,
        high: jobs.filter((r) => r.band === 'High').length, growing: jobs.filter((r) => r.wef === 'growing').length, declining: jobs.filter((r) => r.wef === 'declining').length,
        med_build: sc.length ? Math.round(d3.median(sc, (r) => +r.ii_build)) : null, med_assure: sc.length ? Math.round(d3.median(sc, (r) => +r.ii_assure)) : null };
    });
  }
});
dash.calc('edu_tk', {
  title: 'Students and parents: headline figures',
  description: 'Range of 2024 graduate employment rates across fields, highly exposed jobs in business, administration and law, and which fields have the highest median II-Build and II-Assure.',
  inputs: ['field_sum'],
  fn: (rows) => {
    const r = rows.filter((x) => x.ge_total > 100);
    const lo = d3.least(r, (x) => x.ge_pct), hi = d3.greatest(r, (x) => x.ge_pct);
    const sc = rows.filter((x) => x.med_build !== null);
    const biz = rows.find((x) => /^business/i.test(x.field));
    return [{ biz_high: biz ? biz.high : null, biz_n: biz ? biz.jobs : null, ge_lo: lo ? lo.ge_pct : null, ge_hi: hi ? hi.ge_pct : null, ge_lo_f: lo ? lo.field : null, ge_hi_f: hi ? hi.field : null,
      top_build: sc.length ? d3.greatest(sc, (x) => x.med_build).field : null, top_assure: sc.length ? d3.greatest(sc, (x) => x.med_assure).field : null }];
  }
});
AJ.val('s-bh', 'edu_tk', 'biz_high'); AJ.val('s-bn', 'edu_tk', 'biz_n');
AJ.val('s-lo', 'edu_tk', 'ge_lo', (v) => d3.format('.1f')(v)); AJ.val('s-hi', 'edu_tk', 'ge_hi', (v) => d3.format('.1f')(v));
AJ.val('e-lof', 'edu_tk', 'ge_lo_f', (v) => v.toLowerCase());
AJ.val('e-hif', 'edu_tk', 'ge_hi_f', (v) => v.toLowerCase());

AJ.selField = (f) => {
  AJ.state.fsel = f;
  document.querySelectorAll('[data-clear="edu"]').forEach((b) => { b.disabled = !f; });
  ['fieldstrip', 'fieldtable', 'fsel'].forEach((n) => dash.draw(n));
};

dash.draw('fsel', (el) => {
  const n = AJ.fieldJobs().filter((r) => !AJ.state.fsel || r.field === AJ.state.fsel).length;
  el.textContent = AJ.state.fsel ? AJ.state.fsel + ' (' + n + (n === 1 ? ' job)' : ' jobs)') : 'all fields (' + n + ' job links)';
});

dash.draw('fieldstrip', (el) => {
  const d = dash.data('field_sum');
  if (d.status !== 'ok' || dash.data('world_occ').status !== 'ok') { AJ.fail(el, d, 'the field data'); return; }
  el.replaceChildren();
  const k = AJ.state.strack === 'build' ? 'ii_build' : 'ii_assure', mk = AJ.state.strack === 'build' ? 'med_build' : 'med_assure';
  const jobs = AJ.fieldJobs();
  const fields = d.data.slice().sort((a, b) => (b[mk] === null ? -1 : b[mk]) - (a[mk] === null ? -1 : a[mk]));
  const ge = AJ.state.country === 'MYS';
  const W = Math.max(320, el.clientWidth), narrow = W < 560, rowH = 34, top = 22;
  const svg = d3.select(el).append('svg');
  const lw = Math.min(AJ.measure(svg, fields.map((f) => f.field)), W * (narrow ? 0.42 : 0.34));
  const right = ge ? (narrow ? 44 : 120) : 16, left = lw + 14, H = top + fields.length * rowH + 4;
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain([0, 100]).range([left, W - right]);
  const y = (i) => top + i * rowH + rowH / 2;
  svg.append('g').attr('class', 'grid').selectAll('line').data([0, 25, 50, 75, 100]).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H - 2);
  svg.append('g').attr('class', 'axis').selectAll('text').data([0, 25, 50, 75, 100]).join('text').attr('x', x).attr('y', 12).attr('text-anchor', 'middle').text((v) => v);
  if (ge) svg.append('text').attr('class', 'muted').attr('x', W).attr('y', 12).attr('text-anchor', 'end').style('font-size', '11px').text(narrow ? 'Employed' : 'Graduates employed');
  const sel = AJ.state.fsel;
  const on = (f) => !sel || sel === f;
  svg.append('g').selectAll('rect').data(fields).join('rect').attr('class', 'clickable').attr('x', 0).attr('width', W).attr('y', (f, i) => top + i * rowH).attr('height', rowH)
    .style('fill', (f) => sel === f.field ? 'var(--color-border-line)' : 'transparent').style('fill-opacity', 0.5)
    .on('click', (ev, f) => AJ.selField(sel === f.field ? null : f.field));
  const lab = svg.append('g').selectAll('text').data(fields).join('text').attr('class', 'clickable').attr('x', lw).attr('y', (f, i) => y(i) + 4).attr('text-anchor', 'end')
    .style('opacity', (f) => on(f.field) ? 1 : 0.4).text((f) => f.field).on('click', (ev, f) => AJ.selField(sel === f.field ? null : f.field));
  AJ.fit(lab, lw);
  // median tick
  svg.append('g').selectAll('line').data(fields.filter((f) => f[mk] !== null)).join('line').attr('x1', (f) => x(f[mk])).attr('x2', (f) => x(f[mk]))
    .attr('y1', (f) => y(fields.indexOf(f)) - 11).attr('y2', (f) => y(fields.indexOf(f)) + 11).style('stroke', 'var(--color-fg)').style('stroke-width', 2).style('opacity', (f) => on(f.field) ? 1 : 0.4);
  const tip = AJ.tip(el);
  const pts = [];
  fields.forEach((f, i) => jobs.filter((r) => r.field === f.field && AJ.has(r[k])).forEach((r) => pts.push({ r, f, i })));
  svg.append('g').selectAll('circle').data(pts).join('circle').attr('class', 'clickable').attr('cx', (p) => x(+p.r[k])).attr('cy', (p) => y(p.i)).attr('r', 6)
    .style('fill', (p) => AJ.bandColor(p.r.band)).style('stroke', (p) => p.r.wef ? AJ.wefColor(p.r.wef) : 'var(--color-bg)').style('stroke-width', (p) => p.r.wef ? 2.5 : 1)
    .style('opacity', (p) => on(p.f.field) ? 0.95 : 0.3)
    .on('mousemove', (ev, p) => AJ.tipShow(el, tip, ev, [L('b', p.r.occupation), L('span', AJ.iiText(p.r)), L('span', 'Exposure to AI tools: ' + p.r.band + ' (score ' + d3.format('.2f')(p.r.ilo_score) + ')'),
      L('span', 'Employers to 2030: ' + (p.r.wef || 'not on the top-15 lists'))]))
    .on('mouseleave', () => { tip.hidden = true; })
    .on('click', (ev, p) => AJ.selField(p.f.field));
  if (ge) svg.append('g').selectAll('text').data(fields).join('text').attr('x', W).attr('y', (f, i) => y(i) + 4).attr('text-anchor', 'end').style('font-variant-numeric', 'tabular-nums')
    .text((f) => d3.format('.1f')(f.ge_pct) + '%');
  svg.append('g').selectAll('text').data(fields.filter((f) => !f.jobs)).join('text').attr('class', 'muted').attr('x', x(0) + 4).attr('y', (f) => y(fields.indexOf(f)) + 4).style('font-size', '11px')
    .text('No graduate jobs from this field in the 76-job list');
});

dash.draw('fieldtable', (tb) => {
  tb.replaceChildren();
  if (dash.data('study_fields').status !== 'ok' || dash.data('world_occ').status !== 'ok') { const td = tb.insertRow().insertCell(); td.colSpan = 6; td.textContent = '—'; return; }
  const all = dash.data('world_occ').data, tb10 = AJ.iiTop(all, 'ii_build'), ta10 = AJ.iiTop(all, 'ii_assure');
  const k = AJ.state.strack === 'build' ? 'ii_build' : 'ii_assure';
  AJ.fieldJobs().filter((r) => !AJ.state.fsel || r.field === AJ.state.fsel)
    .sort((a, b) => a.field.localeCompare(b.field) || (AJ.has(b[k]) ? +b[k] : -1) - (AJ.has(a[k]) ? +a[k] : -1)).forEach((r) => {
      const tr = tb.insertRow(); tr.dataset.key = encodeURIComponent(r.field + '|' + r.occupation);
      const c = (v, cls) => { const td = tr.insertCell(); td.textContent = v; if (cls) td.className = cls; };
      c(r.field); c(r.occupation); c(r.band);
      c(AJ.has(r.ii_build) ? d3.format('.0f')(r.ii_build) : 'no data', 'num' + (tb10.has(r.occupation) ? ' top' : ''));
      c(AJ.has(r.ii_assure) ? d3.format('.0f')(r.ii_assure) : 'no data', 'num' + (ta10.has(r.occupation) ? ' top' : ''));
      c(r.wef === 'declining' ? '▼ declining' : r.wef === 'growing' ? '▲ growing' : '', r.wef === 'declining' ? 'down' : r.wef === 'growing' ? 'up' : '');
    });
});

(function () {
  document.querySelectorAll('.aj [data-strack]').forEach((b) => b.addEventListener('click', () => {
    AJ.state.strack = b.dataset.strack;
    document.querySelectorAll('.aj [data-strack]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    dash.draw('fieldstrip'); dash.draw('fieldtable');
  }));
  document.querySelectorAll('[data-clear="edu"]').forEach((b) => b.addEventListener('click', () => AJ.selField(null)));
})();

// ---------- school subjects ----------
const MIN = 10, SCI = ['Physics', 'Chemistry', 'Biology'];
const SCHOOL = new Set(['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Computing & electronics', 'Economics & accounting', 'Geography', 'History', 'English', 'Foreign languages', 'Fine arts', 'Design']);
const money = (v) => '$' + d3.format(',')(Math.round(v)), num = d3.format(','), f2 = d3.format('.2f');
const uses = (r, s) => ('|' + r.subjects + '|').includes('|' + s + '|');
const f0 = d3.format('.0f');
AJ.ACROSS = { // what the horizontal axis can show, shared by the charts of this tab
  exposure: { f: 'exposure', fmt: f2, name: 'exposure', lo: 'less exposed', hi: 'more exposed', axis: 'More of the work AI tools could do →' },
  build: { f: 'ii_build', fmt: f0, name: 'II-Build', lo: 'further from AI engineering', hi: 'closer to AI engineering', axis: 'Closer to AI engineering (II-Build, 0 to 100) →' },
  assure: { f: 'ii_assure', fmt: f0, name: 'II-Assure', lo: 'further from compliance work', hi: 'closer to compliance work', axis: 'Closer to compliance and regulatory work (II-Assure, 0 to 100) →' }
};
const LV = { deg: (r) => +r.zone >= 4, non: (r) => +r.zone < 4 };
Object.assign(AJ.state, { slevel: 'deg', sx: 'exposure', s1: null, s2: null, sall: false });
const subjReady = (el) => { const d = dash.data('subjects'); if (d.status !== 'ok' || !d.data.length) { AJ.fail(el, d, 'the subject data'); return false; } return true; };
dash.calc('subj_sum', {
  title: 'Subjects: jobs, median salary and average AI exposure',
  description: 'For each study level and subject, the US jobs that rate the subject 3.5 or more out of 5 for importance: how many, their median salary, average exposure score, average II-Build and II-Assure, and the three best-paid. The row named "All jobs" is the typical job at that level.',
  inputs: ['subjects'],
  fn: (jobs) => ['deg', 'non'].flatMap((lv) => {
    const g = jobs.filter(LV[lv]), names = [...new Set(g.flatMap((r) => r.subjects ? r.subjects.split('|') : []))].sort();
    const row = (s, a) => ({ level: lv, subject: s, jobs: a.length, pay: d3.median(a, (r) => +r.pay), exposure: d3.mean(a, (r) => +r.exposure), ii_build: d3.mean(a, (r) => +r.ii_build), ii_assure: d3.mean(a, (r) => +r.ii_assure), top: a.slice().sort((p, q) => q.pay - p.pay).slice(0, 3).map((r) => r.job).join('; ') });
    return [row('All jobs', g), ...names.map((s) => row(s, g.filter((r) => uses(r, s))))];
  })
});
dash.calc('subj_tk', {
  title: 'School subjects: key takeaways',
  description: 'Median salaries of jobs that rely on maths with and without a science, for all degree jobs and for those where a first degree is usual; subjects above typical pay and below typical exposure; use of English; and jobs by study level.',
  inputs: ['subjects', 'subj_sum'],
  fn: (jobs, sum) => {
    const D = jobs.filter(LV.deg), N = jobs.filter(LV.non), med = (a) => d3.median(a, (r) => +r.pay), sci = (r) => SCI.some((s) => uses(r, s)), M = D.filter((r) => uses(r, 'Mathematics'));
    const first = (a) => a.filter((r) => +r.zone === 4), S = sum.filter((r) => r.level === 'deg'), all = S.find((r) => r.subject === 'All jobs'), on = S.filter((r) => r !== all && r.jobs >= MIN);
    const avg = (a, k) => d3.mean(a, (r) => +r[k]), comp = (r) => uses(r, 'Computing & electronics'), one = (s) => S.find((r) => r.subject === s) || {};
    const mech = N.filter((r) => uses(r, 'Mechanical'));
    return [{ n: jobs.length, deg: D.length, non: N.length, ms: med(M.filter(sci)), m: med(M.filter((r) => !sci(r))), ms4: med(first(M).filter(sci)), m4: med(first(M).filter((r) => !sci(r))),
      subj_n: on.length, good_n: on.filter((r) => r.pay > all.pay && r.exposure < all.exposure).length, eng: D.filter((r) => uses(r, 'English')).length,
      deg_pay: all.pay, non_pay: med(N), deg_ex: all.exposure, non_ex: d3.mean(N, (r) => +r.exposure), mech: mech.length, mech_pay: med(mech),
      mc: avg(M.filter(comp), 'ii_build'), mnc: avg(M.filter((r) => !comp(r)), 'ii_build'), cnm: avg(D.filter((r) => comp(r) && !uses(r, 'Mathematics')), 'ii_build'), phys_b: one('Physics').ii_build, eng_b: one('Engineering & technology').ii_build, law_a: one('Law & government').ii_assure, all_b: all.ii_build, all_a: all.ii_assure }];
  }
});
[['j-ms', 'ms', num], ['j-m', 'm', num], ['j-ms4', 'ms4', num], ['j-m4', 'm4', num], ['j-good_n', 'good_n'], ['j-subj_n', 'subj_n'], ['j-eng', 'eng'], ['j-deg', 'deg'], ['j-dp', 'deg_pay', num],
 ['j-np', 'non_pay', num], ['j-de', 'deg_ex', f2], ['j-ne', 'non_ex', f2], ['j-mech', 'mech'], ['j-non', 'non'], ['j-mechp', 'mech_pay', num], ['j-all', 'n'], ['j-mc', 'mc', f0], ['j-mnc', 'mnc', f0], ['j-cnm', 'cnm', f0], ['j-phb', 'phys_b', f0], ['j-enb', 'eng_b', f0], ['j-lawa', 'law_a', f0], ['j-allb', 'all_b', f0], ['j-alla', 'all_a', f0]].forEach(([n, f, m]) => AJ.val(n, 'subj_tk', f, m));

const picked = () => [AJ.state.s1, AJ.state.s2].filter(Boolean);
// the takeaways and the job list change height above the chart, so keep the part being used where it is on the screen
const inPlace = (fn) => {
  const t = window.event && window.event.target, box = (t && t.closest && t.closest('#edu-pick, #edu-subjects')) || document.getElementById('edu-pick'), y0 = box ? box.getBoundingClientRect().top : 0;
  fn(); if (box) window.scrollBy(0, box.getBoundingClientRect().top - y0);
};
AJ.selSubj = (a, b) => inPlace(() => {
  AJ.state.s1 = a || b || null; AJ.state.s2 = a && b && a !== b ? b : null; AJ.state.sall = false;
  document.querySelectorAll('[data-clear="subj"]').forEach((x) => { x.disabled = !AJ.state.s1; });
  document.querySelectorAll('[data-subjall]').forEach((d) => { const h = d.querySelector('summary'), on = !!AJ.state.s1; if (h && h.hidden === on) { h.hidden = !on; d.open = !on; } }); // fold the general takeaways while a subject is chosen
  ['subjmap', 'subjpick', 'subjline', 'subjtab', 'subjtake', 'subjsay'].forEach((n) => dash.draw(n));
});
const both = () => dash.data('subjects').data.filter((r) => LV[AJ.state.slevel](r) && picked().every((s) => uses(r, s)));

dash.draw('subjmap', (el) => {
  const d = dash.data('subj_sum');
  if (d.status !== 'ok' || !subjReady(el)) { AJ.fail(el, d, 'the subject data'); return; }
  el.replaceChildren();
  const X = AJ.ACROSS[AJ.state.sx], k = X.f, xf = (r) => +r[k];
  const lv = d.data.filter((r) => r.level === AJ.state.slevel), all = lv[0], rows = lv.slice(1).filter((r) => r.jobs >= MIN).sort((a, b) => b.jobs - a.jobs), sel = picked();
  const W = Math.max(320, el.clientWidth), small = W < 560, H = small ? 460 : Math.min(620, W * 0.56), m = { l: small ? 44 : 58, r: 14, t: 30, b: 44 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const pair = sel.length === 2 ? both() : [], pp = pair.length ? { pay: d3.median(pair, (r) => +r.pay), [k]: d3.mean(pair, xf) } : null, ext = pp ? [...rows, pp] : rows;
  const xe = d3.extent(ext, xf), ye = d3.extent(ext, (r) => r.pay), xp = (xe[1] - xe[0]) * 0.1, yp = (ye[1] - ye[0]) * 0.12;
  const x = d3.scaleLinear().domain([xe[0] - xp, xe[1] + xp]).range([m.l, W - m.r]), y = d3.scaleLinear().domain([ye[0] - yp, ye[1] + yp]).range([H - m.b, m.t]), rr = d3.scaleSqrt().domain([0, 240]).range([2, small ? 17 : 24]);
  const xt = x.ticks(small ? 4 : 7), yt = y.ticks(6);
  const gr = svg.append('g').attr('class', 'grid'); gr.selectAll('.x').data(xt).join('line').attr('x1', x).attr('x2', x).attr('y1', m.t).attr('y2', H - m.b); gr.selectAll('.y').data(yt).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y);
  const ax = svg.append('g').attr('class', 'axis'); ax.selectAll('.x').data(xt).join('text').attr('x', x).attr('y', H - m.b + 16).attr('text-anchor', 'middle').text(X.fmt); ax.selectAll('.y').data(yt).join('text').attr('x', m.l - 6).attr('y', (v) => y(v) + 4).attr('text-anchor', 'end').text((v) => '$' + v / 1000 + 'k');
  const mid = svg.append('g').style('stroke', 'var(--color-fg)').style('stroke-dasharray', '4 3').style('stroke-opacity', 0.6);
  mid.append('line').attr('x1', x(all[k])).attr('x2', x(all[k])).attr('y1', m.t).attr('y2', H - m.b); mid.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(all.pay)).attr('y2', y(all.pay));
  const cap = svg.append('g'), c = (tx, ty, an, s) => cap.append('text').attr('class', 'muted').attr('x', tx).attr('y', ty).attr('text-anchor', an).style('font-size', '11px').text(s);
  c(0, 12, 'start', '↑ Median US salary'); c(W - m.r, H - 6, 'end', X.axis);
  c(m.l + 6, m.t + 13, 'start', 'Pays more, ' + X.lo); if (!small) { c(W - m.r - 6, m.t + 13, 'end', 'Pays more, ' + X.hi); c(m.l + 6, H - m.b - 8, 'start', 'Pays less, ' + X.lo); } c(W - m.r - 6, H - m.b - 8, 'end', 'Pays less, ' + X.hi);
  const nm = (s) => small ? s.split(' & ')[0] : s; // short names on a phone
  const tip = AJ.tip(el), pts = rows.map((r) => ({ row: r, x: x(r[k]), y: y(r.pay), r: rr(r.jobs) })), hit = (p) => sel.includes(p.row.subject);
  svg.append('g').selectAll('circle').data(pts).join('circle').attr('class', 'clickable').attr('cx', (p) => p.x).attr('cy', (p) => p.y).attr('r', (p) => p.r)
    .style('fill', (p) => SCHOOL.has(p.row.subject) ? '#4a7fc1' : 'var(--color-bg)').style('fill-opacity', (p) => SCHOOL.has(p.row.subject) ? 0.75 : 0.35).style('stroke', (p) => hit(p) ? 'var(--color-fg)' : '#4a7fc1').style('stroke-width', (p) => hit(p) ? 3 : 2).style('opacity', (p) => !sel.length || hit(p) ? 1 : 0.35)
    .on('mousemove', (ev, p) => AJ.tipShow(el, tip, ev, [L('b', p.row.subject), L('span', p.row.jobs + ' of ' + all.jobs + ' jobs rely on it'), L('span', 'Median salary: ' + money(p.row.pay) + ' (typical job ' + money(all.pay) + ')'), L('span', 'Average exposure: ' + f2(p.row.exposure) + ' (typical job ' + f2(all.exposure) + ')'), L('span', 'Average AI readiness: II-Build ' + f0(p.row.ii_build) + ', II-Assure ' + f0(p.row.ii_assure)), L('span', 'Best paid: ' + p.row.top)]))
    .on('mouseleave', () => { tip.hidden = true; })
    .on('click', (ev, p) => { const s = p.row.subject; if (hit(p)) AJ.selSubj(...sel.filter((q) => q !== s)); else AJ.selSubj(sel[0] || s, sel[0] ? s : null); });
  const lab = pts.slice().sort((a, b) => hit(b) - hit(a) || SCHOOL.has(b.row.subject) - SCHOOL.has(a.row.subject) || a.r - b.r).map((p) => ({ x: p.x, y: p.y, r: p.r, dot: p, text: nm(p.row.subject) }));
  if (pp) {
    const q = { x: x(pp[k]), y: y(pp.pay), r: 8 }, link = svg.append('g').style('stroke', 'var(--color-fg)').style('stroke-width', 1.2);
    pts.filter(hit).forEach((p) => link.append('line').attr('x1', p.x).attr('y1', p.y).attr('x2', q.x).attr('y2', q.y));
    svg.append('path').attr('d', d3.symbol(d3.symbolDiamond, 190)()).attr('transform', `translate(${q.x},${q.y})`).style('fill', 'var(--color-fg)');
    pts.push(q); lab.unshift({ ...q, dot: q, text: 'Both together' });
  }
  AJ.placeLabels(svg, lab, pts, [m.l + 2, m.t + 16, W - 2, H - m.b - 18], cap.selectAll('text').nodes());
  svg.selectAll('text.halo').style('font-size', small ? '10.5px' : '11px').style('opacity', function () { return !sel.length || sel.map(nm).includes(this.textContent) || this.textContent === 'Both together' ? 1 : 0.35; });
});
dash.draw('subjwhy', (el) => {
  el.hidden = AJ.state.slevel !== 'non';
  el.textContent = el.hidden ? '' : 'These jobs use the subject at work, but usually ask for a diploma, an apprenticeship or training on the job instead of a degree. The physics dot, for example, stands for jobs such as radiation therapist and nuclear technician. It does not mean becoming a physicist without a degree.';
});
dash.draw('subjfew', (el) => {
  const d = dash.data('subj_sum'); if (d.status !== 'ok') { el.textContent = '—'; return; }
  const few = d.data.filter((r) => r.level === AJ.state.slevel && r.jobs < MIN);
  el.textContent = few.length ? 'Too few jobs to place: ' + few.map((r) => r.subject + ' (' + r.jobs + ')').join(', ') + '.' : '';
});
dash.draw('subjpick', (el) => {
  const d = dash.data('subj_sum'); el.replaceChildren(); if (d.status !== 'ok') return;
  el.className = 'controls';
  const names = d.data.filter((r) => r.level === AJ.state.slevel && r.subject !== 'All jobs').map((r) => r.subject);
  const box = (label, val, first, fn) => {
    const lab = document.createElement('label'), s = document.createElement('select'); lab.className = 'ctl'; s.className = 'dash-select'; s.setAttribute('aria-label', label);
    ['', ...names].forEach((n) => { const o = document.createElement('option'); o.value = n; o.textContent = n || first; o.selected = n === (val || ''); s.appendChild(o); });
    s.addEventListener('change', () => fn(s.value || null)); lab.append(L('span', label), s); el.appendChild(lab);
  };
  box('First subject', AJ.state.s1, 'Any subject', (v) => AJ.selSubj(v, AJ.state.s2)); box('and', AJ.state.s2, 'No second subject', (v) => AJ.selSubj(AJ.state.s1, v));
  const ex = AJ.state.slevel === 'deg' ? [['Mathematics', 'Physics'], ['Biology', 'Computing & electronics'], ['Economics & accounting', 'Mathematics'], ['Design', 'Computing & electronics']] : [['Mechanical', 'Computing & electronics'], ['Design', 'Engineering & technology'], ['English', 'Psychology']];
  const wrap = document.createElement('span'); wrap.className = 'note'; wrap.append('Try: ');
  ex.forEach((q, i) => { const b = document.createElement('button'); b.className = 'lnk'; b.textContent = q.join(' + '); b.addEventListener('click', () => AJ.selSubj(...q)); if (i) wrap.append(' · '); wrap.append(b); });
  el.appendChild(wrap);
});
dash.draw('subjline', (el) => {
  const d = dash.data('subjects'), s = dash.data('subj_sum'); if (d.status !== 'ok' || s.status !== 'ok') { el.textContent = '—'; return; }
  if (!picked().length) { el.textContent = 'Pick one or two subjects to list the jobs that rely on them, or try one of the examples.'; return; }
  const a = both(), all = s.data.find((r) => r.level === AJ.state.slevel && r.subject === 'All jobs'), p = picked();
  const who = p.join(' and ') + (p.length > 1 ? ', used together' : '');
  if (!a.length) { el.textContent = who + ': no job on this list relies on ' + (p.length > 1 ? 'both' : 'it') + ' at this study level.'; return; }
  const n = a.length + (a.length === 1 ? ' job' : ' jobs');
  el.textContent = who + ': ' + n + ', median US salary ' + money(d3.median(a, (r) => +r.pay)) + ', average exposure ' + f2(d3.mean(a, (r) => +r.exposure)) + ', average II-Build ' + f0(d3.mean(a, (r) => +r.ii_build)) + ' and II-Assure ' + f0(d3.mean(a, (r) => +r.ii_assure)) + '. The typical job at this level: ' + money(all.pay) + ', ' + f2(all.exposure) + ', ' + f0(all.ii_build) + ' and ' + f0(all.ii_assure) + '.' + (a.length < MIN ? ' With so few jobs, treat the figures as examples.' : '');
});
dash.draw('subjtab', (el) => {
  if (!subjReady(el)) return;
  el.replaceChildren(); if (!picked().length) return;
  const a = both().sort((p, q) => q.pay - p.pay), show = AJ.state.sall ? a : a.slice(0, 12), t = document.createElement('table'); if (!a.length) return;
  t.setAttribute('data-source', 'subjects'); t.setAttribute('data-row-key', 'job');
  const hr = t.createTHead().insertRow(); [['Job (US title), highest salary first'], ['US median salary', 1], ['Exposure score', 1], ['II-Build', 1], ['II-Assure', 1], ['Usual study level'], ['Other subjects it relies on']].forEach(([s, n]) => { const th = document.createElement('th'); th.textContent = s; if (n) th.className = 'num'; hr.appendChild(th); });
  const tb = t.createTBody(), Z = { 5: 'Postgraduate', 4: 'First degree', 3: 'Diploma or training', 2: 'School leaver', 1: 'School leaver' };
  show.forEach((r) => { const tr = tb.insertRow(), c = (v, k) => { const td = tr.insertCell(); td.textContent = v; if (k) td.className = k; }; c(r.job); c(money(r.pay), 'num'); c(f2(r.exposure), 'num'); c(f0(r.ii_build), 'num' + (+r.ii_build >= 50 ? ' top' : '')); c(f0(r.ii_assure), 'num' + (+r.ii_assure >= 50 ? ' top' : '')); c(Z[r.zone]); c(r.subjects.split('|').filter((s) => s && !picked().includes(s)).join(', ') || '—'); });
  el.appendChild(t);
  if (a.length > 12) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = AJ.state.sall ? 'Show the first 12' : 'Show all ' + a.length + ' jobs'; b.addEventListener('click', () => { AJ.state.sall = !AJ.state.sall; dash.draw('subjtab'); }); el.appendChild(b); }
});
// ---------- key takeaways for the chosen subject or pair, worked out from the data by rule ----------
// Salaries within 5% of each other count as about the same, and so do average exposure scores within 0.03. Groups under MIN jobs get no median.
const FIELD = { 11: 'management', 13: 'business and finance', 15: 'computing and maths', 17: 'engineering and architecture', 19: 'science and social science', 21: 'social services', 23: 'law', 25: 'education', 27: 'arts, design and media', 29: 'health care', 31: 'health care support', 33: 'protective services', 35: 'food service', 37: 'cleaning and grounds care', 39: 'personal care', 41: 'sales', 43: 'office support', 45: 'farming, fishing and forestry', 47: 'construction', 49: 'installation and repair', 51: 'production', 53: 'transport' };
const payGap = (v, base) => v > base * 1.05 ? 1 : v < base * 0.95 ? -1 : 0, expGap = (v, base) => v - base > 0.03 ? 1 : v - base < -0.03 ? -1 : 0;
const low = (s) => s === 'English' ? s : s === 'Mechanical' ? 'mechanical knowledge' : s.toLowerCase(), upper = (s) => s[0].toUpperCase() + s.slice(1);
const takeFor = (jobs) => { // returns the headline and the five lists; *stars* mark bold
  const deg = AJ.state.slevel === 'deg', every = jobs.filter(LV[AJ.state.slevel]), a = both(), n = a.length, p = picked(), pair = p.length > 1;
  const on = (pair ? 'both ' : '') + p.map(low).join(' and '), it = pair ? 'this pair' : 'the subject', them = deg ? 'degree jobs' : 'jobs reached through a diploma or training', typical = deg ? 'the typical degree job' : 'the typical job at this level';
  const med = (g) => d3.median(g, (r) => +r.pay), avg = (g, k) => d3.mean(g, (r) => +r[k]), alone = (s) => every.filter((r) => uses(r, s)).length, later = p.filter((s) => !SCHOOL.has(s));
  const count = '*' + n + ' of ' + every.length + '* ' + them + (n === 1 ? ' relies on ' : ' rely on ') + on + '.';
  const us = 'The salaries are from the US. Read them as a ranking of jobs, not as pay to expect at home.', cause = 'The figures show which jobs rely on ' + on + '. They do not show that ' + it + ' causes the pay.';
  const wider = pair ? 'Compare with one subject at a time: ' + low(p[0]) + ' alone counts for ' + alone(p[0]) + ' jobs, ' + low(p[1]) + ' for ' + alone(p[1]) + '.' : 'Pick a second subject your child does well in, and see which jobs use both.';
  const ask = 'Ask the school which subject combinations keep these courses open.', lead = later.map((s) => upper(low(s)) + ' is usually studied after school. Ask which school subjects lead to it.');
  const there = jobs.filter((r) => !LV[AJ.state.slevel](r) && p.every((s) => uses(r, s))).length;
  if (n < MIN) return { head: n ? 'Only ' + n + (n === 1 ? ' job' : ' jobs') + ' on this list ' + (n === 1 ? 'relies on ' : 'rely on ') + on : 'No job on this list relies on ' + on,
    data: n ? [count, 'That is too few for a typical salary or exposure score, so read them as examples only.', 'By salary: ' + a.slice().sort((x, y) => y.pay - x.pay).map((r) => r.job + ' (' + money(r.pay) + ')').join('; ') + '.'] : ['None of the ' + every.length + ' ' + them + ' relies on ' + on + '.'],
    stu: [(n ? 'A short' : 'An empty') + ' list does not make it a wrong choice. A job counts only if it rates ' + (pair ? 'each subject' : 'the subject') + ' 3.5 or more out of 5, so other jobs may still use it a little.'],
    stuDo: [...(there >= MIN ? ['Try the other study level: ' + there + ' jobs there rely on ' + on + '.'] : []), pair ? 'Change one of the two subjects to see a longer list.' : n ? 'Look at the other subjects these jobs rely on, in the list below.' : 'Pick another subject to see its jobs.', ...lead],
    par: [n ? us : 'The list covers US jobs. An empty result does not mean that ' + it + ' has no use at work.'], parDo: n || pair ? [wider, ask] : [ask] };
  const z4 = a.filter((r) => +r.zone === 4), z5 = a.filter((r) => +r.zone === 5), has4 = deg && z4.length >= MIN, has5 = deg && z5.length >= MIN, long = z5.length > n / 2, usual = (z) => med(every.filter((r) => +r.zone === z));
  const pay = med(a), payAll = med(every), P = payGap(pay, payAll), ex = avg(a, 'exposure'), exAll = avg(every, 'exposure'), X = expGap(ex, exAll), G4 = has4 ? payGap(med(z4), usual(4)) : null;
  const paid = 'pay ' + (P > 0 ? 'more than ' : P < 0 ? 'less than ' : 'about the same as ') + typical, reach = X > 0 ? 'are more exposed to AI tools' : X < 0 ? 'are less exposed to AI tools' : 'are about as exposed to AI tools';
  const head = 'Jobs that rely on ' + on + ' ' + (P > 0 && has5 && G4 !== null && G4 <= 0 ? 'pay more mainly where postgraduate study is needed' : long ? paid + ', and most need postgraduate study' : paid + (P && P === X ? ', but ' : ' and ') + reach);
  const part = (g, z, what) => g.length >= MIN ? 'Where ' + what + ' is usual (' + g.length + ' jobs), the median is *' + money(med(g)) + '*, against ' + money(usual(z)) + ' for all such jobs.' : g.length ? 'Only ' + g.length + ' of them usually ' + (g.length === 1 ? 'asks' : 'ask') + ' for ' + what + ', too few for a typical salary.' : 'None of them usually asks for ' + what + '.';
  const top = d3.greatest(d3.rollups(a, (g) => g.length, (r) => r.soc.slice(0, 2)), (g) => g[1]), band = (b) => a.filter((r) => r.band === b).length;
  const beside = [...SCHOOL].filter((s) => s !== 'English' && !p.includes(s)).map((s) => [s, a.filter((r) => uses(r, s)).length]).filter((g) => g[1] >= n / 4).sort((x, y) => y[1] - x[1]).slice(0, 2);
  const other = deg ? 'other first-degree jobs' : 'other jobs at this level', G = deg ? G4 : P, start = deg ? 'With a first degree alone, these jobs' : 'These jobs';
  return { head,
    data: [count, 'Their median salary is *' + money(pay) + '*, against ' + money(payAll) + ' for ' + typical + '.', ...(deg ? [part(z4, 4, 'a first degree'), part(z5, 5, 'postgraduate study')] : []),
      'The largest group is ' + (FIELD[top[0]] || 'other work') + ': ' + top[1] + ' of the ' + n + '.',
      'Their average AI exposure score is *' + f2(ex) + '*, against ' + f2(exAll) + '. By level: ' + band('Not exposed') + ' not exposed, ' + band('Minimal') + ' minimal, ' + band('Moderate') + ' moderate, ' + band('High') + ' high.',
      'On the AI readiness index they average *' + f0(avg(a, 'ii_build')) + '* for AI engineering (II-Build; all ' + (deg ? 'degree jobs' : 'jobs at this level') + ': ' + f0(avg(every, 'ii_build')) + ') and *' + f0(avg(a, 'ii_assure')) + '* for compliance and regulatory work (II-Assure, experimental; all: ' + f0(avg(every, 'ii_assure')) + ').'],
    stu: [...(G === null ? [] : [start + (G > 0 ? ' typically pay more than ' + other + '.' : G < 0 ? ' typically pay less than ' + other + '.' : ' pay about the same as ' + other + '.')]),
      ...(has4 && has5 && payGap(med(z5), med(z4)) > 0 ? ['The higher salaries come with longer study.'] : deg && !has4 && long ? ['Most of these jobs ask for study beyond a first degree.'] : []),
      X < 0 ? 'AI tools reach less of this work than of ' + typical + '. That lowers one risk; it does not promise a job.' : X > 0 ? 'AI tools reach more of this work than of ' + typical + '. That does not make it a wrong choice: it means AI skills and a second subject matter more.' : 'AI exposure is close to that of ' + typical + ', so it is not a reason to choose or drop ' + it + '.'],
    stuDo: [...(beside.length ? ['Keep ' + beside.map((g) => low(g[0])).join(' and ') + ' in view: ' + beside.map((g) => g[1]).join(' and ') + ' of these ' + n + ' jobs rely on ' + (beside.length > 1 ? 'them' : 'it') + ' too.'] : []), 'Read the list of jobs below, and ask yourself which of them you would want to do.',
      ...(deg && long ? ['Look up how long the jobs you like take to train for, and whether they need a licence.'] : []), ...lead],
    par: [...(deg ? [long ? '*' + z5.length + ' of ' + n + '* usually ask for postgraduate study, which means more years of study before a full salary.' : '*' + z4.length + ' of ' + n + '* usually ask for a first degree and no more.'] : []), cause, us],
    parDo: [wider, ask, ...(deg && long ? ['Weigh the length and cost of study as well as the salary.'] : [])] };
};
dash.draw('subjtake', (el) => {
  el.replaceChildren(); const d = dash.data('subjects'); if (d.status !== 'ok' || !d.data.length || !picked().length) return;
  const t = takeFor(d.data), make = (tag, cls, ...kids) => { const x = document.createElement(tag); if (cls) x.className = cls; x.append(...kids); return x; };
  const list = (a) => make('ul', '', ...a.map((s) => make('li', '', ...s.split('*').map((w, i) => i % 2 ? make('b', '', w) : w))));
  const col = (cls, title, a, b) => make('div', cls, make('h3', '', title), list(a), ...(b ? [make('h4', '', 'What to consider'), list(b)] : []));
  el.append(make('h2', 'headline', t.head), make('div', 'three', col('col data', 'What the data shows', t.data), col('col', 'What it means for students', t.stu, t.stuDo), col('col', 'What it means for parents', t.par, t.parDo)));
});
let said = false; // one short line for everyone, read out by screen readers
dash.draw('subjsay', (el) => {
  const p = picked(); if (p.length) said = true; if (!said) { el.textContent = ''; return; }
  const s = 'The key takeaways above now cover ' + (p.length ? p.map(low).join(' and ') + ', for jobs ' + (AJ.state.slevel === 'deg' ? 'that usually need a degree.' : 'reached through a diploma or training.') : 'all subjects again.');
  if (el.textContent !== s) el.textContent = s;
});
document.querySelectorAll('[data-clear="subj"]').forEach((b) => b.addEventListener('click', () => AJ.selSubj(null, null)));
document.querySelectorAll('.aj [data-slevel]').forEach((b) => b.addEventListener('click', () => inPlace(() => {
  AJ.state.slevel = b.dataset.slevel; AJ.state.sall = false;
  document.querySelectorAll('.aj [data-slevel]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.slevel === b.dataset.slevel ? 'true' : 'false'));
  ['subjmap', 'subjwhy', 'subjfew', 'subjpick', 'subjline', 'subjtab', 'subjtake', 'subjsay'].forEach((n) => dash.draw(n));
})));
document.querySelectorAll('.aj [data-sx]').forEach((b) => b.addEventListener('click', () => {
  AJ.state.sx = b.dataset.sx; document.querySelectorAll('.aj [data-sx]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); dash.draw('subjmap');
}));
})();
