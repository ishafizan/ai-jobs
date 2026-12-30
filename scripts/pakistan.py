"""Pakistan: workers in highly exposed occupations, job by job, and a test of whether Pakistan follows the US projection.

Inputs (survey files are not in the repository; download them from pbs.gov.pk/labour-force-statistics, "Micro data and coding schemes")
  data/raw/pbs/lfs_2024_25.dta    Pakistan Bureau of Statistics, Labour Force Survey 2024-25 (July 2024 to June 2025)
  data/raw/pbs/lfs_2020_21.dta    the same survey, 2020-21
  data/raw/bls/ai-exposure-categories.xlsx, data/raw/crosswalks/   US projection 2025 to 2035 and the official code tables
Pakistan codes occupations in PSCO 2015, which has the same four-digit unit groups as ISCO-08, so every worker gets the exposure level of
their own occupation. No group has to be split.
Employed, 2024-25: worked for pay, in a business or on a family farm, or had a job (questions 5.1 to 5.4), without those who grow food mainly
for their own use (5.10, codes 3 and 4). That is the definition of the published total, 77.2 million; this script gives 77.3.
Ranges are 95% and come from the survey design: enumeration blocks within province and rural or urban area.
The test uses jobs outside farming, as shares of all such jobs, because the two surveys count farm work for own use differently and the
population behind the weights was revised after the 2023 census. Run from the repository root:  python scripts/pakistan.py
"""
import json
import numpy as np, pandas as pd

B = ['High', 'Moderate', 'Minimal', 'Not exposed']; MINN = 30  # fewer people surveyed than this: not shown
BAND = {'Exposed: Gradient 4': 'High', 'Exposed: Gradient 3': 'High', 'Exposed: Gradient 2': 'Moderate', 'Exposed: Gradient 1': 'Moderate', 'Minimal Exposure': 'Minimal', 'Not Exposed': 'Not exposed'}
il = pd.read_csv('data/processed/ilo_occupations.csv', dtype={'ISCO_08': str}); il['c'] = il.ISCO_08.str.zfill(4); il = il.set_index('c'); band = il.gradient.map(BAND)
SUB = {'11': 'Chief executives & senior officials', '12': 'Administrative & commercial managers', '13': 'Production & service managers', '14': 'Shop, hotel & restaurant managers', '21': 'Science & engineering professionals', '22': 'Health professionals', '23': 'Teachers',
       '24': 'Business, finance & marketing professionals', '25': 'IT professionals', '26': 'Legal, social & cultural professionals', '31': 'Science & engineering technicians', '32': 'Health technicians', '33': 'Business, sales & office associates', '34': 'Legal, social & sports associates',
       '35': 'IT & telecom technicians', '41': 'General office clerks & typists', '42': 'Bank, phone & reception clerks', '43': 'Accounts & stock clerks', '44': 'Other clerks', '51': 'Personal service workers', '52': 'Sales workers & shopkeepers', '53': 'Care workers', '54': 'Guards, police & rescue',
       '61': 'Farmers & animal keepers', '62': 'Forestry & fishery workers', '63': 'Subsistence farmers', '71': 'Building trades', '72': 'Metal & machinery trades', '73': 'Handicraft & printing', '74': 'Electrical & electronic trades', '75': 'Food, wood & garment trades', '81': 'Machine operators', '82': 'Assemblers',
       '83': 'Drivers', '91': 'Cleaners & helpers', '92': 'Farm labourers', '93': 'Building, factory & transport labourers', '94': 'Kitchen helpers', '95': 'Street workers', '96': 'Refuse & other elementary workers', '01': 'Armed forces', '02': 'Armed forces', '03': 'Armed forces'}

def rows(name, r): json.dump({'rows': r}, open(f'data/processed/{name}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
def share(d, num, den=None):
    """Weighted share in % with its 95% range (ratio of totals, linearised, blocks within strata)."""
    x = np.ones(len(d)) if den is None else den.values.astype(float); y = num.values.astype(float) * x; w = d.Weights.values; X = (w * x).sum(); R = (w * y).sum() / X
    t = pd.DataFrame({'h': d.st.values, 'p': d.psu.values, 'z': w * (y - R * x) / X}).groupby(['h', 'p']).z.sum().reset_index(); v = 0
    for _, g in t.groupby('h'):
        n = len(g)
        if n > 1: v += n / (n - 1) * ((g.z - g.z.mean()) ** 2).sum()
    s = v ** .5; return 100 * R, 100 * max(0, R - 1.96 * s), 100 * (R + 1.96 * s)

# ---------- 2024-25 ----------
d = pd.read_stata('data/raw/pbs/lfs_2024_25.dta', convert_categoricals=False, columns=['PCode', 'EBCode', 'Weights', 'Province', 'Region', 'S4C5', 'S4C6', 'S4C9', 'S5C1', 'S5C2', 'S5C3', 'S5C4', 'S5C10', 'S5C11', 'S5C12', 'S5C14a', 'S5C14b', 'S7C33', 'S7C43'])
d['psu'] = d.PCode.astype(str) + '|' + d.EBCode.astype(str); d['st'] = d.Province.astype(str) + d.Region.astype(str)
emp = d[(d[['S5C1', 'S5C2', 'S5C3', 'S5C4']] == 1).any(axis=1) & ~d.S5C10.isin([3, 4])].copy(); TOTAL = emp.Weights.sum() / 1e6; assert abs(TOTAL - 77.2) < .3
emp['c'] = emp.S5C12.map(lambda v: '' if pd.isna(v) else f'{int(v):04d}'); emp['band'] = emp.c.map(band); e = emp[emp.band.notna()].copy(); e['hi'] = e.band == 'High'; e['any'] = e.band.isin(['High', 'Moderate'])
def cut(kind, name, g):
    p, lo, hi = share(g, g.hi); return {'kind': kind, 'name': name, 'high_pct': round(p, 1), 'lo': round(lo, 1), 'hi': round(hi, 1), 'any_pct': round(share(g, g['any'])[0], 1), 'workers_pct': round(100 * g.Weights.sum() / e.Weights.sum(), 1), 'n': len(g)}
EDU = [('No schooling', [1]), ('Below primary', [2, 3]), ('Primary (class 5)', [4]), ('Middle (class 8)', [5]), ('Matric (class 10)', [6]), ('Intermediate (class 12)', [7]), ("Bachelor's degree", [8, 9, 10, 11, 12, 13]), ("Master's degree or higher", [14, 15, 16])]
AGES = [(10, 14), (15, 19), (20, 24), (25, 29), (30, 34), (35, 39), (40, 44), (45, 49), (50, 54), (55, 59), (60, 64), (65, 120)]
cuts = [cut('sex', n, e[e.S4C5 == k]) for k, n in ((1, 'Men'), (2, 'Women'))] + [cut('area', n, e[e.Region == k]) for k, n in ((2, 'Towns and cities'), (1, 'Countryside'))]
cuts += sorted([cut('province', n, e[e.Province == k]) for k, n in ((1, 'Khyber Pakhtunkhwa'), (2, 'Punjab & Islamabad'), (3, 'Sindh'), (4, 'Balochistan'))], key=lambda r: -r['high_pct'])
cuts += [cut('edu', n, e[e.S4C9.isin(k)]) for n, k in EDU] + [cut('age', f'{a}-{b}' if b < 100 else '65 and over', e[e.S4C6.between(a, b)]) for a, b in AGES if a > 14]
cuts += [cut('online', n, e[e.S5C14a == k]) for k, n in ((2, 'Work is all online'), (3, 'Partly online'), (1, 'Not online'))] + [cut('online', 'Online freelancers', e[e.S5C14b == 4])]; rows('pak_cuts', cuts)
W = e.Weights.sum(); e['g2'] = e.c.str[:2]; groups = []
for g, q in e.groupby('g2'):
    groups.append({'name': SUB[g], 'code': g, 'per1000': round(1000 * q.Weights.sum() / W, 1), 'women_pct': round(100 * q.Weights[q.S4C5 == 2].sum() / q.Weights.sum(), 1), 'n': len(q), **{'share_' + b: round(q.Weights[q.band == b].sum() / q.Weights.sum(), 4) for b in B}})
rows('pak_groups', groups)
# mean monthly wage of employees by broad group: published, Labour Force Survey 2024-25, Table 46
WAGE = {1: ('Managers', 103268), 2: ('Professionals', 62822), 3: ('Technicians & associates', 57617), 4: ('Clerical workers', 58154), 5: ('Service & sales workers', 41272), 6: ('Farm workers', 36730), 7: ('Craft workers', 31093), 8: ('Machine operators & drivers', 35554), 9: ('Elementary workers', 26786)}
e['p'] = e.S7C43.fillna(e.S7C33 * 30 / 7); emp['p'] = emp.S7C43.fillna(emp.S7C33 * 30 / 7); wq = emp[emp.p > 0]; mine = (wq.p * wq.Weights).sum() / wq.Weights.sum(); assert abs(mine / 39042 - 1) < .01  # the published mean of all employees
rows('pak_pay', [{'group': n, 'wage': w, 'high_pct': round(share(q := e[e.c.str[0] == str(k)], q.hi)[0], 1), 'workers_pct': round(100 * q.Weights.sum() / W, 1)} for k, (n, w) in WAGE.items()])
def median(q): q = q[q.p > 0].sort_values('p'); c = q.Weights.cumsum(); return (int(round(float(q.p.values[np.searchsorted(c.values, c.values[-1] / 2)]), -2)), len(q)) if len(q) else (None, 0)
jobs = []
for j in json.load(open('data/processed/world_occupations.json'))['rows']:
    codes = [x.strip() for x in str(j['isco']).replace('/', ',').split(',')]; q = e[e.c.apply(lambda c: any(c.startswith(x) for x in codes))]; pay, n = median(q)
    jobs.append({'job': j['occupation'], 'pk_title': ' and '.join(il.Title[x].lower() for x in codes if x in il.index), 'pk_n': len(q), 'pk_1000': round(1000 * q.Weights.sum() / W, 1) if len(q) >= MINN else None, 'pk_pay': pay if n >= MINN else None})
rows('pak_jobs', jobs)

# ---------- does Pakistan follow the US projection? ----------
a = pd.read_stata('data/raw/pbs/lfs_2020_21.dta', convert_categoricals=False, columns=['PCode', 'EBCode', 'Weights', 'Province', 'Region', 'S5C8']); a['c'] = a.S5C8.str.strip(); a = a[a.c != ''].copy(); a['psu'] = a.PCode.astype(str) + '|' + a.EBCode.astype(str); a['st'] = a.Province.astype(str) + a.Region.astype(str)
farm = lambda s: s.str[0].eq('6') | s.str[:2].eq('92'); A, E = a[~farm(a.c)].copy(), emp[(emp.c != '') & ~farm(emp.c)].copy(); A['hi'], E['hi'] = A.c.map(band).eq('High'), E.c.map(band).eq('High')
b = pd.read_excel('data/raw/bls/ai-exposure-categories.xlsx', header=1); b.columns = ['title', 'soc', 'e25', 'e35', 'chg', 'pct', 'self', 'open', 'wage', 'edu', 'exp', 'train', 'cat']; b['soc'] = b.soc.astype(str).str.strip(); b = b[b.soc.str.match(r'\d\d-\d{4}$')].drop_duplicates('soc').set_index('soc'); b[['e25', 'e35']] = b[['e25', 'e35']].astype(float)
c = pd.read_excel('data/raw/crosswalks/ISCO_SOC_Crosswalk.xls', sheet_name=0, header=6, dtype=str).iloc[:, [0, 3]]; c.columns = ['isco', 's10']; s = pd.read_excel('data/raw/crosswalks/soc_2010_to_2018_crosswalk.xlsx', header=None, dtype=str).iloc[:, [0, 2]]; s.columns = ['s10', 's18']
c, s = [q.dropna().apply(lambda z: z.str.strip()) for q in (c, s)]; u = c.merge(s, on='s10').drop_duplicates(['isco', 's18']).merge(b[['e25', 'e35']], left_on='s18', right_index=True).groupby('isco')[['e25', 'e35']].sum(); us = (u.e35 / u.e25 - 1) * 100; US = (b.e35.sum() / b.e25.sum() - 1) * 100
t = pd.DataFrame({'s21': A.groupby('c').Weights.sum() / A.Weights.sum() * 1000, 'n21': A.groupby('c').size(), 's25': E.groupby('c').Weights.sum() / E.Weights.sum() * 1000, 'n25': E.groupby('c').size()}).fillna(0).join(us.rename('us')); t['chg'] = (t.s25 / t.s21 - 1) * 100
# codes used only in Pakistan's list have no exposure level and are left out of the test
rho = lambda q: q.us.rank().corr(q.chg.rank()); T = lambda n: t[(t.n21 >= n) & (t.n25 >= n) & t.us.notna() & t.index.isin(il.index)]; q = T(100); boot = [rho(q.sample(frac=1, replace=True, random_state=i)) for i in range(2000)]
test = []
for k, r in q.iterrows(): test.append({'job': il.Title[k], 'us': round(r.us, 1), 'pk': round(r.chg, 1), 's21': round(r.s21, 2), 's25': round(r.s25, 2), 'n21': int(r.n21), 'n25': int(r.n25), 'band': band[k]})
rows('pak_test', test)
desk = ['4131', '4132']; dA, dE = share(A, A.c.isin(desk)), share(E, E.c.isin(desk)); hA, hE = share(A, A.hi), share(E, E.hi); p, lo, hi = share(e, e.hi); G = pd.DataFrame(groups); hv = (G.per1000 * G.share_High); one = lambda k, n: next(r for r in cuts if r['kind'] == k and r['name'] == n)
summ = {'wage_all': 39042, 'high_pct': round(p, 1), 'lo': round(lo, 1), 'hi': round(hi, 1), 'any_pct': round(share(e, e['any'])[0], 1), 'workers_m': round(TOTAL, 1), 'high_m': round(e.Weights[e.hi].sum() / 1e6, 1), 'n': len(e), 'jobs_shown': sum(j['pk_1000'] is not None for j in jobs), 'n_jobs': int(e.c.nunique()), 'no_code_pct': round(100 * (1 - W / emp.Weights.sum()), 1),
        'clerk_share': round(100 * hv[G.code.str[0] == '4'].sum() / hv.sum()), 'prof_share': round(100 * hv[G.code.str[0] == '2'].sum() / hv.sum()), 'farm_pct': round(100 * e.Weights[farm(e.c)].sum() / W, 1), 'women_farm_pct': round(100 * e.Weights[farm(e.c) & (e.S4C5 == 2)].sum() / e.Weights[e.S4C5 == 2].sum(), 1),
        'shop_pct': round(100 * e.Weights[e.c == '5221'].sum() / W, 1), 'online_pct': round(100 * emp.Weights[emp.S5C14a.isin([2, 3])].sum() / emp.Weights[emp.S5C14a.notna()].sum(), 1), 'free_women': round(100 * emp.Weights[(emp.S5C14b == 4) & (emp.S4C5 == 2)].sum() / emp.Weights[emp.S5C14b == 4].sum()), 'free_n': int((emp.S5C14b == 4).sum()), 'free_k': round(emp.Weights[emp.S5C14b == 4].sum() / 1000),
        'rho': round(rho(q), 2), 'rho_lo': round(np.percentile(boot, 2.5), 2), 'rho_hi': round(np.percentile(boot, 97.5), 2), 'test_n': len(q), 'same_pct': round(100 * (np.sign(q.us - US) == np.sign(q.chg)).mean()), 'us_all': round(US, 1), 'rho30': round(rho(T(30)), 2), 'n30': len(T(30)), 'rho200': round(rho(T(200)), 2), 'n200': len(T(200)),
        **{k: round(v * 10, 1) for k, v in zip(('desk21', 'desk21_lo', 'desk21_hi', 'desk25', 'desk25_lo', 'desk25_hi', 'hi21', 'hi21_lo', 'hi21_hi', 'hi25', 'hi25_lo', 'hi25_hi'), dA + dE + hA + hE)}}
rows('pak_sum', [summ])
if __name__ == '__main__':
    print(json.dumps(summ, indent=0)); print(pd.DataFrame(cuts).to_string()); print(G.assign(h=hv).sort_values('h', ascending=False).head(14).to_string()); print(pd.DataFrame(jobs).to_string()); print(q.assign(T=[il.Title[k] for k in q.index]).sort_values('us')[['T', 'us', 'chg', 'n21', 'n25']].round(1).to_string())
    for k in ('4132', '4131', '4223', '4211', '2411', '2512'): print(k, [round(x * 10, 2) for x in share(A, A.c == k)], [round(x * 10, 2) for x in share(E, E.c == k)])
