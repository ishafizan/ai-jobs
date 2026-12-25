// Singapore: firm survey, finance roles, graduate employment
(function () {
const AJ = window.AJ;
const L = (t, s) => AJ.line(t, s);
const pc = (v) => d3.format('.1f')(v) + '%';

dash.calc('sg_sum', {
  title: 'Singapore: finance roles summary',
  description: 'Number of job titles in each impact category of the finance jobs map, and how many match a highly exposed occupation, with and without management titles.',
  inputs: ['sg_fin_roles'],
  fn: (rows) => {
    const pick = (i) => rows.filter((r) => r.impact === i), hi = (a) => a.filter((r) => r.band === 'High').length;
    const a = pick('Do more'), b = pick('Do more and do new');
    const an = a.filter((r) => !+r.manager), bn = b.filter((r) => !+r.manager);
    return [{ n: rows.length, more_n: a.length, more_high: hi(a), new_n: b.length, new_high: hi(b), more_mgr: a.length - an.length, new_mgr: b.length - bn.length,
      more_nm: an.length, more_nm_high: hi(an), new_nm: bn.length, new_nm_high: hi(bn) }];
  }
});
['n', 'more_n', 'more_high', 'new_n', 'new_high', 'more_mgr', 'new_mgr', 'more_nm', 'more_nm_high', 'new_nm', 'new_nm_high'].forEach((f) => AJ.val('sg-' + f, 'sg_sum', f));

const firm = (name, measure, field) => dash.draw(name, (el) => {
  const d = dash.data('sg_firms'); const r = d.status === 'ok' ? d.data.find((x) => x.measure === measure) : null;
  el.textContent = r ? d3.format('.1f')(r[field]) : '—';
});
firm('sg-cut1', 'Reduced headcount', 'q1'); firm('sg-cut3', 'Reduced headcount', 'q3'); firm('sg-use1', 'Firms using AI', 'q1'); firm('sg-use3', 'Firms using AI', 'q3');

// ---------- dumbbell: two values per row ----------
const dumbbell = (el, rows, o) => {
  el.replaceChildren();
  const W = Math.max(320, el.clientWidth), rowH = 34, T = 34, narrow = W < 560;
  const svg = d3.select(el).append('svg');
  const lw = Math.min(AJ.measure(svg, rows.map((r) => r.name)), W * 0.38), left = lw + 22, right = o.side && !narrow ? 150 : 52, H = T + rows.length * rowH + 22;
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain(o.domain).range([left, W - right]);
  const ticks = x.ticks(narrow ? 4 : 6);
  svg.append('g').attr('class', 'grid').selectAll('line').data(ticks).join('line').attr('x1', x).attr('x2', x).attr('y1', T - 4).attr('y2', H - 20);
  svg.append('g').attr('class', 'axis').selectAll('text').data(ticks).join('text').attr('x', x).attr('y', H - 4).attr('text-anchor', 'middle').text((v) => v + '%');
  const lab = svg.append('g').selectAll('text').data(rows).join('text').attr('x', lw).attr('y', (r, i) => T + i * rowH + 21).attr('text-anchor', 'end').text((r) => r.name);
  AJ.fit(lab, lw);
  const y = (i) => T + i * rowH + 17, tip = AJ.tip(el);
  const col = (r) => r.hot ? 'var(--cds-chart-status-critical)' : 'var(--color-fg)';
  rows.forEach((r, i) => {
    svg.append('line').attr('x1', x(r.a)).attr('x2', x(r.b)).attr('y1', y(i)).attr('y2', y(i)).style('stroke', col(r)).style('stroke-width', 2).style('stroke-opacity', 0.45);
    svg.append('circle').attr('cx', x(r.a)).attr('cy', y(i)).attr('r', 5).style('fill', 'var(--color-bg)').style('stroke', col(r)).style('stroke-width', 2);
    svg.append('circle').attr('cx', x(r.b)).attr('cy', y(i)).attr('r', 6).style('fill', col(r));
    const up = r.b >= r.a;
    svg.append('text').attr('x', x(r.b) + (up ? 11 : -11)).attr('y', y(i) + 4).attr('text-anchor', up ? 'start' : 'end').style('font-weight', 600).text(pc(r.b));
    if (o.side && !narrow) svg.append('text').attr('x', W - 6).attr('y', y(i) + 4).attr('text-anchor', 'end').text(r.side);
    svg.append('rect').attr('x', 0).attr('y', T + i * rowH).attr('width', W).attr('height', rowH).style('fill', 'transparent')
      .on('mousemove', (ev) => AJ.tipShow(el, tip, ev, [L('b', r.name), L('span', o.la + ': ' + pc(r.a)), L('span', o.lb + ': ' + pc(r.b)), ...(r.extra || []).map((t) => L('span', t))])).on('mouseleave', () => { tip.hidden = true; });
  });
  const k = svg.append('g').attr('transform', `translate(${narrow ? 2 : left},12)`);
  k.append('circle').attr('cx', 5).attr('r', 5).style('fill', 'var(--color-bg)').style('stroke', 'var(--color-fg)').style('stroke-width', 2);
  const t1 = k.append('text').attr('class', 'muted').attr('x', 16).attr('y', 4).text(o.la);
  const x2 = 16 + t1.node().getComputedTextLength() + 20;
  k.append('circle').attr('cx', x2).attr('r', 6).style('fill', 'var(--color-fg)');
  k.append('text').attr('class', 'muted').attr('x', x2 + 11).attr('y', 4).text(o.lb);
  if (o.side && !narrow) svg.append('text').attr('class', 'muted').attr('x', W - 6).attr('y', 16).attr('text-anchor', 'end').text(o.side);
};

dash.draw('sgfirms', (el) => {
  const d = dash.data('sg_firms');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the firm survey'); return; }
  const rows = d.data.filter((r) => r.base === 'Firms using AI').map((r) => ({ name: r.measure, a: +r.q1, b: +r.q3, hot: /^Reduced/.test(r.measure) })).sort((p, q) => q.b - p.b);
  dumbbell(el, rows, { domain: [0, 26], la: 'Jan–Mar 2026', lb: 'Jul–Sep 2026' });
});

dash.draw('sggrads', (el) => {
  const d = dash.data('sg_graduates');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the graduate survey'); return; }
  const m = d3.format(',');
  const rows = d.data.map((r) => ({ name: r.cluster, a: +r.ftp24, b: +r.ftp25, side: 'S$' + m(+r.pay25),
    extra: ['In any work: ' + pc(+r.emp25) + ' (2024: ' + pc(+r.emp24) + ')', 'Median monthly pay: S$' + m(+r.pay25) + ' (2024: S$' + m(+r.pay24) + ')'] })).sort((p, q) => q.b - p.b);
  dumbbell(el, rows, { domain: [30, 100], la: '2024 graduates', lb: '2025 graduates', side: 'Median pay, 2025' });
});

// ---------- finance roles ----------
const IMPACT = ['Do more and do new', 'Do more'];
const sgRows = () => dash.data('sg_fin_roles').data || [];
AJ.selSg = (sel) => {
  AJ.state.gsel = sel;
  document.querySelectorAll('[data-clear="sg"]').forEach((b) => { b.disabled = !sel; });
  if (sel) document.querySelectorAll('#sg-table-wrap').forEach((d) => { d.open = true; });
  ['sgsel', 'sgflow', 'sgroles'].forEach((n) => dash.draw(n));
};
document.querySelectorAll('[data-clear="sg"]').forEach((b) => b.addEventListener('click', () => AJ.selSg(null)));
dash.draw('sgflow', (el) => {
  const d = dash.data('sg_fin_roles');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the finance roles'); return; }
  const rows = d.data, key = ['impact', 'function', 'band'], links = [];
  const add = (c, s, t) => { const f = links.find((l) => l.c === c && l.s === s && l.t === t); if (f) f.v++; else links.push({ c, s, t, v: 1 }); };
  rows.forEach((r) => { add(0, r.impact, r.function); add(1, r.function, r.band); });
  const share = (n) => { const s = rows.filter((r) => r.function === n); return s.filter((r) => r.band === 'High').length / s.length; };
  const fns = [...new Set(rows.map((r) => r.function))].sort((a, b) => share(b) - share(a) || a.localeCompare(b));
  const sel = AJ.state.gsel, hit = (r) => sel && AJ.match(r, sel);
  AJ.sankey(el, { cols: [IMPACT, fns, AJ.bands], links,
    color: (ci, n) => ci === 2 ? AJ.bandColor(n) : ci === 0 ? 'var(--color-fg-muted)' : 'var(--color-fg)',
    linkColor: (l) => l.c === 1 ? AJ.bandColor(l.t) : 'var(--color-fg-muted)',
    hasSel: !!sel, selNode: (ci, n) => rows.some((r) => r[key[ci]] === n && hit(r)),
    selLink: (l) => rows.some((r) => hit(r) && r[key[l.c]] === l.s && r[key[l.c + 1]] === l.t),
    onNode: (ci, n) => AJ.selSg({ [key[ci]]: n }), onLink: (l) => AJ.selSg({ [key[l.c]]: l.s, [key[l.c + 1]]: l.t })
  }, (l) => { const rs = rows.filter((r) => r[key[l.c]] === l.s && r[key[l.c + 1]] === l.t);
    return [L('b', l.s + ' to ' + l.t), L('span', l.v + (l.v === 1 ? ' role' : ' roles')), L('span', rs.map((r) => r.role).slice(0, 6).join('; ') + (rs.length > 6 ? '…' : ''))]; });
});
dash.draw('sgsel', (el) => {
  const n = sgRows().filter((r) => AJ.match(r, AJ.state.gsel)).length;
  el.textContent = !sgRows().length ? '—' : AJ.state.gsel ? AJ.selText(AJ.state.gsel) + ' (' + n + (n === 1 ? ' role)' : ' roles)') : 'all ' + n + ' roles';
});
dash.draw('sgroles', (tb) => {
  tb.replaceChildren();
  sgRows().filter((r) => AJ.match(r, AJ.state.gsel)).sort((a, b) => b.score - a.score || a.id - b.id).forEach((r) => {
    const tr = document.createElement('tr');
    [r.role, r.impact, r.function, r.isco_title, r.band].forEach((v) => tr.appendChild(L('td', v)));
    const s = L('td', d3.format('.2f')(r.score)); s.className = 'num'; tr.appendChild(s); tb.appendChild(tr);
  });
});
})();
