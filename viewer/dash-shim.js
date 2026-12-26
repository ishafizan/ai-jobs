// Minimal stand-in for the hosted dashboard runtime (window.dash), reading the repository's processed data.
(function () {
  const FILES = {
    world_occ: '../data/processed/world_occupations.json', my_dosm: '../data/processed/my_dosm_exposure.json',
    my_ilomodel: '../data/processed/my_ilomodel_exposure.json', tc_sectors: '../data/processed/talentcorp_sectors.csv',
    tc_roles: '../data/processed/talentcorp_roles.json', poster3: '../data/processed/poster3.json',
    poster4_bins: '../data/processed/poster4_bins.json', poster4_summary: '../data/processed/poster4_summary.json',
    study_fields: '../data/processed/study_fields.json', country_exp: '../data/processed/country_exposure.json',
    world_paths: '../data/processed/world_paths.json', isco_shares: '../data/processed/isco_shares.json',
    asean_detailed: '../data/processed/asean_detailed.json', asean_groups: '../data/processed/asean_groups.json', us_pay_ref: '../data/processed/us_pay_ref.json', sg_workers: '../data/processed/sg_workers.json', sg_firms: '../data/processed/sg_firms.json', sg_fin_roles: '../data/processed/sg_fin_roles.json', sg_graduates: '../data/processed/sg_graduates.json',
    ii_ranges: '../data/processed/ii_ranges.json', ii_axes: '../data/processed/ii_axes.json', nearest_jobs: '../data/processed/nearest_jobs.json', subjects: '../data/processed/subjects.json', courses: '../data/processed/courses.json', work_there: '../data/processed/work_there.json', china_sum: '../data/processed/china_sum.json', china_groups: '../data/processed/china_groups.json', china_age: '../data/processed/china_age.json', china_prov: '../data/processed/china_prov.json', china_pay: '../data/processed/china_pay.json', usa_sum: '../data/processed/usa_sum.json', usa_groups: '../data/processed/usa_groups.json', usa_edu: '../data/processed/usa_edu.json', usa_ahead: '../data/processed/usa_ahead.json', usa_states: '../data/processed/usa_states.json', usa_firms: '../data/processed/usa_firms.json', sim_tasks: '../data/simulated/tasks.json', converge_links: '../data/processed/converge_links.json', converge_pairs: '../data/processed/converge_pairs.json', converge_next: '../data/processed/converge_next.json', converge_facts: '../data/processed/converge_facts.json', chances: '../data/processed/chances.json', chance_rates: '../data/processed/chance_rates.json', others: '../data/processed/others.json', others_ideas: '../data/processed/others_ideas.json', others_facts: '../data/processed/others_facts.json', growing: '../data/processed/growing.json', growing_my: '../data/processed/growing_my.json', new_jobs: '../data/processed/new_jobs.json', new_jobs_born: '../data/processed/new_jobs_born.json', new_jobs_facts: '../data/processed/new_jobs_facts.json', outlook: '../data/processed/outlook.json', outlook_checks: '../data/processed/outlook_checks.json'
  };
  const src = {}, calcs = {}, draws = {}, onData = [];
  const run = (n) => document.querySelectorAll('[data-draw="' + n + '"]').forEach((el) => { try { draws[n](el); } catch (e) { console.error('draw', n, e); } });
  window.dash = {
    calc: (id, c) => { calcs[id] = c; },
    draw: (n, fn) => { if (fn) draws[n] = fn; else if (draws[n]) run(n); },
    onData: (fn) => onData.push(fn), setLink: () => {},
    data: (id) => {
      if (src[id]) return { status: 'ok', data: src[id] };
      if (calcs[id]) { const c = calcs[id]; const ins = c.inputs.map((i) => window.dash.data(i)); if (ins.some((d) => d.status !== 'ok')) return { status: 'loading', data: [] }; return { status: 'ok', data: c.fn(...ins.map((d) => d.data)) }; }
      return { status: 'loading', data: [] };
    }
  };
  window.dashBoot = async function () {
    const load = () => Promise.all(Object.entries(FILES).map(async ([id, f]) => {
      try { src[id] = f.endsWith('.csv') ? await d3.csv(f) : (await (await fetch(f)).json()).rows; } catch (e) { console.warn('missing', f); src[id] = []; }
    }));
    const html = await (await fetch('../dashboard/index.html')).text();
    const root = document.getElementById('dash-root');
    root.innerHTML = html.replace(/<script[^>]*><\/script>/g, '');
    for (const f of ['core.js', 'charts.js', 'posters.js', 'edu.js', 'courses.js', 'countries.js', 'singapore.js', 'asean.js', 'readiness.js', 'outlook.js', 'taskform.js', 'china.js', 'usa.js', 'newjobs.js', 'converge.js', 'chances.js', 'others.js', 'sources.js']) {
      const code = await (await fetch('../dashboard/' + f)).text();
      try { new Function(code)(); } catch (e) { console.error('load', f, e); }
    }
    Object.keys(draws).forEach(run); // first with no data yet, as on the hosted page
    await load();
    onData.forEach((fn) => fn());
    Object.keys(draws).forEach(run);
  };
})();
