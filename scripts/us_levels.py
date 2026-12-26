"""AI exposure level of every US occupation that links to an ILO occupation. Used by usa.py.

Same method as subjects.py (ILO score averaged over the linked international occupations; level of the linked occupation closest to that
average; jobs in the dashboard's own list keep the level shown there), but without its other conditions (subject ratings, a published
salary, no lecturers), which matter for study choices and not for counting jobs.
"""
import json, sys
import pandas as pd
sys.path.insert(0, 'scripts')
from occ_map import OCC

# survey codes that join several occupations and do not follow the usual numbering
JOINED = {'25-9045': ['25-9042', '25-9043', '25-9049'], '51-2028': ['51-2022', '51-2023'], '39-7010': ['39-7011', '39-7012'], '13-1020': ['13-1021', '13-1022', '13-1023'], '29-2010': ['29-2011', '29-2012']}
LEVEL = lambda g: 'High' if g[-1] in '34' and 'Gradient' in g else 'Moderate' if 'Gradient' in g else 'Minimal' if 'Minimal' in g else 'Not exposed'


def levels(codes):
    """{occupation code: level} for the codes that can be linked; a joint code is rated from all the international occupations its parts link to."""
    c = pd.read_excel('data/raw/crosswalks/ISCO_SOC_Crosswalk.xls', sheet_name=0, header=6, dtype=str).iloc[:, [0, 3]]; c.columns = ['isco', 's10']
    s = pd.read_excel('data/raw/crosswalks/soc_2010_to_2018_crosswalk.xlsx', header=None, dtype=str).iloc[:, [0, 2]]; s.columns = ['s10', 's18']
    c, s = [t.dropna().apply(lambda q: q.str.strip()) for t in (c, s)]
    il = pd.read_csv('data/processed/ilo_occupations.csv', dtype={'ISCO_08': str}); il['isco'] = il.ISCO_08.str.zfill(4)
    x = c.merge(s, on='s10').merge(il, on='isco').drop_duplicates(['s18', 'isco'])
    own = {r['occupation']: r for r in json.load(open('data/processed/world_occupations.json'))['rows']}
    mine = {k: own[o[0]] for o in OCC if o[0] in own for k in o[3]}
    out, score = {}, {}

    def rate(t):
        m = t['mean'].mean(); near = t.assign(far=(t['mean'] - m).abs()).sort_values('far', kind='stable').iloc[0]
        return float(m), LEVEL(near.gradient)
    for code in codes:
        t = x[x.s18 == code]
        if code in mine:
            score[code], out[code] = mine[code]['ilo_score'], mine[code]['band']; continue
        if not len(t):
            kids = JOINED.get(code) or ([k for k in x.s18.unique() if k[:6] == code[:6]] if code.endswith('0') else [])
            t = x[x.s18.isin(kids)].drop_duplicates('isco')
        if len(t):
            score[code], out[code] = rate(t)
    return out
