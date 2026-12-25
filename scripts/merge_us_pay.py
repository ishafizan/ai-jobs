"""Add US median annual pay to the 76 world occupations.

Input: BLS Occupational Employment and Wage Statistics, May 2025, national file (data/raw/bls/oesm25nat.zip,
from bls.gov/oes/tables.htm). Pay is A_MEDIAN for the row's SOC code. "Loan officers & clerks" covers two SOC codes and
takes the average of their medians weighted by employment, which is an approximation.
Run from the repository root:  python scripts/merge_us_pay.py
"""
import csv
import io
import json
import zipfile
import openpyxl

z = zipfile.ZipFile('data/raw/bls/oesm25nat.zip')
name = next(n for n in z.namelist() if n.endswith('.xlsx'))
it = openpyxl.load_workbook(io.BytesIO(z.read(name)), data_only=True).worksheets[0].iter_rows(values_only=True)
head = next(it)
bls = {}
for r in it:
    d = dict(zip(head, r))
    bls.setdefault(d['OCC_CODE'], d)


def pay(soc):
    c = [bls[s] for s in soc.split(', ')]
    assert all(isinstance(x['A_MEDIAN'], (int, float)) for x in c), soc
    return round(sum(x['A_MEDIAN'] * x['TOT_EMP'] for x in c) / sum(x['TOT_EMP'] for x in c), -1)


P = 'data/processed/world_occupations'
d = json.load(open(P + '.json', encoding='utf-8'))
for r in d['rows']:
    r['us_median_pay'] = int(pay(r['soc']))
json.dump(d, open(P + '.json', 'w', encoding='utf-8'), separators=(',', ':'), ensure_ascii=False)
by = {r['occupation']: r['us_median_pay'] for r in d['rows']}
rows = list(csv.DictReader(open(P + '.csv', encoding='utf-8')))
for r in rows:
    r['us_median_pay'] = by[r['occupation']]
with open(P + '.csv', 'w', newline='', encoding='utf-8') as f:
    w = csv.DictWriter(f, rows[0].keys(), lineterminator='\n')
    w.writeheader()
    w.writerows(rows)
ref = {'us_median_all': bls['00-0000']['A_MEDIAN'], 'us_mean_all': bls['00-0000']['A_MEAN'], 'period': 'May 2025'}
json.dump({'rows': [ref]}, open('data/processed/us_pay_ref.json', 'w'), separators=(',', ':'))
print(len(by), 'occupations;', ref)
