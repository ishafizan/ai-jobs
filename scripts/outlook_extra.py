"""Jobs that people search for but that are not among the 712 of outlook.py -> data/processed/outlook_extra.json

Surgeons and cardiologists have no skill ratings in O*NET 31.1, so subjects.py leaves them out, and outlook.py with it. The job finder shows
them on a card of their own. They are NOT added to the 712 jobs: that would change the counts, the top-third line and the record of
26 December 2026.

Employment and openings (thousands): the same projection file as outlook.py, data/raw/bls/ai-exposure-categories.xlsx.
Exposure: the same rule as subjects.py, the average of the ILO occupations linked by the official code tables (ISCO-08 to SOC 2010 to SOC 2018).
Chatbot use: the Microsoft score; empty where it has none. Robots: the robot exposure index (data/robots/); empty where it has none.

SEO specialists (O*NET 13-1161.01, Search Marketing Strategists) have skill ratings of their own, but the projection counts them inside Market
Research Analysts and Marketing Specialists (13-1161). The finder shows the signals of that wider group, says so, and adds the jobs close to SEO
by its own ratings. Likeness is worked out as in nearest_jobs.py. Kept: jobs on O*NET's related list for SEO, with a likeness of 0.65 or more,
that are not SEO's own wider group and not part of an "All Other" group. Business intelligence analysts are counted inside Data Scientists, so
their projection is for that group.
Needs data/raw/onet/db_31_1_csv.zip.
Run from the repository root, after outlook.py:  python scripts/outlook_extra.py
"""
import json, zipfile
import numpy as np, pandas as pd

GROUPS = {'Surgeons': ['29-1242', '29-1243', '29-1249'], 'Cardiologists': ['29-1212']}
SHORT = {'29-1242': 'orthopedic surgeons', '29-1243': 'pediatric surgeons', '29-1249': 'all other surgeons', '29-1212': 'cardiologists'}

b = pd.read_excel('data/raw/bls/ai-exposure-categories.xlsx', header=1); b.columns = ['title', 'soc', 'e25', 'e35', 'chg', 'pct', 'self', 'open', 'wage', 'edu', 'exp', 'train', 'cat']
b = b.dropna(subset=['soc']).set_index('soc'); m = pd.read_csv('data/raw/microsoft/ai_applicability_scores.csv').set_index('SOC Code').ai_applicability_score
c = pd.read_excel('data/raw/crosswalks/ISCO_SOC_Crosswalk.xls', sheet_name=0, header=6, dtype=str).iloc[:, [0, 3]]; c.columns = ['isco', 's10']
s = pd.read_excel('data/raw/crosswalks/soc_2010_to_2018_crosswalk.xlsx', header=None, dtype=str).iloc[:, [0, 2]]; s.columns = ['s10', 's18']
c, s = [t.dropna().apply(lambda q: q.str.strip()) for t in (c, s)]
il = pd.read_csv('data/processed/ilo_occupations.csv', dtype={'ISCO_08': str}); il['isco'] = il.ISCO_08.str.zfill(4)
x = c.merge(s, on='s10').merge(il, on='isco').drop_duplicates(['s18', 'isco'])

main = json.load(open('data/processed/outlook.json'))['rows']; have = {r['soc'] for r in main}
rb = pd.read_csv('data/robots/robot_exposure_occupations.csv').set_index('onetsoc_code').robot_exposure_index
rcut = min(r['robot'] for r in main if r['rtop']); cut = float(pd.Series([r['use'] for r in main]).quantile(2 / 3)); rows = []
for g, socs in GROUPS.items():
    for soc in socs:
        assert soc not in have, soc + ' is now among the main jobs: remove it here'
        q = x[x.s18 == soc]; assert len(q) and all('Not Exposed' in v for v in q.gradient), soc  # the card says "Not exposed"
        r = b.loc[soc]; use = m.get(soc); rob = rb.get(soc + '.00'); assert rob is None or rob < rcut; assert r.pct >= 1  # Not exposed and growing: "Cooler for now" by the rule of outlook.py
        assert use is None or use < cut  # the card says "Not in the top third"
        rows.append({'job': r.title, 'group': g, 'short': SHORT[soc], 'soc': soc, 'exposure': round(float(q['mean'].mean()), 2), 'band': 'Not exposed', 'use': None if use is None else round(float(use), 3), 'robot': None if rob is None else round(float(rob), 2),
                     'pct': float(r.pct), 'e25': float(r.e25), 'e35': float(r.e35), 'open': float(r.open), 'level': 'cool', 'parent': '', 'moves': ''})

# ---------- SEO specialists: a job inside a wider group ----------
SEO, OWN = '13-1161.01', '13-1161'; z = zipfile.ZipFile('data/raw/onet/db_31_1_csv.zip'); rd = lambda n: pd.read_csv(z.open(f'db_31_1_csv/{n}.csv'), dtype=str); P = []
for files in (['essential_skills', 'transferable_skills'], ['knowledge'], ['abilities'], ['work_activities']):
    d = pd.concat([rd(f) for f in files]); d = d[d['Scale ID'] == 'IM'].assign(v=lambda t: t['Data Value'].astype(float)); P.append(d.pivot_table(index='O*NET-SOC Code', columns='Element ID', values='v').dropna())
idx = sorted(set.intersection(*[set(p.index) for p in P])); sim = 0
for p in P:
    X = p.loc[idx].values; X = (X - X.mean(0)) / X.std(0); X = X - X.mean(1, keepdims=True); X /= np.linalg.norm(X, axis=1, keepdims=True); sim = sim + X @ X[idx.index(SEO)] / 4
sim = pd.Series(sim, index=idx); T = rd('occupation_data').set_index('O*NET-SOC Code')['Title']; rel = rd('related_occupations'); rel = set(rel[rel['O*NET-SOC Code'] == SEO]['Related O*NET-SOC Code']); J = {r['soc']: r for r in main}
near = [(T[k], v, J[k[:7]]) for k, v in sim.sort_values(ascending=False).items() if k in rel and v >= 0.65 and k[:7] != OWN and k[:7] in J and 'All Other' not in J[k[:7]]['job']]
own = J[OWN]; rows.append({'job': T[SEO], 'group': 'SEO specialists', 'short': 'SEO specialists', 'soc': SEO, 'exposure': own['exposure'], 'band': own['band'], 'use': own['use'], 'robot': own['robot'], 'pct': own['pct'], 'e25': own['e25'], 'e35': own['e35'], 'open': own['open'], 'level': own['level'],
                                  'parent': own['job'], 'moves': '|'.join(f"{t}~{v:.2f}~{r['pct']}~{r['band']}" for t, v, r in near)})
json.dump({'rows': rows}, open('data/processed/outlook_extra.json', 'w'), separators=(',', ':'))
print(pd.DataFrame(rows).to_string())
