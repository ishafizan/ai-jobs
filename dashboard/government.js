// "Governments, their own jobs, and AI" on the Countries tab: a card for the selected country and three takeaway cards across all of them. Data: scripts/government.py.
// The countries count different things, so nothing here ranks them, adds them up or puts them on one chart.
(function () {
const AJ = window.AJ, L = (t, s) => AJ.line(t, s), { h, html, ready } = AJ.nat, all = () => { const d = dash.data('gov_ai'); return d.status === 'ok' ? d.data : []; };
const CSS = `.gov{display:flex;flex-direction:column;gap:var(--cds-gap-md)}.gov .gc{border:1px solid var(--color-border-line);border-radius:var(--cds-radius);padding:18px 20px;display:flex;flex-direction:column;gap:14px}.gov .gh{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:20px 32px}.gov .half{display:flex;flex-direction:column;gap:6px;min-width:0}.gov .k{font-size:12px;color:var(--color-fg-muted)}.gov .tag{display:inline-block;font-size:12px;line-height:1.4;padding:2px 8px;border:1px solid var(--color-fg-muted);border-radius:99px;color:var(--color-fg);white-space:nowrap}.gov .big{font-size:26px;line-height:1.2;font-variant-numeric:tabular-nums}.gov p{line-height:1.5}.gov .sm{font-size:12px;line-height:1.5;color:var(--color-fg-muted)}.gov a{color:inherit;overflow-wrap:anywhere}.gov .sum{display:inline-flex;gap:6px 10px;flex-wrap:wrap;align-items:center}`;
const style = () => { if (!document.getElementById('gov-css')) document.head.append(h('style', { id: 'gov-css', textContent: CSS })); };
const cell = (tag, r, f, cls) => { const e = L(tag, r[f]); if (cls) e.className = cls; e.dataset.source = 'gov_ai'; e.dataset.field = f; e.dataset.where = 'iso3=' + r.iso3; return e; }; // shows one value of the data, and says which
const link = (t, u) => /^https:\/\//.test(u) ? h('a', { href: u, target: '_blank', rel: 'noopener', textContent: t }) : t;
const src = (r, k) => r[k + '_src'] ? [h('p', { className: 'sm' }, 'Source: ', link(r[k + '_src'], r[k + '_url']), ' (' + r[k + '_read'] + ')')] : [];
const half = (r, k, title, extra) => h('div', { className: 'half' }, h('div', { className: 'sum' }, h('span', { className: 'k', textContent: title }), cell('span', r, k === 'jobs' ? 'dir' : 'train', 'tag')),
  ...(r[k + '_big'] ? [cell('div', r, k + '_big', 'big'), cell('p', r, k + '_label')] : []), cell('p', r, k + '_text', 'note'), ...extra, ...src(r, k));
const card = (r, head) => h('div', { className: 'gc' }, ...(head ? [L('h3', r.name)] : []), h('div', { className: 'gh' },
  half(r, 'jobs', 'Government jobs', [h('p', { className: 'sm' }, 'Counts: ', cell('span', r, 'jobs_counts')), ...(r.jobs_how === 'Does not apply' ? [] : [h('p', { className: 'sm' }, 'How: ', cell('span', r, 'jobs_how'))])]),
  half(r, 'train', 'AI training for staff', [])), h('p', { className: 'sm' }, 'As of ', cell('span', r, 'as_of'), '. To be checked again in ', cell('span', r, 'check_again'), '.'));

dash.calc('gov_sum', {
  title: 'Governments: how many countries in each group',
  description: 'Counts countries by what was found about government jobs and about AI training for government staff. It never adds up staff or posts.',
  inputs: ['gov_ai'],
  fn: (rows) => { const c = (f, ...v) => rows.filter((r) => v.includes(r[f])).length; return [{ n: rows.length, fewer: c('dir', 'Fewer staff', 'Fewer posts'), planned: c('dir', 'Cut planned'), more: c('dir', 'More staff'), none: c('dir', 'No cut found', 'No cut in staff found'), counted: c('train', 'Took part', 'Finished a course'), started: c('train', 'Started'), target: c('train', 'Target'), notrain: c('train', 'None found') }]; }
});

const HOLD = { VNM: 'No card for Viet Nam yet: two figures for 2025 from official sources do not match.', CHN: 'No card for China yet: the only plan found is from 2023, and its result was not found.' };
const show = () => requestAnimationFrame(() => document.getElementById('c-gov')?.scrollIntoView({ block: 'start' }));
dash.draw('gov', (el) => { // only the selected country's card; the others are one click away, by name
  if (!ready(el, ['gov_ai', 'gov_sum'])) return; style(); el.classList.add('gov');
  const rows = all(), me = rows.find((r) => r.iso3 === AJ.state.country), cur = AJ.countryRow(), S = dash.data('gov_sum').data[0], note = (...k) => h('p', { className: 'note' }, ...k);
  const num = (f) => { const b = L('b', S[f]); b.dataset.source = 'gov_sum'; b.dataset.field = f; b.dataset.row = '0'; return b; }, li = (...k) => h('li', {}, ...k), col = (cls, t, items) => h('div', { className: 'col ' + cls }, L('h3', t), h('ul', {}, ...items));
  const go = (r) => { const b = h('button', { type: 'button', className: 'lnk', textContent: r.name }); b.addEventListener('click', () => { AJ.selCountry(r.iso3); show(); }); return b; };
  const names = rows.filter((r) => r !== me).flatMap((r, i) => i ? [', ', go(r)] : [go(r)]);
  el.replaceChildren(L('h2', 'Governments, their own jobs, and AI'),
    ...(me ? [note('What the government of ' + me.place + ' has done with its own jobs, and how it is training its staff in AI. The source does not say that AI caused any change in jobs. "None found" means that the search found nothing, not that there is none.'), card(me, true)]
      : [note(HOLD[AJ.state.country] || 'No card yet for the country chosen above' + (cur ? ' (' + cur.name + ')' : '') + '.')]),
    note(me ? 'Other countries with a card: ' : 'Countries with a card: ', ...names, '.'),
    L('h3', 'Across the ' + rows.length + ' countries'),
    h('div', { className: 'three' },
      col('data', 'What the data shows', [li('Staff or posts fell in ', num('fewer'), ' of the ', num('n'), ' countries, and a cut is planned in ', num('planned'), '.'), li('The number of staff rose in ', num('more'), '. In ', num('none'), ' no cut in staff was found.'), li('People who took part in AI training or finished a course were counted in ', num('counted'), '. ', num('target'), ' have a target, and ', num('started'), ' has started a programme.'), li('In ', num('notrain'), ' no national count of AI training was found.')]),
      col('', 'What it means', [li('A smaller government is not always a layoff. Some posts were empty, some end when people retire, and some people took an offer to leave.'), li('A target is not training done, and a finished course is not a tested skill.'), li('Where a reason for a cut is given, it is mostly cost or the size of government. These sources do not show that AI training replaces jobs.'), li('Each country counts different things, so the figures cannot be used to rank them.')]),
      col('act', 'What to consider', [li('Looking for a government job? Ask whether posts are being refilled, not only how many people work there.'), li('Already in one? Ask which AI course is open to your grade, and when.'), li('Look up your own job in the World tab. Office work is as exposed in government as anywhere else.')])));
});

// ---------- one line under the country takeaways ----------
AJ.govLink = () => {
  const r = all().find((q) => q.iso3 === AJ.state.country); if (!r) return [];
  const b = h('button', { type: 'button', className: 'lnk', textContent: 'what the government of ' + r.place + ' is doing with its own jobs' }); b.addEventListener('click', show);
  return [h('p', { className: 'note' }, 'See also: ', b, '.')];
};

// ---------- data sources ----------
dash.draw('srcgov', (el) => {
  const rows = all(); if (!rows.length) return;
  const d = html('<details><summary>Governments: jobs and AI training of staff (Countries tab)</summary><p class="note">Checked on 31 December 2026. Each figure was typed from the source below; differences and percentages that a source does not print were worked out here. Many of the official figures were read in the press, and the list says which. Government counts differ in what they include, so they are not compared.</p><ul class="note"></ul></details>');
  d.querySelector('ul').append(...rows.map((r) => h('li', {}, h('b', { textContent: r.name + ': ' }), 'jobs: ', link(r.jobs_src, r.jobs_url), ' (' + r.jobs_read + '). ', ...(r.train_src ? ['Training: ', link(r.train_src, r.train_url), ' (' + r.train_read + ').'] : ['Training: none found.']))));
  el.replaceChildren(d);
});
})();
