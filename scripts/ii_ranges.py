"""Score ranges and skills map for the AI readiness index -> data/processed/ii_ranges.json, ii_axes.json

Ranges: each track's six weights are moved at random by up to 25% either way, 2,000 times (seed 42, as in
ii_sensitivity.py), and every job is scored again. lo and hi hold the middle 95% of those scores. They show how much
a score depends on the weights. They do not cover errors in the source ratings.
Map: principal component analysis (PCA) on the eight skill criteria (B1-B4, A1-A4), each standardised. The two
head-start signals are left out, so the map is about skills only.
"""
import json
import numpy as np, pandas as pd

d = pd.read_csv('data/ii/ii_scores.csv')
d.columns = [c.split(' ')[0] if c[:2] in ('B1','B2','B3','B4','B5','B6','A1','A2','A3','A4','A5','A6') else c for c in d.columns]
d = d.dropna(subset=['B1']).reset_index(drop=True)
occ = 'occupation' if 'occupation' in d else 'Occupation'
p = json.load(open('data/ii/ii_params.json'))
rng = np.random.default_rng(42)
rows = [{'occupation': n} for n in d[occ]]
for tr, pre in (('build', 'B'), ('assure', 'A')):
    cols = [f'{pre}{k}' for k in range(1, 7)]
    W, X = np.array([p['weights'][tr][c] for c in cols], float), d[cols].values
    M = W * rng.uniform(0.75, 1.25, (2000, 6)); M = M / M.sum(1, keepdims=True) * 100
    S = X @ M.T / 10; lo, hi = np.percentile(S, [2.5, 97.5], axis=1); base = X @ W / 10
    for i, r in enumerate(rows):
        r[tr], r[tr + '_lo'], r[tr + '_hi'] = (round(float(v), 1) for v in (base[i], lo[i], hi[i]))
        r[tr + '_side'] = 'above' if lo[i] >= 50 else 'below' if hi[i] < 50 else 'too close'
skills = [f'B{k}' for k in range(1, 5)] + [f'A{k}' for k in range(1, 5)]
Z = d[skills].values; Z = (Z - Z.mean(0)) / Z.std(0)
u, s, vt = np.linalg.svd(Z, full_matrices=False); share = s ** 2 / (s ** 2).sum()
if vt[0].sum() < 0: vt[0] *= -1
if vt[1][skills.index('B3')] < 0: vt[1] *= -1
P = Z @ vt[:2].T
for i, r in enumerate(rows): r['pc1'], r['pc2'] = round(float(P[i, 0]), 3), round(float(P[i, 1]), 3)
B, A = np.array([r['build'] for r in rows]), np.array([r['assure'] for r in rows])
names = {'B1': 'Programming', 'B2': 'Maths', 'B3': 'Computing', 'B4': 'Data work', 'A1': 'Law and rules', 'A2': 'Compliance checks', 'A3': 'Judgement', 'A4': 'Documentation'}
meta = {'pc1_share': round(float(share[0]), 3), 'pc2_share': round(float(share[1]), 3),
        'pc1_vs_sum': round(float(np.corrcoef(P[:, 0], A + B)[0, 1]), 2), 'pc2_vs_diff': round(float(np.corrcoef(P[:, 1], B - A)[0, 1]), 2),
        'arrows': [{'name': names[c], 'x': round(float(vt[0][i]), 3), 'y': round(float(vt[1][i]), 3)} for i, c in enumerate(skills)]}
json.dump({'rows': rows}, open('data/processed/ii_ranges.json', 'w'), indent=0)
axes = [{**a, **{k: v for k, v in meta.items() if k != 'arrows'}} for a in meta['arrows']]
json.dump({'rows': axes}, open('data/processed/ii_axes.json', 'w'), indent=0)
print(json.dumps(meta)); print({t: [r['occupation'] for r in rows if r[t + '_side'] == 'too close'] for t in ('build', 'assure')})
