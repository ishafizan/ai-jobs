// posters: evidence charts
(function () {
const AJ = window.AJ;
const L = (t, s) => AJ.line(t, s);

dash.draw('p1scatter', (el) => {
  const d = dash.data('world_occ');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the occupation data'); return; }
  const rows = d.data.filter((r) => r.poster1 !== null && r.poster1 !== undefined);
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth), H = Math.min(360, Math.max(240, W * 0.55));
  const m = { l: 38, r: 12, t: 12, b: 36 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain([0.1, 0.75]).range([m.l, W - m.r]);
  const y = d3.scaleLinear().domain([40, 100]).range([H - m.b, m.t]);
  svg.append('g').attr('class', 'grid').selectAll('line').data(y.ticks(6)).join('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y).attr('y2', y);
  svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(W < 480 ? 4 : 6).tickFormat(d3.format('.1f')));
  svg.append('g').attr('class', 'axis').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(6));
  svg.append('text').attr('class', 'muted').attr('x', W - m.r).attr('y', H - 4).attr('text-anchor', 'end').text('Exposure score');
  svg.append('text').attr('class', 'muted').attr('x', m.l + 6).attr('y', m.t + 6).text('Poster 1 "risk"');
  const tip = AJ.tip(el);
  svg.append('g').selectAll('circle').data(rows).join('circle').attr('cx', (r) => x(+r.ilo_score)).attr('cy', (r) => y(+r.poster1)).attr('r', 5)
    .style('fill', (r) => AJ.bandColor(r.band)).style('stroke', 'var(--color-fg-muted)').style('stroke-width', 0.5)
    .on('mousemove', (ev, r) => AJ.tipShow(el, tip, ev, [L('b', r.occupation), L('span', 'Poster 1: ' + r.poster1), L('span', 'Exposure score: ' + d3.format('.2f')(r.ilo_score) + ', ' + r.ilo_level)]))
    .on('mouseleave', () => { tip.hidden = true; });
});

dash.draw('p3range', (el) => {
  const d = dash.data('poster3');
  if (d.status !== 'ok') { AJ.fail(el, d, 'Poster 3\'s numbers'); return; }
  const models = ['Gemini', 'ChatGPT', 'DeepSeek', 'Grok', 'Claude', 'Muse', 'Perplexity'];
  const rows = d.data.slice().sort((a, b) => (+b.poster_avg) - (+a.poster_avg));
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth), rowH = 18, top = 22;
  const svg = d3.select(el).append('svg');
  const lw = Math.min(AJ.measure(svg, rows.map((r) => r.occupation)), W * 0.4);
  const left = lw + 12, right = 16, H = top + rows.length * rowH + 4;
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain([0, 100]).range([left, W - right]);
  svg.append('g').attr('class', 'grid').selectAll('line').data(x.ticks(5)).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H - 2);
  svg.append('g').attr('class', 'axis').selectAll('text').data(x.ticks(5)).join('text').attr('x', x).attr('y', 12).attr('text-anchor', 'middle').text((v) => v + '%');
  const lab = svg.append('g').selectAll('text').data(rows).join('text').attr('x', lw).attr('y', (r, i) => top + i * rowH + 13).attr('text-anchor', 'end').text((r) => r.occupation);
  AJ.fit(lab, lw);
  const g = svg.append('g');
  rows.forEach((r, i) => {
    const vals = models.map((k) => +r[k]);
    const yy = top + i * rowH + 9;
    g.append('line').attr('x1', x(d3.min(vals))).attr('x2', x(d3.max(vals))).attr('y1', yy).attr('y2', yy).style('stroke', AJ.bandColor(r.band)).style('stroke-width', 6).style('stroke-linecap', 'round').style('opacity', 0.55);
    vals.forEach((v) => g.append('circle').attr('cx', x(v)).attr('cy', yy).attr('r', 2).style('fill', 'var(--color-fg-muted)'));
    g.append('circle').attr('cx', x(+r.poster_avg)).attr('cy', yy).attr('r', 4.5).style('fill', 'var(--color-fg)');
  });
  const tip = AJ.tip(el);
  svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', 0).attr('width', W).attr('y', (r, i) => top + i * rowH).attr('height', rowH).style('fill', 'transparent')
    .on('mousemove', (ev, r) => AJ.tipShow(el, tip, ev, [L('b', r.occupation + ': average ' + r.poster_avg + '%'),
      L('span', models.map((k) => k + ' ' + r[k]).join(', ')), L('span', 'Exposure score: ' + d3.format('.2f')(r.ilo_score) + ' (' + r.isco_title + ')')]))
    .on('mouseleave', () => { tip.hidden = true; });
});
})();
