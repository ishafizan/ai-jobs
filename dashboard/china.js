// "Working in ..." card for the selected country (Malaysia, Singapore, China) and the China section
(function () {
const AJ = window.AJ, L = (t, s) => AJ.line(t, s), pc = (v) => d3.format('.1f')(v) + '%', nf = d3.format(',');
const h = (t, p, ...kids) => { const e = document.createElement(t); for (const k in (p || {})) k in e ? e[k] = p[k] : e.setAttribute(k, p[k]); e.append(...kids); return e; };
const html = (s) => { const t = document.createElement('template'); t.innerHTML = s; return t.content; }; // only for the fixed text in this file
const CSS = `.wbox .c{border:1px solid var(--color-border-line);border-radius:8px;padding:18px 20px;display:flex;flex-direction:column;gap:16px}.wbox dl{margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:16px 28px}.wbox dl.w{grid-template-columns:minmax(0,1fr);max-width:var(--tw)}.wbox dt{font-size:12px;color:var(--color-fg-muted)}.wbox dd{margin:0;font-size:15px;line-height:1.45}.wbox dd small{display:block;font-size:12px;color:var(--color-fg-muted)}.wbox a,.cn a{color:inherit}
.wbox{display:flex;flex-direction:column;gap:14px}.wpick{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.wpick select{font:inherit;color:inherit;background:var(--color-bg);border:1px solid var(--color-fg-muted);border-radius:6px;padding:8px 10px;min-height:44px;max-width:100%}.cn{display:flex;flex-direction:column;gap:var(--cds-gap-xl)}.cn td,.cn th{vertical-align:top}`;
const style = () => { if (!document.getElementById('cn-css')) document.head.append(h('style', {id: 'cn-css', textContent: CSS})); };
const ready = (el, names) => { for (const n of names) { const d = dash.data(n); if (d.status !== 'ok') { AJ.fail(el, d, 'the data'); return false; } } return true; };

// ---------- one job in the selected country ----------
AJ.state.wjob = AJ.state.wjob || 'Software developers';
const PASS = {
  MYS: ['Employment Pass: a basic salary of at least RM5,000 a month (RM7,000 in manufacturing). Higher categories start at RM10,000 and RM20,000.', 'https://esd.imi.gov.my/portal/', 'Expatriate Services Division'],
  SGP: ['Employment Pass: a fixed salary of at least S$6,000 a month from 1 January 2027 (S$6,600 in financial services), more with age, and 40 points on a points test.', 'https://www.mom.gov.sg/passes-and-permits/employment-pass/eligibility', 'Ministry of Manpower'],
  CHN: ['A work permit, which the employer applies for. The usual route for professionals is a bachelor\'s degree and two years of related work, or 60 points. The K visa for young science and technology graduates lets them enter without an employer, but it is not a work permit.', 'https://en.nia.gov.cn/', 'National Immigration Administration']};
const NAME = {MYS: 'Malaysia', SGP: 'Singapore', CHN: 'China'};
dash.draw('wthere', (el) => {
  if (!ready(el, ['work_there', 'world_occ'])) return; style();
  const D = dash.data('work_there').data, sel = h('select', {id: 'wt-job'}, ...D.map((r) => r.job).sort().map((j) => h('option', {value: j, textContent: j})));
  sel.value = AJ.state.wjob; sel.addEventListener('change', () => { AJ.state.wjob = sel.value; dash.draw('wthere'); document.getElementById('wt-job')?.focus(); });
  const r = D.find((q) => q.job === AJ.state.wjob), w = dash.data('world_occ').data.find((q) => q.occupation === r.job), pro = +r.major <= 3;
  const low = 'Passes for this level of work depend on the sector and the country of origin. Check the official page.';
  const iso = AJ.state.country, [t, u, o] = PASS[iso] || []; if (!t) { el.replaceChildren(); return; }
  const list = (n, src) => n ? ['Yes', src + ': ' + n] : ['Not on it', src], num = (v) => +v < 1 ? 'Fewer than 1' : d3.format('.0f')(v);
  const rows = {
    MYS: () => [['How common', num(r.my_1000) + ' in every 1,000 citizen employees', 'Group: ' + r.my_group + ', 2025'], ['Median pay in the group', 'RM' + nf(r.my_pay) + ' a month', 'Citizens in full-time jobs, 2025'], ['On the shortage list?', ...list(r.my_list, 'Critical occupations list 2024/2025')]],
    SGP: () => [['How common', num(r.sg_1000) + ' in every 1,000 employed residents', 'Group: ' + r.sg_group + ', 2025'], ['Median pay in the broad group', r.sg_pay ? 'S$' + nf(r.sg_pay) + ' a month' : 'Not published', 'Residents in full-time jobs, with employer\'s pension payment, 2025'], ['On the shortage list?', ...list(r.sg_list, 'Shortage occupation list from January 2027')]],
    CHN: () => [['How common', num(r.cn_1000) + ' in every 1,000 workers', 'Group: ' + r.cn_group + ' (' + r.cn_zh + '), 2020'], ['Average pay for the kind of job', r.cn_pay ? '¥' + nf(r.cn_pay) + ' a year' : 'Not published', r.cn_pay ? 'Counted as: ' + r.cn_kind.toLowerCase() + '. Larger firms, 2025' : 'The figures cover larger firms, not farms'], ['On the shortage list?', 'No current national list found', 'Provinces publish their own, in Chinese']]}[iso]();
  const item = ([a, b, c]) => h('div', {}, h('dt', {textContent: a}), h('dd', {}, b, ...(c ? [h('small', {textContent: c})] : [])));
  el.classList.add('wbox'); el.replaceChildren(h('h2', {textContent: 'Working in ' + NAME[iso]}), h('p', {className: 'note', textContent: 'For anyone looking for a job in ' + NAME[iso] + '. The figures describe the group that holds the job, not the job alone. Checked on 26 December 2026.'}),
    h('div', {className: 'wpick'}, h('label', {htmlFor: 'wt-job', textContent: 'Choose a job'}), sel),
    h('p', {className: 'note'}, h('b', {textContent: r.job + ': '}), w.band + ' exposure to AI tools (' + d3.format('.2f')(w.ilo_score) + ' of 1).' + (w.wef === 'declining' ? ' On employers\' list of jobs expected to shrink.' : w.wef === 'growing' ? ' On employers\' list of jobs expected to grow.' : '') + (iso === 'CHN' ? ' Chinese title to search for: ' : ''), ...(iso === 'CHN' ? [h('b', {textContent: r.zh, lang: 'zh-Hans'})] : [])),
    h('div', {className: 'c'}, h('dl', {}, ...rows.map(item)), h('dl', {className: 'w'}, item(['Work pass for foreigners', pro ? t : low, ''])), h('a', {href: u, target: '_blank', rel: 'noopener', textContent: 'Official page: ' + o})));
});

// ---------- charts ----------
const bars = (el, rows) => { // stacked by exposure level, per 1,000 workers
  el.replaceChildren(); const W = Math.max(320, el.clientWidth), small = W < 620, rowH = small ? 46 : 30, top = 22, H = top + rows.length * rowH, svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H);
  const nm = (r) => r.name + ' ' + r.zh, lw = small ? 0 : Math.min(AJ.measure(svg, rows.map(nm)) + 6, W * 0.5), x = d3.scaleLinear().domain([0, d3.max(rows, (r) => +r.per1000)]).nice().range([lw + 10, W - 80]), ticks = x.ticks(small ? 3 : 6), tip = AJ.tip(el), y = (i) => top + i * rowH + (small ? 20 : 5);
  svg.append('g').attr('class', 'grid').selectAll('line').data(ticks).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H);
  svg.append('g').attr('class', 'axis').selectAll('text').data(ticks).join('text').attr('x', x).attr('y', 12).attr('text-anchor', 'middle').text(String);
  AJ.fit(svg.append('g').selectAll('text').data(rows).join('text').attr('x', small ? 10 : lw).attr('y', (r, i) => top + i * rowH + (small ? 14 : 19)).attr('text-anchor', small ? 'start' : 'end').text(nm), small ? W - 12 : lw);
  rows.forEach((r, i) => { let acc = 0; const hv = r.per1000 * r.share_High;
    AJ.bands.forEach((b) => { const v = r.per1000 * r['share_' + b]; if (v > 0) svg.append('rect').attr('x', x(acc)).attr('y', y(i)).attr('height', 20).attr('width', Math.max(0, x(acc + v) - x(acc))).style('fill', AJ.bandColor(b)).style('stroke', 'var(--color-bg)'); acc += v; });
    svg.append('text').attr('class', 'muted').attr('x', x(acc) + 5).attr('y', y(i) + 14).text(d3.format('.0f')(hv) + ' high');
    svg.append('rect').attr('x', 0).attr('width', W).attr('y', top + i * rowH).attr('height', rowH).style('fill', 'transparent').on('mousemove', (ev) => AJ.tipShow(el, tip, ev, [L('b', nm(r)), L('span', d3.format('.1f')(r.per1000) + ' of every 1,000 workers'), L('span', 'In highly exposed jobs: about ' + d3.format('.1f')(hv)), L('span', 'Women: ' + d3.format('.0f')(r.women_pct) + '%')])).on('mouseleave', () => { tip.hidden = true; }); });
};
const dots = (el, rows, name, extra) => { // a dot with its range
  el.replaceChildren(); const W = Math.max(320, el.clientWidth), rowH = 24, top = 22, H = top + rows.length * rowH + 4, svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H), lw = AJ.measure(svg, rows.map(name)) + 6;
  const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => +r.hi)]).nice().range([lw + 12, W - 54]), ticks = x.ticks(W < 560 ? 4 : 7), tip = AJ.tip(el), y = (i) => top + i * rowH + 12;
  svg.append('g').attr('class', 'grid').selectAll('line').data(ticks).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H);
  svg.append('g').attr('class', 'axis').selectAll('text').data(ticks).join('text').attr('x', x).attr('y', 12).attr('text-anchor', 'middle').text((v) => v + '%');
  rows.forEach((r, i) => { svg.append('text').attr('x', lw).attr('y', y(i) + 4).attr('text-anchor', 'end').text(name(r));
    svg.append('line').attr('x1', x(+r.lo)).attr('x2', x(+r.hi)).attr('y1', y(i)).attr('y2', y(i)).style('stroke', AJ.bandColor('High')).style('stroke-opacity', 0.35).style('stroke-width', 6).style('stroke-linecap', 'round');
    svg.append('circle').attr('cx', x(+r.high_pct)).attr('cy', y(i)).attr('r', 5).style('fill', AJ.bandColor('High'));
    svg.append('text').attr('x', x(+r.hi) + 9).attr('y', y(i) + 4).style('font-weight', 600).text(pc(+r.high_pct));
    svg.append('rect').attr('x', 0).attr('width', W).attr('y', top + i * rowH).attr('height', rowH).style('fill', 'transparent').on('mousemove', (ev) => AJ.tipShow(el, tip, ev, [L('b', name(r)), L('span', 'In highly exposed jobs: ' + pc(+r.high_pct)), L('span', 'Range: ' + pc(+r.lo) + ' to ' + pc(+r.hi)), L('span', extra(r))])).on('mouseleave', () => { tip.hidden = true; }); });
};

// ---------- the China section ----------
const NEED = ['china_sum', 'china_groups', 'china_age', 'china_prov', 'china_pay'];
const one = (n) => dash.data(n).data;
dash.draw('cn', (el) => {
  if (!ready(el, NEED)) return; style();
  const s = one('china_sum')[0], G = one('china_groups').slice().sort((a, b) => b.per1000 * b.share_High - a.per1000 * a.share_High).slice(0, 10), A = one('china_age'), P = one('china_prov'), a = (k) => A.find((r) => r.age === k), F = P.find((r) => r.name === 'Beijing'), Z = P[P.length - 1];
  if (!el.querySelector('[data-t]')) el.replaceChildren(html(`<h2 class="nat-h">China: national sources</h2>
<p class="lede"><span data-t="lede"></span></p>
<div class="block"><h2>Office staff, finance and shops carry most of the exposure</h2><p class="note">Workers of every 1,000, by occupation group and exposure to AI tools. The 10 groups with the most highly exposed workers, from the 2020 census.</p><ul class="legend">${AJ.bands.map((b) => `<li><span class="sw" style="background:${AJ.bandColor(b)}"></span>${b}</li>`).join('')}</ul><div class="chart" data-c="g" role="img" aria-label="Chinese occupation groups by number of workers and exposure level"></div><p class="note"><span data-t="g"></span></p></div>
<div class="block"><h2>Workers in their late twenties are the most exposed</h2><p class="note">Share of workers in highly exposed jobs, by age in 2020. The pale bar is the range.</p><div class="chart" data-c="a" role="img" aria-label="Share in highly exposed jobs by age"></div><p class="note"><span data-t="a"></span></p></div>
<div class="block"><h2>Beijing, Shanghai and Tianjin stand apart from the other provinces</h2><p class="note">Share of workers in highly exposed jobs in the 31 provinces, regions and cities of the census. The pale bar is the range.</p><div class="chart" data-c="p" role="img" aria-label="Share in highly exposed jobs by province"></div><p class="note"><span data-t="p"></span></p></div>
<div class="block"><h2>What each kind of job pays</h2><p class="note">Average pay for the whole of 2025 in larger firms, in yuan. Averages are pulled up by the highest earners.</p><div class="tablewrap"><table><thead><tr><th>Region</th><th class="num">Managers<br>中层及以上管理人员</th><th class="num">Professionals &amp; technicians<br>专业技术人员</th><th class="num">Office staff<br>办事人员</th><th class="num">Service workers<br>服务人员</th><th class="num">Production workers<br>生产制造人员</th></tr></thead><tbody data-c="pay"></tbody></table></div></div>
<div class="block"><h2>What job adverts show</h2><p class="note">Three studies, each with its own way of measuring exposure, so their figures must not be compared with each other or with the charts above.</p><div class="tablewrap"><table><thead><tr><th>Study</th><th>Data</th><th>Finding</th></tr></thead><tbody>
<tr><td>PwC, July 2026</td><td>Online adverts, 2018 to 2025</td><td>Adverts fell in the most exposed jobs and grew modestly in the least exposed. From 2024 to 2025 the most exposed jobs picked up again.</td></tr>
<tr><td>Bloomberg News, November 2026</td><td>Nearly 10 million online adverts, July 2021 to June 2025</td><td>Adverts for more exposed jobs fell about 10 percentage points more than for less exposed ones.</td></tr>
<tr><td>ShanghaiTech University, July 2026</td><td>Online adverts, late 2023 to April 2026</td><td>The fall is steepest in jobs that ask for one to three years of experience. Jobs that need work on site grew.</td></tr></tbody></table></div><p class="note">Online adverts leave out much blue-collar and informal work. None of the three proves that AI caused the changes.</p></div>
<div class="block"><h2>What graduates find</h2><p class="note">A yearly survey by MyCOS, a private research company, names the degree courses with the strongest and weakest job results. Only headline results are public.</p><div class="tablewrap"><table><thead><tr><th>Strongest in 2026</th><th>Weakest in 2026</th></tr></thead><tbody><tr><td>Electrical engineering and automation, microelectronics, automation, energy and power engineering, automobile engineering, new energy science and engineering</td><td>Painting, music performance, fine arts, cultural industries management, labour and social security, urban and rural planning</td></tr></tbody></table></div><p class="note">Graduates of 2025 earned 6,435 yuan a month on average.</p></div>
<p class="note"><b>Limits.</b> The census is from November 2020, and it will be replaced when newer figures by occupation are published. China uses its own list of occupations, so its groups were matched to the international list by hand. The census does not say how many people do each job inside a group: the range shows how far the result could move because of that. The figures cover mainland China. The country map above uses broader groups, another method and another year, so its figure for China is different. No forecast is made for China.</p>`));
  el.classList.add('cn');
  const T = {lede: `In the 2020 census, about ${pc(s.high_pct)} of China's workers were in jobs highly exposed to AI tools. Depending on the mix of jobs inside each group, the figure lies between ${pc(s.lo)} and ${pc(s.hi)}. ${d3.format('.0f')(s.farm_pct)}% worked in farming, forestry and fishing, where exposure is close to zero.`,
    g: `Three groups hold ${s.top3_share}% of the highly exposed workers. Women are more exposed than men: ${pc(s.women_pct)} against ${pc(s.men_pct)}.`,
    a: `${pc(a('25-29').high_pct)} of workers aged 25 to 29 were in highly exposed jobs, against ${pc(a('55-59').high_pct)} of those aged 55 to 59. Older workers were more often in farming: ${d3.format('.0f')(a('55-59').farm_pct)}% at 55 to 59, against ${d3.format('.0f')(a('25-29').farm_pct)}% at 25 to 29.`,
    p: `${F.name} is highest at ${pc(F.high_pct)} and ${Z.name} lowest at ${pc(Z.high_pct)}. Most provinces lie so close together that their ranges overlap, so their order means little.`};
  for (const k in T) el.querySelector(`[data-t="${k}"]`).textContent = T[k];
  bars(el.querySelector('[data-c="g"]'), G); dots(el.querySelector('[data-c="a"]'), A, (r) => r.age, (r) => 'Working in farming: ' + pc(+r.farm_pct));
  dots(el.querySelector('[data-c="p"]'), P, (r) => r.name + ' ' + r.zh, (r) => pc(+r.workers_pct) + ' of all workers');
  el.querySelector('[data-c="pay"]').replaceChildren(...one('china_pay').map((r) => h('tr', {}, L('td', r.region), ...['managers', 'professionals', 'office', 'service', 'production'].map((k) => h('td', {className: 'num', textContent: nf(r[k])})))));
});

// ---------- key takeaways: China ----------
dash.draw('tkcn', (el) => {
  if (!ready(el, NEED)) return;
  const s = one('china_sum')[0], A = one('china_age'), P = one('china_prov'), a = (k) => pc(A.find((r) => r.age === k).high_pct), all = one('china_pay')[0];
  const col = (c, t, items) => h('div', {className: 'col ' + c}, h('h3', {textContent: t}), h('ul', {}, ...items.map((i) => L('li', i))));
  el.replaceChildren(h('p', {className: 'note', textContent: 'China (2020 census and national statistics)'}), h('h2', {className: 'headline', textContent: 'About one in eleven workers in China was in a highly exposed job, and young adults and big-city workers more often than others'}), h('div', {className: 'three'},
    col('data', 'What the data shows', [`${pc(s.high_pct)} of workers were in highly exposed jobs in 2020 (range ${pc(s.lo)} to ${pc(s.hi)}).`, `Office staff alone make up ${s.office_share}% of them.`, `At ages 25 to 29 the share is ${a('25-29')}. At 55 to 59 it is ${a('55-59')}.`, `Beijing (${pc(P[0].high_pct)}) and Shanghai (${pc(P[1].high_pct)}) are far above the national figure.`, `Professionals in larger firms earned ${nf(all.professionals)} yuan on average in 2025, and office staff ${nf(all.office)}.`]),
    col('', 'What it means', ['Farming and factory work keep the national figure low. In the big cities the picture is different.', 'Young adults are more exposed because fewer of them farm and more of them work in offices, shops and finance.', 'Three studies of job adverts point the same way: adverts held up less well in exposed jobs than in others.', 'The advert studies cannot prove that AI is the cause.', 'All six courses with the strongest job results in 2026 are in engineering.']),
    col('act', 'What to consider', ['Choose China on the Countries tab and look up the job there, with its Chinese title.', 'Compare regions as well as jobs. Pay in the east is well above the other regions.', 'Foreigners need an employer who applies for the work permit, so start with the employer.', 'Check the official page before any decision. Pass rules change often.', 'Treat the 2020 figures as a starting point. The labour market has moved since.'])));
});

// ---------- data sources ----------
dash.draw('srccn', (el) => { if (!el.firstChild) { const src = (t, x) => `<details><summary>${t}</summary><p class="note">${x}</p></details>`; el.append(html(
  src('China: 2020 population census, employment by occupation', 'China Population Census Yearbook 2020, tables 4-6 and 4-7: employed people aged 16 and over by occupation middle group, from the long form that went to 10% of households. Standard time 1 November 2020. The 73 groups were matched by hand to ISCO-08 unit groups, and each group takes the share of its ILO-scored occupations at each exposure level. The range comes from 2,000 runs with random weights for the jobs inside each group. Every row was checked against its printed total. Source: National Bureau of Statistics, stats.gov.cn.')
  + src('China: average pay by kind of job, 2025', 'National Bureau of Statistics, 15 May 2026: average yearly pay in firms above the reporting size, by five kinds of job and four regions. Averages, not medians. Source: stats.gov.cn.')
  + src('China: job adverts and graduates', 'PwC, 2026 Global AI Jobs Barometer, Chinese Mainland analysis (July 2026). Bloomberg News, "AI Threatens to Make China\'s Jobs Slump Much Worse" (November 2026), using an index by Peking University researchers; read in summary only. ShanghaiTech University, C-O*NET report (July 2026), read through Yicai Global. MyCOS, 2026 Chinese College Graduates Employment Report, read through CEIBS.')
  + src('"Working in Malaysia, Singapore or China" (Countries tab)', 'Checked on 26 December 2026. Malaysia: DOSM Salaries &amp; Wages Survey Report 2025 (median pay of citizens; group medians read through a published table), TalentCorp MyCOL 2024/2025 (66 occupations), Expatriate Services Division (policy from 1 June 2026). Singapore: Ministry of Manpower, Labour Force in Singapore 2025 (medians with employer CPF; group medians read through a published table), COMPASS shortage occupation list for applications from 1 January 2027, Employment Pass eligibility page. China: 2020 census, National Bureau of Statistics, and the national classification standard for foreign workers. Pay is measured differently in each country, so it is not converted or ranked. Chinese job titles were translated for this project. Lists and pass rules change: the official page always comes first.'))); } });
})();
