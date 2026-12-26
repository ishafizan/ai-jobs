// readiness: score ranges, skills map and 3D landscape (AI readiness tab), use against exposure (World tab)
(function () {
const AJ = window.AJ;
const L = (t, s) => AJ.line(t, s);
const f0 = d3.format('.0f');
const byOcc = (rows) => new Map(rows.map((r) => [r.occupation, r]));
const SIDE = { above: 'var(--color-ok)', 'too close': '#e0a526', below: 'var(--cds-chart-muted)' };
const ready = (el, ids) => { for (const id of ids) { const d = dash.data(id); if (d.status !== 'ok' || !d.data.length) { AJ.fail(el, d, 'the data for this chart'); return false; } } return true; };
const iiTip = (r) => [L('b', r.occupation), L('span', AJ.iiText(r)), L('span', 'Exposure to AI tools: ' + r.band), L('span', r.group)];

// ---------- score ranges ----------
AJ.iiRanges = (el) => {
  if (!ready(el, ['ii_ranges', 'world_occ'])) return;
  el.replaceChildren();
  const tr = AJ.state.track, info = byOcc(AJ.iiRows()), sel = AJ.state.isel;
  const all = dash.data('ii_ranges').data.slice().sort((a, b) => b[tr] - a[tr]);
  const rows = all.slice(0, 25);
  el.setAttribute('aria-label', 'The 25 highest scores on ' + AJ.II[tr].name + ' with the range each takes when ratings, target roles and weights vary');
  const W = Math.max(320, el.clientWidth), rowH = 24, top = 26, H = top + rows.length * rowH + 28;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const lw = Math.min(AJ.measure(svg, rows.map((r) => r.occupation)), W * 0.4), right = W < 560 ? 12 : 90;
  const x = d3.scaleLinear().domain([0, 100]).range([lw + 16, W - right]).clamp(true), y = (i) => top + i * rowH + rowH / 2;
  svg.append('g').attr('class', 'grid').selectAll('line').data([0, 25, 75, 100]).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H - 24);
  svg.append('g').attr('class', 'axis').selectAll('text').data([0, 25, 75, 100]).join('text').attr('x', x).attr('y', 14).attr('text-anchor', 'middle').text(String);
  svg.append('line').attr('x1', x(50)).attr('x2', x(50)).attr('y1', top - 6).attr('y2', H - 24).style('stroke', 'var(--color-fg)').style('stroke-dasharray', '4 3');
  svg.append('text').attr('x', x(50)).attr('y', 14).attr('text-anchor', 'middle').style('font-size', '11px').text('50');
  svg.append('text').attr('class', 'muted').attr('x', W - right).attr('y', H - 6).attr('text-anchor', 'end').text(AJ.II[tr].name + ': closeness to ' + AJ.II[tr].long);
  const on = (r) => !sel || (info.get(r.occupation) && AJ.match(info.get(r.occupation), sel)), tip = AJ.tip(el);
  const g = svg.append('g').selectAll('g').data(rows).join('g').attr('class', 'clickable').style('opacity', (r) => on(r) ? 1 : 0.35)
    .on('click', (ev, r) => AJ.selIi({ occupation: r.occupation })).on('mouseleave', () => { tip.hidden = true; })
    .on('mousemove', (ev, r) => AJ.tipShow(el, tip, ev, [L('b', r.occupation), L('span', 'Score ' + d3.format('.1f')(r[tr])), L('span', '95% of the 2,000 runs: ' + d3.format('.1f')(r[tr + '_lo']) + ' to ' + d3.format('.1f')(r[tr + '_hi'])),
      L('span', { above: 'Halfway or more in nearly every run', 'too close': 'Too close to halfway to call', below: 'Under halfway in nearly every run' }[r[tr + '_side']])]));
  g.append('rect').attr('x', 0).attr('width', W).attr('y', (r, i) => top + i * rowH).attr('height', rowH).style('fill', 'transparent');
  AJ.fit(g.append('text').attr('x', lw).attr('y', (r, i) => y(i) + 4).attr('text-anchor', 'end').text((r) => r.occupation), lw);
  g.append('line').attr('x1', (r) => x(r[tr + '_lo'])).attr('x2', (r) => x(r[tr + '_hi'])).attr('y1', (r, i) => y(i)).attr('y2', (r, i) => y(i)).style('stroke', (r) => SIDE[r[tr + '_side']]).style('stroke-width', 8).style('stroke-opacity', 0.35).style('stroke-linecap', 'round');
  g.append('circle').attr('cx', (r) => x(r[tr])).attr('cy', (r, i) => y(i)).attr('r', 5).style('fill', (r) => SIDE[r[tr + '_side']]).style('stroke', 'var(--color-bg)');
  if (W >= 560) g.append('text').attr('class', 'muted').attr('x', W).attr('y', (r, i) => y(i) + 4).attr('text-anchor', 'end').style('font-size', '11px').text((r) => f0(r[tr]) + ' (' + f0(r[tr + '_lo']) + ' to ' + f0(r[tr + '_hi']) + ')');
};

// ---------- skills map (PCA) ----------
AJ.iiMap = (el) => {
  if (!ready(el, ['ii_ranges', 'ii_axes', 'world_occ'])) return;
  el.replaceChildren();
  el.setAttribute('aria-label', 'Jobs placed by how similar their AI-related skills are');
  const info = byOcc(AJ.iiRows()), sel = AJ.state.isel, ax = dash.data('ii_axes').data;
  const rows = dash.data('ii_ranges').data.filter((r) => info.has(r.occupation));
  const W = Math.max(320, el.clientWidth), small = W < 560, H = small ? 430 : Math.min(680, W * 0.62), m = { l: 14, r: 14, t: 26, b: 28 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain(d3.extent(rows, (r) => +r.pc1)).range([m.l + 14, W - m.r - (small ? 20 : 90)]), y = d3.scaleLinear().domain(d3.extent(rows, (r) => +r.pc2)).range([H - m.b - 16, m.t + 16]);
  svg.append('g').attr('class', 'grid').selectAll('line').data([0, 1]).join('line').attr('x1', (d) => d ? x(0) : m.l).attr('x2', (d) => d ? x(0) : W - m.r).attr('y1', (d) => d ? m.t : y(0)).attr('y2', (d) => d ? H - m.b : y(0));
  const cap = svg.append('g');
  cap.append('text').attr('class', 'muted').attr('x', W - m.r).attr('y', H - 6).attr('text-anchor', 'end').text('More of these skills →');
  cap.append('text').attr('class', 'muted').attr('x', m.l).attr('y', 14).text('↑ More technical');
  cap.append('text').attr('class', 'muted').attr('x', m.l).attr('y', H - 6).text('↓ More rules and checking');
  const k = small ? 4.2 : 5.2, arr = svg.append('g').style('pointer-events', 'none');
  ax.forEach((a) => {
    const x1 = x(a.x * k), y1 = y(a.y * k), x0 = x(0), y0 = y(0), q = Math.atan2(y1 - y0, x1 - x0);
    arr.append('path').attr('d', `M${x0},${y0}L${x1},${y1}M${x1 - 7 * Math.cos(q - 0.4)},${y1 - 7 * Math.sin(q - 0.4)}L${x1},${y1}L${x1 - 7 * Math.cos(q + 0.4)},${y1 - 7 * Math.sin(q + 0.4)}`).attr('fill', 'none').style('stroke', 'var(--cds-chart-axis)').style('stroke-width', 1.2);
  });
  const pts = rows.map((r) => ({ row: info.get(r.occupation), x: x(+r.pc1), y: y(+r.pc2), r: 6, far: Math.hypot(r.pc1, r.pc2) }));
  const hit = (r) => sel && AJ.match(r, sel), tip = AJ.tip(el);
  svg.append('g').selectAll('circle').data(pts).join('circle').attr('class', 'clickable').attr('cx', (p) => p.x).attr('cy', (p) => p.y).attr('r', (p) => hit(p.row) ? 8 : 5.5)
    .style('fill', (p) => AJ.bandColor(p.row.band)).style('stroke', (p) => hit(p.row) ? 'var(--color-fg)' : 'var(--color-bg)').style('stroke-width', (p) => hit(p.row) ? 2.5 : 1).style('opacity', (p) => !sel || hit(p.row) ? 1 : 0.35)
    .on('mousemove', (ev, p) => AJ.tipShow(el, tip, ev, iiTip(p.row))).on('mouseleave', () => { tip.hidden = true; }).on('click', (ev, p) => AJ.selIi({ occupation: p.row.occupation }));
  const box = [m.l, m.t, W - 2, H - m.b], ends = ax.map((a) => ({ x: x(a.x * k), y: y(a.y * k), r: 1, text: a.name, axis: true }));
  const chosen = pts.filter((p) => hit(p.row) && sel.occupation), far = pts.filter((p) => p.x > x(0) || p.far > 2.6 && Math.abs(p.y - y(0)) > 60).sort((a, b) => b.far - a.far).slice(0, small ? 9 : 24);
  const rest = AJ.spread(pts.filter((p) => !far.includes(p)), small ? 3 : 9);
  AJ.placeLabels(svg, [...ends, ...[...new Set([...chosen, ...far, ...rest])].map((p) => ({ x: p.x, y: p.y, r: 6, dot: p, text: p.row.occupation }))], pts, box, cap.selectAll('text').nodes());
  const names = new Set(ax.map((a) => a.name));
  svg.selectAll('text.halo').filter(function () { return names.has(this.textContent); }).style('fill', 'var(--color-fg-muted)').style('font-style', 'italic');
};

// ---------- 3D landscape: where jobs crowd together on the two tracks ----------
const N = 34, BW = 8;
const density = (rows, a, b) => d3.sum(rows, (r) => Math.exp(-((a - r.ii_build) ** 2 + (b - r.ii_assure) ** 2) / (2 * BW * BW)));
AJ.iiLand = (el) => {
  if (!ready(el, ['world_occ'])) return;
  el.replaceChildren();
  el.setAttribute('aria-label', 'Three-dimensional surface showing where jobs crowd together on the two AI readiness tracks');
  const rows = AJ.iiRows().map((r) => Object.assign({}, r, { ii_build: +r.ii_build, ii_assure: +r.ii_assure })), sel = AJ.state.isel;
  const W = Math.max(320, el.clientWidth), small = W < 560, H = small ? 380 : Math.min(640, W * 0.56);
  const grid = d3.range(N + 1).map((i) => d3.range(N + 1).map((j) => density(rows, i / N * 100, j / N * 100)));
  const top = d3.max(grid.flat()), view = AJ.state.iiland || 'both', flat = view === 'above';
  const tilt = { both: 0.5, build: 0.32, assure: 0.32, above: 1 }[view], turn = { both: -135, build: 0, assure: -90, above: 0 }[view], hh = flat ? 0 : H * (view === 'both' ? 0.34 : 0.5), foot = view === 'both' ? 26 : 46;
  // the widest the floor can be so that neither the hill nor the floor leaves the frame at any angle
  const S = Math.min(W * (view === 'both' ? 0.6 : small ? 0.86 : flat ? 0.72 : 0.78), (H - hh - foot - 16) / ((view === 'both' ? 1.415 : 1) * tilt)), y0 = H - foot - (view === 'both' ? 0.7075 : 0.5) * S * tilt;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).style('cursor', view === 'both' ? 'grab' : 'default').style('touch-action', 'pan-y');
  const tip = AJ.tip(el), holder = svg.append('g');
  const paint = () => {
    const q = (turn + (view === 'both' ? AJ.state.iidrag || 0 : 0)) * Math.PI / 180, c = Math.cos(q), s = Math.sin(q);
    // floor point (a, b) on 0-100 and height h on 0-1 to screen; d is the distance from the viewer
    const P = (a, b, h) => { const u = a / 100 - 0.5, v = b / 100 - 0.5, X = u * c - v * s, Y = u * s + v * c; return { x: W / 2 + X * S, y: y0 - Y * S * tilt - h * hh, d: Y }; };
    holder.selectAll('*').remove();
    const line = (pts) => 'M' + pts.map((p) => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join('L');
    const floor = holder.append('g').attr('fill', 'none').style('stroke', 'var(--cds-chart-axis)');
    [0, 50, 100].forEach((t) => { [[P(t, 0, 0), P(t, 100, 0)], [P(0, t, 0), P(100, t, 0)]].forEach((l) => floor.append('path').attr('d', line(l)).style('stroke-dasharray', t === 50 ? '4 3' : null)); });
    const cells = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const h = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]].map((v) => v / top), mean = d3.mean(h);
      if (mean < 0.012) continue;
      const p = [P(i / N * 100, j / N * 100, h[0]), P((i + 1) / N * 100, j / N * 100, h[1]), P((i + 1) / N * 100, (j + 1) / N * 100, h[2]), P(i / N * 100, (j + 1) / N * 100, h[3])];
      cells.push({ p, mean, d: d3.mean(p, (k) => k.d) });
    }
    cells.sort((a, b) => b.d - a.d);
    holder.append('g').selectAll('path').data(cells).join('path').attr('d', (k) => line(k.p) + 'Z')
      .style('fill', (k) => `color-mix(in oklab, #378add ${Math.round(12 + 82 * Math.sqrt(k.mean))}%, var(--color-bg))`).style('stroke', 'var(--color-bg)').style('stroke-width', 0.4).style('stroke-opacity', 0.6);
    const hit = (r) => sel && AJ.match(r, sel);
    const pts = rows.map((r) => ({ row: r, r: 4, ...P(r.ii_build, r.ii_assure, density(rows, r.ii_build, r.ii_assure) / top) })).sort((a, b) => b.d - a.d);
    holder.append('g').selectAll('circle').data(pts).join('circle').attr('class', 'clickable').attr('cx', (p) => p.x).attr('cy', (p) => p.y).attr('r', (p) => hit(p.row) ? 7 : 4)
      .style('fill', (p) => AJ.bandColor(p.row.band)).style('stroke', (p) => hit(p.row) ? 'var(--color-fg)' : 'var(--color-bg)').style('stroke-width', (p) => hit(p.row) ? 2 : 0.8).style('opacity', (p) => !sel || hit(p.row) ? 1 : 0.35)
      .on('mousemove', (ev, p) => { if (!ev.buttons) AJ.tipShow(el, tip, ev, iiTip(p.row)); }).on('mouseleave', () => { tip.hidden = true; }).on('click', (ev, p) => AJ.selIi({ occupation: p.row.occupation }));
    const cap = holder.append('g').style('pointer-events', 'none'), put = (x, y, s, anchor) => cap.append('text').attr('class', 'muted halo').attr('x', x).attr('y', y).attr('text-anchor', anchor).text(s);
    if (view === 'both') [{ ...P(100, 50, 0), t: 'II-Build →' }, { ...P(50, 100, 0), t: 'II-Assure →' }, { ...P(100, 100, 0), t: '100 on both' }].forEach((e) => {
      const out = e.x > W / 2 ? 1 : -1; put(Math.max(4, Math.min(W - 4, e.x + out * 8)), e.y + (e.d < 0 ? 14 : -4), e.t, out > 0 ? (e.x > W - 90 ? 'end' : 'start') : (e.x < 90 ? 'start' : 'end')); });
    else {
      const front = (v) => view === 'assure' ? P(100, v, 0) : P(v, 0, 0), y1 = front(0).y;
      [0, 50, 100].forEach((v) => put(front(v).x, y1 + 16, v, 'middle'));
      put(front(100).x, y1 + 36, view === 'assure' ? 'II-Assure: closeness to compliance work →' : 'II-Build: closeness to AI engineering →', 'end');
      if (flat) put(front(0).x, P(0, 100, 0).y - 6, '↑ II-Assure: closeness to compliance work', 'start');
    }
    const lead = new Set([...AJ.iiTop(rows, 'ii_build', small ? 2 : 6), ...AJ.iiTop(rows, 'ii_assure', small ? 3 : 7)]);
    const named = pts.filter((p) => (hit(p.row) && sel.occupation) || lead.has(p.row.occupation));
    AJ.placeLabels(holder, named.map((p) => ({ x: p.x, y: p.y, r: 4, dot: p, text: p.row.occupation })), pts, [2, 2, W - 2, H - 2], cap.selectAll('text').nodes());
  };
  if (view !== 'both') {
    paint(); // these views do not turn, so the empty sky above them can go
    const sky = Math.max(0, d3.min(holder.selectAll('path,circle,text').nodes(), (n) => n.getBBox().y) - 6), h1 = H - sky;
    svg.attr('viewBox', `0 ${sky} ${W} ${h1}`).attr('height', h1); return;
  }
  let from = null;
  svg.on('pointerdown', (ev) => { from = { x: ev.clientX, a: AJ.state.iidrag || 0 }; }).on('pointermove', (ev) => { if (!from || !ev.buttons) return; AJ.state.iidrag = from.a - (ev.clientX - from.x) * 0.5; tip.hidden = true; paint(); })
    .on('pointerup', () => { from = null; }).on('pointerleave', () => { from = null; });
  paint();
};
document.querySelectorAll('.aj [data-land]').forEach((b) => b.addEventListener('click', () => {
  AJ.state.iiland = b.dataset.land; AJ.state.iidrag = 0;
  document.querySelectorAll('.aj [data-land]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
  document.querySelectorAll('.aj [data-land-note]').forEach((n) => { n.hidden = n.dataset.landNote !== AJ.state.iiland; });
  dash.draw('iiquad');
}));
// pick a job and read what surrounds it
dash.draw('landpick', (el) => {
  if (!ready(el, ['world_occ'])) return;
  el.replaceChildren();
  const rows = AJ.iiRows(), me = AJ.state.isel && AJ.state.isel.occupation && rows.find((r) => r.occupation === AJ.state.isel.occupation);
  const lab = document.createElement('label'), s = document.createElement('select'); lab.className = 'ctl'; s.className = 'dash-select'; s.setAttribute('aria-label', 'Find a job on the landscape');
  s.appendChild(new Option('Choose a job', '')); rows.map((r) => r.occupation).sort((a, b) => a.localeCompare(b)).forEach((n) => s.appendChild(new Option(n, n, false, !!me && n === me.occupation)));
  s.addEventListener('change', () => AJ.selIi(s.value ? { occupation: s.value } : null)); lab.append(L('span', 'Find a job'), s); el.appendChild(lab);
  if (!me) return;
  const near = rows.filter((r) => r !== me && Math.abs(r.ii_build - me.ii_build) <= 10 && Math.abs(r.ii_assure - me.ii_assure) <= 10), ahead = (k) => rows.filter((r) => +r[k] > +me[k]).length;
  const p = document.createElement('p'); p.className = 'note'; p.setAttribute('data-source', 'world_occ');
  p.textContent = me.occupation + ': ' + AJ.iiText(me) + '. ' + (near.length ? near.length + (near.length === 1 ? ' other job is' : ' other jobs are') + ' within 10 points on both scores' + (near.length <= 6 ? ': ' + near.map((r) => r.occupation).join(', ') : ', so this is a crowded spot') : 'No other job is within 10 points on both scores, so this spot is nearly empty') + '. ' + ahead('ii_build') + ' of ' + rows.length + ' jobs ' + (ahead('ii_build') === 1 ? 'is' : 'are') + ' closer to AI engineering and ' + ahead('ii_assure') + (ahead('ii_assure') === 1 ? ' is' : ' are') + ' closer to compliance work.';
  el.appendChild(p);
});

// ---------- nearest jobs by skill ----------
const CLOSE = 0.6;
const nearJob = () => (AJ.state.isel && AJ.state.isel.occupation) || 'Secretaries & admin assistants';
const nearRows = () => dash.data('nearest_jobs').data.map((r) => Object.assign({}, r, { sim: +r.sim, onet: +r.onet, zone: +r.zone, match_zone: +r.match_zone }));
let nearPos = null; // the layout is worked out once for each width, so the picture stays put
AJ.iiNear = (el) => {
  if (!ready(el, ['nearest_jobs', 'world_occ'])) return;
  el.replaceChildren();
  const tk = AJ.state.track === 'build' ? 'ii_build' : 'ii_assure', info = byOcc(AJ.iiRows()), rows = nearRows(), W = Math.max(320, el.clientWidth), small = W < 560, H = small ? 520 : Math.min(760, W * 0.68);
  el.setAttribute('aria-label', 'Network of jobs, linked when their skills, knowledge, abilities and work activities are alike');
  const seen = new Set(), links = [];
  d3.group(rows, (r) => r.job).forEach((ms, job) => ms.forEach((m, i) => {
    const k = [job, m.match].sort().join('|'); if ((m.sim < CLOSE && i > 0) || seen.has(k)) return; seen.add(k); links.push({ a: job, b: m.match, sim: m.sim });
  }));
  if (!nearPos || nearPos.W !== W) {
    const nodes = [...info.keys()].map((id) => ({ id }));
    const sim = d3.forceSimulation(nodes).force('l', d3.forceLink(links.map((l) => ({ source: l.a, target: l.b, w: l.sim }))).id((n) => n.id).distance((l) => 30 + (1 - l.w) * 150).strength((l) => l.w >= CLOSE ? 0.5 : 0.25))
      .force('c', d3.forceManyBody().strength(-170)).force('x', d3.forceX(0).strength(0.05)).force('y', d3.forceY(0).strength(0.09)).force('o', d3.forceCollide(15)).stop();
    for (let i = 0; i < 400; i++) sim.tick();
    const x = d3.scaleLinear().domain(d3.extent(nodes, (n) => n.x)).range([small ? 14 : 60, W - (small ? 14 : 90)]), y = d3.scaleLinear().domain(d3.extent(nodes, (n) => n.y)).range([18, H - 18]);
    nearPos = { W, at: new Map(nodes.map((n) => [n.id, { x: x(n.x), y: y(n.y) }])) };
  }
  const at = (n) => nearPos.at.get(n), pick = AJ.state.isel && AJ.state.isel.occupation, sel = AJ.state.isel;
  const mine = new Set(pick ? [pick, ...links.filter((l) => l.a === pick || l.b === pick).flatMap((l) => [l.a, l.b])] : []);
  const lit = (n) => pick ? mine.has(n) : !sel || AJ.match(info.get(n), sel), svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H), tip = AJ.tip(el);
  svg.append('g').selectAll('line').data(links).join('line').attr('x1', (l) => at(l.a).x).attr('y1', (l) => at(l.a).y).attr('x2', (l) => at(l.b).x).attr('y2', (l) => at(l.b).y)
    .style('stroke', (l) => pick && (l.a === pick || l.b === pick) ? 'var(--color-fg)' : 'var(--cds-chart-axis)').style('stroke-width', (l) => l.sim < CLOSE ? 1 : 1 + (l.sim - CLOSE) * 12).style('stroke-dasharray', (l) => l.sim < CLOSE ? '3 3' : null)
    .style('opacity', (l) => pick ? (l.a === pick || l.b === pick ? 0.9 : 0.12) : 0.7);
  const pts = [...info.values()].map((row) => ({ row, r: 7, ...at(row.occupation) })), past = (p) => +p.row[tk] >= 50;
  svg.append('g').selectAll('circle').data(pts).join('circle').attr('class', 'clickable').attr('cx', (p) => p.x).attr('cy', (p) => p.y).attr('r', (p) => p.row.occupation === pick ? 9 : 6.5).style('fill', (p) => AJ.bandColor(p.row.band))
    .style('stroke', (p) => p.row.occupation === pick ? 'var(--color-fg)' : past(p) ? 'var(--color-ok)' : 'var(--color-bg)').style('stroke-width', (p) => p.row.occupation === pick || past(p) ? 3 : 1).style('opacity', (p) => lit(p.row.occupation) ? 1 : 0.3)
    .on('mousemove', (ev, p) => AJ.tipShow(el, tip, ev, [...iiTip(p.row), L('span', 'Closest: ' + rows.filter((r) => r.job === p.row.occupation).slice(0, 3).map((r) => r.match + ' ' + f2(r.sim)).join(', '))])).on('mouseleave', () => { tip.hidden = true; })
    .on('click', (ev, p) => AJ.selIi({ occupation: p.row.occupation }));
  const deg = d3.rollup(links.flatMap((l) => [l.a, l.b]), (v) => v.length, (n) => n), first = (p) => (p.row.occupation === pick ? 200 : mine.has(p.row.occupation) ? 100 : 0) + (past(p) ? 20 : 0) + (deg.get(p.row.occupation) || 0);
  const show = pts.filter((p) => !pick || mine.has(p.row.occupation) || !small).sort((a, b) => first(b) - first(a)).slice(0, small ? (pick ? 14 : 20) : 75);
  AJ.placeLabels(svg, show.map((p) => ({ x: p.x, y: p.y, r: 7, dot: p, text: p.row.occupation })), pts, [2, 2, W - 2, H - 2]);
  svg.selectAll('text.halo').style('opacity', function () { return lit(this.textContent) ? 1 : 0.35; });
};
const f2 = d3.format('.2f');
dash.draw('nearpick', (el) => {
  const d = dash.data('nearest_jobs'); el.replaceChildren(); if (d.status !== 'ok') return;
  const lab = document.createElement('label'), s = document.createElement('select'); lab.className = 'ctl'; s.className = 'dash-select'; s.setAttribute('aria-label', 'Pick a job');
  [...new Set(d.data.map((r) => r.job))].sort((a, b) => a.localeCompare(b)).forEach((n) => { const o = document.createElement('option'); o.textContent = n; o.value = n; o.selected = n === nearJob(); s.appendChild(o); });
  s.addEventListener('change', () => AJ.selIi({ occupation: s.value })); lab.append(L('span', 'Pick a job'), s); el.appendChild(lab);
});
dash.draw('neartab', (el) => {
  if (!ready(el, ['nearest_jobs', 'world_occ'])) return;
  el.replaceChildren();
  const job = nearJob(), info = byOcc(AJ.iiRows()), me = info.get(job), all = nearRows().filter((r) => r.job === job), rank = (b) => AJ.bands.indexOf(b), near = all.slice(0, 5), T = AJ.II[AJ.state.track];
  const lower = all.filter((r) => rank(info.get(r.match).band) > rank(me.band) && !near.includes(r) && r.sim >= 0.45).slice(0, 3); // below 0.45 a match says too little to show
  const t = document.createElement('table'); t.setAttribute('data-source', 'nearest_jobs'); t.setAttribute('data-row-key', 'match');
  const hr = t.createTHead().insertRow(), th = (s, num) => { const e = document.createElement('th'); e.textContent = s; if (num) e.className = 'num'; hr.appendChild(e); };
  th('Closest to: ' + job); th('Likeness', true); th('Exposure to AI tools'); th(T.name, true); th('Preparation needed'); th('Employers to 2030'); th('US median salary ($)', true); th('On O*NET\u2019s related list');
  const tb = t.createTBody(), cell = (tr, s, cls) => { const e = tr.insertCell(); e.textContent = s; if (cls) e.className = cls; return e; };
  const put = (r) => { const o = info.get(r.match), tr = tb.insertRow(), dz = r.match_zone - r.zone; cell(tr, r.match); cell(tr, f2(r.sim) + (r.sim >= CLOSE ? '' : ' (weak)'), 'num'); cell(tr, o.band); cell(tr, f0(o[T.key]), 'num' + (+o[T.key] >= 50 ? ' top' : ''));
    cell(tr, dz === 0 ? 'About the same' : dz > 0 ? (dz > 1 ? 'Much more' : 'More') : 'Less'); cell(tr, o.wef === 'growing' ? '▲ grow' : o.wef === 'declining' ? '▼ shrink' : 'on neither list', o.wef === 'growing' ? 'up' : o.wef === 'declining' ? 'down' : ''); cell(tr, d3.format(',')(+o.us_median_pay), 'num'); cell(tr, r.onet ? 'Yes' : 'No'); };
  near.forEach(put);
  if (lower.length) { const c = tb.insertRow().insertCell(); c.colSpan = 8; c.className = 'sub'; c.textContent = 'Next closest with lower exposure'; lower.forEach(put); }
  el.appendChild(t);
});

// ---------- use against exposure (World) ----------
AJ.fitUse = (occ) => { // straight line of best fit: use score against exposure score, all listed jobs
  const mx = d3.mean(occ, (r) => +r.ilo_score), my = d3.mean(occ, (r) => +r.ms_score);
  const b = d3.sum(occ, (r) => (r.ilo_score - mx) * (r.ms_score - my)) / d3.sum(occ, (r) => (r.ilo_score - mx) ** 2);
  return (r) => +r.ms_score - (my + b * (r.ilo_score - mx));
};
AJ.useGap = (el, rows) => {
  el.replaceChildren();
  const gap = AJ.fitUse(dash.data('world_occ').data), all = rows.map((r) => ({ r, g: gap(r) })).sort((a, b) => b.g - a.g);
  const list = all.length > 26 ? [...all.slice(0, 12), null, ...all.slice(-12)] : all;
  const W = Math.max(320, el.clientWidth), rowH = 22, top = 26, H = top + list.length * rowH + 26;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const lw = Math.min(AJ.measure(svg, list.filter(Boolean).map((d) => d.r.occupation)), W * 0.4), mx = 0.28;
  const x = d3.scaleLinear().domain([-mx, mx]).range([lw + 16, W - 12]), fm = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + d3.format('.2f')(Math.abs(v));
  svg.append('g').attr('class', 'grid').selectAll('line').data([-0.2, -0.1, 0.1, 0.2]).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H - 22);
  svg.append('g').attr('class', 'axis').selectAll('text').data([-0.2, -0.1, 0, 0.1, 0.2]).join('text').attr('x', x).attr('y', 14).attr('text-anchor', 'middle').text((v) => v ? fm(v).slice(0, -1) : '0');
  svg.append('text').attr('class', 'muted').attr('x', x(0) - 8).attr('y', H - 6).attr('text-anchor', 'end').text('← Used less');
  svg.append('text').attr('class', 'muted').attr('x', x(0) + 8).attr('y', H - 6).text('Used more →');
  const sel = AJ.state.wsel, tip = AJ.tip(el), y = (i) => top + i * rowH, items = list.map((d, i) => ({ d, i }));
  svg.append('g').selectAll('text').data(items.filter((t) => !t.d)).join('text').attr('class', 'muted').attr('x', x(0)).attr('y', (t) => y(t.i) + 15).attr('text-anchor', 'middle').style('font-size', '11px').text(() => (all.length - 24) + ' jobs closer to the line');
  const g = svg.append('g').selectAll('g').data(items.filter((t) => t.d)).join('g').attr('class', 'clickable').style('opacity', (t) => !sel || AJ.match(t.d.r, sel) ? 1 : 0.35)
    .on('click', (ev, t) => AJ.selWorld({ occupation: t.d.r.occupation })).on('mouseleave', () => { tip.hidden = true; })
    .on('mousemove', (ev, t) => AJ.tipShow(el, tip, ev, [...AJ.occTip(t.d.r).slice(0, 3), L('span', 'Use against what exposure suggests: ' + fm(t.d.g))]));
  g.append('rect').attr('x', 0).attr('width', W).attr('y', (t) => y(t.i)).attr('height', rowH).style('fill', 'transparent');
  AJ.fit(g.append('text').attr('x', lw).attr('y', (t) => y(t.i) + 15).attr('text-anchor', 'end').text((t) => t.d.r.occupation), lw);
  g.append('rect').attr('x', (t) => Math.min(x(0), x(t.d.g))).attr('width', (t) => Math.max(1, Math.abs(x(t.d.g) - x(0)))).attr('y', (t) => y(t.i) + 4).attr('height', rowH - 8).attr('rx', 2).style('fill', (t) => AJ.bandColor(t.d.r.band));
  g.append('text').attr('class', 'muted').attr('x', (t) => x(t.d.g) + (t.d.g >= 0 ? 5 : -5)).attr('y', (t) => y(t.i) + 15).attr('text-anchor', (t) => t.d.g >= 0 ? 'start' : 'end').style('font-size', '11px').text((t) => fm(t.d.g));
  svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', top - 6).attr('y2', H - 22).style('stroke', 'var(--color-fg)');
};

// ---------- the simulated panel (methodology; not used in any score) ----------
dash.draw('simtasks', (el) => {
  if (!ready(el, ['sim_tasks'])) return;
  el.replaceChildren();
  const q = dash.data('sim_tasks').data.slice().sort((a, b) => b.core - a.core).slice(0, 18), W = Math.max(320, el.clientWidth), small = W < 700, rowH = small ? 40 : 26, top = 24, H = top + q.length * rowH + 26, svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const lab = (r) => r.task + (+r.match ? '' : ' *'), lw = small ? 4 : Math.min(AJ.measure(svg, q.map(lab)), W * 0.56), x = d3.scaleLinear().domain([0, 20]).range([lw + 16, W - 14]), y = (i) => top + i * rowH + (small ? 28 : rowH / 2), tip = AJ.tip(el);
  svg.append('g').attr('class', 'grid').selectAll('line').data([0, 5, 10, 15, 20]).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H - 22);
  svg.append('g').attr('class', 'axis').selectAll('text').data([0, 5, 10, 15, 20]).join('text').attr('x', x).attr('y', 14).attr('text-anchor', 'middle').text(String);
  const g = svg.append('g').selectAll('g').data(q).join('g').on('mousemove', (ev, r) => AJ.tipShow(el, tip, ev, [L('b', r.task), L('span', 'Core for ' + r.y3 + ' of 20 simulated roles at 3 years, ' + r.y15 + ' at 15 years'), L('span', +r.match ? 'Has a close match in the US job data' : 'No close match in the US job data')])).on('mouseleave', () => { tip.hidden = true; });
  g.append('rect').attr('x', 0).attr('width', W).attr('y', (r, i) => top + i * rowH).attr('height', rowH).style('fill', 'transparent');
  AJ.fit(g.append('text').attr('x', small ? 0 : lw).attr('y', (r, i) => small ? top + i * rowH + 14 : y(i) + 4).attr('text-anchor', small ? 'start' : 'end').text(lab), small ? W - 4 : lw);
  g.append('line').attr('x1', (r) => x(+r.y3)).attr('x2', (r) => x(+r.y15)).attr('y1', (r, i) => y(i)).attr('y2', (r, i) => y(i)).style('stroke', 'var(--cds-chart-axis)').style('stroke-width', 2);
  g.append('circle').attr('cx', (r) => x(+r.y15)).attr('cy', (r, i) => y(i)).attr('r', 5.5).style('fill', '#4a7fc1');
  g.append('circle').attr('cx', (r) => x(+r.y3)).attr('cy', (r, i) => y(i)).attr('r', 4.5).style('fill', 'var(--color-bg)').style('stroke', '#4a7fc1').style('stroke-width', 2);
  svg.append('text').attr('class', 'muted').attr('x', W - 4).attr('y', H - 6).attr('text-anchor', 'end').text('Simulated roles, of 20, that call the task core');
});
document.querySelectorAll('#ii-sim').forEach((d) => d.addEventListener('toggle', () => { if (d.open) dash.draw('simtasks'); }));

// ---------- figures for the takeaways ----------
dash.calc('trk_tk', {
  title: 'AI readiness: key takeaways for each chart, by track',
  description: 'Jobs at 50 or more on each track by exposure level, job group and employers\' outlook; how scores are spread in bands of 25; and the leading range on II-Build.',
  inputs: ['world_occ', 'ii_ranges'],
  fn: (occ, rng) => {
    const s = occ.filter((o) => AJ.has(o.ii_build)), num = (a, f) => a.filter(f).length, B = s.filter((o) => +o.ii_build >= 50), A = s.filter((o) => +o.ii_assure >= 50);
    const groups = (a) => new Set(a.map((o) => o.group)).size, lv = (b) => num(A, (o) => o.band === b), band = (k, lo, hi) => num(s, (o) => +o[k] >= lo && +o[k] < hi);
    const one = (n) => { const o = s.find((q) => q.occupation === n); return o ? Math.round(+o.ii_build) : null; }, top = d3.greatest(rng, (q) => q.build) || {};
    return [{ h_n: num(s, (o) => o.band === 'High'), h_under: num(s, (o) => o.band === 'High' && +o.ii_build < 50 && +o.ii_assure < 50), groups: groups(s), d_n: num(s, (o) => o.wef === 'declining'),
      b_n: B.length, b_hi: num(B, (o) => o.band === 'High'), b_groups: groups(B), a_n: A.length, a_groups: groups(A), a_hi: lv('High'), a_mo: lv('Moderate'), a_mi: lv('Minimal'), a_no: lv('Not exposed'),
      a_fin: num(A, (o) => o.group === 'Finance'), fin_n: num(s, (o) => o.group === 'Finance'), a_dec: num(A, (o) => o.wef === 'declining'),
      b_l1: Math.round(top.build_lo), b_h1: Math.round(top.build_hi), b_arch: one('Architects'), b_it: one('IT & technical support'), b_med: Math.round(d3.median(s, (o) => +o.ii_build)),
      b_b0: band('ii_build', 0, 25), b_b1: band('ii_build', 25, 50), a_b0: band('ii_assure', 0, 25), a_b1: band('ii_assure', 25, 50), a_b3: num(s, (o) => +o.ii_assure > 75) }];
  }
});
dash.calc('near_tk', {
  title: 'Nearest jobs: key takeaways by track',
  description: 'Highly exposed jobs whose closest match is also highly exposed, those with no close match at a lower level, and jobs under 50 on each track with a close match (likeness 0.6 or more) that is at 50 or more.',
  inputs: ['nearest_jobs', 'world_occ'],
  fn: (pairs, occ) => {
    const o = byOcc(occ), by = d3.group(pairs, (p) => p.job), jobs = [...by.keys()], rank = (n) => AJ.bands.indexOf(o.get(n).band), H = jobs.filter((n) => o.get(n).band === 'High');
    const step = (k) => jobs.filter((n) => +o.get(n)[k] < 50).map((n) => ({ n, to: by.get(n).filter((p) => +p.sim >= 0.6 && +o.get(p.match)[k] >= 50).map((p) => p.match) }));
    const b = step('ii_build'), a = step('ii_assure'), bs = b.filter((s) => s.to.length), as = a.filter((s) => s.to.length);
    return [{ h: H.length, h_same: H.filter((n) => o.get(by.get(n)[0].match).band === 'High').length, h_none: H.filter((n) => !by.get(n).some((p) => +p.sim >= 0.6 && rank(p.match) > rank(n))).length,
      b_out: b.length, b_step: bs.length, b_econ: bs.filter((s) => s.to.includes('Economists')).length, a_out: a.length, a_step: as.length, a_dec: as.filter((s) => o.get(s.n).wef === 'declining').length }];
  }
});
dash.calc('gap_tk', {
  title: 'Use against exposure: key takeaways',
  description: 'How much of the difference in chatbot use exposure explains (straight-line fit over the listed jobs), and how many highly exposed jobs fall below the line.',
  inputs: ['world_occ'],
  fn: (occ) => { const g = AJ.fitUse(occ), hi = occ.filter((r) => r.band === 'High'), r = AJ.corr(occ.map((o) => +o.ilo_score), occ.map((o) => +o.ms_score));
    return [{ r2: Math.round(r * r * 100), high: hi.length, high_below: hi.filter((o) => g(o) < 0).length }]; }
});
dash.calc('rng_tk', {
  title: 'Score ranges, skills map and landscape: key takeaways',
  description: 'Jobs clearly above, clearly below or too close to 50 when ratings, target roles and weights vary; typical range widths; the skills map\'s two directions; and how jobs spread over the two tracks.',
  inputs: ['ii_ranges', 'ii_axes'],
  fn: (rows, ax) => {
    const n = (t, s) => rows.filter((r) => r[t + '_side'] === s).length, w = (t) => rows.map((r) => r[t + '_hi'] - r[t + '_lo']);
    const db = rows.find((r) => r.occupation === 'Civil engineers') || {}, wide = d3.greatest(rows, (r) => r.assure_hi - r.assure_lo), a = ax[0] || {};
    return [{ b_up: n('build', 'above'), b_mid: n('build', 'too close'), a_up: n('assure', 'above'), a_mid: n('assure', 'too close'), b_w: Math.round(d3.median(w('build')) * 10) / 10, a_w: Math.round(d3.median(w('assure')) * 10) / 10,
      wide_job: wide.occupation, wide: Math.round(wide.assure_hi - wide.assure_lo), db: Math.round(db.assure), db_lo: Math.round(db.assure_lo), db_hi: Math.round(db.assure_hi),
      both: Math.round((a.pc1_share + a.pc2_share) * 100), p1: Math.round(a.pc1_share * 100), p2: Math.round(a.pc2_share * 100), diff: a.pc2_vs_diff,
      n: rows.length, low25: rows.filter((r) => r.build < 25 && r.assure < 25).length, under: rows.filter((r) => r.build < 50 && r.assure < 50).length, hi60: rows.filter((r) => r.build >= 60 && r.assure >= 60).length }];
  }
});
[['mnb-h_same', 'h_same'], ['mnb-h', 'h'], ['mnb-b_step', 'b_step'], ['mnb-b_out', 'b_out'], ['mnb-b_econ', 'b_econ'], ['mnb-b_stepx', 'b_step'],
 ['mna-a_step', 'a_step'], ['mna-a_out', 'a_out'], ['mna-b_step', 'b_step'], ['mna-b_out', 'b_out'], ['mna-a_dec', 'a_dec'],
 ['mna-h_none', 'h_none'], ['mna-h', 'h']].forEach(([n, f]) => AJ.val(n, 'near_tk', f));
[['kg-r2', 'gap_tk', 'r2'], ['kg-high_below', 'gap_tk', 'high_below'], ['kg-high', 'gap_tk', 'high'], ['msb-h_n', 'trk_tk', 'h_n'], ['msb-b_hi', 'trk_tk', 'b_hi'],
 ['msb-h_under', 'trk_tk', 'h_under'], ['msb-b_groups', 'trk_tk', 'b_groups'], ['msb-groups', 'trk_tk', 'groups'], ['msb-d_n', 'trk_tk', 'd_n'], ['msa-a_n', 'trk_tk', 'a_n'],
 ['msa-a_groups', 'trk_tk', 'a_groups'], ['msa-groups', 'trk_tk', 'groups'], ['msa-a_hi', 'trk_tk', 'a_hi'], ['msa-a_mo', 'trk_tk', 'a_mo'], ['msa-a_mi', 'trk_tk', 'a_mi'],
 ['msa-a_no', 'trk_tk', 'a_no'], ['msa-a_fin', 'trk_tk', 'a_fin'], ['msa-fin_n', 'trk_tk', 'fin_n'], ['msa-a_dec', 'trk_tk', 'a_dec'], ['msa-d_n', 'trk_tk', 'd_n'],
 ['mrb-b_up', 'rng_tk', 'b_up'], ['qb-b_up', 'rng_tk', 'b_up'], ['qa-a_up', 'rng_tk', 'a_up'], ['mra-a_w', 'rng_tk', 'a_w'], ['mrb-b_mid', 'rng_tk', 'b_mid'], ['mrb-b_l1', 'trk_tk', 'b_l1'], ['mrb-b_h1', 'trk_tk', 'b_h1'],
 ['mrb-b_w', 'rng_tk', 'b_w'], ['mra-a_up', 'rng_tk', 'a_up'], ['mra-a_mid', 'rng_tk', 'a_mid'], ['mra-wide', 'rng_tk', 'wide'],
 ['mra-wide_job', 'rng_tk', 'wide_job', (v) => v.toLowerCase()], ['mra-db', 'rng_tk', 'db'], ['mra-db_lo', 'rng_tk', 'db_lo'], ['mra-db_hi', 'rng_tk', 'db_hi'], ['mmb-both', 'rng_tk', 'both'],
 ['mma-diff', 'rng_tk', 'diff'], ['mlb-b_b0', 'trk_tk', 'b_b0'], ['mlb-n', 'rng_tk', 'n'], ['mlb-b_n', 'trk_tk', 'b_n'],
 ['mlb-b_med', 'trk_tk', 'b_med'], ['mla-a_b0', 'trk_tk', 'a_b0'], ['mla-n', 'rng_tk', 'n'], ['mla-b_b0b', 'trk_tk', 'b_b0'],
 ['mla-a_b1', 'trk_tk', 'a_b1'], ['mla-b_b1', 'trk_tk', 'b_b1'], ['mla-a_b3', 'trk_tk', 'a_b3'], ['mla-hi60', 'rng_tk', 'hi60']].forEach(([n, s, f, m]) => AJ.val(n, s, f, m));
})();
