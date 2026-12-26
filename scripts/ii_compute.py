"""II, version 2, for the dashboard's 76 jobs. Method: see ii_model.py.

-> data/ii/ii_scores.csv, data/ii/ii_params.json; adds the scores to data/processed/world_occupations.json and .csv;
-> data/processed/ii_ranges.json (score ranges and skills map) and ii_axes.json (the map's directions).
Skills map: principal component analysis (PCA) on the eight skill criteria, each standardised.
"""
import json, sys
import numpy as np, pandas as pd
sys.path.insert(0, 'scripts')
from occ_map import OCC
import ii_model as M

groups = {o[0]: sorted({c for s in o[3] for c in M.onet(s)}) for o in OCC}; none = [n for n, c in groups.items() if not c]; print('no O*NET ratings:', none)
groups = {n: c for n, c in groups.items() if c}; s, r = M.scores(groups), M.ranges(groups); CR = [k for t in M.CRIT for k in M.CRIT[t]]
out = s.join(r); out.insert(0, 'onet_codes', [' '.join(c) for c in groups.values()]); out.to_csv('data/ii/ii_scores.csv', index_label='occupation')
json.dump(M.params(), open('data/ii/ii_params.json', 'w'), indent=1)

f = 'data/processed/world_occupations.json'; d = json.load(open(f))
for q in d['rows']:
    for k in [k for k in q if k.startswith('ii_')]: del q[k]
    n = q['occupation']; has = n in s.index
    for k in ('ii_build', 'ii_assure'): q[k] = float(s[k][n]) if has else None
    for c in CR: q['ii_' + c.lower()] = round(float(s[c][n]), 1) if has else None
json.dump(d, open(f, 'w'), separators=(',', ':')); pd.DataFrame(d['rows']).to_csv('data/processed/world_occupations.csv', index=False)

Z = s[CR].values; Z = (Z - Z.mean(0)) / Z.std(0); _, sv, vt = np.linalg.svd(Z, full_matrices=False); share = sv ** 2 / (sv ** 2).sum()
if vt[0].sum() < 0: vt[0] *= -1
if vt[1][CR.index('B3')] < 0: vt[1] *= -1
P = Z @ vt[:2].T; B, A = s.ii_build.values, s.ii_assure.values
rows = [{'occupation': n, **{k: v for t in ('build', 'assure') for k, v in ((t, float(s['ii_' + t][n])), (t + '_lo', float(r[t + '_lo'][n])), (t + '_hi', float(r[t + '_hi'][n])), (t + '_side', r[t + '_side'][n]))},
         'pc1': round(float(P[i, 0]), 3), 'pc2': round(float(P[i, 1]), 3)} for i, n in enumerate(s.index)]
json.dump({'rows': rows}, open('data/processed/ii_ranges.json', 'w'), indent=0)
names = {'B1': 'Programming', 'B2': 'Maths', 'B3': 'Computing', 'B4': 'Data work', 'A1': 'Law and rules', 'A2': 'Compliance checks', 'A3': 'Judgement', 'A4': 'Documentation'}
meta = {'pc1_share': round(float(share[0]), 3), 'pc2_share': round(float(share[1]), 3), 'pc1_vs_sum': round(float(np.corrcoef(P[:, 0], A + B)[0, 1]), 2), 'pc2_vs_diff': round(float(np.corrcoef(P[:, 1], B - A)[0, 1]), 2)}
json.dump({'rows': [{'name': names[c], 'x': round(float(vt[0][i]), 3), 'y': round(float(vt[1][i]), 3), **meta} for i, c in enumerate(CR)]}, open('data/processed/ii_axes.json', 'w'), indent=0)
print({t: {k: round(float(100 * w), 1) for k, w in zip(M.CRIT[t], M.WEIGHTS[t])} for t in M.CRIT}); print({t: [M.TITLE[c] for c in M.TARGET[t]] for t in M.CRIT}); print(meta)
for t in ('build', 'assure'): print(t, r[t + '_side'].value_counts().to_dict(), s.sort_values('ii_' + t, ascending=False)['ii_' + t].head(10).to_dict())
