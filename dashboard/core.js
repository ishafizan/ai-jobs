// core: shared state, helpers, calcs, tabs and controls
window.AJ = window.AJ || {};
const AJ = window.AJ;
AJ.state = AJ.state || { view: 'sankey', group: '', base: 'dosm', wsel: null, msel: null, track: 'build', iiview: 'scatter', isel: null, iall: false, mright: 'band' };
AJ.bands = ['High', 'Moderate', 'Minimal', 'Not exposed'];
AJ.bandColor = (b) => ({
  'High': 'var(--cds-chart-status-critical)',
  'Moderate': 'color-mix(in oklab, var(--cds-chart-status-critical) 58%, var(--color-bg))',
  'Minimal': 'color-mix(in oklab, var(--cds-chart-status-critical) 28%, var(--color-bg))',
  'Not exposed': 'var(--cds-chart-muted)'
})[b] || 'var(--cds-chart-muted)';
AJ.wefColor = (w) => w === 'declining' ? 'var(--color-bad)' : w === 'growing' ? 'var(--color-ok)' : 'var(--cds-chart-muted)';
AJ.FAMILIES = ['Finance document processing', 'Data entry & records', 'Customer contact', 'Content & language', 'Analytics & research',
  'IT support & operations', 'Software development', 'Planning, purchasing & logistics', 'Warehouse & production floor', 'Lab, quality & safety',
  'HR & people admin', 'Sales, marketing & advisory', 'Legal', 'Engineering & licensed professions', 'Hands-on trades & services'];

// II: Ishafizan's Index of AI readiness, version 2 (skills only). Weights and ranges come from scripts/ii_model.py.
AJ.II = {
  build: { key: 'ii_build', name: 'II-Build', long: 'AI engineering', crit: [['ii_b1', 'Programming and systems', 25], ['ii_b2', 'Quantitative foundation', 22],
    ['ii_b3', 'Computing knowledge', 31], ['ii_b4', 'Data work', 22]] },
  assure: { key: 'ii_assure', name: 'II-Assure', long: 'compliance and regulatory work', crit: [['ii_a1', 'Rules and regulation', 43], ['ii_a2', 'Compliance checking', 28],
    ['ii_a3', 'Judgement', 10], ['ii_a4', 'Documentation', 19]] }
};
// a note for scores whose range crosses 50
AJ.close = (job, track) => { const d = dash.data('ii_ranges'), r = d.status === 'ok' && d.data.find((q) => q.occupation === job); return r && r[track + '_side'] === 'too close' ? ' (too close to call)' : ''; };
AJ.QUADS = ['Halfway or more on both', 'Closer to building', 'Closer to compliance', 'Under halfway on both', 'No II data'];
AJ.quadColor = (q) => ({ 'Halfway or more on both': 'var(--color-ok)', 'Closer to building': 'color-mix(in oklab, var(--color-ok) 55%, var(--color-fg))',
  'Closer to compliance': 'color-mix(in oklab, var(--color-ok) 45%, var(--color-bg))', 'Under halfway on both': 'var(--cds-chart-muted)' })[q] || 'var(--color-border-line)';
AJ.has = (v) => v !== null && v !== undefined && v !== '';
AJ.iiTop = (rows, key, k) => new Set(rows.filter((r) => AJ.has(r[key])).sort((a, b) => (+b[key]) - (+a[key])).slice(0, k || 10).map((r) => r.occupation));
AJ.quad = (r) => !AJ.has(r.ii_build) ? null : (+r.ii_build >= 50 ? (+r.ii_assure >= 50 ? 'Halfway or more on both' : 'Closer to building') : (+r.ii_assure >= 50 ? 'Closer to compliance' : 'Under halfway on both'));
AJ.iiText = (r) => AJ.has(r.ii_build) ? 'II-Build ' + d3.format('.0f')(r.ii_build) + AJ.close(r.occupation, 'build') + ', II-Assure ' + d3.format('.0f')(r.ii_assure) + AJ.close(r.occupation, 'assure') + ', of 100' : 'II: no O*NET skill ratings for this job';
AJ.line = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
AJ.tip = (el) => { const t = document.createElement('div'); t.className = 'tip'; t.hidden = true; el.appendChild(t); return t; };
AJ.tipShow = (box, tip, ev, nodes) => {
  tip.replaceChildren(...nodes); tip.hidden = false;
  const b = box.getBoundingClientRect();
  let x = ev.clientX - b.left + 12, y = ev.clientY - b.top + 12;
  if (x + tip.offsetWidth > b.width) x = Math.max(0, ev.clientX - b.left - tip.offsetWidth - 12);
  if (y + tip.offsetHeight > b.height) y = Math.max(0, ev.clientY - b.top - tip.offsetHeight - 12);
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
};
AJ.fail = (el, d, what) => {
  el.replaceChildren();
  const p = document.createElement('p'); p.className = 'note';
  p.textContent = d.status === 'error' ? ('Could not load ' + what + '.') : '—';
  el.appendChild(p);
};
AJ.fit = function (sel, maxW) { // shorten svg text to a width
  sel.each(function () { let t = this.textContent; while (this.getComputedTextLength() > maxW && t.length > 4) { t = t.slice(0, -2); this.textContent = t + '…'; } });
};
AJ.measure = (svg, texts, cls) => {
  const g = svg.append('g'); let w = 0;
  texts.forEach((t) => { const n = g.append('text').attr('class', cls || null).text(t).node(); w = Math.max(w, n.getComputedTextLength()); });
  g.remove(); return w;
};
AJ.rank = (a) => { const idx = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]); const r = new Array(a.length); let i = 0;
  while (i < idx.length) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; };
AJ.corr = (x, y) => { const mx = d3.mean(x), my = d3.mean(y); const c = d3.sum(x.map((v, i) => (v - mx) * (y[i] - my)));
  return c / Math.sqrt(d3.sum(x.map((v) => (v - mx) ** 2)) * d3.sum(y.map((v) => (v - my) ** 2))); };

// ---------- selections (world table, Malaysia roles table) ----------
AJ.selWorld = (sel) => {
  AJ.state.wsel = sel;
  document.querySelectorAll('[data-clear="world"]').forEach((b) => { b.disabled = !sel; });
  if (sel) document.querySelectorAll('#world-table-wrap').forEach((d) => { d.open = true; });
  ['wsel', 'wtable', 'worldviz'].forEach((n) => dash.draw(n));
};
AJ.selMy = (sel) => {
  AJ.state.msel = sel;
  document.querySelectorAll('[data-clear="my"]').forEach((b) => { b.disabled = !sel; });
  ['msel', 'tcroles', 'tcflow', 'tcsec'].forEach((n) => dash.draw(n));
};
AJ.selIi = (sel) => {
  AJ.state.isel = sel;
  document.querySelectorAll('[data-clear="ii"]').forEach((b) => { b.disabled = !sel; });
  ['iisel', 'iiquad', 'iiheat', 'nearpick', 'neartab', 'landpick'].forEach((n) => dash.draw(n));
};
AJ.match = (row, sel) => !sel || Object.keys(sel).every((k) => row[k] === sel[k]);
AJ.selText = (sel) => !sel ? '' : Object.values(sel).join(', ');

// ---------- calcs ----------
dash.calc('world_sum', {
  title: 'World ranking summary',
  description: 'How many listed occupations sit in the ILO\'s top two exposure levels, and how many of those WEF lists as declining or growing.',
  inputs: ['world_occ'],
  fn: (occ) => {
    const top = occ.filter((r) => r.ilo_level === 'Highest' || r.ilo_level === 'Significant');
    return [{ n: occ.length, top2: top.length, top2_declining: top.filter((r) => r.wef === 'declining').length, top2_growing: top.filter((r) => r.wef === 'growing').length }];
  }
});
dash.calc('my_sum', {
  title: 'Malaysia exposure totals',
  description: 'Workers in High (G3–G4) and in any-exposure (G1–G4) occupations, on each workforce base.',
  inputs: ['my_dosm', 'my_ilomodel'],
  fn: (dosm, model) => {
    const s = (rows, f) => rows.reduce((a, r) => a + (+r[f] || 0), 0);
    const dT = s(dosm, 'dosm_k'), dH = s(dosm, 'dosm_High'), dM = s(dosm, 'dosm_Moderate');
    const mT = s(model, 'emp_k'), mH = s(model, 'emp_High'), mM = s(model, 'emp_Moderate');
    return [{ dosm_high_m: Math.round(dH / 10) / 100, dosm_high_pct: Math.round(dH / dT * 1000) / 10, dosm_exposed_pct: Math.round((dH + dM) / dT * 1000) / 10,
      model_high_m: Math.round(mH / 10) / 100, model_high_pct: Math.round(mH / mT * 1000) / 10, model_exposed_pct: Math.round((mH + mM) / mT * 1000) / 10 }];
  }
});
dash.calc('tc_sum', {
  title: 'TalentCorp totals',
  description: 'Highly impacted employees and roles summed across the 10 Phase 1 sectors.',
  inputs: ['tc_sectors'],
  fn: (sectors) => {
    const s = (f) => sectors.reduce((a, r) => a + (+r[f] || 0), 0);
    const high = s('high_employees'), all = s('high_employees') + s('medium_employees') + s('low_employees');
    return [{ high_k: Math.round(high / 1000), high_pct: Math.round(high / all * 100), roles: s('high_roles') }];
  }
});
dash.calc('poster_check', {
  title: 'Posters 1 and 2 against the data',
  description: 'Correlation of Poster 1\'s risk scores with ILO scores; how many of Poster 2\'s scores are within 0.01 of Microsoft\'s data.',
  inputs: ['world_occ'],
  fn: (occ) => {
    const p = occ.filter((r) => r.poster1 !== null && r.poster1 !== undefined);
    const r = AJ.corr(p.map((d) => +d.ilo_score), p.map((d) => +d.poster1));
    const q = occ.filter((d) => d.poster2 !== null && d.poster2 !== undefined);
    return [{ n: p.length, r: Math.round(r * 100) / 100,
      below_moderate: p.filter((d) => ['Low', 'Minimal', 'Not exposed'].includes(d.ilo_level)).length,
      p2_n: q.length, p2_match: q.filter((d) => Math.abs(+d.ms_score - +d.poster2) < 0.0101).length }];
  }
});
dash.calc('poster3_check', {
  title: 'Poster 3 against the data',
  description: 'Rank correlation of Poster 3\'s averages with ILO scores, averages that match the seven guesses, and each model\'s mean guess.',
  inputs: ['poster3'],
  fn: (rows) => {
    const rho = AJ.corr(AJ.rank(rows.map((d) => +d.poster_avg)), AJ.rank(rows.map((d) => +d.ilo_score)));
    const acc = rows.find((d) => d.occupation === 'Accountant');
    const m = (k) => Math.round(d3.mean(rows, (d) => +d[k]));
    return [{ rho: Math.round(rho * 100) / 100, avg_ok: rows.filter((d) => Math.abs(+d.calc_avg - +d.poster_avg) <= 0.5).length,
      acc_avg: acc ? +acc.calc_avg : null, gemini: m('Gemini'), perplexity: m('Perplexity') }];
  }
});
dash.calc('tk', {
  title: 'Key takeaways figures',
  description: 'Counts behind the key takeaways: High-level jobs by group, hands-on jobs, clerical share of Malaysia\'s high-exposure workers, and TalentCorp roles that are also High on the ILO scale.',
  inputs: ['world_occ', 'my_dosm', 'tc_sectors', 'tc_roles'],
  fn: (occ, dosm, sectors, roles) => {
    const g = (name) => occ.filter((r) => r.group === name);
    const hi = (rows) => rows.filter((r) => r.band === 'High').length;
    const hands = occ.filter((r) => ['Trades & manual', 'Food & personal service', 'Education & health'].includes(r.group));
    const sumHigh = dosm.reduce((a, r) => a + (+r.dosm_High || 0), 0);
    const cl = dosm.filter((r) => String(r.group) === '4').reduce((a, r) => a + (+r.dosm_High || 0), 0);
    const gbs = sectors.find((r) => r.sector === 'Global Business Services');
    const tcHigh = roles.filter((r) => r.band === 'High');
    return [{ fin_high: hi(g('Finance')), fin_n: g('Finance').length, cler_high: hi(g('Clerical')), cler_n: g('Clerical').length,
      tech_high: hi(g('Tech')), tech_n: g('Tech').length, hands_n: hands.length, hands_high: hi(hands),
      cler_share_pct: sumHigh ? Math.round(cl / sumHigh * 100) : null, gbs_pct: gbs ? +gbs.high_pct : null,
      tc_high: tcHigh.length, tc_fin_high: tcHigh.filter((r) => r.family === 'Finance document processing').length }];
  }
});

dash.calc('ii_sum', {
  title: 'AI readiness (II) summary',
  description: 'How many highly exposed jobs score 50 or more on II-Build and II-Assure, and the clerical group\'s average II scores.',
  inputs: ['world_occ'],
  fn: (occ) => {
    const s = occ.filter((r) => AJ.has(r.ii_build));
    const hi = s.filter((r) => r.band === 'High');
    const cl = s.filter((r) => r.group === 'Clerical');
    return [{ n: s.length, high_n: hi.length, high_b50: hi.filter((r) => +r.ii_build >= 50).length, high_a50: hi.filter((r) => +r.ii_assure >= 50).length,
      either50: s.filter((r) => +r.ii_build >= 50 || +r.ii_assure >= 50).length,
      cler_b: Math.round(d3.mean(cl, (r) => +r.ii_build)), cler_a: Math.round(d3.mean(cl, (r) => +r.ii_assure)) }];
  }
});
dash.calc('world_tk', {
  title: 'World tab: key takeaways for each chart',
  description: 'Counts, ranks and extremes behind the takeaways: job groups by exposure level, the 10 most exposed jobs, exposure against chatbot use, and the split across levels.',
  inputs: ['world_occ'],
  fn: (occ) => {
    const num = (a, f) => a.filter(f).length, hi = (r) => r.band === 'High';
    const trio = occ.filter((r) => ['Finance', 'Clerical', 'Tech'].includes(r.group)), cs = occ.filter((r) => r.group === 'Customer service & sales');
    const tb = AJ.iiTop(occ, 'ii_build'), ta = AJ.iiTop(occ, 'ii_assure');
    const ten = occ.slice().sort((a, b) => (+b.ilo_score) - (+a.ilo_score)).slice(0, 10);
    const max = d3.greatest(occ, (r) => +r.ilo_score), min = d3.least(occ, (r) => +r.ilo_score), use = d3.greatest(occ, (r) => +r.ms_score);
    const med = d3.median(occ, (r) => +r.ms_score);
    const place = (name) => { const j = occ.find((r) => r.occupation === name); return j ? 1 + num(occ, (r) => +r.ms_score > +j.ms_score) : null; };
    return [{ n: occ.length, high: num(occ, hi), mod: num(occ, (r) => r.band === 'Moderate'), mini: num(occ, (r) => r.band === 'Minimal'), none: num(occ, (r) => r.band === 'Not exposed'),
      high_pct: Math.round(num(occ, hi) / occ.length * 100), none_pct: Math.round(num(occ, (r) => r.band === 'Not exposed') / occ.length * 100),
      trio_n: trio.length, trio_high: num(trio, hi), cs_high: num(cs, hi), cs_mod: num(cs, (r) => r.band === 'Moderate'), cs_min: num(cs, (r) => r.band === 'Minimal'),
      build_high: num(occ, (r) => tb.has(r.occupation) && hi(r)), assure_high: num(occ, (r) => ta.has(r.occupation) && hi(r)),
      max: +max.ilo_score, max_job: max.occupation, min: +min.ilo_score, min_job: min.occupation,
      ten_paper: num(ten, (r) => r.group === 'Clerical' || r.group === 'Finance'), ten_dec: num(ten, (r) => r.wef === 'declining'),
      dec: num(occ, (r) => hi(r) && r.wef === 'declining'), gro: num(occ, (r) => hi(r) && r.wef === 'growing'), none_dec: num(occ, (r) => r.band === 'Not exposed' && r.wef === 'declining'),
      rho: Math.round(AJ.corr(AJ.rank(occ.map((r) => +r.ilo_score)), AJ.rank(occ.map((r) => +r.ms_score))) * 100) / 100,
      low_use: num(occ, (r) => hi(r) && +r.ms_score < med), use_job: use.occupation, use_max: +use.ms_score,
      trans_use: place('Transcriptionists'), entry_use: place('Data entry clerks') }];
  }
});
dash.calc('ii_tk', {
  title: 'AI readiness: key takeaways for each chart and track',
  description: 'Jobs at 50 or more on II-Build and on II-Assure, how many of them are highly exposed or on employers\' lists, the leaders, their lowest US median salary, and the clerical average.',
  inputs: ['world_occ'],
  fn: (occ) => {
    const s = occ.filter((r) => AJ.has(r.ii_build)), num = (a, f) => a.filter(f).length;
    const B = s.filter((r) => +r.ii_build >= 50), A = s.filter((r) => +r.ii_assure >= 50), hi = (r) => r.band === 'High';
    const tb = d3.greatest(s, (r) => +r.ii_build), ta = d3.greatest(s, (r) => +r.ii_assure), lp = d3.least(B, (r) => +r.us_median_pay), cl = s.filter((r) => r.group === 'Clerical');
    const j = (n, f) => { const r = s.find((x) => x.occupation === n); return r ? Math.round(+r[f]) : null; };
    const under = (r) => +r.ii_build < 50 && +r.ii_assure < 50, H = s.filter(hi), D = s.filter((r) => r.wef === 'declining'), of = (n) => s.filter((r) => r.group === n);
    return [{ h_n: H.length, h_under: num(H, under), h_near: num(H, (r) => !under(r)), h_b: num(H, (r) => AJ.quad(r) === 'Closer to building'), h_a: num(H, (r) => AJ.quad(r) === 'Closer to compliance'), h_both: num(H, (r) => AJ.quad(r) === 'Halfway or more on both'),
      d_n: D.length, d_under: num(D, under), te_n: of('Tech').length, te_near: num(of('Tech'), (r) => !under(r)), la_n: of('Language & media').length, fi_n: of('Finance').length, fi_a: num(of('Finance'), (r) => +r.ii_assure >= 50),
      under: num(s, under), n: s.length, b_n: B.length, a_n: A.length, both: num(B, (r) => +r.ii_assure >= 50), b_high: num(B, hi), a_high: num(A, hi),
      b_gro: num(B, (r) => r.wef === 'growing'), a_dec: num(A, (r) => r.wef === 'declining'), b_top: tb.occupation, b_max: Math.round(+tb.ii_build), a_top: ta.occupation, a_max: Math.round(+ta.ii_assure),
      pay_job: lp.occupation, pay: +lp.us_median_pay, cl_b: Math.round(d3.mean(cl, (r) => +r.ii_build)), cl_a: Math.round(d3.mean(cl, (r) => +r.ii_assure)),
      civil: j('Civil engineers', 'ii_build'), arch: j('Architects', 'ii_build'), entry: j('Data entry clerks', 'ii_assure'), acct: j('Accountants & auditors', 'ii_assure') }];
  }
});
dash.calc('tk_my', {
  title: 'Malaysia takeaways: concentration and low-exposure roles',
  description: 'Retail and food\'s share of TalentCorp\'s highly impacted employees, flagged roles that are Minimal or Not exposed on the ILO scale, and the shares in Energy and Aerospace.',
  inputs: ['tc_sectors', 'tc_roles'],
  fn: (sectors, roles) => {
    const total = sectors.reduce((a, r) => a + (+r.high_employees || 0), 0);
    const f = (name) => sectors.find((r) => r.sector === name) || {};
    const rf = (+f('Wholesale and Retail Trade').high_employees || 0) + (+f('Food Manufacturing and Services').high_employees || 0);
    const low = roles.filter((r) => r.band === 'Minimal' || r.band === 'Not exposed').length;
    return [{ rf_pct: total ? Math.round(rf / total * 100) : null, roles_low: low, roles_n: roles.length, roles_low_pct: roles.length ? Math.round(low / roles.length * 100) : null,
      energy_pct: AJ.has(f('Energy and Power').high_pct) ? +f('Energy and Power').high_pct : null, aero_pct: AJ.has(f('Aerospace').high_pct) ? +f('Aerospace').high_pct : null }];
  }
});

// ---------- single values ----------
AJ.val = (name, src, field, fmt) => dash.draw(name, (el) => {
  const d = dash.data(src);
  el.classList.remove('dash-skeleton');
  if (d.status !== 'ok' || !d.data || !d.data[0] || d.data[0][field] === null || d.data[0][field] === undefined) { el.textContent = '—'; return; }
  const v = d.data[0][field]; el.textContent = fmt ? fmt(v) : String(v);
});
dash.draw('wsel', (el) => {
  const d = dash.data('world_occ');
  const n = d.status === 'ok' ? d.data.filter((r) => (!AJ.state.group || r.group === AJ.state.group) && AJ.match(r, AJ.state.wsel)).length : null;
  el.textContent = n === null ? '—' : (AJ.state.wsel ? AJ.selText(AJ.state.wsel) + ' (' + n + (n === 1 ? ' job)' : ' jobs)') : 'all ' + n + ' jobs' + (AJ.state.group ? ' in ' + AJ.state.group : ''));
});
dash.draw('msel', (el) => {
  const d = dash.data('tc_roles');
  const n = d.status === 'ok' ? d.data.filter((r) => AJ.match(r, AJ.state.msel)).length : null;
  el.textContent = n === null ? '—' : (AJ.state.msel ? AJ.selText(AJ.state.msel) + ' (' + n + (n === 1 ? ' role)' : ' roles)') : 'all ' + n + ' roles');
});
AJ.val('w-grow', 'world_sum', 'top2_growing');
AJ.val('w-top', 'world_sum', 'top2');
AJ.val('m-dosm', 'my_sum', 'dosm_high_pct');
AJ.val('m-tc', 'tc_sum', 'high_k');
AJ.val('m-model', 'my_sum', 'model_high_pct');
AJ.val('m-exp', 'my_sum', 'model_exposed_pct');
AJ.val('p1-r', 'poster_check', 'r', (v) => d3.format('.2f')(v));
AJ.val('p1-low', 'poster_check', 'below_moderate');
AJ.val('p1-n', 'poster_check', 'n');
AJ.val('p2-match', 'poster_check', 'p2_match');
AJ.val('p2-n', 'poster_check', 'p2_n');
AJ.val('p3-rho', 'poster3_check', 'rho', (v) => d3.format('.2f')(v));
AJ.val('p3-ok', 'poster3_check', 'avg_ok');
AJ.val('p3-acc', 'poster3_check', 'acc_avg', (v) => d3.format('.1f')(v));
AJ.val('p3-gem', 'poster3_check', 'gemini');
AJ.val('p3-ppx', 'poster3_check', 'perplexity');
[['t-fin', 'fin_high'], ['t-finn', 'fin_n'], ['t-cl', 'cler_high'], ['t-cln', 'cler_n'], ['t-te', 'tech_high'], ['t-ten', 'tech_n'], ['t-hand', 'hands_n'],
 ['t-mycl', 'cler_share_pct'], ['t-gbs', 'gbs_pct'], ['t-tcfin', 'tc_fin_high'], ['t-tch', 'tc_high']].forEach(([n, f]) => AJ.val(n, 'tk', f));
AJ.val('t-myh', 'my_sum', 'dosm_high_m', (v) => d3.format('.2f')(v));
AJ.val('t-myexp', 'my_sum', 'model_exposed_pct');
AJ.val('t-myhi', 'my_sum', 'model_high_pct');
[['i-hb', 'high_b50'], ['i-hn', 'high_n'], ['i-hb2', 'high_b50'], ['i-hn2', 'high_n'], ['i-clb', 'cler_b'], ['i-cla', 'cler_a'], ['i-n', 'n']].forEach(([n, f]) => AJ.val(n, 'ii_sum', f));
[['t-rf', 'rf_pct'], ['t-low', 'roles_low'], ['t-lown', 'roles_n'], ['t-lowp', 'roles_low_pct'], ['t-en', 'energy_pct'], ['t-ae', 'aero_pct']].forEach(([n, f]) => AJ.val(n, 'tk_my', f));
// World tab: key takeaways for each chart
[['ks-fin_high', 'tk', 'fin_high'], ['ks-fin_n', 'tk', 'fin_n'], ['ks-cler_high', 'tk', 'cler_high'], ['ks-cler_n', 'tk', 'cler_n'],
 ['ks-tech_high', 'tk', 'tech_high'], ['ks-tech_n', 'tk', 'tech_n'], ['ks-trio_high', 'world_tk', 'trio_high'], ['ks-high', 'world_tk', 'high'],
 ['ks-hands_n', 'tk', 'hands_n'], ['ks-cs_high', 'world_tk', 'cs_high'], ['ks-cs_mod', 'world_tk', 'cs_mod'], ['ks-cs_min', 'world_tk', 'cs_min'],
 ['ks-build_high', 'world_tk', 'build_high'], ['ks-assure_high', 'world_tk', 'assure_high'], ['kb-max', 'world_tk', 'max', d3.format('.2f')], ['kb-max_job', 'world_tk', 'max_job', (v) => v.toLowerCase()],
 ['kb-min', 'world_tk', 'min', d3.format('.2f')], ['kb-min_job', 'world_tk', 'min_job', (v) => v.toLowerCase()], ['kb-ten_paper', 'world_tk', 'ten_paper'], ['kb-ten_dec', 'world_tk', 'ten_dec'],
 ['kb-high', 'world_tk', 'high'], ['kb-dec', 'world_tk', 'dec'], ['kb-gro', 'world_tk', 'gro'], ['kb-none_dec', 'world_tk', 'none_dec'],
 ['kc-rho', 'world_tk', 'rho'], ['kc-low_use', 'world_tk', 'low_use'], ['kc-high', 'world_tk', 'high'], ['kc-trans_use', 'world_tk', 'trans_use'],
 ['kc-n', 'world_tk', 'n'], ['kc-use_job', 'world_tk', 'use_job'], ['kc-use_max', 'world_tk', 'use_max', d3.format('.2f')], ['kc-entry_use', 'world_tk', 'entry_use'],
 ['kp-high', 'world_tk', 'high'], ['kp-n', 'world_tk', 'n'], ['kp-high_pct', 'world_tk', 'high_pct'], ['kp-mod', 'world_tk', 'mod'],
 ['kp-mini', 'world_tk', 'mini'], ['kp-none', 'world_tk', 'none'], ['kp-none_pct', 'world_tk', 'none_pct'], ['kp-w_high', 'world_cmp', 'w_high'],
 ['kp-trio_n', 'world_tk', 'trio_n'], ['kp-n2', 'world_tk', 'n']].forEach(([n, s, f, m]) => AJ.val(n, s, f, m));
// AI readiness tab: key takeaways for the scatterplot, by track
[['qb-b_n', 'b_n'], ['qb-n', 'n'], ['qb-b_top', 'b_top'], ['qb-b_max', 'b_max'], ['qb-b_high', 'b_high'], ['qb-b_n2', 'b_n'],
 ['qb-b_gro', 'b_gro'], ['qb-pay_job', 'pay_job', (v) => v.toLowerCase()], ['qb-pay', 'pay', (v) => '$' + d3.format(',')(v)], ['qb-cl_b', 'cl_b'], ['qb-civil', 'civil'], ['qb-arch', 'arch'],
 ['qa-a_n', 'a_n'], ['qa-n', 'n'], ['qa-b_n', 'b_n'], ['qa-a_top', 'a_top'], ['qa-a_max', 'a_max'], ['qa-both', 'both'],
 ['qa-a_high', 'a_high'], ['qa-a_n2', 'a_n'], ['qa-a_dec', 'a_dec'], ['qa-entry', 'entry'], ['qa-acct', 'acct']].forEach(([n, f, m]) => AJ.val(n, 'ii_tk', f, m));
// key takeaways cards
[['k-fin', 'fin_high'], ['k-finn', 'fin_n'], ['k-cl', 'cler_high'], ['k-cln', 'cler_n'], ['k-te', 'tech_high'], ['k-ten', 'tech_n'], ['k-hand', 'hands_n'], ['k-mycl', 'cler_share_pct'],
 ['s-te', 'tech_high'], ['s-ten', 'tech_n'], ['s-hand', 'hands_n']].forEach(([n, f]) => AJ.val(n, 'tk', f));
AJ.val('k-hb', 'ii_sum', 'high_b50'); AJ.val('k-hn', 'ii_sum', 'high_n');
AJ.val('k-myhi', 'my_sum', 'model_high_pct'); AJ.val('k-whi', 'world_cmp', 'w_high');
AJ.val('k-rf', 'tk_my', 'rf_pct'); AJ.val('k-low', 'tk_my', 'roles_low'); AJ.val('k-lown', 'tk_my', 'roles_n');
dash.draw('iisel', (el) => {
  const d = dash.data('world_occ');
  const rows = d.status === 'ok' ? AJ.iiRows() : null;
  const n = rows ? rows.filter((r) => AJ.match(r, AJ.state.isel)).length : null;
  el.textContent = n === null ? '—' : (AJ.state.isel ? AJ.selText(AJ.state.isel) + ' (' + n + (n === 1 ? ' job)' : ' jobs)') : (AJ.state.iall ? 'all ' + n + ' jobs' : 'the 15 highest-scoring jobs'));
});

// ---------- tabs and controls (listen; set class/style/hidden/aria only) ----------
(function () {
  document.querySelectorAll('.aj .sw[data-band]').forEach((s) => { s.style.background = AJ.bandColor(s.dataset.band); });
  const tabs = [...document.querySelectorAll('.aj .tab')];
  const show = (id) => {
    if (!document.getElementById(id)) id = 'world';
    tabs.forEach((t) => t.setAttribute('aria-selected', t.dataset.tab === id ? 'true' : 'false'));
    document.querySelectorAll('.aj section[role="tabpanel"]').forEach((s) => { s.hidden = s.id !== id; });
    dash.setLink(id);
    // charts drawn while their tab was hidden have no width: redraw the ones now on screen
    const sec = document.getElementById(id);
    if (sec) [...new Set([...sec.querySelectorAll('.chart[data-draw]')].map((e) => e.dataset.draw))].forEach((n) => dash.draw(n));
  };
  tabs.forEach((t) => t.addEventListener('click', () => show(t.dataset.tab)));
  document.querySelector('.aj .tea').addEventListener('click', () => { show('donate'); document.getElementById('donate').scrollIntoView({block: 'start'}); }); // the Carrot Susu button
  const h = (location.hash || '').slice(1);
  const hh = h === 'malaysia' ? 'countries' : h === 'posters' ? 'method' : h; // old links to tabs that have moved
  if (['world', 'countries', 'ii', 'edu', 'outlook', 'takeaways', 'method', 'support', 'donate'].includes(hh)) show(hh);
  if (h === 'posters') document.querySelectorAll('#posters').forEach((e) => e.scrollIntoView());
  window.addEventListener('beforeprint', () => document.querySelectorAll('.aj section[role="tabpanel"]').forEach((s) => { s.hidden = false; }));

  document.querySelectorAll('.aj [data-view]').forEach((b) => b.addEventListener('click', () => {
    AJ.state.view = b.dataset.view;
    // the takeaways above the chart change length: keep the button where the reader clicked it
    const y0 = b.getBoundingClientRect().top;
    document.querySelectorAll('.aj [data-kt]').forEach((n) => { n.hidden = n.dataset.kt !== AJ.state.view; });
    window.scrollBy(0, b.getBoundingClientRect().top - y0);
    document.querySelectorAll('.aj [data-view]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    document.querySelectorAll('.aj [data-view-note]').forEach((n) => { n.hidden = n.dataset.viewNote !== AJ.state.view; });
    dash.draw('worldviz');
  }));
  document.querySelectorAll('.aj [data-place]').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.aj [data-place]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    document.querySelectorAll('.aj [data-place-block]').forEach((n) => { n.hidden = n.dataset.placeBlock !== b.dataset.place; });
  }));
  document.querySelectorAll('.aj [data-base]').forEach((b) => b.addEventListener('click', () => {
    AJ.state.base = b.dataset.base;
    document.querySelectorAll('.aj [data-base]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    dash.draw('dosm');
  }));
  document.querySelectorAll('#f-group').forEach((el) => el.addEventListener('change', () => { AJ.state.group = el.value; AJ.selWorld(null); }));
  document.querySelectorAll('[data-clear="world"]').forEach((b) => b.addEventListener('click', () => AJ.selWorld(null)));
  document.querySelectorAll('[data-clear="my"]').forEach((b) => b.addEventListener('click', () => AJ.selMy(null)));
  document.querySelectorAll('.aj .sw[data-quad]').forEach((s) => { s.style.background = AJ.quadColor(s.dataset.quad); });
  document.querySelectorAll('.aj [data-mright]').forEach((b) => b.addEventListener('click', () => {
    AJ.state.mright = b.dataset.mright;
    document.querySelectorAll('.aj [data-mright]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    document.querySelectorAll('.aj [data-mright-note]').forEach((n) => { n.hidden = n.dataset.mrightNote !== AJ.state.mright; });
    AJ.selMy(null);
  }));
  document.querySelectorAll('[data-clear="ii"]').forEach((b) => b.addEventListener('click', () => AJ.selIi(null)));
  document.querySelectorAll('.aj [data-track]').forEach((b) => b.addEventListener('click', () => {
    AJ.state.track = b.dataset.track; // the takeaways and the table below always show the same track
    const y0 = b.getBoundingClientRect().top;
    document.querySelectorAll('.aj [data-track]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.track === b.dataset.track ? 'true' : 'false'));
    document.querySelectorAll('.aj [data-track-note]').forEach((n) => { n.hidden = n.dataset.trackNote !== AJ.state.track; });
    window.scrollBy(0, b.getBoundingClientRect().top - y0);
    if (AJ.state.iiview === 'ranges' || AJ.state.iiview === 'near') { dash.draw('iiquad'); dash.draw('neartab'); }
    dash.draw('iiheat');
  }));
  document.querySelectorAll('.aj [data-iiview]').forEach((b) => b.addEventListener('click', () => {
    AJ.state.iiview = b.dataset.iiview;
    const y0 = b.getBoundingClientRect().top;
    document.querySelectorAll('.aj [data-iiview]').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    document.querySelectorAll('.aj [data-iiview-note]').forEach((n) => { n.hidden = !n.dataset.iiviewNote.split(' ').includes(AJ.state.iiview); });
    window.scrollBy(0, b.getBoundingClientRect().top - y0);
    dash.draw('iiquad');
  }));
  document.querySelectorAll('#ii-all').forEach((c) => c.addEventListener('change', () => { AJ.state.iall = c.checked; dash.draw('iisel'); dash.draw('iiheat'); }));
  document.querySelectorAll('.aj [data-copy]').forEach((b) => b.addEventListener('click', async () => { // copy, or select the text when the browser does not allow copying
    const code = document.getElementById(b.dataset.copy), msg = document.querySelector('[data-copied="' + b.dataset.copy + '"]'), t = code.textContent; let ok = false;
    try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const r = document.createRange(), q = window.getSelection(); r.selectNodeContents(code); q.removeAllRanges(); q.addRange(r); try { ok = document.execCommand('copy'); } catch (x) { ok = false; } }
    msg.textContent = ok ? 'Copied. After you paste it, check that it starts with ' + t.slice(0, 5) + ' and ends with ' + t.slice(-5) + '.' : 'The address is selected. Copy it with your phone\u2019s menu or Ctrl+C.';
  }));
  document.querySelectorAll('.aj .enlarge').forEach((b) => b.addEventListener('click', () => {
    const art = b.closest('.poster'); if (!art) return;
    const big = !art.classList.contains('big');
    art.classList.toggle('big', big);
    b.setAttribute('aria-expanded', big ? 'true' : 'false');
  }));
})();
