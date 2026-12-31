// "Governments, their own jobs, and AI" on the Countries tab: a card for the selected country, the others folded below it, and three takeaway cards. Data: scripts/government.py.
// The countries count different things, so nothing here ranks them, adds them up or puts them on one chart.
(function () {
const AJ = window.AJ, L = (t, s) => AJ.line(t, s), { h, html, ready } = AJ.nat, all = () => { const d = dash.data('gov_ai'); return d.status === 'ok' ? d.data : []; };
const CSS = `.gov{display:flex;flex-direction:column;gap:var(--cds-gap-md)}.gov .gc{border:1px solid var(--color-border-line);border-radius:var(--cds-radius);padding:18px 20px;display:flex;flex-direction:column;gap:14px}.gov .gh{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:20px 32px}.gov .half{display:flex;flex-direction:column;gap:6px;min-width:0}.gov .k{font-size:12px;color:var(--color-fg-muted)}.gov .tag{display:inline-block;font-size:12px;line-height:1.4;padding:2px 8px;border:1px solid var(--color-fg-muted);border-radius:99px;color:var(--color-fg);white-space:nowrap}.gov .big{font-size:26px;line-height:1.2;font-variant-numeric:tabular-nums}.gov p{line-height:1.5}.gov .sm{font-size:12px;line-height:1.5;color:var(--color-fg-muted)}.gov a{color:inherit;overflow-wrap:anywhere}.gov details{border:1px solid var(--color-border-line);border-radius:var(--cds-radius)}.gov details>summary{cursor:pointer;padding:12px 16px;min-height:44px;box-sizing:border-box}.gov details .gc{border:0;border-top:1px solid var(--color-border-line);border-radius:0}.gov .sum{display:inline-flex;gap:6px 10px;flex-wrap:wrap;align-items:center;vertical-align:middle;max-width:calc(100% - 1.5rem)}.gov .sum b{font-weight:var(--cds-font-weight-medium);min-width:8.5rem}`;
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

dash.draw('gov', (el) => {
  if (!ready(el, ['gov_ai', 'gov_sum'])) return; style(); el.classList.add('gov');
  const rows = all(), me = rows.find((r) => r.iso3 === AJ.state.country), cur = AJ.countryRow(), S = dash.data('gov_sum').data[0], open = new Set([...el.querySelectorAll('details[open][data-iso]')].map((d) => d.dataset.iso));
  const num = (f) => { const b = L('b', S[f]); b.dataset.source = 'gov_sum'; b.dataset.field = f; b.dataset.row = '0'; return b; }, li = (...k) => h('li', {}, ...k), col = (cls, t, items) => h('div', { className: 'col ' + cls }, L('h3', t), h('ul', {}, ...items));
  const fold = (r) => { const d = h('details', { open: open.has(r.iso3) }, h('summary', {}, h('span', { className: 'sum' }, L('b', r.name), cell('span', r, 'dir', 'tag'), h('span', { className: 'k', textContent: 'AI training:' }), cell('span', r, 'train', 'tag'))), card(r)); d.dataset.iso = r.iso3; return d; };
  el.replaceChildren(L('h2', 'Governments, their own jobs, and AI'),
    L('p', 'What ' + rows.length + ' governments have done with their own jobs, and how they are training their staff in AI.'),
    L('p', 'These sources do not say that AI caused the cuts. Where a reason is given, it is mostly cost or the size of government. The figures count different things, so do not use them to rank countries. "None found" means that the search found nothing, not that there is none.'),
    ...(me ? [card(me, true)] : [L('p', 'No card yet for the country chosen above' + (cur ? ' (' + cur.name + ')' : '') + '.')]), L('h3', me ? 'Other countries' : 'Countries with a card'), ...rows.filter((r) => r !== me).map(fold),
    L('p', 'On hold: Viet Nam, because two figures for 2025 from official sources do not match, and China, because the only plan found is from 2023 and its result was not found.'),
    h('div', { className: 'three' },
      col('data', 'What the data shows', [li('Staff or posts fell in ', num('fewer'), ' of the ', num('n'), ' countries, and a cut is planned in ', num('planned'), '.'), li('The number of staff rose in ', num('more'), '. In ', num('none'), ' no cut in staff was found.'), li('People who took part in AI training or finished a course were counted in ', num('counted'), '. ', num('target'), ' have a target, and ', num('started'), ' has started a programme.'), li('In ', num('notrain'), ' no national count of AI training was found.')]),
      col('', 'What it means', [li('A smaller government is not always a layoff. Some posts were empty, some end when people retire, and some people took an offer to leave.'), li('A target is not training done, and a finished course is not a tested skill.'), li('Cutting jobs and training staff in AI are separate decisions. These sources do not show that one replaces the other.')]),
      col('act', 'What to consider', [li('Looking for a government job? Ask whether posts are being refilled, not only how many people work there.'), li('Already in one? Ask which AI course is open to your grade, and when.'), li('Look up your own job in the World tab. Office work is as exposed in government as anywhere else.')])));
  el.children[1].className = el.children[2].className = 'note'; [...el.children].forEach((e) => { if (e.tagName === 'P') e.classList.add('note'); });
});

// ---------- one line under the country takeaways ----------
AJ.govLink = () => {
  const r = all().find((q) => q.iso3 === AJ.state.country); if (!r) return [];
  const b = h('button', { type: 'button', className: 'lnk', textContent: 'what the government of ' + r.place + ' is doing with its own jobs' }); b.addEventListener('click', () => document.getElementById('c-gov')?.scrollIntoView({ block: 'start' }));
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
