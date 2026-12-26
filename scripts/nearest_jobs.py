"""Nearest jobs by skill -> data/processed/nearest_jobs.json

Needs the full O*NET 31.1 database (CSV ZIP) from onetcenter.org/database.html, saved as data/raw/onet/db_31_1_csv.zip.

Method. Every O*NET occupation has importance ratings for 35 skills, 33 knowledge areas, 52 abilities and 41 work
activities (161 in all). Each rating is standardised over all rated occupations. Two jobs are compared by correlating
their profiles within each of the four areas, and averaging the four correlations. 1 is an identical profile, 0 is
no likeness. Dashboard jobs that cover several O*NET occupations use the average profile.
Check. For all rated occupations, the 10 closest matches are compared with O*NET's own list of 20 related
occupations. Importance ratings, correlation and equal weight for the four areas agreed with that list better than
level ratings, cosine or distance, or any single area.
"""
import json, sys, zipfile
import numpy as np, pandas as pd
sys.path.insert(0, 'scripts')
from occ_map import OCC

z = zipfile.ZipFile('data/raw/onet/db_31_1_csv.zip')
rd = lambda n: pd.read_csv(z.open(f'db_31_1_csv/{n}.csv'), dtype=str)
AREAS = {'skills': ['essential_skills', 'transferable_skills'], 'knowledge': ['knowledge'], 'abilities': ['abilities'], 'activities': ['work_activities']}
P = {}
for area, files in AREAS.items():
    d = pd.concat([rd(f) for f in files]); d = d[d['Scale ID'] == 'IM'].assign(v=lambda t: t['Data Value'].astype(float))
    P[area] = d.pivot_table(index='O*NET-SOC Code', columns='Element ID', values='v').dropna()
idx = sorted(set.intersection(*[set(p.index) for p in P.values()])); pos = {c: i for i, c in enumerate(idx)}
Z = {a: (lambda X: (X - X.mean(0)) / X.std(0))(p.loc[idx].values) for a, p in P.items()}
def corr(X):
    X = X - X.mean(1, keepdims=True); X = X / np.linalg.norm(X, axis=1, keepdims=True); return X @ X.T
rel = rd('related_occupations'); R = np.zeros((len(idx),) * 2, bool)
for a, b in rel[['O*NET-SOC Code', 'Related O*NET-SOC Code']].values:
    if a in pos and b in pos: R[pos[a], pos[b]] = True
M = sum(corr(X) for X in Z.values()) / 4; np.fill_diagonal(M, -9)
top = np.argsort(-M, 1)[:, :10]
print(len(idx), 'occupations;', round(np.mean([R[i, top[i]].mean() for i in range(len(idx))]) * 100), '% of the 10 closest are on the O*NET list; by chance', round(R.mean() * 100, 1), '%')

CROSSWALK = {'51-2028': ['51-2022.00', '51-2023.00']}  # as in ii_compute.py
def codes(soc):
    if soc in CROSSWALK: return CROSSWALK[soc]
    if soc + '.00' in pos: return [soc + '.00']
    p = soc[:6] if soc.endswith('0') else soc
    return [c for c in idx if c.startswith(p)]
occ = {}
for o in OCC:
    cl = sorted({c for s in o[3] for c in codes(s) if c in pos})
    if cl: occ[o[0]] = cl
    else: print('no O*NET ratings:', o[0])
N = list(occ); G = np.zeros((len(N), len(idx)))
for i, n in enumerate(N): G[i, [pos[c] for c in occ[n]]] = 1 / len(occ[n])
S = sum(corr(G @ X) for X in Z.values()) / 4; np.fill_diagonal(S, -9)
zone = rd('job_zones').set_index('O*NET-SOC Code')['Job Zone'].astype(int)
zn = {n: int(round(np.mean([zone[c] for c in occ[n] if c in zone.index]))) for n in N}
band = {r['occupation']: r['band'] for r in json.load(open('data/processed/world_occupations.json'))['rows']}
order = ['Not exposed', 'Minimal', 'Moderate', 'High']
related = lambda x, y: any(R[pos[a], pos[b]] or R[pos[b], pos[a]] for a in occ[x] for b in occ[y])
rows = []
for i, n in enumerate(N):
    o = [j for j in np.argsort(-S[i]) if j != i]
    lower = [j for j in o if order.index(band[N[j]]) < order.index(band[n])][:4]
    keep = {j for j in o[:8]} | set(lower) | {j for j in o if S[i, j] >= 0.6}
    for j in o:
        if j in keep: rows.append({'job': n, 'match': N[j], 'sim': round(float(S[i, j]), 2), 'onet': int(related(n, N[j])), 'zone': zn[n], 'match_zone': zn[N[j]]})
json.dump({'rows': rows}, open('data/processed/nearest_jobs.json', 'w'), separators=(',', ':'))
print(len(rows), 'pairs saved')
