"""Ishafizan's Index of AI readiness (II), version 2: the one place where scores are worked out.

What it measures. How close a job's current skills are to two kinds of work. II-Build: AI engineering.
II-Assure (experimental): compliance and regulatory work, which AI governance draws on.
Skills only. Exposure to AI tools and AI use are shown beside the scores, not inside them (they were inside in version 1).

Target roles follow a written rule, fixed before any version 2 score was calculated.
  II-Build:  every rated O*NET occupation whose list of job titles includes one with "machine learning".
  II-Assure: every rated O*NET occupation with "Compliance" or "Regulatory" in its own name.
Position. For each skill, a job's O*NET level sits on a line from the average of the 910 rated occupations (0) to the
target roles (1), and is kept within that range. A criterion is the average position of its skills.
Weights. Shared in proportion to how much more important each criterion is for the target roles than for the average job.
Range. 2,000 runs. Each redraws every rating within its published standard error (the skill's median where none is
published), redraws the target roles with replacement, and moves each weight by up to 25% either way. The range is the
middle 95%. side: "above" if the whole range is 50 or more, "below" if all of it is under 50, otherwise "too close".

Ratings come from data/ii/onet_31_1_ii.csv, a small extract of the O*NET 31.1 database (CC BY 4.0). If it is missing it is
rebuilt from data/raw/onet/db_31_1_csv.zip.
"""
import json, os, zipfile
import numpy as np, pandas as pd

CRIT = {
 'build': {'B1': ('Programming and systems', ['t:Programming', 't:Systems Analysis', 't:Systems Evaluation', 't:Technology Design']),
           'B2': ('Quantitative foundation', ['e:Mathematics', 'e:Science', 'k:Mathematics']),
           'B3': ('Computing knowledge', ['k:Computers and Electronics', 'k:Engineering and Technology']),
           'B4': ('Data work', ['w:Analyzing Data or Information', 'w:Processing Information', 'w:Working with Computers'])},
 'assure': {'A1': ('Rules and regulation', ['k:Law and Government']),
            'A2': ('Compliance checking', ['w:Evaluating Information to Determine Compliance with Standards']),
            'A3': ('Judgement', ['t:Judgment and Decision Making', 'e:Critical Thinking', 't:Complex Problem Solving']),
            'A4': ('Documentation', ['w:Documenting/Recording Information', 'e:Writing'])}}
FILES = {'t': 'transferable_skills', 'e': 'essential_skills', 'k': 'knowledge', 'w': 'work_activities'}
EXTRACT, ZIP, RUNS, SEED = 'data/ii/onet_31_1_ii.csv', 'data/raw/onet/db_31_1_csv.zip', 2000, 42
NEED = list(dict.fromkeys(e for t in CRIT.values() for _, els in t.values() for e in els)); AT = {e: i for i, e in enumerate(NEED)}


def build_extract():
    z = zipfile.ZipFile(ZIP); rd = lambda n: pd.read_csv(z.open(f'db_31_1_csv/{n}.csv'), dtype=str)
    rated, out = None, []
    for k, f in {**FILES, 'a': 'abilities'}.items():
        q = rd(f); q['key'] = k + ':' + q['Element Name']; lv = q[q['Scale ID'] == 'LV']
        full = lv.pivot_table(index='O*NET-SOC Code', columns='key', values='Data Value', aggfunc='first').dropna().index
        rated = set(full) if rated is None else rated & set(full); out.append(q[q.key.isin(NEED)])
    q = pd.concat(out); q = q[q['O*NET-SOC Code'].isin(rated)]; ix = ['O*NET-SOC Code', 'key']
    lv, im = (q[q['Scale ID'] == s].set_index(ix) for s in ('LV', 'IM'))
    d = pd.DataFrame({'level': lv['Data Value'], 'level_se': lv['Standard Error'], 'importance': im['Data Value']}).reset_index().rename(columns={'O*NET-SOC Code': 'code'})
    title = rd('occupation_data').set_index('O*NET-SOC Code')['Title']; jt = rd('job_titles')
    ml = set(jt[jt['Job Title'].str.contains('machine learning', case=False)]['O*NET-SOC Code'])
    d['title'] = d.code.map(title); d['target'] = [('build' if c in ml else 'assure' if 'Compliance' in t or 'Regulatory' in t else '') for c, t in zip(d.code, d.title)]
    d.sort_values(['code', 'key'])[['code', 'title', 'target', 'key', 'level', 'level_se', 'importance']].to_csv(EXTRACT, index=False)


if not os.path.exists(EXTRACT): build_extract()
_d = pd.read_csv(EXTRACT, dtype={'code': str}, keep_default_na=False, na_values={'level_se': ['']})
_t = lambda v: _d.pivot(index='code', columns='key', values=v)[NEED]
LV, IM, SE = _t('level').astype(float), _t('importance').astype(float), _t('level_se').astype(float)
codes = LV.index; X0, I0 = LV.values, IM.values; S0 = SE.fillna(SE.median()).values; MU, MI = X0.mean(0), I0.mean(0)
_o = _d.drop_duplicates('code').set_index('code'); TITLE = _o.title; TARGET = {t: [c for c in codes if _o.target[c] == t] for t in CRIT}
ROLES = {t: [codes.get_loc(c) for c in TARGET[t]] for t in CRIT}


def weight(t, roles):
    im = I0[roles].mean(0); r = np.array([np.mean([max(0, im[AT[e]] - MI[AT[e]]) for e in els]) for _, els in CRIT[t].values()]); return r / r.sum()


def _criteria(t, X, tg):
    out = np.zeros((len(X), len(CRIT[t]))); good = np.zeros(len(CRIT[t]), bool)
    for j, (_, els) in enumerate(CRIT[t].values()):
        ix = [AT[e] for e in els if tg[AT[e]] > MU[AT[e]]]
        if ix: out[:, j] = np.clip((X[:, ix] - MU[ix]) / (tg[ix] - MU[ix]), 0, 1).mean(1); good[j] = True
    return out, good


WEIGHTS = {t: weight(t, ROLES[t]) for t in CRIT}


def onet(soc):  # O*NET occupations behind a US occupation code: the main one (.00) where it is rated
    if soc == '51-2028': return ['51-2022.00', '51-2023.00']  # SOC 2018 merged these two
    if soc in codes: return [soc]
    if soc + '.00' in codes: return [soc + '.00']
    return [c for c in codes if c.startswith(soc[:6] if soc.endswith('0') else soc)]


def scores(groups):
    """groups: {name: [O*NET codes]}. Ratings are averaged over a job's codes. Returns criterion scores (0-10) and II (0-100)."""
    A = np.vstack([X0[[codes.get_loc(c) for c in v]].mean(0) for v in groups.values()]); o = pd.DataFrame(index=list(groups))
    for t in CRIT:
        c, _ = _criteria(t, A, X0[ROLES[t]].mean(0))
        for j, k in enumerate(CRIT[t]): o[k] = (10 * c[:, j]).round(2)
        o['ii_' + t] = (100 * c @ WEIGHTS[t]).round(1)
    return o


def ranges(groups):
    """The middle 95% of 2,000 runs for each job, and which side of 50 it falls on."""
    ix = [[codes.get_loc(c) for c in v] for v in groups.values()]; rng = np.random.default_rng(SEED); D = {t: np.zeros((RUNS, len(ix)), np.float32) for t in CRIT}
    for d in range(RUNS):
        X = np.clip(X0 + rng.normal(size=X0.shape) * S0, 0, 7); A = np.vstack([X[i].mean(0) for i in ix])
        for t in CRIT:
            ro = list(rng.choice(ROLES[t], len(ROLES[t]))); w = weight(t, ro) * rng.uniform(.75, 1.25, 4); c, good = _criteria(t, A, X[ro].mean(0)); w = np.where(good, w, 0); D[t][d] = 100 * c @ (w / w.sum())
    o = pd.DataFrame(index=list(groups))
    for t in CRIT:
        lo, hi = np.percentile(D[t], [2.5, 97.5], axis=0); o[t + '_lo'], o[t + '_hi'] = lo.round(1), hi.round(1); o[t + '_side'] = np.where(lo >= 50, 'above', np.where(hi < 50, 'below', 'too close'))
    return o


def params():
    return {'version': 2, 'weights': {t: {k: round(float(100 * w), 1) for k, w in zip(CRIT[t], WEIGHTS[t])} for t in CRIT}, 'targets': {t: [f'{c} {TITLE[c]}' for c in TARGET[t]] for t in CRIT},
            'crit': {t: {c: [n, e] for c, (n, e) in cr.items()} for t, cr in CRIT.items()}, 'average_level': dict(zip(NEED, MU.round(3).tolist())), 'target_level': {t: dict(zip(NEED, X0[ROLES[t]].mean(0).round(3).tolist())) for t in CRIT}, 'runs': RUNS, 'seed': SEED}
