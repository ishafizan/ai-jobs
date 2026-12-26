// countries: world map, country picker, core country sections, country takeaways
(function () {
const AJ = window.AJ;
const L = (t, s) => AJ.line(t, s);
AJ.state.country = AJ.state.country || 'MYS';
const NATIONAL = { MYS: 'DOSM, TalentCorp and the Ministry of Higher Education', SGP: 'the Ministry of Manpower, the finance jobs map for generative AI and the joint graduate survey', CHN: 'the 2020 population census and the National Bureau of Statistics' };

AJ.countryRows = () => (dash.data('country_exp').data || []).filter((r) => r.iso3 !== 'WLD');
AJ.worldRow = () => (dash.data('country_exp').data || []).find((r) => r.iso3 === 'WLD');
AJ.cRank = (r) => 1 + AJ.countryRows().filter((x) => +x.high_pct > +r.high_pct).length;
AJ.countryRow = (iso) => AJ.countryRows().find((r) => r.iso3 === (iso || AJ.state.country));
AJ.expColor = (p) => p == null ? 'var(--cds-chart-muted)' : 'color-mix(in oklab, var(--cds-chart-status-critical) ' + Math.round(Math.max(8, Math.min(100, 8 + p / 20 * 92))) + '%, var(--color-bg))';
AJ.groupHigh = (r) => {
  const sh = dash.data('isco_shares').data || [];
  return sh.map((s) => ({ name: s.name, group: s.group, total: +r['g' + s.group] || 0, vals: AJ.bands.map((b) => (+r['g' + s.group] || 0) * (+s['share_' + b] || 0)) }));
};
AJ.applyCountry = () => {
  const iso = AJ.state.country;
  document.querySelectorAll('.aj [data-country]').forEach((e) => { e.hidden = !e.dataset.country.split(',').includes(iso); });
  document.querySelectorAll('.aj [data-country-none]').forEach((e) => { e.hidden = !!NATIONAL[iso]; });
};
AJ.selCountry = (iso) => {
  if (!iso) return;
  AJ.state.country = iso; AJ.state.msel = null; AJ.state.gsel = null;
  AJ.applyCountry();
  ['cmap', 'cnpick', 'cpick', 'clede', 'cgroups', 'crank', 'tkc', 'fieldstrip', 'tkc-h', 'cnat', 'csel', 'asean', 'asean-h', 'aseang', 'wthere'].forEach((n) => dash.draw(n));
  // charts in the country's own section were hidden until now: draw them at the right width
  [...new Set([...document.querySelectorAll('.national[data-country="' + iso + '"] [data-draw]')].map((e) => e.dataset.draw))].forEach((n) => dash.draw(n));
};

dash.calc('world_cmp', {
  title: 'Country exposure: world comparison',
  description: 'World share of workers in highly exposed and in any-exposure occupations (ILO modelled employment by major group, 2025), and Malaysia\'s rank among countries on the highly exposed share.',
  inputs: ['country_exp'],
  fn: (rows) => {
    const w = rows.find((r) => r.iso3 === 'WLD') || {};
    const c = rows.filter((r) => r.iso3 !== 'WLD').sort((a, b) => (+b.high_pct) - (+a.high_pct));
    const m = c.find((r) => r.iso3 === 'MYS');
    return [{ w_high: +w.high_pct, w_exp: +w.exposed_pct, n: c.length, mys_rank: m ? 1 + c.filter((x) => +x.high_pct > +m.high_pct).length : null }];
  }
});
AJ.val('w-hi', 'world_cmp', 'w_high'); AJ.val('w-exp', 'world_cmp', 'w_exp'); AJ.val('mys-rank', 'world_cmp', 'mys_rank'); AJ.val('c-n', 'world_cmp', 'n'); AJ.val('c-n2', 'world_cmp', 'n'); AJ.val('c-n3', 'world_cmp', 'n');

dash.draw('cpick', (el) => {
  const rows = AJ.countryRows().slice().sort((a, b) => a.name.localeCompare(b.name));
  el.replaceChildren();
  const cur = AJ.countryRow();
  const wrap = document.createElement('label'); wrap.className = 'ctl csearch';
  const ico = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); ico.setAttribute('viewBox', '0 0 16 16'); ico.setAttribute('class', 'ico'); ico.setAttribute('aria-hidden', 'true');
  const ip = document.createElementNS('http://www.w3.org/2000/svg', 'path'); ip.setAttribute('d', 'M7 2a5 5 0 1 0 3.1 8.9l3 3 1-1-3-3A5 5 0 0 0 7 2zm0 1.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z'); ico.appendChild(ip);
  const inp = document.createElement('input'); inp.type = 'search'; inp.className = 'dash-input'; inp.setAttribute('list', 'country-list'); inp.setAttribute('aria-label', 'Search for a country');
  inp.placeholder = 'Type a country'; inp.value = cur ? cur.name : '';
  const dl = document.createElement('datalist'); dl.id = 'country-list';
  rows.forEach((r) => { const o = document.createElement('option'); o.value = r.name; dl.appendChild(o); });
  const byName = new Map(rows.map((r) => [r.name.toLowerCase(), r.iso3]));
  const go = () => { const iso = byName.get(inp.value.trim().toLowerCase()); if (iso && iso !== AJ.state.country) AJ.selCountry(iso); };
  inp.addEventListener('change', go); inp.addEventListener('input', () => { if (byName.has(inp.value.trim().toLowerCase())) go(); });
  inp.addEventListener('focus', () => inp.select());
  wrap.append(ico, inp, dl); el.appendChild(wrap);
});

dash.draw('clede', (el) => {
  const r = AJ.countryRow(), w = AJ.worldRow();
  el.replaceChildren();
  if (!r || !w) { el.textContent = '—'; return; }
  const b = (t) => { const e = document.createElement('b'); e.textContent = t; return e; };
  el.append('In ', r.name, ', about ', b(d3.format('.1f')(r.high_pct) + '%'), ' of workers are in occupations rated highly exposed to AI tools that read, write and summarise, and ',
    b(d3.format('.1f')(r.exposed_pct) + '%'), ' are in occupations with some exposure. Estimated the same way, the world figures are ',
    d3.format('.1f')(w.high_pct) + '% and ' + d3.format('.1f')(w.exposed_pct) + '%.');
});

// ---------- countries with national data: buttons above the map, amber outlines on it ----------
const MARK = '#d99a1c';
dash.draw('cnpick', (el) => {
  if (!AJ.countryRows().length) return;
  const note = document.createElement('span'); note.className = 'note'; note.textContent = 'Outlined in amber: countries with their own national data. Click one here or on the map.';
  const seg = document.createElement('div'); seg.className = 'seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Countries with national data');
  seg.append(...Object.keys(NATIONAL).map((iso) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.nat = iso; b.textContent = AJ.countryRow(iso)?.name || iso; b.setAttribute('aria-pressed', AJ.state.country === iso ? 'true' : 'false'); b.addEventListener('click', () => { AJ.selCountry(iso); document.querySelector('[data-nat="' + iso + '"]')?.focus(); }); return b; }));
  el.replaceChildren(seg, note);
});
dash.draw('cnat', (el) => {
  const r = AJ.countryRow();
  el.textContent = r ? (NATIONAL[r.iso3] ? r.name + ' also has national sources (' + NATIONAL[r.iso3] + '), shown below the core estimate.' : 'No national study is included for ' + r.name + ' yet, so only the core estimate is shown. Suggestions for official national sources are welcome on the project\'s GitHub page.') : '';
  if (r && NATIONAL[r.iso3]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'lnk'; b.textContent = 'Go to the national data for ' + r.name; b.addEventListener('click', () => document.getElementById('wthere')?.scrollIntoView({ block: 'start' })); el.append(' ', b); }
});

dash.draw('cmap', (el) => {
  const g = dash.data('world_paths'), d = dash.data('country_exp');
  if (g.status !== 'ok' || d.status !== 'ok') { AJ.fail(el, g.status !== 'ok' ? g : d, 'the map data'); return; }
  el.replaceChildren();
  const by = new Map(AJ.countryRows().map((r) => [r.iso3, r]));
  const VW = 960, VH = 470, legH = 40;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${VW} ${VH + legH}`).style('max-height', '560px');
  const tip = AJ.tip(el);
  const sel = AJ.state.country;
  const show = (ev, iso, name) => { const r = by.get(iso); AJ.tipShow(el, tip, ev, r ? [L('b', r.name), L('span', d3.format('.1f')(r.high_pct) + '% of workers in highly exposed jobs'), L('span', d3.format('.1f')(r.exposed_pct) + '% with some exposure'), L('span', d3.format(',.1f')(r.emp_k / 1000) + ' million workers'), ...(NATIONAL[iso] ? [L('span', 'Has national data. Click to see it.')] : [])] : [L('b', name), L('span', 'No estimate for 2025')]); };
  const rows = g.data.filter((f) => f.iso3 !== '_SPHERE');
  const sph = g.data.find((f) => f.iso3 === '_SPHERE');
  if (sph) svg.append('path').attr('d', sph.d).style('fill', 'none').style('stroke', 'var(--color-border-line)');
  svg.append('g').selectAll('path').data(rows).join('path').attr('d', (f) => f.d)
    .attr('class', (f) => by.has(f.iso3) ? 'clickable' : null)
    .style('fill', (f) => by.has(f.iso3) ? AJ.expColor(by.get(f.iso3).high_pct) : 'var(--color-border-line)')
    .style('stroke', 'var(--color-bg)').style('stroke-width', 0.5)
    .on('mousemove', (ev, f) => show(ev, f.iso3, f.name)).on('mouseleave', () => { tip.hidden = true; })
    .on('click', (ev, f) => { if (by.has(f.iso3)) AJ.selCountry(f.iso3); });
  const small = AJ.countryRows().filter((r) => r.sx != null && r.sy != null);
  svg.append('g').selectAll('circle').data(small).join('circle').attr('class', 'clickable').attr('cx', (r) => +r.sx).attr('cy', (r) => +r.sy).attr('r', 3.5)
    .style('fill', (r) => AJ.expColor(r.high_pct)).style('stroke', 'var(--color-fg-muted)').style('stroke-width', 0.6)
    .on('mousemove', (ev, r) => show(ev, r.iso3, r.name)).on('mouseleave', () => { tip.hidden = true; }).on('click', (ev, r) => AJ.selCountry(r.iso3));
  Object.keys(NATIONAL).filter((iso) => iso !== sel).forEach((iso) => { const f = rows.find((x) => x.iso3 === iso), r = by.get(iso);
    if (f) svg.append('path').attr('d', f.d).style('fill', 'none').style('stroke', MARK).style('stroke-width', 1.6).style('pointer-events', 'none');
    else if (r && r.sx != null) svg.append('circle').attr('cx', +r.sx).attr('cy', +r.sy).attr('r', 6.5).style('fill', 'none').style('stroke', MARK).style('stroke-width', 1.8).style('pointer-events', 'none'); });
  const sf = rows.find((f) => f.iso3 === sel), sr = by.get(sel);
  let c = null;
  if (sf) { svg.append('path').attr('d', sf.d).style('fill', 'none').style('stroke', 'var(--color-fg)').style('stroke-width', 1.8).style('pointer-events', 'none'); c = [+sf.cx, +sf.cy]; }
  else if (sr && sr.sx != null) { c = [+sr.sx, +sr.sy]; svg.append('circle').attr('cx', c[0]).attr('cy', c[1]).attr('r', 7).style('fill', 'none').style('stroke', 'var(--color-fg)').style('stroke-width', 1.8); }
  if (c && sr) {
    const t = svg.append('text').attr('class', 'halo').style('font-size', '15px').style('font-weight', 600).attr('y', Math.max(18, c[1] - 12)).text(sr.name + ' ' + d3.format('.1f')(sr.high_pct) + '%');
    const tw = t.node().getComputedTextLength();
    t.attr('x', Math.min(VW - tw - 4, Math.max(4, c[0] - tw / 2)));
  }
  const lg = svg.append('g').attr('transform', `translate(8,${VH + 10})`);
  [0, 5, 10, 15, 20].forEach((v, i) => { lg.append('rect').attr('x', i * 44).attr('y', 0).attr('width', 44).attr('height', 10).style('fill', AJ.expColor(v + 2.5)); lg.append('text').attr('class', 'muted').attr('x', i * 44).attr('y', 26).style('font-size', '12px').text(v + '%'); });
  lg.append('text').attr('class', 'muted').attr('x', 5 * 44).attr('y', 26).style('font-size', '12px').text('20%+');
  lg.append('rect').attr('x', 6 * 44 + 24).attr('y', 0).attr('width', 14).attr('height', 10).style('fill', 'var(--color-border-line)');
  lg.append('text').attr('class', 'muted').attr('x', 6 * 44 + 44).attr('y', 10).style('font-size', '12px').text('No estimate');
  lg.append('rect').attr('x', 6 * 44 + 124).attr('y', 0).attr('width', 14).attr('height', 10).style('fill', 'none').style('stroke', MARK).style('stroke-width', 1.6);
  lg.append('text').attr('class', 'muted').attr('x', 6 * 44 + 144).attr('y', 10).style('font-size', '12px').text('National data');
});

dash.draw('crank', (el) => {
  const d = dash.data('country_exp');
  if (d.status !== 'ok') { AJ.fail(el, d, 'the country data'); return; }
  el.replaceChildren();
  const rows = AJ.countryRows().slice().sort((a, b) => (+a.high_pct) - (+b.high_pct)), w = AJ.worldRow();
  const W = Math.max(320, el.clientWidth), m = { l: 8, r: 8, t: 30, b: 28 }, r0 = 3.2, step = r0 * 2 + 1;
  const max = Math.ceil(d3.max(rows, (r) => +r.high_pct) / 2) * 2;
  const x = d3.scaleLinear().domain([0, max]).range([m.l + r0, W - m.r - r0]);
  const bins = new Map();
  rows.forEach((r) => { const k = Math.floor(+r.high_pct); const n = bins.get(k) || 0; r._k = k; r._n = n; bins.set(k, n + 1); });
  const tallest = d3.max([...bins.values()]);
  const H = m.t + tallest * step + m.b;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const base = H - m.b;
  svg.append('g').attr('class', 'axis').attr('transform', `translate(0,${base + 4})`).call(d3.axisBottom(x).ticks(W < 480 ? 5 : 10).tickFormat((v) => v + '%'));
  const tip = AJ.tip(el);
  const sel = AJ.state.country;
  svg.append('g').selectAll('circle').data(rows).join('circle').attr('class', 'clickable')
    .attr('cx', (r) => x(r._k + 0.5)).attr('cy', (r) => base - r0 - r._n * step).attr('r', (r) => r.iso3 === sel ? r0 + 1.5 : r0)
    .style('fill', (r) => r.iso3 === sel ? 'var(--color-fg)' : AJ.expColor(r.high_pct)).style('stroke', (r) => r.iso3 === sel ? 'var(--color-fg)' : 'var(--color-bg)').style('stroke-width', 0.8)
    .on('mousemove', (ev, r) => AJ.tipShow(el, tip, ev, [L('b', r.name), L('span', d3.format('.1f')(r.high_pct) + '% highly exposed')])).on('mouseleave', () => { tip.hidden = true; })
    .on('click', (ev, r) => AJ.selCountry(r.iso3));
  if (w) {
    svg.append('line').attr('x1', x(+w.high_pct)).attr('x2', x(+w.high_pct)).attr('y1', 14).attr('y2', base).style('stroke', 'var(--color-fg-muted)').style('stroke-dasharray', '3 3');
    svg.append('text').attr('class', 'muted').attr('x', x(+w.high_pct) + 4).attr('y', 12).style('font-size', '11px').text('World ' + d3.format('.1f')(w.high_pct) + '%');
  }
  const s = rows.find((r) => r.iso3 === sel);
  if (s) {
    const rank = AJ.cRank(s);
    const cx = x(s._k + 0.5), cy = base - r0 - s._n * step;
    const t = svg.append('text').attr('class', 'halo').style('font-size', '12px').style('font-weight', 600).attr('y', Math.max(26, cy - 10)).text(s.name + ': ' + d3.format('.1f')(s.high_pct) + '%, rank ' + rank + ' of ' + rows.length);
    const tw = t.node().getComputedTextLength();
    t.attr('x', Math.min(W - tw - 4, Math.max(4, cx - tw / 2)));
  }
});

dash.draw('cgroups', (el) => {
  const d = dash.data('country_exp'), s = dash.data('isco_shares');
  if (d.status !== 'ok' || s.status !== 'ok') { AJ.fail(el, d.status !== 'ok' ? d : s, 'the country data'); return; }
  const c = AJ.countryRow();
  el.replaceChildren();
  if (!c) return;
  const rows = AJ.groupHigh(c).sort((a, b) => b.vals[0] - a.vals[0] || b.total - a.total);
  const W = Math.max(320, el.clientWidth), rowH = 30, top = 22;
  const svg = d3.select(el).append('svg');
  const lw = Math.min(AJ.measure(svg, rows.map((r) => r.name)), W * 0.4);
  const left = lw + 10, right = 96, H = top + rows.length * rowH;
  svg.attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const max = d3.max(rows, (r) => r.total);
  const unit = max >= 10000 ? 1000 : 1, uname = unit === 1000 ? 'm' : 'k';
  const x = d3.scaleLinear().domain([0, max / unit]).nice().range([left, W - right]);
  svg.append('g').attr('class', 'grid').selectAll('line').data(x.ticks(4)).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H);
  svg.append('g').attr('class', 'axis').selectAll('text').data(x.ticks(4)).join('text').attr('x', x).attr('y', 12).attr('text-anchor', 'middle').text((v) => d3.format(',')(v) + uname);
  const lab = svg.append('g').selectAll('text').data(rows).join('text').attr('x', lw).attr('y', (r, i) => top + i * rowH + 19).attr('text-anchor', 'end').text((r) => r.name);
  AJ.fit(lab, lw);
  const tip = AJ.tip(el);
  const f = (v) => d3.format(unit === 1000 ? ',.1f' : ',.0f')(v / unit) + uname;
  rows.forEach((r, i) => {
    let acc = 0;
    r.vals.forEach((v, j) => {
      svg.append('rect').attr('x', x(acc / unit)).attr('y', top + i * rowH + 5).attr('height', rowH - 10).attr('width', Math.max(0, x((acc + v) / unit) - x(acc / unit)))
        .style('fill', AJ.bandColor(AJ.bands[j])).style('stroke', 'var(--color-bg)').style('stroke-width', 1)
        .on('mousemove', (ev) => AJ.tipShow(el, tip, ev, [L('b', r.name), L('span', AJ.bands[j] + ': ' + f(v) + ' workers'), L('span', 'Group total: ' + f(r.total))]))
        .on('mouseleave', () => { tip.hidden = true; });
      acc += v;
    });
    if (r.vals[0] > 0) svg.append('text').attr('class', 'muted').attr('x', x(acc / unit) + 4).attr('y', top + i * rowH + 19).text(f(r.vals[0]) + ' high');
  });
});

dash.draw('tkc-h', (el) => { const r = AJ.countryRow(); el.textContent = r ? 'Top 5 takeaways for ' + r.name : '—'; });
dash.draw('csel', (el) => { const r = AJ.countryRow(); el.textContent = r ? r.name : 'the selected country'; });
dash.draw('tkc', (el) => {
  const r = AJ.countryRow(), w = AJ.worldRow();
  el.replaceChildren();
  if (!r || !w || dash.data('isco_shares').status !== 'ok') return;
  const n = AJ.countryRows().length, rank = AJ.cRank(r);
  const fp = (v) => d3.format('.1f')(v) + '%';
  const people = (k) => k >= 1000 ? d3.format(',.1f')(k / 1000) + ' million' : d3.format(',.0f')(Math.round(k / 10) * 10) + ' thousand';
  const g = AJ.groupHigh(r).sort((a, b) => b.vals[0] - a.vals[0]);
  const tot = d3.sum(g, (x) => x.vals[0]);
  const top = g[0], share = tot ? Math.round(top.vals[0] / tot * 100) : 0;
  const phys = ['7', '8', '96'].reduce((a, k) => a + (+r['g' + k] || 0), 0), physPct = Math.round(phys / r.emp_k * 100);
  const near = String(r.near || '').split(',').map((k) => AJ.countryRow(k)).filter(Boolean);
  const grp = [r, ...near].sort((a, b) => (+b.high_pct) - (+a.high_pct)), pos = grp.indexOf(r) + 1;
  const ratio = (+r.high_pct) / (+w.high_pct);
  const items = [
    [(+r.high_pct > +w.high_pct ? 'More' : 'Less') + ' exposed than the world as a whole.',
      fp(r.high_pct) + ' of workers are in highly exposed occupations, ' + (ratio >= 1.05 ? 'about ' + d3.format('.1f')(ratio) + ' times' : ratio < 0.6 ? 'well below' : ratio <= 0.95 ? 'below' : 'about the same as') + ' the world figure of ' + fp(w.high_pct) + '. That ranks ' + r.name + ' ' + rank + ' of ' + n + ' countries.'],
    ['About ' + people(r.emp_High) + ' workers are in highly exposed jobs.',
      'Counting moderate exposure too, ' + fp(r.exposed_pct) + ' of the workforce (' + people(r.emp_High + r.emp_Moderate) + ' people) have work that AI tools could partly do.'],
    [top.name + (share > 50 ? ' carry most of the high exposure.' : ' carry the largest share of the high exposure.'),
      'They account for about ' + share + '% of the workers in highly exposed occupations, which makes them the group where retraining matters most.'],
    ['Among nearby countries, it ranks ' + pos + ' of ' + grp.length + '.',
      'Ranked with its nearest neighbours: ' + grp.map((x) => x.name + ' ' + fp(x.high_pct)).join(', ') + '. Click any of them on the map to compare.'],
    [physPct + '% of workers are in mostly physical work.',
      'Crafts, machine operation, farming and elementary jobs are barely exposed to AI tools that read and write, so countries with more of this work show lower figures. Robots and other automation are a separate question this measure does not cover.']
  ];
  items.forEach(([h, p]) => { const li = document.createElement('li'); const h3 = document.createElement('h3'); h3.textContent = h; const pp = document.createElement('p'); pp.className = 'note'; pp.textContent = p; li.append(h3, pp); el.appendChild(li); });
});

AJ.applyCountry();
})();
