"""Where jobs converge: job titles shared by unlike jobs, and six dated predictions -> data/processed/converge*.json

Part 1, measured. A job title that O*NET lists under two occupations of different job families, whose skills are unlike, is taken as a
sign that the two are converging. Likeness is the correlation of 161 O*NET ratings (skills, knowledge, abilities, work activities), as in
outlook.py; below 0.3 counts as unlike. Titles that name no field (Manager, Technician ...) are left out, and so are catch-all, helper and
supervisor occupations. Shared titles describe today. They do NOT predict new jobs: `test` below asks whether occupations that left an
"all other" group in 2018 share more titles than the rest, and they do not.

Part 2, THE PREDICTIONS COME FROM AN AI MODEL, first drafted on 26 December 2026. The chances come from chances.py. Same rules, same FIXED day and
same kind of check as new_jobs.py: a title with this meaning is on the O*NET list by the end of 2030, and none is there today.

Needs data/processed/outlook.json, data/raw/onet/db_31_1_csv.zip and data/raw/crosswalks/soc_2010_to_2018_crosswalk.xlsx.
Run from the repository root:  python scripts/converge.py
"""
import collections, itertools, json, re, sys, zipfile
import numpy as np, pandas as pd

MADE, FIXED, AS_OF, CUT = '2026-12-26', '2026-12-30', '2027-01-01', 0.3  # first draft; the day they were set; the date they are stated for; unlike when below
NOT_COUNTED = {'Robot site manager': 'ordinary titles, such as Construction Manager or Site Operations Manager, even when the person also runs robots', 'Care robot coordinator': 'coordinators of robotic surgery', 'AI companion safety reviewer': 'general AI safety or trust jobs that do not review chatbots people confide in'}
CH = {r['name']: r['chance'] for r in json.load(open('data/processed/chances.json'))['rows']}  # run chances.py first
FAMILY = {'11': 'Management', '13': 'Business & finance', '15': 'Computing', '17': 'Engineering', '19': 'Science', '21': 'Social services', '23': 'Legal', '25': 'Education', '27': 'Arts & media', '29': 'Health', '31': 'Health support', '33': 'Protection',
          '35': 'Food service', '37': 'Cleaning', '39': 'Personal care', '41': 'Sales', '43': 'Office', '45': 'Farming', '47': 'Construction', '49': 'Repair', '51': 'Production', '53': 'Transport'}
VAGUE = re.compile(r'^(Manager|Supervisor|Technician|Specialist|Analyst|Consultant|Engineer|Inspector|Coordinator|Director|Assistant|Operator|Instructor|Worker|Laborer|Helper|Associate|Agent|Representative|Loader|Driver|Trainer|Teacher|Counselor|Case Manager|Program \w+|Project \w+)$')
SHOW = [('27-4031', '53-2012', 'Urban Air Mobility Pilot|Advanced Air Mobility Operator'), ('15-1212', '33-3021', 'Cyber Defense Forensics Analyst|Cyber Intelligence Specialist'), ('13-1041', '43-5011', 'Export Specialist|Import Agent'),
        ('13-1041', '17-2081', 'Environmental Compliance Engineer|Hazardous Waste Management Specialist'), ('17-2141', '19-2041', 'Industrial Green Systems Designer|Industrial Retrofit Designer'), ('41-4011', '47-4011', 'Solar Energy Consultant|Energy Consultant'),
        ('13-1081', '17-2112', 'Logistics Engineer|Reliability Engineer'), ('25-4013', '27-1027', 'Exhibit Technician|Exhibit Preparator')]  # examples picked by hand from the pairs found; every title is checked below
P = [  # name, what, why it stays a job, parents, early sign, wrong if, test
    ('Legal engineer', 'Turns laws and contracts into working software, and answers for whether the software follows the law.', 'Someone who understands both must sign off that the program says what the law says.', ['23-1011', '15-1252'], 'Adverts with this title grew more than tenfold in a year, by one US count. Law firms and software companies use it. It is not on the US list yet.', 'Lawyers do it themselves with AI tools, and no separate job is needed.', r'Legal (Engineer|Technologist|Designer)|Rules as Code|Computational Law'),
    ('Building and grid cyber technician', 'Protects lifts, locks, meters, chargers and power equipment from attack, on site and by hand.', 'The equipment is bolted to a wall, and a person has to go there.', ['47-2111', '15-1212'], 'A cybersecurity consultant for industrial control systems is listed. Field technicians are already advertised, but not listed.', 'It stays split: electricians do the wiring and security staff watch from a distance.', r'(Building|Grid|Facilit\w+|Power|Industrial|Control System\w*|Operational Technology)\b.*Cyber\w*.*Tech|Cyber\w*.*(Building|Grid|Facilit|Power|Industrial|Control System|Operational Technology).*Tech'),
    ('Care robot coordinator', 'Looks after robots that lift, fetch and remind in hospitals and care homes, and decides when a person must take over.', 'Patients and families want a person who is responsible for the robot.', ['29-1141', '17-3024'], 'A maker of hospital robots already hires staff to look after them on the wards. Hospitals also have robotics coordinators, but for surgery.', 'Care robots stay too costly or too clumsy, or the maker sends its own technicians.', r'^(?!.*Surg).*((Care|Hospital|Patient|Nurs\w+|Clinical)\b.*Robot|Robot\w*.*(Care\b|Patient|Nurs|Hospital|Clinical))'),
    ('Robot site manager', 'Runs a building site where robots lay bricks, dig or survey beside people, and keeps both safe.', 'A site needs one person who is responsible for safety.', ['11-9021', '17-3024'], 'In one survey, 79% of contractors used robots on site to some degree in 2026, up from 29% in 2025. Makers of building robots already advertise for people to run them on site, but under ordinary titles such as Site Operations Manager.', 'Robots stay a tool hired by the day, and the ordinary site manager handles them.', r'(Construction|\bSite)\b.*(Robot|Autonomous)|(Robot\w*|Autonomous).*(Construction|\bSite\b)'),
    ('AI companion safety reviewer', 'Checks chatbots that people confide in: what they say to someone in distress, and when they must pass the person on.', 'When someone comes to harm, a trained person must have checked the system.', ['19-3033', '15-1253'], 'California asks makers of companion chatbots for safety protocols, and for yearly reports from 2027. No adverts for a reviewer were found.', 'Companies rely on automatic tests, or the work stays with general trust and safety teams.', r'(\bAI\b|Chatbot|Conversational).*(Safety|Well-?being|Psycholog|Trust)|(Safety|Psycholog\w*|Well-?being).*(\bAI\b|Chatbot)'),
    ('Fair decisions advocate', 'Helps people whom a computer system wrongly refused: a benefit, a loan, a school place or a home.', 'Someone in trouble needs a person on their side.', ['21-1021', '15-2051'], 'From 2027 a Colorado law gives people a right to human review of some automated decisions. Ombudsmen are listed, but none for decisions made by a system.', 'Charities and lawyers take it on as part of what they already do.', r'(Algorithm\w*|\bAI\b|Automated).*(Advocate|Ombud|Appeal)|(Advocate|Ombud\w*|Appeals?).*(Algorithm|\bAI\b|Automated)')]

O = {r['soc']: r for r in json.load(open('data/processed/outlook.json'))['rows']}; ix = list(O)
z = zipfile.ZipFile('data/raw/onet/db_31_1_csv.zip'); rd = lambda n: pd.read_csv(z.open(f'db_31_1_csv/{n}.csv'), dtype=str)
S = 0
for files in (['essential_skills', 'transferable_skills'], ['knowledge'], ['abilities'], ['work_activities']):  # as in outlook.py
    d = pd.concat([rd(f) for f in files]); d = d[d['Scale ID'] == 'IM'].assign(v=lambda t: t['Data Value'].astype(float)); X = d.pivot_table(index='O*NET-SOC Code', columns='Element ID', values='v').dropna()
    X = (X - X.mean()) / X.std(ddof=0); main = X[X.index.str.endswith('.00')]; main.index = main.index.str[:7]; X = main.combine_first(X.groupby(X.index.str[:7]).mean()).reindex(ix).values
    X = X - X.mean(1, keepdims=True); X /= np.linalg.norm(X, axis=1, keepdims=True); S = S + X @ X.T / 4
S = pd.DataFrame(S, index=ix, columns=ix)

t = rd('job_titles'); names = sorted(set(t['Job Title'])); t['s'] = t['O*NET-SOC Code'].str[:7]; t['k'] = t['Job Title'].str.replace(r'\s*\(.*?\)', '', regex=True).str.strip()
u = t[t.s.isin(O)].drop_duplicates(['k', 's']); by = u[~u.k.str.match(VAGUE)].groupby('k').s.apply(lambda v: sorted(set(v)))
pairs = collections.defaultdict(list)
for k, v in by.items():
    for a, b in itertools.combinations(v, 2):
        if a[:2] != b[:2]:
            pairs[a, b].append(k)
out = lambda s: any(w in O[s]['job'] for w in ('All Other', 'Supervisors', 'Helpers'))
Q = {p: v for p, v in pairs.items() if S.loc[p] < CUT and not out(p[0]) and not out(p[1])}
fam = collections.defaultdict(lambda: collections.defaultdict(list))
for (a, b), v in Q.items():
    for k in v:
        fam[a[:2], b[:2]][k].append((a, b))
links = []
for (a, b), v in sorted(fam.items(), key=lambda q: -len(q[1])):
    ex = sorted(v, key=lambda k: (len(v[k]), -len(k.split()), k))[:3]  # titles that tie one pair only, longer names first
    links.append({'a': FAMILY[a], 'b': FAMILY[b], 'n': len(v), 'examples': '|'.join(f"{k}~{O[v[k][0][0]]['job']}~{O[v[k][0][1]]['job']}" for k in ex)})
shown = []
for a, b, ks in SHOW:
    a, b = sorted((a, b)); assert (a, b) in Q and all(k in Q[a, b] for k in ks.split('|')), (a, b, Q.get((a, b)))
    shown.append({'one': O[a]['job'], 'two': O[b]['job'], 'n': len(Q[a, b]), 'titles': ks, 'like': round(float(S.loc[a, b]), 2), 'pct_one': O[a]['pct'], 'pct_two': O[b]['pct']})

# would shared titles have pointed to the occupations that left an "all other" group in 2018? (0.5 = chance)
x = pd.read_excel('data/raw/crosswalks/soc_2010_to_2018_crosswalk.xlsx', header=None, dtype=str).iloc[:, :4].dropna(); x.columns = list('abcd'); x = x.apply(lambda c: c.str.strip()); many = x.groupby('a').c.nunique()
born = {s for s in set(x[(x.a.map(many) > 1) & x.b.str.contains('All Other') & ~x.d.str.contains('All Other')].c) - set(x.a) if s in O}
u2 = u.assign(other=[any(q[:2] != s[:2] for q in by.get(k, [])) for s, k in zip(u.s, u.k)]); f = u2[~u2.k.str.match(VAGUE)].groupby('s').other.mean().reindex(ix).fillna(0); N = f.index.isin(born); r = f.rank()
auc = float((r[N].sum() - N.sum() * (N.sum() + 1) / 2) / (N.sum() * (~N).sum()))

hits = {p[0]: [k for k in names if re.search(p[6], k)] for p in P}
for k, v in hits.items():
    print(f'{k}: {len(v)}', v[:8])
if any(hits.values()):
    sys.exit('A prediction is already true: tighten its test')
rows = []
for name, what, why, par, sign, wrong, test in P:
    a, b = sorted(par); assert not pairs.get((a, b)) and S.loc[a, b] < CUT, (name, pairs.get((a, b)), S.loc[a, b])
    rows.append({'name': name, 'chance': CH[name], 'what': what, 'why': why, 'parents': '|'.join(f"{O[c]['job']}~{O[c]['pay']}~{O[c]['ii_build']}~{O[c]['ii_assure']}~{O[c]['band']}" for c in par), 'sign': sign, 'wrong': wrong, 'test': test, 'like': round(float(S.loc[a, b]), 2), 'not_counted': NOT_COUNTED.get(name, ''), 'titles_today': 0, 'made': FIXED or MADE, 'as_of': AS_OF, 'due': '2030-12-31', 'made_by': 'AI model'})
off = S.values[np.triu_indices(len(ix), 1)]
facts = [{'jobs': len(ix), 'pairs': len(ix) * (len(ix) - 1) // 2, 'found': len(Q), 'titles': len({k for v in Q.values() for k in v}), 'families': len({f for l in links for f in (l['a'], l['b'])}), 'unlike_share': round(float(100 * (off < CUT).mean())), 'test_n': len(born), 'test': round(auc, 2), 'expected': round(sum(r['chance'] for r in rows) / 100, 1), 'made': MADE, 'fixed': FIXED, 'as_of': AS_OF}]
for n, d in (('converge_links', links), ('converge_pairs', shown), ('converge_next', rows), ('converge_facts', facts)):
    json.dump({'rows': d}, open(f'data/processed/{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if FIXED:
    pd.DataFrame(rows).to_csv(f'data/history/converge-{FIXED}.csv', index=False)
pd.DataFrame([{'one': O[a]['job'], 'two': O[b]['job'], 'likeness': round(float(S.loc[a, b]), 2), 'n': len(v), 'titles': '; '.join(v)} for (a, b), v in sorted(Q.items(), key=lambda q: -len(q[1]))]).to_csv('data/processed/converge_all_pairs.csv', index=False)
print(facts); print([(l['a'], l['b'], l['n'], l['examples'][:90]) for l in links[:14]], len(links)); print(shown)
