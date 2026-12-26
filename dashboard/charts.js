// charts: world views, Malaysia charts, sankey helper
(function () {
const AJ = window.AJ;
const L = (t, s) => AJ.line(t, s);

AJ.worldRows = () => {
  const d = dash.data('world_occ');
  let rows = (d.data || []).slice();
  if (AJ.state.group) rows = rows.filter((r) => r.group === AJ.state.group);
  rows.sort((a, b) => (+b.ilo_score) - (+a.ilo_score) || (+a.rank) - (+b.rank));
  return rows;
};
AJ.occTip = (r) => [L('b', r.occupation),
  L('span', 'Exposure score: ' + d3.format('.2f')(r.ilo_score) + ', ' + r.ilo_level + ' (' + r.isco_title + ')'),
  L('span', 'Microsoft: ' + d3.format('.2f')(r.ms_score) + ' (' + r.soc_title + ')'),
  L('span', 'Employers 2025–30: ' + (r.wef || 'not on the top-15 lists')),
  L('span', 'Poster 1 "risk": ' + (r.poster1 == null ? 'not listed' : r.poster1)),
  L('span', 'US median salary: ' + (AJ.has(r.us_median_pay) ? '$' + d3.format(',')(+r.us_median_pay) : 'no data')),
  L('span', 'AI readiness: ' + AJ.iiText(r))];
AJ.iiRows = () => {
  const d = dash.data('world_occ');
  return (d.data || []).filter((r) => AJ.has(r.ii_build)).map((r) => Object.assign({}, r, { quad: AJ.quad(r) }));
};

// ---------- generic 3-column sankey ----------
// spec: {cols, links:[{c, s, t, v}], color(ci,name), linkColor(l), label(ci,name,value),
//        onNode(ci,name), onLink(l), hasSel,
//        recs:[[name per column]], recSel(i)}  one entry per underlying row: hover and selection trace those rows across every column
AJ.sankey = (el, spec, tipFn) => {
  el.replaceChildren();
  const W = Math.max(320, el.clientWidth);
  const svg = d3.select(el).append('svg');
  const last = spec.cols.length - 1;
  const val = spec.cols.map((names, ci) => {
    const out = new Map(), inn = new Map();
    spec.links.forEach((l) => { if (l.c === ci) out.set(l.s, (out.get(l.s) || 0) + l.v); if (l.c === ci - 1) inn.set(l.t, (inn.get(l.t) || 0) + l.v); });
    return new Map(names.map((n) => [n, Math.max(out.get(n) || 0, inn.get(n) || 0)]));
  });
  const cols = spec.cols.map((names, ci) => names.filter((n) => (val[ci].get(n) || 0) > 0));
  const lab = (ci, n) => spec.label ? spec.label(ci, n, val[ci].get(n)) : n + ' (' + val[ci].get(n) + ')';
  const maxN = d3.max(cols, (c) => c.length);
  const pad = maxN > 30 ? 3 : 6, rowMin = maxN > 30 ? 15 : 22;
  const leftW = Math.min(W * 0.28, AJ.measure(svg, cols[0].map((n) => lab(0, n))) + 8);
  const rightW = Math.min(W * 0.34, AJ.measure(svg, cols[last].map((n) => lab(last, n))) + 8);
  const nodeW = 10;
  const H = Math.max(spec.minH || 260, maxN * rowMin + 20);
  const k = d3.min(cols, (c, ci) => (H - 10 - pad * (c.length - 1)) / d3.sum(c, (n) => val[ci].get(n)));
  const innerW = W - leftW - rightW;
  const midLabelW = innerW / last - nodeW - 12;
  const x = (ci) => leftW + ci * (innerW - nodeW) / last;
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const nodes = new Map();
  cols.forEach((c, ci) => {
    const total = d3.sum(c, (n) => val[ci].get(n)) * k + pad * (c.length - 1);
    let y = (H - total) / 2;
    c.forEach((n) => { const h = val[ci].get(n) * k; nodes.set(ci + '|' + n, { ci, n, x: x(ci), y, h, outY: y, inY: y }); y += h + pad; });
  });
  const links = spec.links.filter((l) => nodes.has(l.c + '|' + l.s) && nodes.has((l.c + 1) + '|' + l.t))
    .map((l) => ({ ...l, S: nodes.get(l.c + '|' + l.s), T: nodes.get((l.c + 1) + '|' + l.t) }))
    .sort((a, b) => a.S.y - b.S.y || a.T.y - b.T.y);
  links.forEach((l) => { const w = l.v * k; l.w = w; l.y0 = l.S.outY + w / 2; l.S.outY += w; });
  links.slice().sort((a, b) => a.T.y - b.T.y || a.S.y - b.S.y).forEach((l) => { l.y1 = l.T.inY + l.w / 2; l.T.inY += l.w; });
  const tip = AJ.tip(el);
  const path = (l) => { const x0 = l.S.x + nodeW, x1 = l.T.x, xm = (x0 + x1) / 2; return `M${x0},${l.y0}C${xm},${l.y0} ${xm},${l.y1} ${x1},${l.y1}`; };
  const stroke = (l) => spec.linkColor ? spec.linkColor(l) : spec.color(l.c + 1, l.t);
  const base = svg.append('g').attr('fill', 'none').selectAll('path').data(links).join('path').attr('class', 'clickable').attr('d', path).attr('stroke-width', (l) => Math.max(1, l.w)).style('stroke', stroke);
  const lit = svg.append('g').attr('class', 'lit').attr('fill', 'none').style('pointer-events', 'none');
  let rects = null, texts = null;
  // light up the given rows: each band shows only the part of its width that those rows make up
  const trace = (recs) => {
    const part = recs ? links.map((l) => ({ l, n: recs.filter((r) => r[l.c] === l.s && r[l.c + 1] === l.t).length })).filter((p) => p.n > 0) : [];
    base.style('stroke-opacity', recs ? 0.1 : 0.35);
    lit.selectAll('path').data(part).join('path').style('stroke', (p) => stroke(p.l)).style('stroke-opacity', 0.75).attr('stroke-width', (p) => Math.max(1, p.n * k))
      .attr('d', (p) => { const up = (p.l.w - p.n * k) / 2; return path({ S: p.l.S, T: p.l.T, y0: p.l.y0 - up, y1: p.l.y1 - up }); });
    const o = (n) => !recs || recs.some((r) => r[n.ci] === n.n) ? 1 : 0.35;
    rects.style('opacity', o); texts.style('opacity', o);
  };
  const chosen = spec.hasSel ? spec.recs.filter((r, i) => spec.recSel(i)) : null;
  const overNode = (n) => trace(spec.recs.filter((r) => r[n.ci] === n.n));
  const rest = () => { trace(chosen); tip.hidden = true; };
  base.on('mouseenter', (ev, l) => trace(spec.recs.filter((r) => r[l.c] === l.s && r[l.c + 1] === l.t)))
    .on('mousemove', (ev, l) => AJ.tipShow(el, tip, ev, tipFn ? tipFn(l) : [AJ.line('b', l.s + ' to ' + l.t), AJ.line('span', String(l.v))]))
    .on('mouseleave', rest)
    .on('click', (ev, l) => { if (spec.onLink) spec.onLink(l); });
  const click = (n) => { if (spec.onNode) spec.onNode(n.ci, n.n); };
  rects = svg.append('g').selectAll('rect').data([...nodes.values()]).join('rect').attr('class', 'clickable').attr('x', (n) => n.x).attr('y', (n) => n.y).attr('width', nodeW).attr('height', (n) => Math.max(1, n.h))
    .style('fill', (n) => spec.color(n.ci, n.n)).on('click', (ev, n) => click(n)).on('mouseenter', (ev, n) => overNode(n)).on('mouseleave', rest);
  const tl = svg.append('g');
  [...nodes.values()].forEach((n) => {
    const t = tl.append('text').datum(n).attr('class', 'halo clickable').attr('y', n.y + n.h / 2 + 4)
      .style('font-weight', chosen && chosen.some((r) => r[n.ci] === n.n) ? 'var(--cds-font-weight-medium)' : null).text(lab(n.ci, n.n)).on('click', () => click(n)).on('mouseenter', () => overNode(n)).on('mouseleave', rest);
    if (maxN > 30 && n.ci === last) t.style('font-size', '11px');
    if (spec.labelClass && spec.labelClass(n.ci, n.n) === 'top') t.style('fill', 'var(--color-ok)').style('font-weight', 600);
    if (n.ci === 0) { t.attr('x', n.x - 6).attr('text-anchor', 'end'); AJ.fit(t, leftW - 8); }
    else { t.attr('x', n.x + nodeW + 6); AJ.fit(t, n.ci === last ? rightW - 8 : midLabelW); }
  });
  texts = tl.selectAll('text');
  trace(chosen);
};

// ---------- world views ----------
dash.draw('worldviz', (el) => {
  const d = dash.data('world_occ');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the occupation data'); return; }
  const rows = AJ.worldRows();
  const v = AJ.state.view;
  el.setAttribute('aria-label', { bars: 'Occupations ranked by exposure score', scatter: 'Exposure score against Microsoft AI applicability', sankey: 'Flow from occupation group to exposure level to employer outlook', donut: 'Share of occupations at each exposure level', pay: 'Exposure score against US median salary', gap: 'Chatbot use above or below what exposure suggests' }[v]);
  if (v === 'scatter') return AJ.scatter(el, rows);
  if (v === 'sankey') return AJ.worldSankey(el, rows);
  if (v === 'donut') return AJ.donut(el, rows);
  if (v === 'pay') return AJ.payScatter(el, rows);
  if (v === 'gap') return AJ.useGap(el, rows);
  return AJ.bars(el, rows);
});

AJ.bars = (el, rows) => {
  el.replaceChildren();
  const W = Math.max(320, el.clientWidth), rowH = 20, top = 22;
  const svg = d3.select(el).append('svg');
  const lw = Math.min(AJ.measure(svg, rows.map((r) => r.occupation)), W * 0.42);
  const left = lw + 22, right = 64, H = top + rows.length * rowH + 4;
  const all = dash.data('world_occ').data || [];
  const tb = AJ.iiTop(all, 'ii_build'), ta = AJ.iiTop(all, 'ii_assure');
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain([0, 0.75]).range([left, W - right]);
  const y = (i) => top + i * rowH;
  svg.append('g').attr('class', 'grid').selectAll('line').data(x.ticks(4)).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H - 2);
  svg.append('g').attr('class', 'axis').selectAll('text').data(x.ticks(4)).join('text').attr('x', x).attr('y', 12).attr('text-anchor', 'middle').text(d3.format('.1f'));
  const lab = svg.append('g').selectAll('text').data(rows).join('text').attr('x', lw).attr('y', (r, i) => y(i) + 14).attr('text-anchor', 'end').text((r) => r.occupation);
  AJ.fit(lab, lw);
  svg.append('g').selectAll('text').data(rows).join('text').attr('x', lw + 5).attr('y', (r, i) => y(i) + 14).style('font-size', '10px')
    .text((r) => r.wef === 'declining' ? '▼' : r.wef === 'growing' ? '▲' : '').style('fill', (r) => AJ.wefColor(r.wef));
  svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', x(0)).attr('y', (r, i) => y(i) + 3).attr('height', rowH - 6).attr('rx', 2)
    .attr('width', (r) => Math.max(1, x(+r.ilo_score) - x(0))).style('fill', (r) => AJ.bandColor(r.band));
  svg.append('g').selectAll('text').data(rows).join('text').attr('class', 'muted').attr('x', (r) => x(+r.ilo_score) + 4).attr('y', (r, i) => y(i) + 14).text((r) => d3.format('.2f')(r.ilo_score));
  svg.append('g').selectAll('text').data(rows).join('text').attr('x', (r) => x(+r.ilo_score) + 32).attr('y', (r, i) => y(i) + 14).style('font-size', '11px')
    .text((r) => (tb.has(r.occupation) ? '◆' : '') + (ta.has(r.occupation) ? '◇' : ''));
  const tip = AJ.tip(el);
  svg.append('g').selectAll('rect').data(rows).join('rect').attr('class', 'clickable').attr('x', 0).attr('width', W).attr('y', (r, i) => y(i)).attr('height', rowH)
    .style('fill', (r) => AJ.state.wsel && AJ.match(r, AJ.state.wsel) ? 'var(--color-border-line)' : 'transparent').style('fill-opacity', 0.5)
    .on('mousemove', (ev, r) => AJ.tipShow(el, tip, ev, AJ.occTip(r))).on('mouseleave', () => { tip.hidden = true; })
    .on('click', (ev, r) => AJ.selWorld({ occupation: r.occupation }));
};

AJ.scatter = (el, rows) => {
  el.replaceChildren();
  const W = Math.max(320, el.clientWidth), H = Math.min(640, Math.max(360, W * 0.62));
  const m = { l: 42, r: 16, t: 14, b: 40 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain([0.05, 0.75]).range([m.l, W - m.r]);
  const y = d3.scaleLinear().domain([0, 0.52]).range([H - m.b, m.t]);
  svg.append('g').attr('class', 'grid').selectAll('line').data(y.ticks(5)).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y);
  svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(W < 480 ? 4 : 7).tickFormat(d3.format('.1f')));
  svg.append('g').attr('class', 'axis').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(d3.format('.1f')));
  svg.append('text').attr('class', 'muted').attr('x', W - m.r).attr('y', H - 6).attr('text-anchor', 'end').text('Exposure: what AI tools could do');
  svg.append('text').attr('class', 'muted').attr('x', m.l + 6).attr('y', m.t + 4).text('Microsoft: what people already use it for');
  const tip = AJ.tip(el);
  const sel = AJ.state.wsel;
  const rr = d3.scaleSqrt().domain([0, 90]).range([2.5, 11]).clamp(true);
  const rad = (r) => AJ.has(r.ii_build) ? rr(Math.max(+r.ii_build, +r.ii_assure)) : 4;
  const sorted = rows.slice().sort((a, b) => rad(b) - rad(a));
  svg.append('g').selectAll('circle').data(sorted).join('circle').attr('class', 'clickable').attr('cx', (r) => x(+r.ilo_score)).attr('cy', (r) => y(+r.ms_score))
    .attr('r', (r) => rad(r) + (sel && AJ.match(r, sel) ? 3 : 0)).style('stroke-dasharray', (r) => AJ.has(r.ii_build) ? null : '2 2')
    .style('fill', (r) => AJ.bandColor(r.band)).style('stroke', (r) => sel && AJ.match(r, sel) ? 'var(--color-fg)' : r.wef ? AJ.wefColor(r.wef) : 'var(--color-bg)')
    .style('stroke-width', (r) => (sel && AJ.match(r, sel)) || r.wef ? 2.5 : 1).style('opacity', (r) => !sel || AJ.match(r, sel) ? 1 : 0.35)
    .on('mousemove', (ev, r) => AJ.tipShow(el, tip, ev, AJ.occTip(r))).on('mouseleave', () => { tip.hidden = true; })
    .on('click', (ev, r) => AJ.selWorld({ occupation: r.occupation }));
  // name the 10 most exposed jobs, the jobs where chatbots are used most, then a spread of the Not exposed jobs
  const pts = rows.map((r) => ({ row: r, x: x(+r.ilo_score), y: y(+r.ms_score), r: rad(r) })), small = W < 560;
  const chosen = pts.filter((p) => sel && sel.occupation && AJ.match(p.row, sel));
  const top = pts.slice().sort((a, b) => (+b.row.ilo_score) - (+a.row.ilo_score)).slice(0, small ? 6 : 10);
  const used = pts.slice().sort((a, b) => (+b.row.ms_score) - (+a.row.ms_score)).slice(0, small ? 4 : 15);
  const none = AJ.spread(pts.filter((p) => p.row.band === 'Not exposed').sort((a, b) => (+b.row.ilo_score) - (+a.row.ilo_score)), small ? 4 : 10);
  AJ.placeLabels(svg, [...new Set([...chosen, ...top, ...used, ...none])].map((p) => ({ x: p.x, y: p.y, r: p.r, dot: p, text: p.row.occupation })), pts, [m.l + 2, m.t + 8, W, H - m.b - 2]);
};

dash.calc('pay_sum', {
  title: 'US salary against exposure',
  description: 'Rank correlation between exposure score and US median salary for the listed occupations, and how many High-level jobs pay more than the median for all US jobs, including those on employers\' lists to shrink or grow, and the best and least paid of them.',
  inputs: ['world_occ', 'us_pay_ref'],
  fn: (occ, ref) => {
    const p = occ.filter((r) => AJ.has(r.us_median_pay)), all = +ref[0].us_median_all, high = p.filter((r) => r.band === 'High');
    const rho = AJ.corr(AJ.rank(p.map((r) => +r.ilo_score)), AJ.rank(p.map((r) => +r.us_median_pay)));
    const dec = high.filter((r) => r.wef === 'declining'), gro = high.filter((r) => r.wef === 'growing');
    const hi = d3.greatest(high, (r) => +r.us_median_pay), lo = d3.least(high, (r) => +r.us_median_pay);
    return [{ dec_n: dec.length, dec_below: dec.filter((r) => +r.us_median_pay < all).length, gro_n: gro.length, gro_above: gro.filter((r) => +r.us_median_pay > all).length,
      hi_job: hi.occupation, hi_pay: +hi.us_median_pay, lo_job: lo.occupation, lo_pay: +lo.us_median_pay, n: p.length, rho: Math.round(rho * 100) / 100, high_n: high.length, high_above: high.filter((r) => +r.us_median_pay > all).length, us_median: all, mid_exp: d3.median(p, (r) => +r.ilo_score) }];
  }
});
['n', 'rho', 'high_n', 'high_above'].forEach((f) => AJ.val('pay-' + f, 'pay_sum', f));
// Salary view: key takeaways
['rho', 'high_n', 'high_above', 'dec_n', 'dec_below', 'gro_n', 'gro_above'].forEach((f) => AJ.val('sal-' + f, 'pay_sum', f));
['us_median', 'hi_pay', 'lo_pay'].forEach((f) => AJ.val('sal-' + f, 'pay_sum', f, (v) => '$' + d3.format(',')(v)));
['hi_job', 'lo_job'].forEach((f) => AJ.val('sal-' + f, 'pay_sum', f, (v) => v.toLowerCase()));

AJ.payScatter = (el, all) => {
  const s = dash.data('pay_sum');
  if (s.status !== 'ok') { AJ.fail(el, s, 'the salary data'); return; }
  el.replaceChildren();
  const rows = all.filter((r) => AJ.has(r.us_median_pay)), ref = s.data[0];
  const W = Math.max(320, el.clientWidth), narrow = W < 560, H = narrow ? 460 : Math.min(620, Math.max(420, W * 0.6));
  const m = { l: 50, r: 14, t: 22, b: 40 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain([0.05, 0.75]).range([m.l, W - m.r]), y = d3.scaleLog().domain([30000, 270000]).range([H - m.b, m.t]);
  const yt = [30000, 40000, 60000, 90000, 130000, 200000];
  svg.append('g').attr('class', 'grid').selectAll('line').data(yt).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y);
  svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(narrow ? 4 : 7).tickFormat(d3.format('.1f')));
  svg.append('g').attr('class', 'axis').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).tickValues(yt).tickFormat((v) => '$' + v / 1000 + 'k'));
  svg.append('text').attr('class', 'muted').attr('x', W - m.r).attr('y', H - 6).attr('text-anchor', 'end').text('Exposure: what AI tools could do');
  svg.append('text').attr('class', 'muted').attr('x', m.l + 6).attr('y', 12).text('US median salary per year');
  const ym = y(ref.us_median), xm = x(ref.mid_exp);
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', ym).attr('y2', ym).style('stroke', 'var(--color-fg-muted)').style('stroke-dasharray', '4 3');
  svg.append('line').attr('x1', xm).attr('x2', xm).attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--color-fg-muted)').style('stroke-dasharray', '4 3');
  const placed = [], lg = svg.append('g');
  const box = (x0, x1, y0, yb) => placed.push({ x0, x1, y0, yb });
  const ml = lg.append('text').attr('class', 'muted halo').style('font-size', '11px').attr('x', m.l + 6).attr('y', ym - 5).text('US median, all jobs: $' + d3.format(',')(ref.us_median));
  box(m.l + 6, m.l + 6 + ml.node().getComputedTextLength(), ym - 16, ym - 4);
  const tip = AJ.tip(el), sel = AJ.state.wsel, R = 5.5;
  rows.forEach((r) => box(x(+r.ilo_score) - R, x(+r.ilo_score) + R, y(+r.us_median_pay) - R, y(+r.us_median_pay) + R));
  svg.insert('g', () => lg.node()).selectAll('circle').data(rows).join('circle').attr('class', 'clickable').attr('cx', (r) => x(+r.ilo_score)).attr('cy', (r) => y(+r.us_median_pay))
    .attr('r', (r) => sel && AJ.match(r, sel) ? R + 3 : R).style('fill', (r) => AJ.bandColor(r.band))
    .style('stroke', (r) => sel && AJ.match(r, sel) ? 'var(--color-fg)' : r.wef ? AJ.wefColor(r.wef) : 'var(--color-bg)').style('stroke-width', (r) => (sel && AJ.match(r, sel)) || r.wef ? 2.5 : 1)
    .style('opacity', (r) => !sel || AJ.match(r, sel) ? 1 : 0.35)
    .on('mousemove', (ev, r) => AJ.tipShow(el, tip, ev, AJ.occTip(r))).on('mouseleave', () => { tip.hidden = true; }).on('click', (ev, r) => AJ.selWorld({ occupation: r.occupation }));
  // name jobs from the outside of the cloud inwards, skipping any name that would touch a dot or another name
  const far = (r) => Math.hypot((x(+r.ilo_score) - xm) / W, (y(+r.us_median_pay) - ym) / H);
  let left = narrow ? 14 : 40;
  rows.slice().sort((a, b) => far(b) - far(a)).forEach((r) => {
    if (left <= 0) return;
    const cx = x(+r.ilo_score), cy = y(+r.us_median_pay), t = lg.append('text').attr('class', 'halo').style('font-size', '11px').style('pointer-events', 'none').text(r.occupation);
    const w = t.node().getComputedTextLength(), o = R + 3;
    for (const [dx, dy, an] of [[o, 4, 'start'], [-o, 4, 'end'], [0, -o, 'middle'], [0, o + 9, 'middle']]) {
      const x0 = an === 'start' ? cx + dx : an === 'end' ? cx + dx - w : cx - w / 2, x1 = x0 + w, yb = cy + dy, y0 = yb - 10;
      if (x0 < m.l || x1 > W - 2 || y0 < 14 || yb > H - m.b) continue;
      if (placed.some((p) => !(x1 < p.x0 || x0 > p.x1 || yb < p.y0 || y0 > p.yb))) continue;
      t.attr('x', cx + dx).attr('y', yb).attr('text-anchor', an); box(x0, x1, y0, yb); left--; return;
    }
    t.remove();
  });
};

AJ.worldSankey = (el, rows) => {
  const groups = [...d3.rollup(rows, (v) => d3.mean(v, (r) => +r.ilo_score), (r) => r.group)].sort((a, b) => b[1] - a[1]).map((a) => a[0]);
  const occs = rows.slice().sort((a, b) => AJ.bands.indexOf(a.band) - AJ.bands.indexOf(b.band) || (+b.ilo_score) - (+a.ilo_score));
  const byOcc = new Map(rows.map((r) => [r.occupation, r]));
  const links = [];
  const add = (c, s, t) => { const f = links.find((l) => l.c === c && l.s === s && l.t === t); if (f) f.v++; else links.push({ c, s, t, v: 1 }); };
  rows.forEach((r) => { add(0, r.group, r.band); add(1, r.band, r.occupation); });
  const sel = AJ.state.wsel;
  const hit = (r) => !!sel && AJ.match(r, sel);
  const all = dash.data('world_occ').data || [];
  const tb10 = AJ.iiTop(all, 'ii_build'), ta10 = AJ.iiTop(all, 'ii_assure');
  const mk = (n) => (tb10.has(n) ? '◆' : '') + (ta10.has(n) ? '◇' : '') + (tb10.has(n) || ta10.has(n) ? ' ' : '');
  AJ.sankey(el, {
    cols: [groups, AJ.bands, occs.map((r) => r.occupation)], links,
    labelClass: (ci, n) => ci === 2 && (tb10.has(n) || ta10.has(n)) ? 'top' : null,
    color: (ci, n) => ci === 0 ? 'var(--color-fg-muted)' : ci === 1 ? AJ.bandColor(n) : AJ.bandColor(byOcc.get(n).band),
    linkColor: (l) => l.c === 0 ? AJ.bandColor(l.t) : AJ.bandColor(l.s),
    label: (ci, n, v) => ci === 2 ? mk(n) + n + ' (' + d3.format('.2f')(byOcc.get(n).ilo_score) + ')' : n + ' (' + v + ')',
    hasSel: !!sel,
    recs: rows.map((r) => [r.group, r.band, r.occupation]), recSel: (i) => hit(rows[i]),
    onNode: (ci, n) => AJ.selWorld(ci === 0 ? { group: n } : ci === 1 ? { band: n } : { occupation: n }),
    onLink: (l) => AJ.selWorld(l.c === 0 ? { group: l.s, band: l.t } : { occupation: l.t })
  }, (l) => [AJ.line('b', l.s + ' to ' + l.t), AJ.line('span', l.c === 0 ? l.v + (l.v === 1 ? ' job' : ' jobs') : 'Exposure score ' + d3.format('.2f')(byOcc.get(l.t).ilo_score)),
    AJ.line('span', l.c === 0 ? rows.filter((r) => r.group === l.s && r.band === l.t).map((r) => r.occupation).join(', ') : byOcc.get(l.t).group)]);
};

AJ.donut = (el, rows) => {
  el.replaceChildren();
  const W = Math.max(320, el.clientWidth), H = 300, R = Math.min(130, H / 2 - 10);
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const counts = AJ.bands.map((b) => ({ band: b, n: rows.filter((r) => r.band === b).length })).filter((c) => c.n > 0);
  const total = d3.sum(counts, (c) => c.n);
  const cx = Math.min(W / 2, R + 20);
  const g = svg.append('g').attr('transform', `translate(${cx},${H / 2})`);
  const arcs = d3.pie().sort(null).value((c) => c.n)(counts);
  const arc = d3.arc().innerRadius(R * 0.6).outerRadius(R);
  const tip = AJ.tip(el);
  const sel = AJ.state.wsel;
  const isSel = (b) => sel && sel.band === b && Object.keys(sel).length === 1;
  g.selectAll('path').data(arcs).join('path').attr('class', 'clickable').attr('d', (a) => isSel(a.data.band) ? d3.arc().innerRadius(R * 0.6).outerRadius(R + 8)(a) : arc(a))
    .style('fill', (a) => AJ.bandColor(a.data.band)).style('stroke', 'var(--color-bg)').style('stroke-width', 2).style('opacity', (a) => !sel || isSel(a.data.band) ? 1 : 0.4)
    .on('click', (ev, a) => AJ.selWorld({ band: a.data.band }))
    .on('mousemove', (ev, a) => AJ.tipShow(el, tip, ev, [L('b', a.data.band), L('span', a.data.n + ' of ' + total + ' occupations'),
      L('span', rows.filter((r) => r.band === a.data.band).map((r) => r.occupation).slice(0, 10).join(', ') + (a.data.n > 10 ? '…' : ''))]))
    .on('mouseleave', () => { tip.hidden = true; });
  g.append('text').attr('text-anchor', 'middle').attr('y', -2).style('font-size', '28px').style('font-family', 'var(--font-anthropic-serif)').text(total);
  g.append('text').attr('class', 'muted').attr('text-anchor', 'middle').attr('y', 18).text('occupations');
  const lx = cx + R + 30;
  if (lx + 120 < W) {
    const lg = svg.append('g');
    counts.forEach((c, i) => {
      const yy = H / 2 - counts.length * 16 + i * 32 + 10;
      lg.append('text').attr('x', lx).attr('y', yy).style('font-size', '20px').style('font-family', 'var(--font-anthropic-serif)').text(Math.round(c.n / total * 100) + '%');
      lg.append('text').attr('class', 'muted').attr('x', lx + 52).attr('y', yy).text(c.band + ' (' + c.n + ')');
    });
  }
};

dash.draw('wtable', (tb) => {
  const d = dash.data('world_occ');
  tb.replaceChildren();
  if (d.status !== 'ok') { const td = tb.insertRow().insertCell(); td.colSpan = 10; td.textContent = d.status === 'error' ? 'Could not load the occupation data.' : '—'; return; }
  const all = d.data, tb10 = AJ.iiTop(all, 'ii_build'), ta10 = AJ.iiTop(all, 'ii_assure');
  AJ.worldRows().filter((r) => AJ.match(r, AJ.state.wsel)).forEach((r) => {
    const tr = tb.insertRow();
    const c = (v, cls) => { const td = tr.insertCell(); td.textContent = v; if (cls) td.className = cls; };
    c(String(r.rank), 'num'); c(r.occupation); c(r.group); c(d3.format('.2f')(r.ilo_score), 'num'); c(r.ilo_level); c(d3.format('.3f')(r.ms_score), 'num');
    c(r.wef === 'declining' ? '▼ declining' : r.wef === 'growing' ? '▲ growing' : '', r.wef === 'declining' ? 'down' : r.wef === 'growing' ? 'up' : '');
    c(AJ.has(r.us_median_pay) ? d3.format(',')(+r.us_median_pay) : 'no data', 'num');
    c(AJ.has(r.ii_build) ? d3.format('.0f')(r.ii_build) : 'no data', 'num' + (tb10.has(r.occupation) ? ' top' : ''));
    c(AJ.has(r.ii_assure) ? d3.format('.0f')(r.ii_assure) : 'no data', 'num' + (ta10.has(r.occupation) ? ' top' : ''));
  });
});

// ---------- AI readiness (II) ----------
// items: {x, y, r, text} in order of priority; dots: every point to keep clear of; box: [x0, y0, x1, y1] the names must stay in.
// A name sits beside its dot when there is room, otherwise a little further away with a thin line back to it.
AJ.placeLabels = (svg, items, dots, box, keep) => { // keep: other text on the chart to stay clear of
  const lines = svg.append('g').style('pointer-events', 'none'), g = svg.append('g').style('pointer-events', 'none'), small = box[2] < 560, placed = (keep || []).map((n) => { const b = n.getBBox(); return [b.x - 2, b.y, b.x + b.width + 2, b.y + b.height]; });
  const over = (a, b) => !(a[2] < b[0] || a[0] > b[2] || a[3] < b[1] || a[1] > b[3]);
  const onDot = (b, it) => dots.some((d) => d !== it.dot && d.x + d.r > b[0] && d.x - d.r < b[2] && d.y + d.r > b[1] && d.y - d.r < b[3]);
  items.forEach((it) => {
    const t = g.append('text').attr('class', 'halo').style('font-size', '11px').text(it.text), w = t.node().getComputedTextLength(), o = it.r + 3;
    const tries = [[o, 4, 'start'], [-o, 4, 'end'], [o, -7, 'start'], [-o, -7, 'end'], [o, 14, 'start'], [-o, 14, 'end'], [0, -o - 2, 'middle'], [0, o + 10, 'middle']].map((a) => [...a, false]);
    for (let d = 18; d <= (small ? 28 : 78); d += 10) for (let k = 0; k < 16; k++) {
      const an = k / 16 * 2 * Math.PI, dx = d * Math.cos(an), dy = d * Math.sin(an);
      tries.push([dx, dy + 4, dx > 6 ? 'start' : dx < -6 ? 'end' : 'middle', true]);
    }
    const at = ([dx, dy, an]) => { const x0 = it.x + dx - (an === 'start' ? 0 : an === 'end' ? w : w / 2); return [x0 - 1, it.y + dy - 10, x0 + w + 1, it.y + dy + 2]; };
    const fits = (a) => { const b = at(a); return b[0] >= box[0] && b[2] <= box[2] && b[1] >= box[1] && b[3] <= box[3] && !placed.some((p) => over(b, p)); };
    const a = tries.find((q) => fits(q) && !onDot(at(q), it)) || (small ? null : tries.slice(0, 8).find(fits));
    if (!a) { t.remove(); return; }
    t.attr('x', it.x + a[0]).attr('y', it.y + a[1]).attr('text-anchor', a[2]); placed.push(at(a));
    if (a[3]) lines.append('line').attr('x1', it.x).attr('y1', it.y).attr('x2', it.x + a[0]).attr('y2', it.y + a[1] - 4).style('stroke', 'var(--color-fg-muted)').style('stroke-width', 0.75);
  });
};
// n jobs spread as far apart as possible, so their names have room
AJ.spread = (pts, n) => {
  const left = pts.slice(), out = left.length ? [left.shift()] : [];
  while (out.length < n && left.length) { const k = d3.greatestIndex(left, (p) => d3.min(out, (q) => Math.hypot(p.x - q.x, p.y - q.y))); out.push(left.splice(k, 1)[0]); }
  return out;
};
// job group -> exposure level -> where the job stands on the two tracks
AJ.iiSankey = (el) => {
  el.setAttribute('aria-label', 'Flow from job group to exposure level to AI readiness');
  const rows = AJ.iiRows(), key = ['group', 'band', 'quad'], links = [];
  const add = (c, s, t) => { const f = links.find((l) => l.c === c && l.s === s && l.t === t); if (f) f.v++; else links.push({ c, s, t, v: 1 }); };
  rows.forEach((r) => { add(0, r.group, r.band); add(1, r.band, r.quad); });
  const groups = [...d3.rollup(rows, (v) => d3.mean(v, (r) => +r.ilo_score), (r) => r.group)].sort((a, b) => b[1] - a[1]).map((a) => a[0]);
  const sel = AJ.state.isel, hit = (r) => !!sel && AJ.match(r, sel);
  AJ.sankey(el, { cols: [groups, AJ.bands, AJ.QUADS.slice(0, 4)], links, minH: 480,
    label: (ci, n, v) => el.clientWidth >= 560 ? n + ' (' + v + ')' : ci === 1 ? n : (ci === 2 ? { 'Halfway or more on both': 'Both', 'Closer to building': 'Building', 'Closer to compliance': 'Compliance', 'Under halfway on both': 'Neither' }[n] : n) + ' (' + v + ')',
    color: (ci, n) => ci === 0 ? 'var(--color-fg-muted)' : ci === 1 ? AJ.bandColor(n) : AJ.quadColor(n),
    linkColor: (l) => l.c === 0 ? AJ.bandColor(l.t) : AJ.quadColor(l.t),
    hasSel: !!sel, recs: rows.map((r) => key.map((f) => r[f])), recSel: (i) => hit(rows[i]),
    onNode: (ci, n) => AJ.selIi({ [key[ci]]: n }), onLink: (l) => AJ.selIi({ [key[l.c]]: l.s, [key[l.c + 1]]: l.t })
  }, (l) => { const rs = rows.filter((r) => r[key[l.c]] === l.s && r[key[l.c + 1]] === l.t);
    return [L('b', l.s + ' to ' + l.t), L('span', l.v + (l.v === 1 ? ' job' : ' jobs')), L('span', rs.map((r) => r.occupation).join(', '))]; });
};
dash.draw('iiquad', (el) => {
  const d = dash.data('world_occ');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the occupation data'); return; }
  const other = { sankey: AJ.iiSankey, ranges: AJ.iiRanges, map: AJ.iiMap, land: AJ.iiLand, near: AJ.iiNear }[AJ.state.iiview];
  if (other) { other(el); return; }
  el.setAttribute('aria-label', 'Occupations by II-Build and II-Assure score');
  el.replaceChildren();
  const rows = AJ.iiRows();
  const W = Math.max(320, el.clientWidth), H = Math.min(680, Math.max(420, W * 0.66));
  const m = { l: 42, r: 16, t: 16, b: 40 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain([0, 100]).range([m.l, W - m.r]);
  const y = d3.scaleLinear().domain([0, 100]).range([H - m.b, m.t]);
  const sel = AJ.state.isel;
  const quads = [['Under halfway on both', 0, 50, 0, 50], ['Closer to building', 50, 100, 0, 50], ['Closer to compliance', 0, 50, 50, 100], ['Halfway or more on both', 50, 100, 50, 100]];
  svg.append('g').selectAll('rect').data(quads).join('rect').attr('class', 'clickable')
    .attr('x', (q) => x(q[1])).attr('width', (q) => x(q[2]) - x(q[1])).attr('y', (q) => y(q[4])).attr('height', (q) => y(q[3]) - y(q[4]))
    .style('fill', (q) => sel && sel.quad === q[0] ? 'var(--color-border-line)' : 'transparent').style('fill-opacity', 0.5)
    .on('click', (ev, q) => AJ.selIi({ quad: q[0] }));
  svg.append('g').attr('class', 'grid').selectAll('line').data([25, 75]).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y);
  svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(W < 480 ? 4 : 5));
  svg.append('g').attr('class', 'axis').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5));
  svg.append('line').attr('x1', x(50)).attr('x2', x(50)).attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--cds-chart-axis)').style('stroke-dasharray', '4 3');
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(50)).attr('y2', y(50)).style('stroke', 'var(--cds-chart-axis)').style('stroke-dasharray', '4 3');
  svg.append('text').attr('class', 'muted').attr('x', W - m.r).attr('y', H - 6).attr('text-anchor', 'end').text('II-Build: closeness to AI engineering');
  svg.append('text').attr('class', 'muted').attr('x', m.l + 6).attr('y', m.t + 4).text(W < 560 ? 'II-Assure: closeness to compliance work' : 'II-Assure: closeness to compliance and regulatory work (experimental)');
  const ql = svg.append('g').style('pointer-events', 'none');
  ql.append('text').attr('class', 'muted').attr('x', W - m.r - 4).attr('y', y(50) - 8).attr('text-anchor', 'end').style('font-size', '11px').text('Closer to building');
  ql.append('text').attr('class', 'muted').attr('x', W - m.r - 4).attr('y', m.t + 22).attr('text-anchor', 'end').style('font-size', '11px').text('Halfway or more on both');
  ql.append('text').attr('class', 'muted').attr('x', W < 560 ? m.l + 6 : x(50) - 8).attr('y', W < 560 ? y(50) - 8 : y(100) + 18).attr('text-anchor', W < 560 ? 'start' : 'end').style('font-size', '11px').text('Closer to compliance');
  ql.append('text').attr('class', 'muted').attr('x', x(50) - 6).attr('y', H - m.b - 8).attr('text-anchor', 'end').style('font-size', '11px').text('Under halfway on both');
  const tip = AJ.tip(el);
  const hit = (r) => sel && AJ.match(r, sel);
  svg.append('g').selectAll('circle').data(rows).join('circle').attr('class', 'clickable').attr('cx', (r) => x(+r.ii_build)).attr('cy', (r) => y(+r.ii_assure))
    .attr('r', (r) => hit(r) ? 8 : 5.5).style('fill', (r) => AJ.bandColor(r.band))
    .style('stroke', (r) => hit(r) ? 'var(--color-fg)' : 'var(--color-bg)').style('stroke-width', (r) => hit(r) ? 2.5 : 1)
    .style('opacity', (r) => !sel || hit(r) ? 1 : 0.35)
    .on('mousemove', (ev, r) => AJ.tipShow(el, tip, ev, [L('b', r.occupation), L('span', AJ.iiText(r)), L('span', 'Exposure to AI tools: ' + r.band + ' (score ' + d3.format('.2f')(r.ilo_score) + ')'), L('span', r.group)]))
    .on('mouseleave', () => { tip.hidden = true; })
    .on('click', (ev, r) => { ev.stopPropagation(); AJ.selIi({ occupation: r.occupation }); });
  // name every job at 50 or more on either track, then a spread of the Not exposed jobs in the lower left
  const pts = rows.map((r) => ({ row: r, x: x(+r.ii_build), y: y(+r.ii_assure), r: 6 }));
  const best = (p) => Math.max(+p.row.ii_build, +p.row.ii_assure), low = (p) => p.row.quad === 'Under halfway on both';
  const chosen = pts.filter((p) => hit(p.row) && sel.occupation), small = W < 560;
  const lead = new Set([...AJ.iiTop(rows, 'ii_build', 5), ...AJ.iiTop(rows, 'ii_assure', 5)]);
  const ready = pts.filter((p) => !low(p) && (!small || lead.has(p.row.occupation))).sort((a, b) => best(b) - best(a));
  const none = AJ.spread(pts.filter((p) => low(p) && p.row.band === 'Not exposed').sort((a, b) => best(b) - best(a)), small ? 3 : 9);
  AJ.placeLabels(svg, [...new Set([...chosen, ...ready, ...none])].map((p) => ({ x: p.x, y: p.y, r: 6, dot: p, text: p.row.occupation })), pts, [m.l + 2, m.t + 8, W - 2, H - m.b - 2], ql.selectAll('text').nodes());
});
dash.draw('iiheat', (el) => {
  const d = dash.data('world_occ');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the occupation data'); return; }
  el.replaceChildren();
  const T = AJ.II[AJ.state.track];
  let rows = AJ.iiRows().sort((a, b) => (+b[T.key]) - (+a[T.key]));
  if (AJ.state.isel) rows = rows.filter((r) => AJ.match(r, AJ.state.isel));
  else if (!AJ.state.iall) rows = rows.slice(0, 15);
  const table = document.createElement('table'); table.className = 'heat';
  table.setAttribute('data-source', 'world_occ'); table.setAttribute('data-row-key', 'occupation');
  const hr = table.createTHead().insertRow();
  const th = (t, cls, f) => { const e = document.createElement('th'); e.textContent = t; if (cls) e.className = cls; if (f) e.setAttribute('data-field', f); hr.appendChild(e); };
  th('Occupation', null, 'occupation');
  T.crit.forEach(([k, n, w]) => th(n + ' (' + w + ')', 'num', k));
  th(T.name, 'num', T.key); th('Exposure to AI tools', null, 'band');
  const tb = table.createTBody();
  const shade = (v) => { const t = Math.min(Math.abs(v - 5) / 5, 1); const hue = v >= 5 ? 'var(--color-ok)' : 'var(--color-bad)';
    return 'color-mix(in oklab, color-mix(in oklab, ' + hue + ' ' + Math.round(t * 100) + '%, var(--cds-chart-muted)) 45%, var(--color-bg))'; };
  rows.forEach((r) => {
    const tr = tb.insertRow(); tr.setAttribute('data-row', r.occupation);
    const a = tr.insertCell(); a.textContent = r.occupation;
    T.crit.forEach(([k]) => { const c = tr.insertCell(); c.className = 'num cell'; const v = +r[k]; c.textContent = d3.format('.1f')(v);
      c.style.background = shade(v); });
    const c = tr.insertCell(); c.className = 'num total';
    const bar = document.createElement('span'); bar.className = 'bar'; bar.style.width = Math.max(1, +r[T.key]) * 0.6 + 'px';
    const num = document.createElement('b'); num.textContent = d3.format('.0f')(r[T.key]);
    c.append(bar, num); tr.insertCell().textContent = r.band;
  });
  if (!rows.length) { const td = tb.insertRow().insertCell(); td.colSpan = 7; td.textContent = 'No jobs in this selection.'; }
  el.appendChild(table);
});

// ---------- Malaysia ----------
dash.draw('tcsec', (el) => {
  const d = dash.data('tc_sectors');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the TalentCorp sector data'); return; }
  const roles = (dash.data('tc_roles').data || []).filter((r) => AJ.has(r.ii_build));
  const rows = d.data.map((r) => { const rs = roles.filter((x) => x.sector === r.sector);
    return { ...r, p: +r.high_pct, e: +r.high_employees, k: +r.high_roles, ib: rs.length ? d3.mean(rs, (x) => +x.ii_build) : null, ia: rs.length ? d3.mean(rs, (x) => +x.ii_assure) : null }; }).sort((a, b) => b.p - a.p);
  el.replaceChildren();
  const W = Math.max(320, el.clientWidth), rowH = 30, narrow = W < 560, T = 18;
  const svg = d3.select(el).append('svg');
  const lw = Math.min(AJ.measure(svg, rows.map((r) => r.sector)), W * 0.4);
  const iiw = narrow ? 0 : 120, right = (narrow ? 70 : 190) + iiw, left = lw + 10, H = T + rows.length * rowH + 4;
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const g0 = svg; const svgT = svg.append('g').attr('transform', `translate(0,${T})`);
  const x = d3.scaleLinear().domain([0, 35]).range([left, W - right]);
  const lab = svgT.append('g').selectAll('text').data(rows).join('text').attr('x', lw).attr('y', (r, i) => i * rowH + 19).attr('text-anchor', 'end').text((r) => r.sector);
  AJ.fit(lab, lw);
  const sel = AJ.state.msel;
  const on = (r) => sel && sel.sector === r.sector;
  svgT.append('g').selectAll('rect').data(rows).join('rect').attr('x', x(0)).attr('y', (r, i) => i * rowH + 6).attr('height', rowH - 12).attr('rx', 2)
    .attr('width', (r) => Math.max(1, x(r.p) - x(0))).style('fill', (r) => r.sector === 'Global Business Services' ? 'var(--cds-chart-status-critical)' : 'var(--color-fg-muted)')
    .style('opacity', (r) => !sel || on(r) || !sel.sector ? 1 : 0.35).style('stroke', (r) => on(r) ? 'var(--color-fg)' : 'none').style('stroke-width', 2);
  svgT.append('g').selectAll('text').data(rows).join('text').attr('x', (r) => x(r.p) + 6).attr('y', (r, i) => i * rowH + 19)
    .text((r) => narrow ? r.p + '%' : r.p + '%  ' + d3.format(',')(r.e) + ' workers, ' + r.k + ' roles');
  svgT.append('g').selectAll('rect').data(rows).join('rect').attr('class', 'clickable').attr('x', 0).attr('width', W).attr('y', (r, i) => i * rowH).attr('height', rowH).style('fill', 'transparent')
    .on('click', (ev, r) => { if (+r.k > 0) AJ.selMy({ sector: r.sector }); });
  if (!narrow) {
    const xb = W - iiw + 30, xa = W - 20;
    g0.append('text').attr('class', 'muted').attr('x', xb).attr('y', 12).attr('text-anchor', 'end').style('font-size', '11px').text('II-Build');
    g0.append('text').attr('class', 'muted').attr('x', xa).attr('y', 12).attr('text-anchor', 'end').style('font-size', '11px').text('II-Assure');
    const v = (n) => n === null ? '–' : d3.format('.0f')(n);
    svgT.append('g').selectAll('text').data(rows).join('text').attr('x', xb).attr('y', (r, i) => i * rowH + 19).attr('text-anchor', 'end').style('font-weight', 600).text((r) => v(r.ib)).style('fill', (r) => r.ib !== null && r.ib >= 50 ? 'var(--color-ok)' : null);
    svgT.append('g').selectAll('text').data(rows).join('text').attr('x', xa).attr('y', (r, i) => i * rowH + 19).attr('text-anchor', 'end').style('font-weight', 600).text((r) => v(r.ia)).style('fill', (r) => r.ia !== null && r.ia >= 50 ? 'var(--color-ok)' : null);
  }
});

dash.draw('tcflow', (el) => {
  const d = dash.data('tc_roles');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the TalentCorp roles'); return; }
  const rows = d.data;
  const sectors = [...d3.rollup(rows, (v) => v.length, (r) => r.sector)].sort((a, b) => b[1] - a[1]).map((a) => a[0]);
  const fams = AJ.FAMILIES.filter((f) => rows.some((r) => r.family === f));
  const links = [];
  const add = (c, s, t) => { const f = links.find((l) => l.c === c && l.s === s && l.t === t); if (f) f.v++; else links.push({ c, s, t, v: 1 }); };
  const ii = AJ.state.mright === 'ii', third = ii ? 'ii_quad' : 'band';
  rows.forEach((r) => { add(0, r.sector, r.family); add(1, r.family, r[third]); });
  const sel = AJ.state.msel;
  const hit = (r) => sel && AJ.match(r, sel);
  const key = ['sector', 'family', third];
  const avg = (rs) => { const v = rs.filter((r) => AJ.has(r.ii_build)); return v.length ? [d3.mean(v, (r) => +r.ii_build), d3.mean(v, (r) => +r.ii_assure)] : null; };
  const iiTxt = (rs) => { const a = avg(rs); return a ? d3.format('.0f')(a[0]) + '/' + d3.format('.0f')(a[1]) : '–'; };
  const col3 = ii ? AJ.QUADS : AJ.bands, c3 = ii ? AJ.quadColor : AJ.bandColor;
  AJ.sankey(el, { cols: [sectors, fams, col3], links,
    label: (ci, n, v) => ci === 1 ? iiTxt(rows.filter((r) => r.family === n)) + '  ' + n + ' (' + v + ')' : n + ' (' + v + ')',
    color: (ci, n) => ci === 2 ? c3(n) : ci === 0 ? 'var(--color-fg-muted)' : 'var(--color-fg)',
    linkColor: (l) => l.c === 1 ? c3(l.t) : 'var(--color-fg-muted)',
    hasSel: !!sel,
    recs: rows.map((r) => key.map((f) => r[f])), recSel: (i) => hit(rows[i]),
    onNode: (ci, n) => AJ.selMy({ [key[ci]]: n }),
    onLink: (l) => AJ.selMy({ [key[l.c]]: l.s, [key[l.c + 1]]: l.t })
  }, (l) => { const rs = rows.filter((r) => l.c === 0 ? (r.sector === l.s && r.family === l.t) : (r.family === l.s && r[third] === l.t)); const a = avg(rs);
    return [L('b', l.s + ' to ' + l.t), L('span', l.v + (l.v === 1 ? ' role' : ' roles')),
      L('span', a ? 'Average AI readiness: II-Build ' + d3.format('.0f')(a[0]) + ', II-Assure ' + d3.format('.0f')(a[1]) : 'AI readiness: no O*NET data'),
      L('span', rs.map((r) => r.role).join('; '))]; });
});

dash.draw('tcroles', (tb) => {
  const d = dash.data('tc_roles');
  tb.replaceChildren();
  if (d.status !== 'ok') { const td = tb.insertRow().insertCell(); td.colSpan = 8; td.textContent = d.status === 'error' ? 'Could not load the TalentCorp roles.' : '—'; return; }
  const topv = (k) => { const v = d.data.filter((r) => AJ.has(r[k])).map((r) => +r[k]).sort((a, b) => b - a); return v.length ? v[Math.min(9, v.length - 1)] : Infinity; };
  const cb = topv('ii_build'), ca = topv('ii_assure');
  d.data.filter((r) => AJ.match(r, AJ.state.msel)).forEach((r) => {
    const tr = tb.insertRow(); tr.dataset.key = encodeURIComponent(r.id);
    [r.sector, r.cluster, r.role, r.family, r.isco_title, r.band].forEach((v) => { tr.insertCell().textContent = v; });
    [['ii_build', cb], ['ii_assure', ca]].forEach(([k, cut]) => { const td = tr.insertCell(); td.className = 'num' + (AJ.has(r[k]) && +r[k] >= cut ? ' top' : '');
      td.textContent = AJ.has(r[k]) ? d3.format('.0f')(r[k]) : 'no data'; });
  });
});

dash.draw('dosm', (el) => {
  const model = AJ.state.base === 'model';
  const d = dash.data(model ? 'my_ilomodel' : 'my_dosm');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the Malaysia employment data'); return; }
  const pre = model ? 'emp_' : 'dosm_';
  const rows = d.data.map((r) => ({ name: r.name, vals: AJ.bands.map((b) => +r[pre + b] || 0) })).sort((a, b) => b.vals[0] - a.vals[0] || d3.sum(b.vals) - d3.sum(a.vals));
  el.replaceChildren();
  const W = Math.max(320, el.clientWidth), rowH = 30, top = 22;
  const svg = d3.select(el).append('svg');
  const lw = Math.min(AJ.measure(svg, rows.map((r) => r.name)), W * 0.4);
  const left = lw + 10, right = 84, H = top + rows.length * rowH;
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => d3.sum(r.vals))]).nice().range([left, W - right]);
  svg.append('g').attr('class', 'grid').selectAll('line').data(x.ticks(4)).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H);
  svg.append('g').attr('class', 'axis').selectAll('text').data(x.ticks(4)).join('text').attr('x', x).attr('y', 12).attr('text-anchor', 'middle').text((v) => d3.format(',')(v) + 'k');
  const lab = svg.append('g').selectAll('text').data(rows).join('text').attr('x', lw).attr('y', (r, i) => top + i * rowH + 19).attr('text-anchor', 'end').text((r) => r.name);
  AJ.fit(lab, lw);
  const tip = AJ.tip(el);
  rows.forEach((r, i) => {
    let acc = 0;
    r.vals.forEach((v, j) => {
      svg.append('rect').attr('x', x(acc)).attr('y', top + i * rowH + 5).attr('height', rowH - 10).attr('width', Math.max(0, x(acc + v) - x(acc)))
        .style('fill', AJ.bandColor(AJ.bands[j])).style('stroke', 'var(--color-bg)').style('stroke-width', 1)
        .on('mousemove', (ev) => AJ.tipShow(el, tip, ev, [L('b', r.name), L('span', AJ.bands[j] + ': ' + d3.format(',.0f')(v) + 'k workers'), L('span', 'Group total: ' + d3.format(',.0f')(d3.sum(r.vals)) + 'k')]))
        .on('mouseleave', () => { tip.hidden = true; });
      acc += v;
    });
    if (r.vals[0] > 0) svg.append('text').attr('class', 'muted').attr('x', x(acc) + 4).attr('y', top + i * rowH + 19).text(d3.format(',.0f')(r.vals[0]) + 'k high');
  });
});
})();
