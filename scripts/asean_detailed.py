"""ASEAN: share of workers in highly exposed occupations from 2-digit occupation data.

Input: ILOSTAT "Employment by sex and occupation - ISCO level 2 (thousands)", annual, exported from the data explorer for
South-Eastern Asia (indicator EMP_TEMP_SEX_OC2_NB_A). Each ISCO-08 2-digit group is split by the share of its ILO-scored
unit groups at each exposure level. The latest labour force survey year is used for each country. Armed forces and workers
not classified are left out. Malaysia is not in this table.
Run from the repository root:  python scripts/asean_detailed.py
"""
import collections
import csv
import glob
import json

SRC = sorted(glob.glob('data/raw/ilo-explorer/EMP_TEMP_SEX_OC2_NB_A*.csv'))[-1]
B = ['High', 'Moderate', 'Minimal', 'Not exposed']
BAND = {'Exposed: Gradient 4': 'High', 'Exposed: Gradient 3': 'High', 'Exposed: Gradient 2': 'Moderate',
        'Exposed: Gradient 1': 'Moderate', 'Minimal Exposure': 'Minimal', 'Not Exposed': 'Not exposed'}
ISO = {'Brunei Darussalam': 'BRN', 'Cambodia': 'KHM', 'Indonesia': 'IDN', "Lao People's Democratic Republic": 'LAO', 'Myanmar': 'MMR',
       'Philippines': 'PHL', 'Singapore': 'SGP', 'Thailand': 'THA', 'Timor-Leste': 'TLS', 'Viet Nam': 'VNM'}
FAM = {'2': 'prof', '3': 'assoc', '4': 'cler', '5': 'serv'}
two, one = collections.defaultdict(list), collections.defaultdict(list)
for r in csv.DictReader(open('data/processed/ilo_occupations.csv', encoding='utf-8')):
    b = BAND[r['gradient']]
    two[r['ISCO_08'][:2]].append(b)
    g = r['ISCO_08'][0]
    one['96' if g in '96' else g].append(b)
S2 = {k: {b: v.count(b) / len(v) for b in B} for k, v in two.items()}
S1 = {k: {b: v.count(b) / len(v) for b in B} for k, v in one.items()}

data = collections.defaultdict(dict)
names, flags = {}, collections.Counter()
for r in csv.DictReader(open(SRC, encoding='utf-8-sig')):
    if r['sex.label'] != 'Total' or not r['source.label'].startswith('LFS') or 'ISCO-08' not in r['classif1.label'] or not r['obs_value']:
        continue
    label = r['classif1.label'].split(': ', 1)[1]
    code = 'T' if label == 'Total' else label.split(' - ')[0]
    k = (r['ref_area.label'], r['time'])
    data[k][code] = float(r['obs_value'])
    flags[k] += r['obs_status.label'] == 'Unreliable'
    if ' - ' in label:
        names[code] = label.split(' - ', 1)[1]
countries, groups = [], []
for c, iso in ISO.items():
    y = max(t for n, t in data if n == c)
    d = data[(c, y)]
    k = {g: v for g, v in d.items() if g in S2}
    tot = sum(k.values())
    hi = {g: v * S2[g]['High'] for g, v in k.items()}
    row = {'iso3': iso, 'name': 'Lao PDR' if iso == 'LAO' else c, 'year': int(y), 'emp_k': round(d['T'], 1), 'classified_k': round(tot, 1),
           'high_pct': round(sum(hi.values()) / tot * 100, 1), 'any_pct': round(sum(v * (S2[g]['High'] + S2[g]['Moderate']) for g, v in k.items()) / tot * 100, 1),
           'broad_pct': round(sum(v * S1['96' if g[0] in '96' else g[0]]['High'] for g, v in k.items()) / tot * 100, 1),
           'n_groups': len(k), 'n_unreliable': flags[(c, y)]}
    for d1, f in FAM.items():
        row[f] = round(sum(v for g, v in hi.items() if g[0] == d1) / tot * 100, 2)
    assert abs(sum(row[f] for f in FAM.values()) - row['high_pct']) < 0.1
    countries.append(row)
    for g in sorted(k, key=lambda g: -hi[g])[:10]:
        if hi[g] > 0:
            groups.append({'iso3': iso, 'code': g, 'name': names[g], 'workers_k': round(k[g], 1), **{'share_' + b: round(S2[g][b], 4) for b in B}})
countries.sort(key=lambda r: -r['high_pct'])
countries.append({'iso3': 'MYS', 'name': 'Malaysia', 'year': None, 'high_pct': None})
json.dump({'rows': countries}, open('data/processed/asean_detailed.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump({'rows': groups}, open('data/processed/asean_groups.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if __name__ == '__main__':
    for r in countries:
        print(r)
