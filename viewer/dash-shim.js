// Runs the dashboard outside the hosted runtime (window.dash), reading the repository's processed data. Used by the public page and on your own computer.
(function () {
  const V = new URL(document.currentScript.src).search; // ?v=code, set by scripts/stamp_site.py: a new code after every change stops browsers from mixing old and new files
  const FILES = {
    world_occ: '../data/processed/world_occupations.json', my_dosm: '../data/processed/my_dosm_exposure.json',
    my_ilomodel: '../data/processed/my_ilomodel_exposure.json', tc_sectors: '../data/processed/talentcorp_sectors.csv',
    tc_roles: '../data/processed/talentcorp_roles.json', poster3: '../data/processed/poster3.json',
    poster4_bins: '../data/processed/poster4_bins.json', poster4_summary: '../data/processed/poster4_summary.json',
    study_fields: '../data/processed/study_fields.json', country_exp: '../data/processed/country_exposure.json',
    world_paths: '../data/processed/world_paths.json', isco_shares: '../data/processed/isco_shares.json',
    asean_detailed: '../data/processed/asean_detailed.json', asean_groups: '../data/processed/asean_groups.json', us_pay_ref: '../data/processed/us_pay_ref.json', sg_workers: '../data/processed/sg_workers.json', sg_firms: '../data/processed/sg_firms.json', sg_fin_roles: '../data/processed/sg_fin_roles.json', sg_graduates: '../data/processed/sg_graduates.json',
    ii_ranges: '../data/processed/ii_ranges.json', ii_axes: '../data/processed/ii_axes.json', nearest_jobs: '../data/processed/nearest_jobs.json', subjects: '../data/processed/subjects.json', courses: '../data/processed/courses.json', work_there: '../data/processed/work_there.json', china_sum: '../data/processed/china_sum.json', china_groups: '../data/processed/china_groups.json', china_age: '../data/processed/china_age.json', china_prov: '../data/processed/china_prov.json', china_pay: '../data/processed/china_pay.json', usa_sum: '../data/processed/usa_sum.json', usa_groups: '../data/processed/usa_groups.json', usa_edu: '../data/processed/usa_edu.json', usa_ahead: '../data/processed/usa_ahead.json', usa_states: '../data/processed/usa_states.json', usa_firms: '../data/processed/usa_firms.json', pak_cuts: '../data/processed/pak_cuts.json', pak_groups: '../data/processed/pak_groups.json', pak_jobs: '../data/processed/pak_jobs.json', pak_pay: '../data/processed/pak_pay.json', pak_sum: '../data/processed/pak_sum.json', pak_test: '../data/processed/pak_test.json', gov_ai: '../data/processed/government_ai.json', sim_tasks: '../data/simulated/tasks.json', converge_links: '../data/processed/converge_links.json', converge_pairs: '../data/processed/converge_pairs.json', converge_next: '../data/processed/converge_next.json', converge_facts: '../data/processed/converge_facts.json', chances: '../data/processed/chances.json', chance_rates: '../data/processed/chance_rates.json', demand_us: '../data/processed/demand_us.json', demand_my: '../data/processed/demand_my.json', demand_ii: '../data/processed/demand_ii.json', demand_facts: '../data/processed/demand_facts.json', demand_fields: '../data/processed/demand_fields.json', demand_cn: '../data/processed/demand_cn.json', demand_hot: '../data/processed/demand_hot.json', others: '../data/processed/others.json', others_ideas: '../data/processed/others_ideas.json', others_facts: '../data/processed/others_facts.json', growing: '../data/processed/growing.json', growing_my: '../data/processed/growing_my.json', new_jobs: '../data/processed/new_jobs.json', new_jobs_born: '../data/processed/new_jobs_born.json', new_jobs_facts: '../data/processed/new_jobs_facts.json', outlook: '../data/processed/outlook.json', outlook_extra: '../data/processed/outlook_extra.json', outlook_checks: '../data/processed/outlook_checks.json'
  };
  const wait = {}, src = {}, calcs = {}, draws = {}, onData = [];
  const run = (n) => document.querySelectorAll('[data-draw="' + n + '"]').forEach((el) => { try { draws[n](el); } catch (e) { console.error('draw', n, e); } });
  window.dash = {
    calc: (id, c) => { calcs[id] = c; },
    draw: (n, fn) => { if (fn) draws[n] = fn; else if (draws[n]) run(n); },
    onData: (fn) => onData.push(fn), setLink: (id) => { history.replaceState(null, '', location.pathname + location.search + '#' + id); window.dispatchEvent(new CustomEvent('tabopen', { detail: id })); }, // the address follows the open tab, so a link to it can be shared
    data: (id) => {
      if (src[id]) return { status: 'ok', data: src[id] };
      if (calcs[id]) { const c = calcs[id]; const ins = c.inputs.map((i) => window.dash.data(i)); if (ins.some((d) => d.status !== 'ok')) return { status: 'loading', data: [] }; return { status: 'ok', data: c.fn(...ins.map((d) => d.data)) }; }
      return { status: 'loading', data: [] };
    }
  };
  // Pictures. The hosted page keeps them in its own store; here the QR codes come from support/, and the posters, which belong to other people, are described instead.
  const QR = { '/_blob/bc0b77524598877576c1839b4782e1cd': '../support/duitnow-qr.png', '/_blob/34a840832d98011591765ccf9f95e0c5': '../support/paypal-qr.png', '/_blob/e3a9e69e9217d5e4717dc06ca3272299': '../support/bitcoin-qr.png' };
  const pictures = (html) => html.replace(/\/_blob\/[0-9a-f]+/g, (u) => QR[u] || u)
    .replace(/<img src="\/_blob\/[^"]*" alt="([^"]*)">/g, '<p class="note">The poster is not shown here, because it belongs to someone else. $1.</p>')
    .replace(/<button class="enlarge"[^>]*>[^<]*<\/button>/g, '');
  window.dashBoot = async function () {
    const get = async (f) => { const r = await fetch(f + V); if (!r.ok) throw new Error(f + ' ' + r.status); return r; };
    const load = Promise.all(Object.entries(FILES).map(async ([id, f]) => {
      try { src[id] = f.endsWith('.csv') ? d3.csvParse(await (await get(f)).text()) : (await (await get(f)).json()).rows; } catch (e) { console.warn('missing', f); wait[id] = []; }
    }));
    const root = document.getElementById('dash-root'); let html, code;
    const names = ['core.js', 'charts.js', 'posters.js', 'edu.js', 'courses.js', 'countries.js', 'singapore.js', 'asean.js', 'readiness.js', 'outlook.js', 'taskform.js', 'china.js', 'usa.js', 'pakistan.js', 'government.js', 'newjobs.js', 'converge.js', 'chances.js', 'demand.js', 'others.js', 'sources.js'];
    try { [html, ...code] = await Promise.all(['index.html', ...names].map(async (f) => (await get('../dashboard/' + f)).text())); } catch (e) { root.innerHTML = '<p>The page could not load. Please check your connection and reload.</p>'; console.error(e); return; }
    root.innerHTML = pictures(html.replace(/<script[^>]*><\/script>/g, ''));
    names.forEach((f, i) => { try { new Function(code[i])(); } catch (e) { console.error('load', f, e); } });
    Object.keys(draws).forEach(run); // first with no data yet, as on the hosted page
    await load; Object.assign(src, wait);
    onData.forEach((fn) => fn());
    Object.keys(draws).forEach(run);
    window.addEventListener('hashchange', () => { const t = document.querySelector('.aj .tab[data-tab="' + CSS.escape(location.hash.slice(1)) + '"]'); if (t) t.click(); });
  };
})();
