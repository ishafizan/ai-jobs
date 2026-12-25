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

// ---------- residents by detailed occupation ----------
dash.calc('sg_work', {
  title: 'Singapore: residents in exposed work',
  description: 'Employed residents in each occupation group times the share of its occupations at each exposure level, as a share of classified workers. broad_pct applies the shares of the 8 broad groups to the same residents.',
  inputs: ['sg_workers', 'isco_shares'],
  fn: (rows, broad) => {
    const c = rows.filter((r) => r.code !== 'X'), x = rows.find((r) => r.code === 'X');
    const sum = (f) => c.reduce((a, r) => a + f(r), 0), r1 = (n) => Math.round(n * 10) / 10;
    const high = (k) => sum((r) => +r[k] * +r.share_High), pct = (k) => r1(high(k) / sum((r) => +r[k]) * 100);
    const one = (r) => { const b = broad.find((s) => String(s.group).includes(String(r.code)[0])); return b ? +b.share_High : 0; };
    const grp = (g) => Math.round(c.filter((r) => String(r.code)[0] === g).reduce((a, r) => a + +r.all * +r.share_High, 0) / high('all') * 100);
    return [{ high_pct: pct('all'), women_pct: pct('women'), men_pct: pct('men'), high_k: Math.round(high('all') / 10) * 10,
      any_pct: r1(sum((r) => +r.all * (+r.share_High + +r.share_Moderate)) / sum((r) => +r.all) * 100),
      broad_pct: r1(sum((r) => +r.all * one(r)) / sum((r) => +r.all) * 100), x_k: x ? Math.round(+x.all) : null, prof_pct: grp('2'), cler_pct: grp('4') }];
  }
});
['high_pct', 'women_pct', 'men_pct', 'high_k', 'any_pct', 'broad_pct', 'x_k', 'prof_pct', 'cler_pct'].forEach((f) => AJ.val('sgw-' + f, 'sg_work', f, ['high_pct', 'women_pct', 'men_pct', 'any_pct', 'broad_pct'].includes(f) ? d3.format('.1f') : undefined));
AJ.state.sgsex = AJ.state.sgsex || 'all';
[['k-sgh', 'high_pct', '.1f'], ['k-sgk', 'high_k'], ['k-sgp', 'prof_pct'], ['k-sgc', 'cler_pct'], ['k-sgw', 'women_pct', '.1f'], ['k-sgm', 'men_pct', '.1f']].forEach(([n, f, m]) => AJ.val(n, 'sg_work', f, m ? d3.format(m) : undefined));
document.querySelectorAll('.aj [data-sgsex]').forEach((b) => b.addEventListener('click', () => {
  AJ.state.sgsex = b.dataset.sgsex;
  document.querySelectorAll('.aj [data-sgsex]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
  dash.draw('sgwork');
}));
dash.draw('sgwork', (el) => {
  const d = dash.data('sg_workers');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the occupation table'); return; }
  el.replaceChildren();
  const k = AJ.state.sgsex, who = { all: 'residents', women: 'women', men: 'men' }[k];
  const rows = d.data.filter((r) => r.code !== 'X').map((r) => ({ name: r.name, total: +r[k], vals: AJ.bands.map((b) => +r[k] * +r['share_' + b]) }))
    .sort((a, b) => b.vals[0] - a.vals[0]).slice(0, 10);
  const W = Math.max(320, el.clientWidth), rowH = 30, top = 22;
  const svg = d3.select(el).append('svg');
  const lw = Math.min(AJ.measure(svg, rows.map((r) => r.name)), W * 0.42), left = lw + 10, right = 74, H = top + rows.length * rowH;
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const x = d3.scaleLinear().domain([0, d3.max(d.data.filter((r) => r.code !== 'X' && +r.share_High > 0), (r) => +r.all)]).nice().range([left, W - right]);
  const ticks = x.ticks(W < 560 ? 3 : 6);
  svg.append('g').attr('class', 'grid').selectAll('line').data(ticks).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H);
  svg.append('g').attr('class', 'axis').selectAll('text').data(ticks).join('text').attr('x', x).attr('y', 12).attr('text-anchor', 'middle').text((v) => v + 'k');
  const lab = svg.append('g').selectAll('text').data(rows).join('text').attr('x', lw).attr('y', (r, i) => top + i * rowH + 19).attr('text-anchor', 'end').text((r) => r.name);
  AJ.fit(lab, lw);
  const tip = AJ.tip(el), f = d3.format(',.0f');
  rows.forEach((r, i) => {
    let acc = 0;
    r.vals.forEach((v, j) => {
      if (v > 0) svg.append('rect').attr('x', x(acc)).attr('y', top + i * rowH + 5).attr('height', rowH - 10).attr('width', Math.max(0, x(acc + v) - x(acc)))
        .style('fill', AJ.bandColor(AJ.bands[j])).style('stroke', 'var(--color-bg)').style('stroke-width', 1)
        .on('mousemove', (ev) => AJ.tipShow(el, tip, ev, [L('b', r.name), L('span', AJ.bands[j] + ': about ' + f(v) + ',000 ' + who), L('span', 'Whole group: ' + f(r.total) + ',000')])).on('mouseleave', () => { tip.hidden = true; });
      acc += v;
    });
    svg.append('text').attr('class', 'muted').attr('x', x(acc) + 4).attr('y', top + i * rowH + 19).text(f(r.vals[0]) + 'k high');
  });
});
dash.draw('sgwtable', (tb) => {
  tb.replaceChildren();
  const pct = (v) => v === null || v === undefined ? '–' : d3.format('.0%')(+v);
  (dash.data('sg_workers').data || []).slice().sort((a, b) => (+b.all * +b.share_High) - (+a.all * +a.share_High) || b.all - a.all).forEach((r) => {
    const tr = document.createElement('tr'); tr.appendChild(L('td', r.name));
    [d3.format(',.1f')(r.all), d3.format(',.1f')(r.women), d3.format(',.1f')(r.men), pct(r.share_High), pct(r.share_Moderate)].forEach((v) => { const td = L('td', v); td.className = 'num'; tr.appendChild(td); });
    tb.appendChild(tr);
  });
});

const firm = (name, measure, field) => dash.draw(name, (el) => {
  const d = dash.data('sg_firms'); const r = d.status === 'ok' ? d.data.find((x) => x.measure === measure) : null;
  el.textContent = r ? d3.format('.1f')(r[field]) : '—';
});
firm('k-cut1', 'Reduced headcount', 'q1'); firm('k-cut3', 'Reduced headcount', 'q3'); firm('k-red3', 'Redesigned jobs', 'q3');
firm('sg-cut1', 'Reduced headcount', 'q1'); firm('sg-cut3', 'Reduced headcount', 'q3'); firm('sg-use1', 'Firms using AI', 'q1'); firm('sg-use3', 'Firms using AI', 'q3');
firm('sg-hire1', 'Reduced hiring', 'q1'); firm('sg-hire3', 'Reduced hiring', 'q3'); firm('sg-red3', 'Redesigned jobs', 'q3');
[['sg-ad24', 'ftp24'], ['sg-ad25', 'ftp25']].forEach(([n, k]) => dash.draw(n, (el) => {
  const d = dash.data('sg_graduates'), r = d.status === 'ok' ? d.data.find((x) => x.cluster === 'Arts, design & media') : null;
  el.textContent = r ? d3.format('.1f')(r[k]) : '—';
}));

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
    hasSel: !!sel, recs: rows.map((r) => key.map((f) => r[f])), recSel: (i) => hit(rows[i]),
    onNode: (ci, n) => AJ.selSg({ [key[ci]]: n }), onLink: (l) => AJ.selSg({ [key[l.c]]: l.s, [key[l.c + 1]]: l.t })
  }, (l) => { const rs = rows.filter((r) => r[key[l.c]] === l.s && r[key[l.c + 1]] === l.t);
    return [L('b', l.s + ' to ' + l.t), L('span', l.v + (l.v === 1 ? ' role' : ' roles')), L('span', rs.map((r) => r.role).join('; '))]; });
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
