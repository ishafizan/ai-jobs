"""Add II scores (from ii_compute.py) to the published occupation file used by the dashboard."""
import json, math, pandas as pd
d = json.load(open('data/processed/world_occupations.json'))
x = pd.read_csv('data/ii/ii_scores.csv').set_index('occupation')
r1 = lambda v: None if v is None or (isinstance(v, float) and math.isnan(v)) else round(float(v), 1)
for r in d['rows']:
    s = x.loc[r['occupation']]
    r['ii_build'], r['ii_assure'] = r1(s['ii_build']), r1(s['ii_assure'])
    for c in ['B1','B2','B3','B4','B5','B6','A1','A2','A3','A4','A5','A6']:
        r['ii_' + c.lower()] = r1(s.get(c))
json.dump(d, open('data/processed/world_occupations.json', 'w'), separators=(',', ':'))
pd.DataFrame(d['rows']).to_csv('data/processed/world_occupations.csv', index=False)
print('merged', len(d['rows']))
