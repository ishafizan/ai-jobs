"""Subjects that jobs rely on, with US salary and AI exposure -> data/processed/subjects.json

Needs four downloads (not included in the repository):
  data/raw/onet/db_31_1_csv.zip                          O*NET 31.1 database, onetcenter.org/database.html
  data/raw/bls/oesm25nat.zip                             US salaries by occupation, May 2025, bls.gov/oes
  data/raw/crosswalks/ISCO_SOC_Crosswalk.xls             ISCO-08 to SOC 2010, bls.gov/soc
  data/raw/crosswalks/soc_2010_to_2018_crosswalk.xlsx    SOC 2010 to SOC 2018, bls.gov/soc

Method. A job relies on a subject when O*NET rates that knowledge area 3.5 or higher for importance, on a scale of
1 to 5 (3 is "important", 4 is "very important"). Jobs are US occupations with an O*NET rating, a published median
salary and an ILO exposure score, linked through the two code tables; where a job links to several international
occupations, their scores are averaged; jobs that are in the dashboard's own list keep the score shown there. Study level is the O*NET job zone: 4 and 5 usually need a degree.
University lecturers are left out: each lecturer job mirrors its own subject, which would count the subject twice.
AI readiness (II-Build and II-Assure) uses the same criteria, weights and target roles as scripts/ii_compute.py, read from
data/ii/ii_params.json, so the scores compare directly with the 75 jobs scored there. The script checks this on every run.
Knowledge areas that describe a job function (such as customer service, transport or security) are left out.
"""
import json, sys, zipfile
import pandas as pd
sys.path.insert(0, 'scripts')
from occ_map import OCC

CUT = 3.5
SUBJECTS = {  # O*NET knowledge area: (name shown, group); groups set by hand
    'Mathematics': ('Mathematics', 'school'), 'Physics': ('Physics', 'school'), 'Chemistry': ('Chemistry', 'school'),
    'Biology': ('Biology', 'school'), 'Computers and Electronics': ('Computing & electronics', 'school'),
    'Economics and Accounting': ('Economics & accounting', 'school'), 'Geography': ('Geography', 'school'),
    'History and Archeology': ('History', 'school'), 'English Language': ('English', 'school'),
    'Foreign Language': ('Foreign languages', 'school'), 'Fine Arts': ('Fine arts', 'school'), 'Design': ('Design', 'school'),
    'Engineering and Technology': ('Engineering & technology', 'later'), 'Mechanical': ('Mechanical', 'later'),
    'Building and Construction': ('Building & construction', 'later'), 'Medicine and Dentistry': ('Medicine', 'later'),
    'Psychology': ('Psychology', 'later'), 'Sociology and Anthropology': ('Sociology', 'later'),
    'Law and Government': ('Law & government', 'later'), 'Education and Training': ('Teaching & training', 'later'),
    'Communications and Media': ('Media & communication', 'later'), 'Sales and Marketing': ('Sales & marketing', 'later'),
    'Administration and Management': ('Business management', 'later'), 'Food Production': ('Food production', 'later')}

def by_soc(t):  # one row per US occupation: the main O*NET job (.00) where it is rated, otherwise the average of its sub-jobs
    soc = t.index.str[:7]; main = t[t.index.str.endswith('.00')]; main.index = main.index.str[:7]
    return main.combine_first(t.groupby(soc).mean())

z = zipfile.ZipFile('data/raw/onet/db_31_1_csv.zip')
rd = lambda n: pd.read_csv(z.open(f'db_31_1_csv/{n}.csv'), dtype=str)
k = rd('knowledge'); k = k[k['Scale ID'] == 'IM'].assign(v=lambda t: t['Data Value'].astype(float))
K = k.pivot_table(index='O*NET-SOC Code', columns='Element Name', values='v').dropna(); K = by_soc(K)
jz = rd('job_zones').set_index('O*NET-SOC Code'); zone = by_soc(jz[['Job Zone']].astype(float))['Job Zone'].round()
b = zipfile.ZipFile('data/raw/bls/oesm25nat.zip'); d = pd.read_excel(b.open([x for x in b.namelist() if x.endswith('.xlsx')][0]))
d = d[d.OCC_CODE.astype(str).str.match(r'\d\d-\d{4}$')].drop_duplicates('OCC_CODE').set_index('OCC_CODE')
pay = pd.to_numeric(d.A_MEDIAN, errors='coerce').dropna()
c = pd.read_excel('data/raw/crosswalks/ISCO_SOC_Crosswalk.xls', sheet_name=0, header=6, dtype=str).iloc[:, [0, 3]]; c.columns = ['isco', 's10']
s = pd.read_excel('data/raw/crosswalks/soc_2010_to_2018_crosswalk.xlsx', header=None, dtype=str).iloc[:, [0, 2]]; s.columns = ['s10', 's18']
c, s = [t.dropna().apply(lambda q: q.str.strip()) for t in (c, s)]
il = pd.read_csv('data/processed/ilo_occupations.csv', dtype={'ISCO_08': str}); il['isco'] = il.ISCO_08.str.zfill(4)
x = c.merge(s, on='s10').merge(il, on='isco').drop_duplicates(['s18', 'isco']); ilo = x.groupby('s18')['mean'].mean()
level = lambda g: 'High' if g[-1] in '34' and 'Gradient' in g else 'Moderate' if 'Gradient' in g else 'Minimal' if 'Minimal' in g else 'Not exposed'
x['far'] = (x['mean'] - x.s18.map(ilo)).abs(); band = x.sort_values('far', kind='stable').drop_duplicates('s18').set_index('s18').gradient.map(level)  # level of the linked occupation closest to the average

# jobs that are also in the dashboard keep the score and level shown there, which were matched by hand
own = {r['occupation']: r for r in json.load(open('data/processed/world_occupations.json'))['rows']}
for o in OCC:
    for soc in o[3]:
        if o[0] in own and soc in ilo.index: ilo[soc] = own[o[0]]['ilo_score']; band[soc] = own[o[0]]['band']

# AI readiness, as in ii_compute.py
par = json.load(open('data/ii/ii_params.json')); MEAN = json.load(open('data/ii/onet_all_means.json'))
ms = pd.read_csv('data/raw/microsoft/ai_applicability_scores.csv').set_index('SOC Code').ai_applicability_score
FILES = {'t': 'transferable_skills', 'e': 'essential_skills', 'k': 'knowledge', 'w': 'work_activities'}; LV = []
for key, f in FILES.items():
    q = rd(f); q = q[q['Scale ID'] == 'LV']; LV.append(pd.DataFrame({'soc': q['O*NET-SOC Code'].str[:7], 'code': q['O*NET-SOC Code'], 'key': key + ':' + q['Element Name'], 'v': q['Data Value'].astype(float)}))
LV = pd.concat(LV); need = {e for t in par['crit'].values() for _, els in t.values() for e in els}; LV = LV[LV.key.isin(need)]
LV = LV.pivot_table(index='code', columns='key', values='v').dropna(); LV = by_soc(LV)
def ii(soc, track):
    pre, tgt = ('B', par['target_lv']['build']) if track == 'build' else ('A', par['target_lv']['assure']); s = 0
    for c, (_, els) in par['crit'][track].items():
        v = [min(max((LV.loc[soc, e] - MEAN[e]['LV']) / (tgt[e] - MEAN[e]['LV']), 0), 1) for e in els if tgt[e] > MEAN[e]['LV']]
        s += par['weights'][track][c] * round(10 * sum(v) / len(v), 2)
    s += par['weights'][track][pre + '5'] * round(10 * min(ilo[soc] / 0.70, 1), 2) + par['weights'][track][pre + '6'] * round(10 * min(ms[soc] / 0.4922, 1), 2)
    return round(s / 10, 1)
off = [(o[0], k, ii(o[3][0], k), own[o[0]]['ii_' + k]) for o in OCC for k in ('build', 'assure') if len(o[3]) == 1 and o[0] in own and own[o[0]]['ii_build'] is not None and o[3][0] in LV.index and o[3][0] in ilo.index]
bad = [q for q in off if abs(q[2] - q[3]) > 0.2]; print('AI readiness check:', len(off) - len(bad), 'of', len(off), 'scores match ii_compute.py', bad)

rows = []; no = {'salary': 0, 'exposure': 0, 'lecturer': 0}
for soc in K.index:
    if soc not in pay.index: no['salary'] += 1; continue
    if soc not in ilo.index: no['exposure'] += 1; continue
    t = d.OCC_TITLE[soc]
    if t.endswith('Postsecondary'): no['lecturer'] += 1; continue
    rows.append({'soc': soc, 'job': t, 'pay': int(pay[soc]), 'zone': int(zone[soc]), 'exposure': round(float(ilo[soc]), 3), 'band': band[soc], **({'ii_build': ii(soc, 'build'), 'ii_assure': ii(soc, 'assure')} if soc in LV.index and soc in ms.index else {'ii_build': None, 'ii_assure': None}),
                 'subjects': '|'.join(n for e, (n, g) in SUBJECTS.items() if K.loc[soc, e] >= CUT)})
json.dump({'rows': rows}, open('data/processed/subjects.json', 'w'), separators=(',', ':'))
print(len(rows), 'jobs saved; left out:', no)
