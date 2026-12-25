// ASEAN: detailed-occupation comparison
(function () {
const AJ = window.AJ;
const L = (t, s) => AJ.line(t, s);
const pc = (v) => d3.format('.1f')(v) + '%';
const FAM = [['cler', 'Clerical', 'var(--cds-chart-status-critical)'], ['prof', 'Professional', 'var(--color-fg)'],
  ['assoc', 'Technical and associate professional', 'color-mix(in oklab, var(--color-fg) 55%, var(--color-bg))'], ['serv', 'Service and sales', 'color-mix(in oklab, var(--color-fg) 25%, var(--color-bg))']];
document.querySelectorAll('.aj .sw[data-fam]').forEach((s) => { s.style.background = FAM.find((f) => f[0] === s.dataset.fam)[2]; });

dash.draw('asean', (el) => {
  const d = dash.data('asean_detailed');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the ASEAN data'); return; }
  el.replaceChildren();
  const rows = d.data, W = Math.max(320, el.clientWidth), rowH = 30, top = 22, sel = AJ.state.country;
  const svg = d3.select(el).append('svg'), name = (r) => r.name + (r.year ? ' (' + r.year + ')' : '');
  const lw = Math.min(AJ.measure(svg, rows.map(name)) + 6, W * 0.42), left = lw + 10, right = 52, H = top + rows.length * rowH + 4;
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => +r.high_pct || 0)]).nice().range([left, W - right]), ticks = x.ticks(W < 560 ? 3 : 6);
  svg.append('g').attr('class', 'grid').selectAll('line').data(ticks).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H);
  svg.append('g').attr('class', 'axis').selectAll('text').data(ticks).join('text').attr('x', x).attr('y', 12).attr('text-anchor', 'middle').text((v) => v + '%');
  const lab = svg.append('g').selectAll('text').data(rows).join('text').attr('x', lw).attr('y', (r, i) => top + i * rowH + 19).attr('text-anchor', 'end').style('font-weight', (r) => r.iso3 === sel ? 600 : null).text(name);
  AJ.fit(lab, lw);
  const tip = AJ.tip(el);
  rows.forEach((r, i) => {
    const y0 = top + i * rowH;
    if (r.high_pct === null || r.high_pct === undefined) svg.append('text').attr('class', 'muted').attr('x', left + 4).attr('y', y0 + 19).text(W < 560 ? 'No detailed data' : 'Detailed data not available');
    else {
      let acc = 0;
      FAM.forEach(([k, , c]) => { const v = +r[k]; svg.append('rect').attr('x', x(acc)).attr('y', y0 + 6).attr('height', rowH - 12).attr('width', Math.max(0, x(acc + v) - x(acc))).style('fill', c).style('stroke', 'var(--color-bg)').style('stroke-width', 0.8); acc += v; });
      svg.append('circle').attr('cx', x(+r.broad_pct)).attr('cy', y0 + rowH / 2).attr('r', 5).style('fill', 'var(--color-bg)').style('stroke', 'var(--color-fg)').style('stroke-width', 2);
      svg.append('text').attr('x', x(+r.high_pct) + 6).attr('y', y0 + 19).style('font-weight', 600).text(pc(+r.high_pct));
    }
    svg.append('rect').attr('class', 'clickable').attr('x', 0).attr('y', y0).attr('width', W).attr('height', rowH).style('fill', 'transparent')
      .on('mousemove', (ev) => AJ.tipShow(el, tip, ev, r.year ? [L('b', name(r)), L('span', 'Highly exposed: ' + pc(+r.high_pct) + ' of workers'), ...FAM.map(([k, n]) => L('span', n + ': ' + pc(+r[k]))), L('span', 'Broad estimate, same survey: ' + pc(+r.broad_pct)), L('span', 'Some exposure: ' + pc(+r.any_pct))] : [L('b', r.name), L('span', 'Detailed data not available')]))
      .on('mouseleave', () => { tip.hidden = true; }).on('click', () => AJ.selCountry(r.iso3));
  });
});

dash.draw('asean-h', (el) => {
  const r = (dash.data('asean_detailed').data || []).find((x) => x.iso3 === AJ.state.country);
  el.textContent = !r ? '—' : r.year ? r.name + ': the groups with the most highly exposed workers, ' + r.year : 'No detailed groups for ' + r.name + '. Click another country above to see its groups.';
});

dash.draw('aseang', (el) => {
  const d = dash.data('asean_groups');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the ASEAN data'); return; }
  el.replaceChildren();
  const rows = d.data.filter((r) => r.iso3 === AJ.state.country).map((r) => ({ name: r.name, total: +r.workers_k, high: +r.workers_k * +r.share_High })).slice(0, 8);
  if (!rows.length) return;
  const max = d3.max(rows, (r) => r.high), unit = max >= 1000 ? 1000 : 1, un = unit === 1000 ? ' million' : ',000';
  const txt = (v) => unit === 1000 ? d3.format('.2f')(v / 1000) + un : v < 1 ? 'under 1,000' : d3.format(',.0f')(v) + un;
  const W = Math.max(320, el.clientWidth), rowH = 26, right = 92, svg = d3.select(el).append('svg');
  const lw = Math.min(AJ.measure(svg, rows.map((r) => r.name)), W * 0.46), left = lw + 10, H = rows.length * rowH + 4;
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain([0, max]).range([left, W - right]), tip = AJ.tip(el);
  const lab = svg.append('g').selectAll('text').data(rows).join('text').attr('x', lw).attr('y', (r, i) => i * rowH + 17).attr('text-anchor', 'end').text((r) => r.name);
  AJ.fit(lab, lw);
  rows.forEach((r, i) => {
    svg.append('rect').attr('x', left).attr('y', i * rowH + 5).attr('height', rowH - 10).attr('width', Math.max(1, x(r.high) - left)).style('fill', AJ.bandColor('High'));
    svg.append('text').attr('x', x(r.high) + 6).attr('y', i * rowH + 17).text(txt(r.high));
    svg.append('rect').attr('x', 0).attr('y', i * rowH).attr('width', W).attr('height', rowH).style('fill', 'transparent')
      .on('mousemove', (ev) => AJ.tipShow(el, tip, ev, [L('b', r.name), L('span', 'Highly exposed: about ' + txt(r.high) + ' workers'), L('span', 'Whole group: ' + txt(r.total))])).on('mouseleave', () => { tip.hidden = true; });
  });
});
AJ.applyCountry();
})();
