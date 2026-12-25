"""Singapore: employed residents by detailed occupation, split by AI exposure level.

Input: Ministry of Manpower table mrsd_69 (Comprehensive Labour Force Survey, June 2025), 2-digit SSOC 2024 groups.
SSOC follows ISCO-08, so each group is split by the share of its ILO-scored ISCO-08 unit groups at each exposure level.
Groups whose content differs from the ISCO group with the same code list their ISCO unit groups below.
Run from the repository root:  python scripts/sg_workers.py
"""
import collections
import csv
import json
import openpyxl

SRC = 'data/raw/mom/mrsd_69_Emp_Res_DetailedOcc_Sex.xlsx'
YEAR = '2025'
B = ['High', 'Moderate', 'Minimal', 'Not exposed']
BAND = {'Exposed: Gradient 4': 'High', 'Exposed: Gradient 3': 'High', 'Exposed: Gradient 2': 'Moderate',
        'Exposed: Gradient 1': 'Moderate', 'Minimal Exposure': 'Minimal', 'Not Exposed': 'Not exposed'}
# SSOC 2024 groups that hold different occupations from the ISCO-08 group with the same number
SPECIAL = {
    '23': ['2310', '2320', '2330', '2341', '2351', '2352', '2359'],   # preschool teachers and tutors are in SSOC 36
    '33': ['3312', '3313', '3315', '3321', '3322', '3323', '3331', '3332', '3333', '3334', '3339', '3343', '3351', '3355', '3359'],
    # SSOC 33 has no securities dealers, statistical associates or legal and medical secretaries; 3343 stands for SSOC 3349
    '36': ['2342', '2353', '2354', '2355', '2359'],                   # preschool teachers, private tutors, instructors
    '39': ['3413'], '40': ['3341']}
BROAD = {'59': '5'}                                                    # n.e.c.: the whole major group
SHORT = {'11': 'Legislators, senior officials & chief executives', '35': 'ICT technicians', '25': 'ICT professionals',
         '34': 'Legal, social & cultural associates', '31': 'Science & engineering associates', '32': 'Health associates',
         '24': 'Business professionals', '33': 'Business associates', '36': 'Preschool teachers, tutors & instructors', '39': 'Other associate professionals',
         '26': 'Legal, social & cultural professionals', '14': 'Hospitality & retail managers', '13': 'Production & services managers',
         '71': 'Building trades workers', '73': 'Precision & printing trades workers', '75': 'Food, wood & garment trades workers',
         '96': 'Waste & other elementary workers', '61': 'Agricultural & fishery workers', '43': 'Accounting, finance & stock clerks',
         '41': 'General office clerks & secretaries', '42': 'Customer service clerks & tellers'}

ilo = {r['ISCO_08']: BAND[r['gradient']] for r in csv.DictReader(open('data/processed/ilo_occupations.csv', encoding='utf-8'))}


def shares(code, special=True):
    if special and code in SPECIAL:
        units = SPECIAL[code]
    elif code in BROAD:
        units = [k for k in ilo if k.startswith(BROAD[code])]
    else:
        units = [k for k in ilo if k[:2] in (('61', '62') if code == '61' else (code,))] or [k for k in ilo if k[0] == code[0]]
    n = collections.Counter(ilo[u] for u in units)
    return {b: n[b] / len(units) for b in B}, len(units)


def read():
    ws = openpyxl.load_workbook(SRC, data_only=True).active
    g = [r for r in ws.iter_rows(values_only=True) if any(c is not None for c in r)]
    head = next(r for r in g if any(str(c).strip() == YEAR for c in r if c is not None))
    col = next(i for i, c in enumerate(head) if str(c).strip() == YEAR)
    out, sex = collections.OrderedDict(), None
    for r in g[g.index(head) + 1:]:
        if r[1] is None or not isinstance(r[col], (int, float)):
            continue  # title, source and note lines
        sex = {'Total': 'all', 'Male': 'men', 'Female': 'women'}.get(str(r[0]).strip(), sex) if r[0] else sex
        out.setdefault(str(r[1]).strip(), {})[sex] = float(r[col])
    return out


data = read()
total = data.pop('Total')
rows = []
for label, v in data.items():
    code = 'X' if label.startswith('X') else label[:2]
    name = SHORT.get(code) or label.split(' ', 1)[1]
    name = name if code in SHORT else name[0] + name[1:].lower()
    s, n = (None, 0) if code == 'X' else shares(code)
    row = {'code': code, 'name': 'Workers not elsewhere classified' if code == 'X' else name, 'mom_label': label, 'n_occ': n,
           **v, **{'share_' + b: (round(s[b], 4) if s else None) for b in B}}
    rows.append(row)
for k in ('all', 'men', 'women'):
    assert abs(sum(r[k] for r in rows) - total[k]) < 1.5, (k, sum(r[k] for r in rows), total[k])
json.dump({'rows': rows}, open('data/processed/sg_workers.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

if __name__ == '__main__':
    for k in ('all', 'men', 'women'):
        c = [r for r in rows if r['code'] != 'X']
        base = sum(r[k] for r in c)
        hi, mo = (sum(r[k] * r['share_' + b] for r in c) for b in ('High', 'Moderate'))
        print(k, total[k], 'classified', round(base, 1), 'high', round(hi, 1), f'{hi / base:.1%}', 'any', f'{(hi + mo) / base:.1%}', '| of all', f'{hi / total[k]:.1%}')
    raw = sum(r['all'] * shares(r['code'], False)[0]['High'] for r in rows if r['code'] != 'X')
    one = json.load(open('data/processed/isco_shares.json'))['rows']
    one = {g: r['share_High'] for r in one for g in r['group']}
    broad = sum(r['all'] * one[r['code'][0]] for r in rows if r['code'] != 'X')
    b = sum(r['all'] for r in rows if r['code'] != 'X')
    print('codes taken at face value', f'{raw / b:.1%}', '| 8 broad groups, same residents', f'{broad / b:.1%}')
    hs = sorted((r for r in rows if r['code'] != 'X'), key=lambda r: -r['all'] * r['share_High'])
    for r in hs[:20]:
        print(r['code'], r['name'], r['all'], round(r['all'] * r['share_High'], 1), r['share_High'], r['share_Moderate'], r['n_occ'])
