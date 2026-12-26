"""United States: jobs in highly exposed occupations, job by job, nationally and by state.

Inputs
  scripts/us_levels.py                            exposure level of 820 US occupations, 99% of all jobs (needs the two code tables in data/raw/crosswalks)
  data/raw/bls/ai-exposure-categories.xlsx        employment 2025 and 2035, openings, usual education (bls.gov/emp; not in the repository)
  data/usa/oews_2025_state_occupation.csv         employees and median pay by state and occupation, May 2025: columns taken from
                                                  oesm25st.zip, bls.gov/oes/tables.htm (** and # are BLS marks: not published, above the top value)
Each US occupation has its own exposure level, so no group has to be split and no range is needed. National figures count all jobs, the
self-employed included. State figures count employees only, because the state survey does not cover the self-employed.
Run from the repository root:  python scripts/usa.py
"""
import json, sys
import pandas as pd
sys.path.insert(0, 'scripts')
from us_levels import levels

B = ['High', 'Moderate', 'Minimal', 'Not exposed']
MAJOR = {'11': 'Management', '13': 'Business & finance', '15': 'Computer & maths', '17': 'Architecture & engineering', '19': 'Science', '21': 'Community & social service', '23': 'Legal', '25': 'Education & libraries', '27': 'Arts, design, media & sports',
         '29': 'Health professionals & technicians', '31': 'Health support', '33': 'Police, fire & security', '35': 'Food preparation & serving', '37': 'Cleaning & grounds', '39': 'Personal care & service', '41': 'Sales', '43': 'Office & administrative support',
         '45': 'Farming, fishing & forestry', '47': 'Construction & mining', '49': 'Installation, maintenance & repair', '51': 'Production', '53': 'Transport & moving goods'}
EDU = [('No formal educational credential', 'No school certificate needed'), ('High school diploma or equivalent', 'High school'), ('Postsecondary nondegree award', 'Certificate after school'), ('Some college, no degree', 'Some college, no degree'),
       ("Associate's degree", "Associate's degree (2 years)"), ("Bachelor's degree", "Bachelor's degree"), ("Master's degree", "Master's degree"), ('Doctoral or professional degree', 'Doctoral or professional degree')]

b = pd.read_excel('data/raw/bls/ai-exposure-categories.xlsx', header=1)
b.columns = ['title', 'soc', 'e25', 'e35', 'chg', 'pct', 'self', 'open', 'wage', 'edu', 'exp', 'train', 'cat']
b['soc'] = b.soc.astype(str).str.strip(); b = b[b.soc.str.match(r'\d\d-\d{4}$')].drop_duplicates('soc').set_index('soc')
st = pd.read_csv('data/usa/oews_2025_state_occupation.csv', dtype=str)
for c in ('employees', 'median_pay'):
    st[c] = pd.to_numeric(st[c], errors='coerce')
s = pd.Series(levels(sorted(set(b.index) | set(st.soc)))).rename('band').to_frame()
j = s.join(b[['e25', 'e35', 'open', 'edu']]).dropna(subset=['e25'])
for c in ('e25', 'e35', 'open'):
    j[c] = j[c].astype(float)
pct = lambda d, k='High', c='e25': 100 * d[c][d.band == k].sum() / d[c].sum()
grow = lambda d: 100 * (d.e35.sum() / d.e25.sum() - 1)
ALL = pd.to_numeric(b.e25, errors='coerce').sum(); total = j.e25.sum(); high = j.e25[j.band == 'High'].sum()

groups = [{'name': MAJOR[m], 'per1000': round(d.e25.sum() / total * 1000, 1), **{'share_' + k: round(pct(d, k) / 100, 4) for k in B}} for m, d in j.groupby(j.index.str[:2])]
edu = [{'edu': n, 'high_pct': round(pct(j[j.edu == e]), 1), 'jobs_m': round(j.e25[j.edu == e].sum() / 1000, 1), 'growth': round(grow(j[j.edu == e]), 1)} for e, n in EDU]
ahead = [{'band': k, 'jobs_m': round(j.e25[j.band == k].sum() / 1000, 1), 'growth': round(grow(j[j.band == k]), 1), 'open_m': round(j.open[j.band == k].sum() / 1000, 2)} for k in B]

allj = st[st.soc == '00-0000'].set_index('state'); d = st[st.soc != '00-0000'].merge(s, left_on='soc', right_index=True).dropna(subset=['employees'])
states = []
for a, g in d.groupby('state'):
    if a in ('GU', 'PR', 'VI'):
        continue
    states.append({'state': a, 'name': allj.state_name[a], 'high_pct': round(pct(g, c='employees'), 1), 'jobs_k': round(allj.employees[a] / 1000), 'pay': int(allj.median_pay[a]), 'covered_pct': round(100 * g.employees.sum() / allj.employees[a], 1)})
states.sort(key=lambda r: -r['high_pct']); assert len(states) == 51
us = d[~d.state.isin(['GU', 'PR', 'VI'])]
summ = {'high_pct': round(100 * high / total, 1), 'any_pct': round(100 * (high + j.e25[j.band == 'Moderate'].sum()) / total, 1), 'jobs_m': round(total / 1000, 1), 'high_m': round(high / 1000, 1), 'n_jobs': len(j), 'covered_pct': round(100 * total / ALL, 1), 'office_share': round(100 * j.e25[(j.band == 'High') & j.index.str.startswith('43')].sum() / high),
        'top3_share': round(100 * j[j.band == 'High'].groupby(j[j.band == 'High'].index.str[:2]).e25.sum().nlargest(3).sum() / high), 'growth_high': round(grow(j[j.band == 'High']), 1), 'growth_rest': round(grow(j[j.band != 'High']), 1),
        'open_high_m': round(j.open[j.band == 'High'].sum() / 1000, 1), 'state_high_pct': round(pct(us, c='employees'), 1), 'min_covered': min(r['covered_pct'] for r in states)}
# US Census Bureau, Business Trends and Outlook Survey, release of 17 December 2026: firms that use AI, change over the past six months
firms = [{'measure': 'Number of staff', 'up': 6.8, 'same': 87.9, 'down': 2.5}, {'measure': 'New hires', 'up': 2.0, 'same': 91.0, 'down': 3.1}]


def card(soc):
    """One of the 76 jobs: national figures of its own occupation, and the states where it is found."""
    c = [x.strip() for x in str(soc).split(',')]
    kids = [k for k in b.index if any(k == x or (x.endswith('0') and k[:6] == x[:6]) for x in c)]
    q = b.loc[[k for k in kids if k in c] or kids]
    q = q.assign(**{x: pd.to_numeric(q[x], errors='coerce') for x in ('e25', 'e35', 'open', 'wage')})
    t = st[st.soc.isin(q.index) & ~st.state.isin(['GU', 'PR', 'VI'])].groupby('state').employees.sum(min_count=1).dropna()
    conc = (t / allj.employees.reindex(t.index))[t >= 500].nlargest(3)
    main = q.sort_values('e25', ascending=False).iloc[0]
    return {'us_1000': round(q.e25.sum() / ALL * 1000, 1), 'us_pay': None if pd.isna(main.wage) else int(main.wage), 'us_title': '; '.join(q.title), 'us_pct': round(100 * (q.e35.sum() / q.e25.sum() - 1), 1), 'us_open': round(q.open.sum(), 1), 'us_edu': main.edu,
            'us_states': ', '.join(allj.state_name[x] for x in t.nlargest(3).index), 'us_dense': ', '.join(allj.state_name[x] for x in conc.index)}


if __name__ == '__main__':
    for n, r in (('usa_sum', [summ]), ('usa_groups', groups), ('usa_edu', edu), ('usa_ahead', ahead), ('usa_states', states), ('usa_firms', firms)):
        json.dump({"rows": r}, open(f'data/processed/{n}.json', 'w', encoding='utf-8'), separators=(',', ':'))
    print(summ); print(ahead); print(edu); print([(r['name'], r['high_pct'], r['covered_pct']) for r in states][:6], [(r['name'], r['high_pct']) for r in states][-5:])
    print(sorted([(round(g['per1000'] * g['share_High'], 1), g['name']) for g in groups], reverse=True)[:6])
