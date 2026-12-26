// The United States section, its key takeaways and its sources. Charts are drawn with the helpers in china.js (loaded first).
(function () {
const AJ = window.AJ, L = (t, s) => AJ.line(t, s), pc = (v) => d3.format('.1f')(v) + '%', nf = d3.format(','), sg = (v) => (+v > 0 ? '+' : +v < 0 ? '−' : '') + d3.format('.1f')(Math.abs(v)) + '%';
const { h, html, ready, style, bars } = AJ.nat, one = (n) => dash.data(n).data, NEED = ['usa_sum', 'usa_groups', 'usa_edu', 'usa_ahead', 'usa_states', 'usa_firms'];
const hover = (svg, el, tip, y, rh, x, w, lines) => svg.append('rect').attr('x', x).attr('width', w).attr('y', y).attr('height', rh).style('fill', 'transparent').on('mousemove', (ev) => AJ.tipShow(el, tip, ev, lines.map((t, i) => L(i ? 'span' : 'b', t)))).on('mouseleave', () => { tip.hidden = true; });
const frame = (el, H) => { el.replaceChildren(); const W = Math.max(320, el.clientWidth); return [d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H), W, AJ.tip(el)]; };

const plain = (el, rows, name, val, fmt, tipLines, color) => { // simple bars, with room for values below zero
  const small = el.clientWidth < 620, rowH = small ? 44 : 30, H = rows.length * rowH + 4, [svg, W, tip] = frame(el, H), lw = small ? 0 : AJ.measure(svg, rows.map(name)) + 8, lo = Math.min(0, d3.min(rows, val)), hi = Math.max(0, d3.max(rows, val));
  const x = d3.scaleLinear().domain([lo, hi]).range([lw + (lo < 0 ? 58 : 6), W - 62]);
  rows.forEach((r, i) => { const top = i * rowH, y = top + (small ? 18 : 5), v = val(r);
    svg.append('text').attr('x', small ? 2 : lw - 4).attr('y', top + (small ? 13 : 19)).attr('text-anchor', small ? 'start' : 'end').text(name(r));
    svg.append('rect').attr('x', x(Math.min(0, v))).attr('width', Math.max(1, Math.abs(x(v) - x(0)))).attr('y', y).attr('height', 20).style('fill', color(r));
    if (lo < 0) svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', y - 3).attr('y2', y + 23).style('stroke', 'var(--color-fg-muted)');
    svg.append('text').attr('x', v < 0 ? x(v) - 6 : x(v) + 6).attr('y', y + 14).attr('text-anchor', v < 0 ? 'end' : 'start').style('font-weight', 600).text(fmt(v));
    hover(svg, el, tip, top, rowH, 0, W, tipLines(r)); });
};
const states = (el, rows, avg) => { // one dot per state, in two columns where there is room
  const cols = el.clientWidth >= 820 ? 2 : 1, n = Math.ceil(rows.length / cols), rowH = 23, top = 22, H = top + n * rowH + 4, [svg, W, tip] = frame(el, H), cw = W / cols, lw = AJ.measure(svg, rows.map((r) => r.name)) + 6;
  for (let c = 0; c < cols; c++) { const x0 = c * cw + (c ? 14 : 0), x = d3.scaleLinear().domain([10, 18]).range([x0 + lw + 14, (c + 1) * cw - 58]);
    svg.append('g').attr('class', 'grid').selectAll('line').data([10, 12, 14, 16, 18]).join('line').attr('x1', x).attr('x2', x).attr('y1', top - 4).attr('y2', H);
    svg.append('g').attr('class', 'axis').selectAll('text').data([10, 12, 14, 16, 18]).join('text').attr('x', x).attr('y', 12).attr('text-anchor', 'middle').text((v) => v + '%');
    svg.append('line').attr('x1', x(avg)).attr('x2', x(avg)).attr('y1', top - 4).attr('y2', H).style('stroke', 'var(--color-fg-muted)').style('stroke-dasharray', '4 3');
    rows.slice(c * n, (c + 1) * n).forEach((r, i) => { const y = top + i * rowH + 11;
      svg.append('text').attr('x', x0 + lw).attr('y', y + 4).attr('text-anchor', 'end').text(r.name);
      svg.append('circle').attr('cx', x(+r.high_pct)).attr('cy', y).attr('r', 5).style('fill', AJ.bandColor('High'));
      svg.append('text').attr('x', x(+r.high_pct) + 10).attr('y', y + 4).style('font-weight', 600).style('paint-order', 'stroke').style('stroke', 'var(--color-bg)').style('stroke-width', 4).text(pc(+r.high_pct));
      hover(svg, el, tip, top + i * rowH, rowH, c * cw, cw, [r.name, 'Highly exposed jobs: ' + pc(+r.high_pct), 'Median pay, all jobs: $' + nf(r.pay) + ' a year', 'Employees: ' + (r.jobs_k >= 1000 ? d3.format('.1f')(r.jobs_k / 1000) + ' million' : nf(r.jobs_k) + ',000')]); }); }
};

dash.draw('us', (el) => {
  if (!ready(el, NEED)) return; style();
  const s = one('usa_sum')[0], G = one('usa_groups').slice().sort((a, b) => b.per1000 * b.share_High - a.per1000 * a.share_High).filter((r) => r.per1000 * r.share_High >= 0.5), E = one('usa_edu'), A = one('usa_ahead'), S = one('usa_states'), F = one('usa_firms'), e = (k) => E.find((r) => r.edu === k);
  if (!el.querySelector('[data-t]')) { el.replaceChildren(html(`<h2 class="nat-h">United States: national sources</h2>
<p class="lede"><span data-t="lede"></span></p>
<div class="block"><h2>Office support carries most of the exposure</h2><p class="note">Jobs of every 1,000, by occupation group and exposure to AI tools. Groups with almost no highly exposed jobs are left out. Year: 2025.</p><ul class="legend">${AJ.bands.map((b) => `<li><span class="sw" style="background:${AJ.bandColor(b)}"></span>${b}</li>`).join('')}</ul><div class="chart" data-c="g" role="img" aria-label="US occupation groups by number of jobs and exposure level"></div><p class="note"><span data-t="g"></span></p></div>
<div class="block"><h2>Jobs at both ends of the education ladder are barely exposed</h2><p class="note">Share of highly exposed jobs among the jobs that usually ask for each level of education, 2025.</p><div class="chart" data-c="e" role="img" aria-label="Share of highly exposed jobs by usual entry education"></div><p class="note"><span data-t="e"></span></p></div>
<div class="block"><h2>Highly exposed jobs are expected to stand still while others grow</h2><p class="note">Change in the number of jobs from 2025 to 2035, by exposure to AI tools. The projection is by the Bureau of Labor Statistics and covers every cause of change, not only AI.</p><div class="chart" data-c="a" role="img" aria-label="Projected change in jobs by exposure level"></div><p class="note"><span data-t="a"></span></p><p><button type="button" class="btn" data-go>See the jobs behind this in Jobs Outlook</button></p></div>
<div class="block"><h2>Few firms that use AI say it changed their number of staff</h2><p class="note">Firms that use AI, by what it did to staff numbers and hiring in the past six months. Survey results of 17 December 2026.</p><div class="tablewrap"><table><thead><tr><th>Effect of AI on</th><th class="num">Raised it</th><th class="num">No change</th><th class="num">Lowered it</th></tr></thead><tbody data-c="f"></tbody></table></div><p class="note"><span data-t="f"></span></p></div>
<div class="block"><h2><span data-t="sh"></span></h2><p class="note">Share of employees in highly exposed jobs in the 50 states and the District of Columbia, May 2025. The dashed line is all of them together. The scale starts at 10%, to make small gaps visible.</p><div class="chart" data-c="s" role="img" aria-label="Share in highly exposed jobs by state"></div><p class="note"><span data-t="s"></span></p></div>
<p class="note"><b>Limits.</b> <span data-t="lim"></span></p>`)); el.querySelector('[data-go]').addEventListener('click', () => { document.querySelector('.aj [data-tab="outlook"]').click(); window.scrollTo(0, 0); }); }
  el.classList.add('cn');
  const hs = e('High school'), ba = e("Bachelor's degree"), share = (r) => r.jobs_m * r.high_pct / 100 / s.high_m * 100, top = S[0], end = S[S.length - 1], up = F[0], hire = F[1];
  const T = {lede: `In 2025, ${pc(s.high_pct)} of jobs in the United States were highly exposed to AI tools: about ${d3.format('.1f')(s.high_m)} million jobs. Counting moderate exposure too, the share is ${pc(s.any_pct)}. US statistics count ${s.n_jobs} occupations one by one, so this figure is more precise than the map's.`,
    g: `Office support holds ${s.office_share}% of the highly exposed jobs. With business, finance and computer jobs, it is ${s.top3_share}%.`,
    e: `Among jobs that usually ask for no school certificate, ${pc(e('No school certificate needed').high_pct)} are highly exposed. Among those that ask for a doctoral or professional degree, it is ${pc(e('Doctoral or professional degree').high_pct)}. In numbers, most highly exposed jobs ask for high school (about ${d3.format('.0f')(share(hs))}%) or a bachelor's degree (about ${d3.format('.0f')(share(ba))}%).`,
    a: `Highly exposed jobs: ${sg(s.growth_high)}. All others together: ${sg(s.growth_rest)}. Even so, about ${d3.format('.1f')(s.open_high_m)} million highly exposed jobs a year are expected to open, because people retire or move on.`,
    f: `About one US firm in four uses AI. Among those, more say that it raised their number of staff (${pc(up.up)}) than lowered it (${pc(up.down)}). For new hires it is the other way round: ${pc(hire.up)} against ${pc(hire.down)}. The rest gave no clear answer. These are the firms' own views, and large and small firms count the same.`,
    sh: `${top.name} is highest and ${end.name} lowest, but the gap is small`,
    s: `${top.name} has ${pc(top.high_pct)} and ${end.name} ${pc(end.high_pct)}. Many states lie within a few tenths of a point of each other, so their exact order means little.`,
    lim: `Exposure levels come from an international study and were linked to US occupations through the official code tables. Occupations without a link, ${pc(100 - s.covered_pct)} of jobs, are left out. National figures include the self-employed and state figures do not, so the state average (${pc(s.state_high_pct)}) is a little higher. In small states some occupations are not published. The country map uses broader groups and another method, so its figure for the United States is different.`};
  for (const k in T) el.querySelector(`[data-t="${k}"]`).textContent = T[k];
  bars(el.querySelector('[data-c="g"]'), G, 'jobs');
  plain(el.querySelector('[data-c="e"]'), E, (r) => r.edu, (r) => +r.high_pct, pc, (r) => [r.edu, pc(+r.high_pct) + ' of these jobs are highly exposed', d3.format('.1f')(r.jobs_m) + ' million jobs in all', 'Change by 2035: ' + sg(r.growth)], () => AJ.bandColor('High'));
  plain(el.querySelector('[data-c="a"]'), A, (r) => r.band, (r) => +r.growth, sg, (r) => [r.band, d3.format('.1f')(r.jobs_m) + ' million jobs in 2025', 'Change by 2035: ' + sg(r.growth), 'Openings: about ' + d3.format('.1f')(r.open_m) + ' million a year'], (r) => AJ.bandColor(r.band));
  states(el.querySelector('[data-c="s"]'), S, +s.state_high_pct);
  el.querySelector('[data-c="f"]').replaceChildren(...F.map((r) => h('tr', {}, L('td', r.measure), ...['up', 'same', 'down'].map((k) => h('td', {className: 'num', textContent: pc(+r[k])})))));
});

// ---------- key takeaways ----------
dash.draw('tkus', (el) => {
  if (!ready(el, NEED)) return;
  const s = one('usa_sum')[0], S = one('usa_states'), F = one('usa_firms')[0], z = S[S.length - 1], ba = one('usa_edu').find((r) => r.edu === "Bachelor's degree");
  const col = (c, t, items) => h('div', {className: 'col ' + c}, h('h3', {textContent: t}), h('ul', {}, ...items.map((i) => L('li', i))));
  el.replaceChildren(h('p', {className: 'note', textContent: 'United States (national statistics, 2025 and 2026)'}), h('h2', {className: 'headline', textContent: `About one in ${['', '', '', '', '', 'five', 'six', 'seven', 'eight'][Math.round(100 / s.high_pct)]} jobs in the United States is highly exposed to AI tools, and office support jobs make up most of them`}), h('div', {className: 'three'},
    col('data', 'What the data shows', [`${pc(s.high_pct)} of jobs are highly exposed, about ${d3.format('.1f')(s.high_m)} million.`, `Office support holds ${s.office_share}% of them.`, `By 2035 the number of highly exposed jobs is projected to change by ${sg(s.growth_high)}, and of all other jobs by ${sg(s.growth_rest)}.`, `${pc(F.down)} of firms that use AI say it lowered their number of staff. ${pc(F.up)} say it raised it.`, `The share runs from ${pc(z.high_pct)} in ${z.name} to ${pc(S[0].high_pct)} in ${S[0].name}.`]),
    col('', 'What it means', ['The official projection is slow change, not collapse. Exposed office jobs shrink a little while care, technical and professional jobs grow.', 'Openings do not stop. People retire and move on, and their jobs are filled again.', `A bachelor's degree does not remove exposure: ${pc(ba.high_pct)} of the jobs that ask for one are highly exposed. They are also expected to grow (${sg(ba.growth)}).`, 'Firms report little effect on staff so far. Slightly more of them say that AI slowed hiring than raised it, which matters most for people starting out.', 'Moving to another state changes exposure little. Changing the job changes it a lot.']),
    col('act', 'What to consider', ['Choose the United States on the Countries tab and look up the job there, with pay, projected growth and the states that have most of it.', 'Read the Jobs Outlook tab before choosing a course. It uses the same US projections, job by job.', 'Office workers: look for jobs next to yours that are growing.', 'Foreigners need an employer first. Most professional work visas are limited in number each year.', 'Visa rules are changing and some are in court. Check the official page before any decision.'])));
});

// ---------- data sources ----------
dash.draw('srcus', (el) => { if (!el.firstChild) { const src = (t, x) => `<details><summary>${t}</summary><p class="note">${x}</p></details>`; el.append(html(
  src('United States: jobs, projections and education', 'Bureau of Labor Statistics, Employment Projections 2025 to 2035 (August 2026): jobs in 2025 and 2035, openings a year, usual entry education and median pay for each occupation. Each US occupation was linked to ISCO-08 through the official code tables. It takes the average ILO score of the occupations it links to, and the exposure level of the one closest to that average. 820 occupations could be linked, with 99% of all jobs. Source: bls.gov/emp.')
  + src('United States: jobs by state', 'Bureau of Labor Statistics, Occupational Employment and Wage Statistics, May 2025, state file. Employees only. Occupations that are not published for a state are left out; the rest cover 93% or more of employees in every state. Source: bls.gov/oes.')
  + src('United States: what firms report', 'US Census Bureau, Business Trends and Outlook Survey, results of 17 December 2026, read through a published summary. The survey is voluntary and about 9% of the businesses contacted answered. Its form now calls AI "Super Intelligence", after a federal order. Source: census.gov/hfp/btos.')
  + src('United States: visas and shortage list', 'Checked on 26 December 2026. H-1B: US Citizenship and Immigration Services, yearly limit of 65,000 plus 20,000 for holders of advanced US degrees, with selection weighted by wage level. A $100,000 payment for some applicants abroad was blocked by a court on 8 June 2026, and the government says it is following the order. Shortage list: Schedule A of the Department of Labor, which names professional nurses and physical therapists. A proposal of 17 November 2026 would end the list; comments close on 19 January 2027. Sources: uscis.gov, dol.gov, federalregister.gov.'))); } });
})();
