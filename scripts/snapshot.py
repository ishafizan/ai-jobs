"""Keep a dated record of every job's scores, and compare two records.

python3 scripts/snapshot.py save [YYYY-MM-DD]      -> data/history/<date>.csv and <date>.json (never overwrites)
python3 scripts/snapshot.py compare <date> <date>  -> what moved between two records

Run "save" after each data update. A score moves when a source publishes new data or when the method changes,
so each record also stores the sources and the II weights it was built from. Compare records made with
different weights with care: the change may come from the method, not from the jobs.
"""
import csv, datetime, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
HIST = ROOT / 'data' / 'history'
FIELDS = ['occupation', 'group', 'band', 'ilo_score', 'ms_score', 'wef', 'us_median_pay', 'ii_build', 'ii_assure', 'rank_build', 'rank_assure']
SOURCES = {
    'exposure': 'ILO Working Paper 140 (2025)',
    'chatbot use': 'Microsoft, Working with AI (2025)',
    'skills': 'O*NET 31.1',
    'employers': 'WEF Future of Jobs Report 2025',
    'salary': 'BLS OEWS May 2025',
}


def save(date):
    rows = json.load(open(ROOT / 'data/processed/world_occupations.json', encoding='utf-8'))['rows']
    for key in ('ii_build', 'ii_assure'):
        order = sorted((r[key] for r in rows if r[key] is not None), reverse=True)
        for r in rows:
            r['rank_' + key[3:]] = None if r[key] is None else 1 + order.index(r[key])
    params = json.load(open(ROOT / 'data/ii/ii_params.json', encoding='utf-8'))
    HIST.mkdir(parents=True, exist_ok=True)
    out = HIST / f'{date}.csv'
    if out.exists():
        sys.exit(f'{out} already exists; records are never overwritten')
    with open(out, 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, FIELDS, extrasaction='ignore')
        w.writeheader()
        w.writerows(rows)
    about = {'date': date, 'jobs': len(rows), 'sources': SOURCES, 'ii_weights': params.get('weights', params)}
    json.dump(about, open(HIST / f'{date}.json', 'w', encoding='utf-8'), indent=1)
    print('saved', out.relative_to(ROOT), len(rows), 'jobs')


def compare(a, b):
    def load(d):
        return {r['occupation']: r for r in csv.DictReader(open(HIST / f'{d}.csv', encoding='utf-8'))}
    A, B = load(a), load(b)
    wa, wb = (json.load(open(HIST / f'{d}.json', encoding='utf-8')) for d in (a, b))
    for k in wb['sources']:
        if wa['sources'].get(k) != wb['sources'][k]:
            print(f"source changed: {k}: {wa['sources'].get(k)} -> {wb['sources'][k]}")
    if wa['ii_weights'] != wb['ii_weights']:
        print('II weights changed: differences below may come from the method')
    for n in sorted(set(A) ^ set(B)):
        print('only in', a if n in A else b, ':', n)
    moved = 0
    for n in A:
        if n in B:
            d = [f'{k} {A[n][k] or "none"} -> {B[n][k] or "none"}' for k in FIELDS[2:] if A[n][k] != B[n][k]]
            if d:
                moved += 1
                print(f'{n}: ' + '; '.join(d))
    print(moved, 'jobs moved')


if __name__ == '__main__':
    if sys.argv[1:2] == ['save']:
        save(sys.argv[2] if len(sys.argv) > 2 else datetime.date.today().isoformat())
    elif sys.argv[1:2] == ['compare'] and len(sys.argv) == 4:
        compare(*sys.argv[2:])
    else:
        sys.exit(__doc__)
