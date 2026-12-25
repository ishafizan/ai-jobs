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
AJ.val('e-lo', 'edu_tk', 'ge_lo', (v) => d3.format('.1f')(v));
AJ.val('e-hi', 'edu_tk', 'ge_hi', (v) => d3.format('.1f')(v));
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
  document.querySelectorAll('.aj [data-goto]').forEach((b) => b.addEventListener('click', () => document.querySelectorAll('#' + b.dataset.goto).forEach((x) => x.scrollIntoView({ block: 'start' }))));
  document.querySelectorAll('.aj [data-strack]').forEach((b) => b.addEventListener('click', () => {
    AJ.state.strack = b.dataset.strack;
    document.querySelectorAll('.aj [data-strack]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    dash.draw('fieldstrip'); dash.draw('fieldtable');
  }));
  document.querySelectorAll('[data-clear="edu"]').forEach((b) => b.addEventListener('click', () => AJ.selField(null)));
})();
})();
