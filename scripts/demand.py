"""Jobs in demand -> data/processed/demand_us.json, demand_my.json, demand_ii.json, demand_fields.json, demand_cn.json, demand_hot.json,
demand_facts.json. Run from the repository root, after field_adverts.py.

United States: 41 jobs pass the forecast rule (growth to 2035 at least twice the average, yearly openings in the top third, pay at or above the
middle worker's pay). chance: a model fitted on the official forecasts of 2010, 2012 and 2014 and checked against real 2025 jobs on jobs it had not seen.
Adverts: two sources, each compared with its own all-jobs average, never with each other.
  job    open adverts for the job, 12 weeks to 30 November 2026 against a year earlier (Revelio Labs; all adverts -6.4%)
  sector index for the sector that holds the job, 13 weeks to 4 December 2026 against a year earlier (Indeed Hiring Lab, CC BY 4.0). Broader than the job.
  5 points above the average = ahead, 5 below = behind. The 5 points are a choice, not a test.
Malaysia: adverts by job group (MASCO 2020, 4 digits), DOSM, Q3 2025 and Q3 2026, in thousands, read from the department's public charts.
  Earlier quarters are not used: the total doubled between Q2 and Q3 2025, which looks like a change in collection.
  The chart rounds to 100 adverts, so growth has a range. rising = the whole range is above the average, average = the range holds the average,
  slower = between zero and the average, falling = the whole range is below zero, flat = the range holds zero.
Six countries by field: the same sector index for the US, the UK, Canada, Australia, Germany and France, each field against all adverts in its country.
Hottest jobs for 2027 (demand_hot): the 41 US jobs against five tests, counted, not weighted. 1 US forecast (all 41 pass), 2 US adverts for the job,
3 US adverts for its field, 4 Malaysia: on the critical list and adverts rising, 5 its field is ahead in at least four of the six countries and behind in none.
An empty test means that no figure was found. Jobs with three or more passes are listed, by passes and then by chance.
China: a reading of degree changes, the 2026-2030 plan and graduate results. No advert figures. The verdicts are this project's own.
"""
import csv, json
from pathlib import Path
D, OUT = Path('data/demand'), Path('data/processed'); rd = lambda f: list(csv.DictReader(open(f, encoding='utf-8')))
save = lambda n, rows: (OUT / f'{n}.json').write_text(json.dumps({'rows': rows}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
US_ALL_JOB, MY25, MY26 = -6.4, 588.1, 654.655; MY_ALL = (MY26 / MY25 - 1) * 100
O = {r['soc']: r for r in json.loads((OUT / 'outlook.json').read_text(encoding='utf-8'))['rows']}
I = {r['ISCO_08']: r for r in rd(OUT / 'ilo_occupations.csv')}; W = {str(r['isco']): r['band'] for r in json.loads((OUT / 'world_occupations.json').read_text(encoding='utf-8'))['rows']}
FA = rd(D / 'field_adverts.csv'); S = {r['field']: float(r['yoy']) for r in FA if r['iso3'] == 'USA'}
side = lambda v: '' if v is None else 'ahead' if v >= 5 else 'behind' if v <= -5 else 'level'

us = []
for r in rd(D / 'us_picks.csv'):
    o = O[r['soc']]; a = float(r['job_adverts_yoy']) - US_ALL_JOB if r['job_adverts_yoy'] else None; b = S[r['sector']] - S['ALL'] if r['sector'] else None; s = {side(a), side(b)} - {''}
    v = 'none' if not s else 'rising' if s == {'ahead'} else 'mixed' if {'ahead', 'behind'} <= s else 'partly' if 'ahead' in s else 'falling' if 'behind' in s else 'level'
    us.append(dict(soc=r['soc'], job=r['job'], chance=int(r['chance']), forecast=o['pct'], openings=o['open'], pay=o['pay'], edu=o['edu'], level=o['level'], was=float(r['was_2023_25']),
                   job_gap=None if a is None else round(a, 1), sector=r['sector'], sector_gap=None if b is None else round(b, 1), sources=len([x for x in (a, b) if x is not None]), verdict=v))
us.sort(key=lambda r: (['rising', 'partly', 'mixed', 'level', 'falling', 'none'].index(r['verdict']), -r['chance'], -r['forecast']))

# MASCO group -> ISCO-08 group where the codes differ; '' = same code
ISCO = {'1121': '1120', '2524': '2120', '2531': '2529', '1511': '1330', '2543': '2166', '3641': '3434'}
CRIT_NOT = {'1323', '2421', '4132', '7411', '3641', '7127'}  # groups read here that are not on the 2024/2025 critical occupations list
my = []
for r in rd(D / 'my_adverts.csv'):
    a, b = float(r['q3_2025_k']), float(r['q3_2026_k']); e = 0 if len(r['q3_2025_k'].split('.')[1]) == 3 else .05; i = I.get(ISCO.get(r['masco'], r['masco']))
    g, lo, hi = ((y / x - 1) * 100 for x, y in ((a, b), (a + e, b - e), (a - e, b + e))); sc = round(float(i['mean']), 2)
    my.append(dict(masco=r['masco'], job=r['name'], q25=round(a * 1000), q26=round(b * 1000), growth=round(g), lo=round(lo), hi=round(hi), dir='rising' if lo > MY_ALL else 'falling' if hi < 0 else 'slower' if lo > 0 and hi < MY_ALL else 'average' if lo > 0 else 'flat',
                   critical=int(r['masco'] not in CRIT_NOT), isco=ISCO.get(r['masco'], r['masco']), exposure=sc, big=int(a >= 1)))
my.sort(key=lambda r: -r['growth'])

# jobs halfway or more to AI engineering (II-Build 50 or more) that have a Malaysian advert figure
PAIR = {'15-1251': '2514', '17-2071': '2151', '17-2072': '2152', '11-3021': '1511', '17-2051': '2142', '15-1252': '2512', '15-2051': '2524', '17-2141': '2144', '15-1211': '2511', '17-2112': '2141', '15-1212': '2531', '15-1244': '2522', '15-1241': '2523'}
M = {r['masco']: r for r in my}; ii = []
for s, m in PAIR.items():
    o, g = O[s], M[m]
    if o['ii_build'] in (None, '') or float(o['ii_build']) < 50: print('left out', o['job'], o['ii_build']); continue
    ii.append(dict(job=o['own'] or o['job'], ii_build=round(float(o['ii_build'])), forecast=o['pct'], level=o['level'], my_group=g['job'], my_growth=g['growth'], my_dir=g['dir'], my_q26=g['q26']))
both = {'11-3031': '1211', '17-2141': '2144', '17-2112': '2141', '17-2071': '2151', '11-9021': '1323', '13-1111': '2421', '47-2111': '7411'}  # rising US picks with a Malaysian group of the same kind
for r in us: m = M.get(both.get(r['soc'])); r['my_growth'] = m['growth'] if m else None; r['both'] = int(bool(m and r['verdict'] == 'rising' and r['sources'] == 2 and m['dir'] == 'rising' and m['critical']))
ii.sort(key=lambda r: -r['ii_build'])

# fields in ten countries; gap = points above or below all adverts in the same country
ALL = {r['iso3']: float(r['yoy']) for r in FA if r['field'] == 'ALL'}; NAME = {'IT Infrastructure, Operations & Support': 'IT operations & support', 'IT Systems & Solutions': 'IT systems', 'Scientific Research & Development': 'Scientific research', 'Loading & Stocking': 'Warehouse work', 'Logistic Support': 'Logistics', 'Education & Instruction': 'Teaching', 'Social Science': 'Social science & psychology'}
nm = lambda t: NAME.get(t) or (t[0] + t[1:].lower())
fields = [dict(iso3=r['iso3'], field='ALL' if r['field'] == 'ALL' else nm(r['field']), yoy=float(r['yoy']), gap=round(float(r['yoy']) - ALL[r['iso3']], 1), side=side(float(r['yoy']) - ALL[r['iso3']])) for r in FA]
by = {}
for r in fields:
    if r['field'] != 'ALL': by.setdefault(r['field'], []).append(r)
wide = lambda a, b: [k for k, v in by.items() if len(v) >= 4 and sum(x['side'] == a for x in v) >= 4 and not any(x['side'] == b for x in v)]
up, down = wide('ahead', 'behind'), wide('behind', 'ahead')
for r in fields: r['wide'] = 'up' if r['field'] in up else 'down' if r['field'] in down else ''

MYG = {'11-3031': '1211', '13-1111': '2421', '11-9021': '1323', '17-2112': '2141', '17-2141': '2144', '29-1123': '2264', '49-9041': '7233', '17-2071': '2151', '15-2051': '2524', '47-2111': '7411', '49-9021': '7127', '15-1252': '2512',
       '15-1212': '2531', '11-2021': '1221', '29-1171': '2221', '15-1211': '2511', '17-2051': '2142', '11-3021': '1511', '19-5011': '2263', '13-1161': '2431', '11-3071': '1324', '35-1011': '3641', '49-3042': '7233'}  # US job -> Malaysian group of the same kind
yn = lambda v: '' if v is None else 'yes' if v else 'no'; hot = []
for r in us:
    g = M.get(MYG.get(r['soc']))
    t = dict(t1='yes', t2=yn(None if r['job_gap'] is None else r['job_gap'] >= 5), t3=yn(None if r['sector_gap'] is None else r['sector_gap'] >= 5), t4=yn(None if g is None else bool(g['critical'] and g['dir'] == 'rising')), t5=yn(nm(r['sector']) in up if r['sector'] else None))
    hot.append(dict(job=r['job'], chance=r['chance'], level=r['level'], edu=r['edu'], passes=sum(v == 'yes' for v in t.values()), known=sum(v != '' for v in t.values()), my_growth=g['growth'] if g else None, **t))
hot.sort(key=lambda r: (-r['passes'], -r['chance'], r['job'])); HOT = [r for r in hot if r['passes'] >= 3]

cn = [dict(zip(('group', 'courses', 'plan', 'graduates', 'reading'), r)) for r in [
    ('Robots and automation: build, install, maintain', 'More', 'Yes', 'Good', 'All three agree'), ('Power and energy: grid, storage, hydrogen', 'More', 'Yes', 'Good', 'All three agree'), ('Chips: design and making', 'More', 'Yes', 'Good', 'All three agree'),
    ('Electric and smart vehicles', 'Not checked', 'Yes', 'Good', 'Likely'), ('AI engineers', 'Most new courses', 'Yes', 'Average, crowded', 'Mixed'), ('Drones, brain-computer links, making things with biology', 'New', 'Yes', 'No figures yet', 'Too early to say'),
    ('General IT administration, marketing, public administration, design', 'Fewer', 'No', 'Not checked', 'Shrinking supply of courses')]]

rank = lambda v: [sum(i for i, y in enumerate(sorted(v)) if y == z) / v.count(z) for z in v]
def corr(x, y): x, y = rank(x), rank(y); a, b = sum(x) / len(x), sum(y) / len(y); return sum((p - a) * (q - b) for p, q in zip(x, y)) / (sum((p - a) ** 2 for p in x) * sum((q - b) ** 2 for q in y)) ** .5
big = [r for r in my if r['big']]; n = lambda R, k, v: len([r for r in R if r[k] == v])
facts = dict(us_n=len(us), us_rising=n(us, 'verdict', 'rising'), us_two=len([r for r in us if r['verdict'] == 'rising' and r['sources'] == 2]), us_one=len([r for r in us if r['verdict'] == 'rising' and r['sources'] == 1]), us_falling=n(us, 'verdict', 'falling'), us_none=n(us, 'verdict', 'none'), us_exp=round(sum(r['chance'] for r in us) / 100),
             us_any=36, us_mean=round(sum(r['chance'] for r in us) / len(us)), both_n=n(us, 'both', 1), us_cool=len([r for r in us if r['verdict'] == 'rising' and r['level'] == 'cool']), my_hot=len([r for r in big if r['critical'] and r['dir'] == 'rising']), my_all=round(MY_ALL, 1), my_n=len(my), my_big=len(big), my_rho=round(corr([r['exposure'] for r in big], [r['growth'] for r in big]), 2),
             us_rho=round(corr([r['exposure'] for r in O.values()], [r['pct'] for r in O.values()]), 2), us_jobs=len(O), ii_n=len(ii), ii_rising=n(ii, 'my_dir', 'rising'), ii_shrink=len([r for r in ii if r['forecast'] < 0]), wide_up=len(up), wide_down=len(down), hot_n=len(HOT), hot_all=sum(r['passes'] == 5 for r in hot), hot_four=sum(r['passes'] == 4 for r in hot))
for k, v in dict(demand_us=us, demand_my=my, demand_ii=ii, demand_fields=fields, demand_cn=cn, demand_hot=HOT, demand_facts=[facts]).items(): save(k, v)
if __name__ == '__main__':
    print(facts); print(up, down); [print(r['passes'], r['known'], r['chance'], r['job'], r['t2'], r['t3'], r['t4'], r['t5'], r['level'], r['edu'], sep=' | ') for r in hot]; [print(r) for r in ii]; [print(r['growth'], r['dir'], r['q26'], r['exposure'], r['critical'], r['job']) for r in my]
