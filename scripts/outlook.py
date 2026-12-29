"""Outlook to 2035: which jobs are most likely to get burnt -> data/processed/outlook.json, outlook_checks.json

Needs data/processed/subjects.json and world_occupations.json, the Microsoft scores in data/raw/microsoft/, and two downloads
(not included in the repository):
  data/raw/bls/ai-exposure-categories.xlsx   AI exposure categories and 2025-35 employment projections, bls.gov/emp
  data/raw/onet/db_31_1_csv.zip              O*NET 31.1 database, onetcenter.org/database.html

Rule version 2, 28 December 2026: robots added. Version 1 (26 December 2026) is in data/history/outlook-2026-12-26.csv; do not overwrite it.

Four kinds of evidence, each from a different source and none calculated from the others:
  1. could do   how much of the job AI tools could do: the exposure level (ILO, 2025)
  2. used       how much people already use a chatbot for such work: Microsoft score in the top third of the jobs compared
  3. robots     how much of the job robots can do today: robot exposure index (data/robots/) in the top third of the jobs compared
  4. direction  the official US projection of employment, 2025 to 2035: shrinks (-1% or lower), about flat, grows (+1% or higher)
Levels:
  burnt    could do is High, used is in the top third, and the job shrinks: all three point the same way. Robots cannot put a job
           here, because no source measures how much robots are used for each job
  heat     High and shrinks or is flat, without all three; or Moderate and shrinks; or robots in the top third and it shrinks
  change   High and grows: AI changes the work, but more people are expected to do it
  robot    robots in the top third, and none of the above: robots could change it, but the job is not expected to shrink
  other    Minimal or Not exposed, robots not in the top third, and shrinks: other causes are more likely
  cool     everything else
The projection covers all causes, not AI alone, so no level says that AI or robots are the cause. Nearest cooler jobs: likeness of 161
O*NET ratings (as in nearest_jobs.py), 0.6 or more, among cool and change jobs that need at most one more level of study;
management, supervisor, catch-all and teaching jobs, and jobs with their own professional degree, are left out.
"""
import json, zipfile
import numpy as np, pandas as pd
import sys; sys.path.insert(0, 'scripts')
from occ_map import OCC

R = pd.DataFrame(json.load(open('data/processed/subjects.json'))['rows']).set_index('soc')
W = pd.DataFrame(json.load(open('data/processed/world_occupations.json'))['rows']).set_index('occupation')
b = pd.read_excel('data/raw/bls/ai-exposure-categories.xlsx', header=1); b.columns = ['title', 'soc', 'e25', 'e35', 'chg', 'pct', 'self', 'open', 'wage', 'edu', 'exp', 'train', 'cat']
b = b[b.soc.astype(str).str.match(r'\d\d-\d{4}$')].set_index('soc'); m = pd.read_csv('data/raw/microsoft/ai_applicability_scores.csv').set_index('SOC Code').ai_applicability_score
A = R.join(b[['e25', 'e35', 'pct', 'open', 'edu', 'exp', 'train', 'cat']]); A['use'] = m.reindex(A.index); A = A.dropna(subset=['pct', 'use'])
own = {s: o[0] for o in OCC if len(o[3]) == 1 for s in o[3]}; A['own'] = [own.get(s, '') for s in A.index]; A['wef'] = [W.wef.get(o) if o in W.index else None for o in A.own]
rb = pd.read_csv('data/robots/robot_exposure_occupations.csv'); rb['soc'] = rb.onetsoc_code.str[:7]  # the main O*NET job, otherwise the average of its sub-jobs
A['robot'] = rb[rb.onetsoc_code.str.endswith('.00')].set_index('soc').robot_exposure_index.combine_first(rb.groupby('soc').robot_exposure_index.mean()).reindex(A.index); assert A.robot.notna().all()
CUT, RCUT = float(A.use.quantile(2 / 3)), float(A.robot.quantile(2 / 3))
def levels(cut=CUT, flat=1.0, rcut=RCUT):
    ex, sh, gr, us, ro = A.band, A.pct <= -flat, A.pct >= flat, A.use >= cut, A.robot >= rcut
    return np.select([(ex == 'High') & us & sh, ((ex == 'High') & ~gr) | ((ex == 'Moderate') & sh) | (ro & sh), ex == 'High', ro, sh], ['burnt', 'heat', 'change', 'robot', 'other'], 'cool')
A['level'] = levels()

z = zipfile.ZipFile('data/raw/onet/db_31_1_csv.zip'); rd = lambda n: pd.read_csv(z.open(f'db_31_1_csv/{n}.csv'), dtype=str); S = 0
for files in (['essential_skills', 'transferable_skills'], ['knowledge'], ['abilities'], ['work_activities']):
    d = pd.concat([rd(f) for f in files]); d = d[d['Scale ID'] == 'IM'].assign(v=lambda t: t['Data Value'].astype(float)); X = d.pivot_table(index='O*NET-SOC Code', columns='Element ID', values='v').dropna()
    X = (X - X.mean()) / X.std(ddof=0); main = X[X.index.str.endswith('.00')]; main.index = main.index.str[:7]; X = main.combine_first(X.groupby(X.index.str[:7]).mean()).reindex(A.index).values
    X = X - X.mean(1, keepdims=True); X /= np.linalg.norm(X, axis=1, keepdims=True); S = S + X @ X.T / 4
S = pd.DataFrame(S, index=A.index, columns=A.index); np.fill_diagonal(S.values, -9)
out = lambda s: s.startswith(('11-', '25-', '29-1', '23-1', '17-1011', '53-201', '19-303')) or 'All Other' in A.job[s] or 'Supervisors' in A.job[s]
to = [s for s in A.index if A.level[s] in ('cool', 'change', 'robot') and not out(s)]  # the moves of the burnt jobs are the same as in version 1
def moves(s):
    q = S.loc[s, [t for t in to if A.zone[t] <= A.zone[s] + 1]].dropna(); q = q[q >= 0.6].sort_values(ascending=False).head(3); return '|'.join(f'{A.job[t]}~{v:.2f}' for t, v in q.items())
rows = [{'soc': s, 'job': r.job, 'own': r.own, 'level': r.level, 'exposure': r.exposure, 'band': r.band, 'use': round(float(r.use), 3), 'used': int(r.use >= CUT), 'robot': round(float(r.robot), 2), 'rtop': int(r.robot >= RCUT), 'pct': float(r.pct), 'e25': float(r.e25), 'e35': float(r.e35), 'open': float(r.open), 'edu': r.edu, 'entry': int(str(r['exp']) == 'None' or pd.isna(r['exp'])), 'zone': int(r.zone), 'pay': int(r.pay), 'cat': r['cat'], 'wef': r.wef if isinstance(r.wef, str) else '', 'ii_build': r.ii_build, 'ii_assure': r.ii_assure, 'moves': moves(s) if r.level not in ('cool', 'robot') else ''} for s, r in A.iterrows()]
json.dump({'rows': rows}, open('data/processed/outlook.json', 'w'), separators=(',', ':')); pd.DataFrame(rows).drop(columns='moves').to_csv('data/history/outlook-2026-12-28.csv', index=False)

# do the four posters' numbers line up with the official projection? (rank correlation: -1 would mean "higher score, bigger fall")
rho = lambda x, y: round(float(pd.Series(list(x)).rank().corr(pd.Series(list(y)).rank())), 2); D = W.assign(soc=[next((s for s, n in own.items() if n == o), None) for o in W.index]).dropna(subset=['soc']); D['pct'] = D.soc.map(b.pct)
p3 = {'Plumber': '47-2152', 'Electrician': '47-2111', 'Nurse': '29-1141', 'Construction Manager': '11-9021', 'Civil Engineer': '17-2051', 'Electrical Engineer': '17-2071', 'Mechanical Engineer': '17-2141', 'Enterprise Sales': '41-4011', 'Cybersecurity': '15-1212', 'Product Manager': '11-2021', 'Senior Software Developer': '15-1252', 'Recruiter': '13-1071', 'Accountant': '13-2011', 'Graphic Designer': '27-1024', 'Paralegal': '23-2011', 'Data Analyst': '15-2051', 'Junior Web Developer': '15-1254', 'Copywriter': '27-3043', 'Bookkeeper': '43-3031', 'Manual QA Tester': '15-1253', 'Cold Caller': '41-9041', 'Tier 1 Support': '43-4051', 'Data Entry': '43-9021', 'Transcriptionist': '31-9094'}
P3 = {r['occupation']: r['poster_avg'] for r in json.load(open('data/processed/poster3.json'))['rows']}; t2 = pd.read_csv('data/raw/microsoft/ai_applicability_scores.csv').set_index('title')['SOC Code']; P4 = [(r['poster_score'], b.pct.get(t2.get(r['source_title']))) for r in json.load(open('data/processed/poster4.json'))['rows']]; P4 = [q for q in P4 if q[1] is not None and not pd.isna(q[1])]
q1, q2, q3 = D.dropna(subset=['poster1']), D.dropna(subset=['poster2']), [(P3[k], b.pct[v]) for k, v in p3.items() if v in b.index]
chk = [{'what': 'poster1', 'n': len(q1), 'rho': rho(q1.poster1, q1.pct)}, {'what': 'poster2', 'n': len(q2), 'rho': rho(q2.poster2, q2.pct)}, {'what': 'poster3', 'n': len(q3), 'rho': rho(*zip(*q3))}, {'what': 'poster4', 'n': len(P4), 'rho': rho(*zip(*P4))}, {'what': 'exposure', 'n': len(A), 'rho': rho(A.exposure, A.pct)}, {'what': 'use', 'n': len(A), 'rho': rho(A.use, A.pct)}, {'what': 'robots', 'n': len(A), 'rho': rho(A.robot, A.pct)}]
for n, c, f in (('base', 2 / 3, 1), ('used: top half', .5, 1), ('used: top quarter', .75, 1), ('shrinks: any fall', 2 / 3, .05), ('shrinks: 2% or more', 2 / 3, 2), ('shrinks: 5% or more', 2 / 3, 5)): v = levels(float(A.use.quantile(c)), f); chk.append({'what': 'rule ' + n, 'n': int((v == 'burnt').sum()), 'rho': None})
for n, c in (('top third', RCUT), ('top half', float(A.robot.quantile(.5))), ('top quarter', float(A.robot.quantile(.75))), ('score 1 or more', 1.0)): v = levels(rcut=c); chk.append({'what': 'robots: ' + n, 'n': int((v == 'heat').sum()), 'rho': None, 'cut': round(c, 2), 'robot': int((v == 'robot').sum())})
v1 = pd.read_csv('data/history/outlook-2026-12-26.csv').set_index('soc').level  # the two groups that the predictions of 26 December are about must not change
for g in ('burnt', 'change'): assert set(v1.index[v1 == g]) == set(A.index[A.level == g]), g
json.dump({'rows': chk}, open('data/processed/outlook_checks.json', 'w'), indent=0)
print(CUT, len(A), A.level.value_counts().to_dict()); print(A.groupby('level').agg(n=('pct', 'size'), jobs=('e25', 'sum'), j35=('e35', 'sum'), op=('open', 'sum'), med=('pct', 'median')).assign(g=lambda t: (t.j35 / t.jobs * 100 - 100).round(1))); print(pd.DataFrame(chk).to_string())
for l in ('burnt', 'change', 'heat', 'robot', 'other'): print(l, [(r.job, r.pct, r.wef or '') for r in A[A.level == l].sort_values('pct').itertuples()])
print('cat by level', pd.crosstab(A.level, A['cat'])); print('WEF against', A[(A.wef == 'declining') & (A.pct >= 1)][['own', 'pct', 'level']].values.tolist(), A[(A.wef == 'growing') & (A.pct <= -1)][['own', 'pct', 'level']].values.tolist(), 'agree fall', A[(A.wef == 'declining') & (A.pct <= -1)].own.tolist(), 'declining n', (A.wef == 'declining').sum(), 'growing', (A.wef == 'growing').sum())
for r in rows:
    if r['level'] == 'burnt': print(r['job'], '->', r['moves'])
