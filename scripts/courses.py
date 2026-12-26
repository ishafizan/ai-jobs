"""Courses, the jobs they lead to (plan A) and the closest other jobs (plan B) -> data/processed/courses.json

Needs data/processed/subjects.json (scripts/subjects.py) and two downloads (not included in the repository):
  data/raw/onet/db_31_1_csv.zip                          O*NET 31.1 database, onetcenter.org/database.html
  data/raw/crosswalks/CIP2020_SOC2018_Crosswalk.xlsx     US study programmes to occupations, nces.ed.gov/ipeds/cipcode

Method. Plan A: the occupations that the official US table links to a course. Plan B: other occupations whose skills,
knowledge, abilities and work activities are close to a plan A job (likeness of 0.7 or more, calculated as in
scripts/nearest_jobs.py, on all rated occupations) and that usually need no more study than that job.
Left out of both: management and supervisor jobs, which people reach later; catch-all titles ("All Other"); jobs that
usually need no training after school; and school teaching, except for the teaching courses, because nearly every
subject leads to it with teacher training. Jobs with their own professional degree or licence (health practitioners,
lawyers and judges, architects, pilots, psychologists, therapists and social workers) count as plan B only for courses
in the same field. Courses with fewer than 4 close jobs also list the next closest (0.6 or more), marked weak.
"""
import json, zipfile
import numpy as np, pandas as pd

CLOSE, WEAK = 0.7, 0.6
COURSES = [  # name, group, CIP 2020 codes
    ('Computer science', 'Computing & maths', ['11.0701']), ('Software engineering', 'Computing & maths', ['14.09']),
    ('Data science', 'Computing & maths', ['30.70']), ('Cybersecurity & networks', 'Computing & maths', ['11.1003', '11.0901']),
    ('Mathematics', 'Computing & maths', ['27.0101']), ('Statistics', 'Computing & maths', ['27.0501']),
    ('Civil engineering', 'Engineering & building', ['14.0801']), ('Mechanical engineering', 'Engineering & building', ['14.1901']),
    ('Electrical engineering', 'Engineering & building', ['14.1001']), ('Chemical engineering', 'Engineering & building', ['14.07']),
    ('Architecture', 'Engineering & building', ['04.02']),
    ('Medicine', 'Health', ['51.1201']), ('Dentistry', 'Health', ['51.04']), ('Pharmacy', 'Health', ['51.2001']), ('Nursing', 'Health', ['51.38']),
    ('Physiotherapy', 'Health', ['51.2308']), ('Nutrition & dietetics', 'Health', ['51.31', '19.05']), ('Veterinary medicine', 'Health', ['01.80']),
    ('Biology', 'Science & environment', ['26.0101']), ('Chemistry', 'Science & environment', ['40.0501']), ('Physics', 'Science & environment', ['40.0801']),
    ('Environmental science', 'Science & environment', ['03.0103', '03.0104']), ('Agriculture', 'Science & environment', ['01.00', '01.11']),
    ('Accounting', 'Business & law', ['52.03']), ('Finance & banking', 'Business & law', ['52.0801', '52.0803']),
    ('Business administration', 'Business & law', ['52.0101', '52.0201']), ('Marketing', 'Business & law', ['52.1401']),
    ('Human resources', 'Business & law', ['52.1001']), ('Economics', 'Business & law', ['45.0601']), ('Law', 'Business & law', ['22.0101']),
    ('Psychology', 'People & society', ['42.0101']), ('Social work', 'People & society', ['44.0701']), ('Political science', 'People & society', ['45.10']),
    ('History', 'People & society', ['54.0101']), ('Geography', 'People & society', ['45.0701']), ('Languages', 'People & society', ['16.01']),
    ('Teaching (primary & preschool)', 'People & society', ['13.1210', '13.1202']), ('Teaching (secondary)', 'People & society', ['13.1205']),
    ('Journalism', 'Media & design', ['09.0401']), ('Media & communication', 'Media & design', ['09.01']), ('Graphic design', 'Media & design', ['50.0409']),
    ('Film & video', 'Media & design', ['50.06']), ('Culinary arts', 'Practical', ['12.0503']), ('Aviation (pilot)', 'Practical', ['49.0102'])]

R = pd.DataFrame(json.load(open('data/processed/subjects.json'))['rows']).set_index('soc')
z = zipfile.ZipFile('data/raw/onet/db_31_1_csv.zip'); rd = lambda n: pd.read_csv(z.open(f'db_31_1_csv/{n}.csv'), dtype=str)
AREAS = {'skills': ['essential_skills', 'transferable_skills'], 'knowledge': ['knowledge'], 'abilities': ['abilities'], 'activities': ['work_activities']}
P = {}
for a, files in AREAS.items():
    d = pd.concat([rd(f) for f in files]); d = d[d['Scale ID'] == 'IM'].assign(v=lambda t: t['Data Value'].astype(float))
    P[a] = d.pivot_table(index='O*NET-SOC Code', columns='Element ID', values='v').dropna()
idx = sorted(set.intersection(*[set(p.index) for p in P.values()]))
def profile(p):
    X = p.loc[idx]; X = (X - X.mean()) / X.std(ddof=0); main = X[X.index.str.endswith('.00')]; main.index = main.index.str[:7]
    X = main.combine_first(X.groupby(X.index.str[:7]).mean()).reindex(R.index).values  # main O*NET job where rated, as in subjects.py
    X = X - X.mean(1, keepdims=True); return X / np.linalg.norm(X, axis=1, keepdims=True)
S = sum(X @ X.T for X in map(profile, P.values())) / 4; S = pd.DataFrame(S, index=R.index, columns=R.index); np.fill_diagonal(S.values, -9)
related = {(a[:7], b[:7]) for a, b in rd('related_occupations')[['O*NET-SOC Code', 'Related O*NET-SOC Code']].values}; related |= {(b, a) for a, b in related}

starts = lambda s, *p: any(s.startswith(q) for q in p)
teach = {s for s in R.index if starts(s, '25-2', '25-3')}
skip = {s for s in R.index if starts(s, '11-') or R.zone[s] < 3 or 'All Other' in R.job[s] or 'Supervisors' in R.job[s] or s == '25-3031'}
OWN = {'Health': ('29-1', '29-9092'), 'Law': ('23-1',), 'Architecture': ('17-1011',), 'Aviation (pilot)': ('53-201',), 'mind': ('19-3033', '19-3034', '21-101', '21-102')}
def allowed(course, group, s):
    if s in teach: return course.startswith('Teaching')
    for k, codes in OWN.items():
        if starts(s, *codes): return k in (course, group) and group != 'Health' or (k == 'mind' and course in ('Psychology', 'Social work'))
    return True

c = pd.read_excel('data/raw/crosswalks/CIP2020_SOC2018_Crosswalk.xlsx', sheet_name='CIP-SOC', dtype=str); c.columns = ['cip', 'title', 'soc', 'job']
rows, summ = [], []
info = lambda s: {'job': R.job[s], 'pay': int(R.pay[s]), 'zone': int(R.zone[s]), 'exposure': float(R.exposure[s]), 'band': R.band[s], 'ii_build': None if pd.isna(R.ii_build[s]) else float(R.ii_build[s]), 'ii_assure': None if pd.isna(R.ii_assure[s]) else float(R.ii_assure[s]), 'b_side': R.b_side[s], 'a_side': R.a_side[s]}
for name, group, cips in COURSES:
    A = [s for s in dict.fromkeys(c[c.cip.apply(lambda x: starts(x, *cips))].soc) if s in R.index and s not in skip and (s not in teach or name.startswith('Teaching'))]
    if not A: print('no jobs:', name); continue
    B = {}
    for s in R.index:
        if s in A or s in skip or not allowed(name, group, s): continue
        k = {q: float(S.loc[s, q]) for q in A if R.zone[s] <= R.zone[q]}
        if k: B[s] = k
    best = lambda s: max(B[s].values()); order = sorted(B, key=lambda s: -best(s)); close = [s for s in order if best(s) >= CLOSE]
    keep = close if len(close) >= 4 else [s for s in order[:4] if best(s) >= WEAK]
    for s in A: rows.append({'course': name, 'group': group, 'plan': 'A', **info(s), 'sim': None, 'via': '', 'onet': None})
    for s in keep:
        via = sorted([q for q in B[s] if B[s][q] >= CLOSE] or [max(B[s], key=B[s].get)], key=lambda q: -B[s][q])
        rows.append({'course': name, 'group': group, 'plan': 'B', **info(s), 'sim': round(best(s), 2), 'via': '|'.join(R.job[q] for q in via), 'onet': int((s, via[0]) in related)})
    summ.append((name, group, len(A), R.pay[A].median(), round(R.exposure[A].mean(), 2), len(close), round(R.exposure[close].mean(), 2) if close else None, sum(R.exposure[s] < R.exposure[A].mean() for s in close), sum((s, max(B[s], key=B[s].get)) in related for s in close)))
json.dump({'rows': rows}, open('data/processed/courses.json', 'w'), separators=(',', ':'))
o = pd.DataFrame(summ, columns=['course', 'group', 'A', 'payA', 'exA', 'doors', 'exB', 'lower', 'onet']); print(o.sort_values('doors', ascending=False).to_string(index=False))
print(len(rows), 'rows; on the O*NET related list:', round(o.onet.sum() / o.doors.sum(), 2), '; rank correlation of exposure and doors', round(o.exA.rank().corr(o.doors.rank()), 2))
