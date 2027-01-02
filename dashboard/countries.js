// countries: world map, country picker, core country sections, country takeaways
(function () {
const AJ = window.AJ;
const L = (t, s) => AJ.line(t, s);
AJ.state.country = AJ.state.country || 'MYS';
const the = (r) => (/^(United |Netherlands|Philippines|Bahamas|Gambia|Maldives|Comoros|Solomon |Central African|Dominican Rep|Democratic Rep|Russian Fed|Syrian|Lao People|Channel |Occupied|Congo)/.test(r.name) ? 'the ' : '') + r.name.replace(' of America', ''); // country name inside a sentence
AJ.the = the;
const NATIONAL = { MYS: 'DOSM, TalentCorp and the Ministry of Higher Education', SGP: 'the Ministry of Manpower, the finance jobs map for generative AI and the joint graduate survey', CHN: 'the 2020 population census and the National Bureau of Statistics', USA: 'the Bureau of Labor Statistics and the Census Bureau', PAK: 'the Labour Force Survey 2024-25' };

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
  ['cmap', 'cnpick', 'cpick', 'clede', 'cgroups', 'crank', 'tkc', 'fieldstrip', 'tkc-h', 'cnat', 'csel', 'asean', 'asean-h', 'aseang', 'gov', 'cdemand', 'wthere'].forEach((n) => dash.draw(n));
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
  el.append('In ', the(r), ', about ', b(d3.format('.1f')(r.high_pct) + '%'), ' of workers are in occupations rated highly exposed to AI tools that read, write and summarise, and ',
    b(d3.format('.1f')(r.exposed_pct) + '%'), ' are in occupations with some exposure. Estimated the same way, the world figures are ',
    d3.format('.1f')(w.high_pct) + '% and ' + d3.format('.1f')(w.exposed_pct) + '%.');
});

// ---------- countries with national data: buttons above the map for four of them, amber outlines on it for all ----------
const MARK = '#d99a1c', BUTTONS = ['MYS', 'SGP', 'CHN', 'USA']; // the others are reached from the map or the search box
dash.draw('cnpick', (el) => {
  if (!AJ.countryRows().length) return;
  const note = document.createElement('span'); note.className = 'note'; note.textContent = 'Outlined in amber: countries with their own national data. Click one on the map, or search for it.';
  const seg = document.createElement('div'); seg.className = 'seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'Countries with national data');
  seg.append(...BUTTONS.map((iso) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.nat = iso; b.textContent = (AJ.countryRow(iso)?.name || iso).replace(' of America', ''); b.setAttribute('aria-pressed', AJ.state.country === iso ? 'true' : 'false'); b.addEventListener('click', () => { AJ.selCountry(iso); document.querySelector('[data-nat="' + iso + '"]')?.focus(); }); return b; }));
  el.replaceChildren(seg, note);
});
dash.draw('cnat', (el) => {
  const r = AJ.countryRow();
  el.textContent = r ? (NATIONAL[r.iso3] ? the(r).replace(/^t/, 'T') + ' also has national sources (' + NATIONAL[r.iso3] + '), shown below the core estimate.' : 'No national study is included for ' + the(r) + ' yet, so only the core estimate' + (AJ.hasDemand && AJ.hasDemand(r.iso3) ? ' and job adverts by field are' : ' is') + ' shown. Suggestions for official national sources are welcome on the project\'s GitHub page.') : '';
  if (r && NATIONAL[r.iso3]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'lnk'; b.textContent = 'Go to the national data for ' + the(r); b.addEventListener('click', () => document.getElementById('wthere')?.scrollIntoView({ block: 'start' })); el.append(' ', b); }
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
    const t = svg.append('text').attr('class', 'halo').style('font-size', '15px').style('font-weight', 600).attr('y', Math.max(18, c[1] - 12)).text(sr.name.replace(' of America', '') + ' ' + d3.format('.1f')(sr.high_pct) + '%');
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

dash.draw('tkc-h', (el) => { const r = AJ.countryRow(); el.textContent = r ? r.name.replace(' of America', '') : '—'; });
// ---------- key takeaways for the selected country: three cards, written by the same rules for all 175 ----------
const BY_TOP = { // the occupation group that holds the largest share of the highly exposed workers
  '2': ['A degree or a professional title does not lower exposure. Much professional work is reading, writing and analysis.', 'Professionals: take on more of the work that needs judgement, and check what AI tools produce.'],
  '3': ['Technical and associate jobs are mixed. Those built on records and documents are exposed, and those done on site are not.', 'Technicians and associates: keep the hands-on part of the job strong, and learn the AI tools for the paperwork.'],
  '4': ['Clerical work is where AI tools reach furthest: records, billing, scheduling and customer messages.', 'Office workers: practise checking and correcting what AI tools produce, and learn the work next to yours.'],
  '5': ['In service and sales, the exposed jobs are the ones done by phone or on screen, not the ones done face to face.', 'Service workers: build the skills that need a person in the room, and learn the systems used at work.'] };
const first = (n) => { const d = dash.data(n); return d.status === 'ok' && d.data ? d.data[0] : null; };
const NATIONAL_POINTS = { // [data], [meaning], [action]: added when the country has national data
  MYS: () => { const a = first('tk_my'), b = first('tk'); return a && b && [[b.cler_share_pct + '% of the citizen employees in highly exposed jobs are clerical (national data).', a.rf_pct + '% of the employees that a national study counts as highly impacted work in retail and food.'],
    [a.roles_low + ' of the ' + a.roles_n + ' roles flagged by the national study have little or no exposure to AI tools. For them, machines and digital systems matter more.'], ['Shop, food and warehouse workers: look for training on the machines and systems used at work, not only on AI tools.']]; },
  SGP: () => { const a = first('sg_work'), f = dash.data('sg_firms'), c = f.status === 'ok' && f.data.find((x) => x.measure === 'Reduced headcount'); return a && c && [[d3.format('.1f')(a.high_pct) + '% of employed residents are in highly exposed jobs in the detailed national table. It uses finer groups than the map and leaves out foreign workers.', 'In that table, professionals make up ' + a.prof_pct + '% of the highly exposed workers and clerks ' + a.cler_pct + '%.', d3.format('.1f')(c.q3) + '% of firms using AI said they had cut headcount by the third quarter of 2026, up from ' + d3.format('.1f')(c.q1) + '% in the first.'],
    ['Firms still report redesigning jobs more often than cutting them.'], ['Workers: ask how the role is being redesigned, and which new tasks come with it.']]; },
  CHN: () => { const s = first('china_sum'), d = dash.data('china_age'), a = d.status === 'ok' && d.data.find((x) => x.age === '25-29'); return s && a && [[d3.format('.1f')(s.high_pct) + '% of workers were in highly exposed jobs in the 2020 census (range ' + d3.format('.1f')(s.lo) + '% to ' + d3.format('.1f')(s.hi) + '%). It uses finer groups than the map, and another year.', 'In the census, workers aged 25 to 29 were the most exposed, at ' + d3.format('.1f')(a.high_pct) + '%.'],
    ['Farming and factory work keep the national figure low. In Beijing and Shanghai the share is far higher.'], ['Compare provinces and regions as well as jobs. They differ more than the national figure suggests.']]; },
  USA: () => { const s = first('usa_sum'), f = first('usa_firms'), p = d3.format('.1f'); return s && f && [[p(s.high_pct) + '% of jobs are highly exposed, about ' + p(s.high_m) + ' million. National statistics count each occupation, so this is more precise than the map.', 'Office support holds ' + s.office_share + '% of those jobs.', p(f.down) + '% of firms that use AI say it lowered their number of staff, and ' + p(f.up) + '% say it raised it.'],
    ['The official projection to 2035 is slow change: highly exposed jobs stand still while all others grow by about ' + d3.format('.0f')(s.growth_rest) + '%.'], ['Open the Jobs Outlook tab for the same US projections, job by job.']]; },
  PAK: () => { const s = first('pak_sum'), d = dash.data('pak_cuts'), a = d.status === 'ok' && ['Towns and cities', 'Countryside'].map((k) => d.data.find((x) => x.name === k)), p = d3.format('.1f'); return s && a && [[p(s.high_pct) + '% of workers are in highly exposed jobs in the national survey, about ' + p(s.high_m) + ' million people. It records each person\'s own job, so this is more precise than the map.', 'Clerks make up ' + s.clerk_share + '% of them.', 'The share is ' + p(a[0].high_pct) + '% in towns and cities and ' + p(a[1].high_pct) + '% in the countryside.'],
    ['So far, jobs in Pakistan have not followed the US projection. Data entry work grew there.'], ['Be careful with lists of dying jobs made for another country.']]; } };
dash.draw('tkc', (el) => {
  const r = AJ.countryRow(), w = AJ.worldRow();
  if (!r || !w || dash.data('isco_shares').status !== 'ok') return;
  const fp = (v) => d3.format('.1f')(v) + '%', n = AJ.countryRows().length, rank = AJ.cRank(r), people = (k) => k >= 1000 ? d3.format(',.1f')(k / 1000) + ' million' : k < 1 ? 'fewer than 1,000' : d3.format(',.0f')(k < 100 ? k : Math.round(k / 10) * 10) + ',000';
  const g = AJ.groupHigh(r).sort((a, b) => b.vals[0] - a.vals[0]), tot = d3.sum(g, (x) => x.vals[0]), top = g[0], share = tot ? Math.round(top.vals[0] / tot * 100) : 0, lead = r.iso3 === 'SGP' ? '2' : r.iso3 === 'PAK' ? '4' : String(top.group), by = BY_TOP[lead] || BY_TOP['4']; // the national tables put professionals first in Singapore and clerks first in Pakistan
  const phys = Math.round(['7', '8', '96'].reduce((a, k) => a + (+r['g' + k] || 0), 0) / r.emp_k * 100), ratio = +r.high_pct / +w.high_pct, side = ratio >= 1.05 ? 1 : ratio <= 0.95 ? -1 : 0;
  const near = [r, ...String(r.near || '').split(',').map((k) => AJ.countryRow(k)).filter(Boolean)].sort((a, b) => +b.high_pct - +a.high_pct), above = AJ.countryRows().filter((x) => +x.high_pct > +w.high_pct).length;
  const nat = (NATIONAL_POINTS[r.iso3] && NATIONAL_POINTS[r.iso3]()) || [[], [], []], own = !!NATIONAL[r.iso3], lead1 = ['SGP', 'CHN', 'USA', 'PAK'].includes(r.iso3); // their heading uses the national figure, so it comes first
  const word = top.name.replace(/^./, (c) => c.toLowerCase()).replace('clerical support', 'clerical').replace(' & ', ' and ');
  const bold = (t) => { const li = document.createElement('li'), m = t.match(/\d[\d.,]*(%| of (the )?\d+)/); if (!m) { li.textContent = t; return li; } const b = L('b', m[0]); li.append(t.slice(0, m.index), b, t.slice(m.index + m[0].length)); return li; };
  const col = (cls, title, items) => { const d = document.createElement('div'), u = document.createElement('ul'); d.className = 'col ' + cls; u.append(...items.map((t) => cls === 'data' ? bold(t) : L('li', t))); d.append(L('h3', title), u); return d; };
  const cards = document.createElement('div'); cards.className = 'three';
  cards.append(
    col('data', 'What the data shows', [...(lead1 ? nat[0] : []),
      (lead1 ? 'The map uses a simpler estimate, so that countries can be compared: ' : own ? 'By the map\'s estimate, ' : '') + fp(r.high_pct) + ' of workers are in highly exposed jobs, about ' + people(r.emp_High) + ' people.',
      'It ranks ' + rank + ' of ' + n + ' countries, where 1 is the most exposed' + (near.length > 1 ? '. Beside its nearest neighbours: ' + near.map((x) => x.name.replace(' of America', '') + ' ' + fp(x.high_pct)).join('; ') + '.' : '.'),
      'Counting moderate exposure too, AI tools could do part of the work of ' + fp(r.exposed_pct) + ' of workers.',
      (own ? 'By the map\'s broad groups, ' + word + ' make up about ' : top.name + ' make up about ') + share + '% of the highly exposed workers.',
      phys + '% of workers do mostly physical work, such as farming, building, making things and operating machines.', ...(lead1 ? [] : nat[0])]),
    col('', 'What it means', [
      side > 0 ? (lead1 ? 'The map\'s figure' : 'The share') + ' is above the world average of ' + fp(w.high_pct) + ', because more people here work in clerical and professional jobs. That is common: ' + above + ' of ' + n + ' countries are above it. The average is low because a few very large countries have many farm and manual workers.'
        : side < 0 ? (lead1 ? 'The map\'s figure' : 'The share') + ' is below the world average of ' + fp(w.high_pct) + ', because fewer people here work in clerical and professional jobs. Each office job is still as exposed as elsewhere.'
          : 'The share is close to the world average of ' + fp(w.high_pct) + '. The jobs people do matter more than this figure: each office job is as exposed here as elsewhere.',
      by[0], 'High exposure means that many tasks could change. It does not mean that the job goes.',
      phys >= 50 ? 'For most workers here, AI tools that read and write touch little of the daily work. Robots and other machines are a separate question.' : 'Physical work is barely exposed to AI tools that read and write. Robots and other machines are a separate question.',
      'The map uses 8 broad groups of jobs. It is good for comparing countries, not for counting jobs.', ...nat[1]]),
    col('act', 'What to consider', [
      'Look up your own job in the World tab. The job matters more than the country.', by[1],
      'Students and parents: compare courses by the jobs they lead to, in the tab for students and parents.',
      near.length > 1 ? 'Thinking of working nearby? Click a neighbour on the map to compare.' : 'Click other countries on the map to compare.',
      own ? 'Read the national data for ' + the(r) + ' further down before you decide anything.' : 'Look for a national study before you decide anything. None is included here for ' + the(r) + ' yet.', ...nat[2]]));
  // each heading leads with the country's own figure; the three with national data use that data where it is more detailed
  const oneIn = (p) => { const k = 100 / p; return p > 18 ? 'About ' + d3.format('.0f')(p) + '%' : 'About 1 in ' + (k > 30 ? Math.round(k / 5) * 5 : Math.round(k)); }, is = (p) => p > 18 ? ' are ' : ' is ';
  const sg = first('sg_work'), cn = first('china_sum'), us = first('usa_sum'), pk = first('pak_sum');
  const who = share > 50 ? 'most of them are ' + word : 'the largest group is ' + word;
  const head = L('h2', r.iso3 === 'SGP' && sg ? 'About 1 in ' + Math.round(100 / sg.high_pct) + ' working residents of Singapore is in a highly exposed job, and more of them are professionals than clerks'
    : r.iso3 === 'CHN' && cn ? 'In the 2020 census, about 1 in ' + Math.round(100 / cn.high_pct) + ' workers in China was in a highly exposed job, and the share was highest among people in their late twenties'
    : r.iso3 === 'USA' && us ? 'About 1 in ' + Math.round(100 / us.high_pct) + ' jobs in the United States is highly exposed to AI tools, and office support jobs make up most of them'
    : r.iso3 === 'PAK' && pk ? 'About 1 in ' + Math.round(20 / pk.high_pct) * 5 + ' workers in Pakistan is in a highly exposed job, and most of them are clerks'
    : oneIn(+r.high_pct) + (+r.high_pct > 18 ? ' of' : '') + ' workers in ' + the(r) + is(+r.high_pct) + 'in ' + (+r.high_pct > 18 ? 'highly exposed jobs' : 'a highly exposed job') + ', and ' + who); head.className = 'headline';
  el.replaceChildren(head, cards, ...(AJ.govLink ? AJ.govLink() : [])); // the link comes from government.js, for countries with a card
});

AJ.applyCountry();
})();
