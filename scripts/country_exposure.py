"""Country estimates for the Countries tab.

ILO modelled employment by major occupation group (ILOSTAT EMP_2EMP_SEX_OCU_NB_A, 2025, groups 6 and 9 combined)
is split by the share of each group's ILO-scored occupations at each exposure level (ILO WP140, 2025).
Run from the repository root:  python scripts/country_exposure.py
"""
import json
import pandas as pd

RAW = 'data/raw/ilostat/ilostat_EMP_2EMP_SEX_OCU_NB_A_2025.csv'
LABELS = 'data/raw/ilostat/ilostat_labels_2025.csv'
BAND = {'Exposed: Gradient 4': 'High', 'Exposed: Gradient 3': 'High', 'Exposed: Gradient 2': 'Moderate',
        'Exposed: Gradient 1': 'Moderate', 'Minimal Exposure': 'Minimal', 'Not Exposed': 'Not exposed'}
B = ['High', 'Moderate', 'Minimal', 'Not exposed']
G = ['1', '2', '3', '4', '5', '7', '8', '96']
NAMES = {'1': 'Managers', '2': 'Professionals', '3': 'Technicians & associate professionals', '4': 'Clerical support workers',
         '5': 'Service & sales workers', '7': 'Craft & related trades workers', '8': 'Plant & machine operators, assemblers',
         '96': 'Skilled agricultural + elementary'}
# small states missing from the 1:110m outlines, placed by approximate coordinates (lat, lon)
SMALL = {'BHR': (26.07, 50.55), 'BRB': (13.19, -59.54), 'COM': (-11.7, 43.26), 'CPV': (14.93, -23.51), 'GUM': (13.44, 144.79),
         'HKG': (22.32, 114.17), 'LCA': (13.91, -60.98), 'MAC': (22.2, 113.54), 'MDV': (4.18, 73.51), 'MLT': (35.9, 14.51),
         'MUS': (-20.16, 57.5), 'PYF': (-17.53, -149.57), 'SGP': (1.35, 103.82), 'STP': (0.34, 6.73), 'TON': (-21.14, -175.2),
         'VCT': (13.16, -61.23), 'WSM': (-13.83, -171.76)}

ilo = pd.read_csv('data/processed/ilo_occupations.csv', dtype={'ISCO_08': str})
ilo['g'] = ilo.ISCO_08.str[0]
ilo['band'] = ilo.gradient.map(BAND)
share = {g: (ilo[ilo.g.isin(list(g))] if g == '96' else ilo[ilo.g == g]).band.value_counts(normalize=True) for g in G}
json.dump({'rows': [{'group': g, 'name': NAMES[g], 'n_occ': int((ilo.g.isin(list(g)) if g == '96' else ilo.g == g).sum()),
                     **{'share_' + b: round(float(share[g].get(b, 0)), 4) for b in B}} for g in G]},
          open('data/processed/isco_shares.json', 'w'), separators=(',', ':'))

d = pd.read_csv(RAW)
names = dict(pd.read_csv(LABELS)[['ref_area', 'ref_area.label']].values)
p = d[d.classif1.str.startswith('OCU_ISCO08_')].pivot_table(index='ref_area', columns='classif1', values='obs_value')
rows = []
for a, r in p.iterrows():
    if a.startswith('X') and a != 'X01':
        continue  # regional and income aggregates, except the world
    tot = r['OCU_ISCO08_TOTAL']
    out = {'iso3': 'WLD' if a == 'X01' else a, 'name': names.get(a, a), 'emp_k': round(tot, 1)}
    for b in B:
        out['emp_' + b] = round(sum(r['OCU_ISCO08_' + g] * float(share[g].get(b, 0)) for g in G), 1)
    for g in G:
        out['g' + g] = round(r['OCU_ISCO08_' + g], 1)
    out['high_pct'] = round(out['emp_High'] / tot * 100, 1)
    out['exposed_pct'] = round((out['emp_High'] + out['emp_Moderate']) / tot * 100, 1)
    if a in SMALL:
        out['lat'], out['lon'] = SMALL[a]
    rows.append(out)
json.dump({'rows': rows}, open('data/processed/country_exposure.json', 'w'), separators=(',', ':'))
pd.DataFrame(rows).to_csv('data/processed/country_exposure.csv', index=False)
print(len(rows) - 1, 'countries + world')
