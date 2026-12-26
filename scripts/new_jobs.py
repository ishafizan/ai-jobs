"""Ten jobs not yet on the US job list: dated predictions, how earlier new jobs were born, and early signs -> data/processed/new_jobs*.json

THE PREDICTIONS COME FROM AN AI MODEL. They were first drafted on 26 December 2026. The chances come from chances.py: a measured start and a rule with
judgement in it. FIXED holds the day on which they become final. While it is empty they are a draft, and no dated record is written. The first draft,
with higher chances that could not be defended, is kept in data/history/new-jobs-2026-12-26.csv.
What each prediction says: by the end of 2030, the O*NET list of job titles holds a title with this meaning. `test` is the search used to
look for one. On the day of the prediction every search had to find nothing, otherwise the prediction would be right from the start.
A search only finds candidates: a hit counts when its meaning fits, and the decision is to be written down with the list used.
NOT_COUNTED names close titles that do not count.
Rule for choosing the jobs: a person must take the blame, be on site, or be trusted as a person. Otherwise the work becomes a task inside
other jobs, which is what happened to "prompt engineer".

Needs data/processed/chances.json, outlook.json, usa_sum.json, data/raw/onet/db_31_1_csv.zip (onetcenter.org), data/raw/bls/ai-exposure-categories.xlsx (bls.gov/emp)
and data/raw/crosswalks/soc_2010_to_2018_crosswalk.xlsx (bls.gov/soc). Run from the repository root:  python scripts/new_jobs.py
"""
import csv, json, re, sys, zipfile
import pandas as pd

MADE, FIXED = '2026-12-26', ''  # first draft; the final day, such as '2027-01-01' (set it in converge.py too)
NOT_COUNTED = {'AI agent supervisor': 'people who build AI agents, such as an Agentic AI Engineer', 'Clinical AI safety officer': 'engineers who build AI for hospitals', 'AI learning coach in schools': 'people who label data to train AI, often called AI trainers', 'Language and culture tester for AI': 'engineers of language models'}
CH = {r['name']: r['chance'] for r in json.load(open('data/processed/chances.json'))['rows']}  # run chances.py first
AI = r'(\bAI\b|Artificial Intelligence)'
P = [  # name, what, why it stays a job, parents (US occupation codes), early sign, wrong if, test
    ('AI agent supervisor', 'Runs a team of AI agents in an office: hands out the work, checks samples, stops an agent that goes wrong and answers for the result.', 'Someone has to answer to the customer when an agent makes a mistake.', ['43-1011', '13-1082'], 'Adverts for this kind of work grew more than tenfold in a year, by one US count. The job title list has "AI Orchestration Specialist" and "AI Operator", but nothing yet about supervising agents.', 'Every manager does this as a small part of the day, and nobody is hired for it.', rf'({AI}|Digital|Automation) Agents?\b.*(Supervis|Manag|Lead|Orchestrat|Operat)|\bAgent (Orchestrat|Fleet)|Agentic.*(Supervis|Manag|Lead|Orchestrat|Operat)'),
    ('Robot and drone fleet technician', 'Keeps many robots or drones working across several sites: repairs, updates, batteries, flight or route permits.', 'Machines break on site, and a person has to go there.', ['17-3024', '49-9041'], 'Adverts for robot technicians rose 75% in 2025, by one US count, and companies with driverless taxis and trucks advertise for people who keep the fleet running. On the list there are only technicians for a single robot or drone. Using drones is listed as a new task in 54 US occupations, among them bricklayers and forest workers.', 'The makers look after their own machines, or the work stays with ordinary mechanics.', r'(Robot\w*|Drone|Autonomous|Unmanned|\bAV\b).*Fleet|Fleet.*(Robot|Drone|Autonomous|Unmanned|\bAV\b)'),
    ('AI auditor', 'Tests an AI system before and after it goes into use, and signs a report that a regulator, insurer or customer can rely on.', 'A signature needs a person or a firm that can be held liable.', ['13-2011', '13-1041'], 'A professional body started a credential for AI auditing in 2025. IT auditors are listed. "AI Approval and Quality Lead" is listed too, as a role inside software testing.', 'Checking AI becomes one more chapter in ordinary audits.', rf'({AI}|Algorithm\w*).*(Audit|Assurance)|(Audit|Assurance).*({AI}|Algorithm)'),
    ('Clinical AI safety officer', 'Decides which AI tools a hospital may use, watches how they do on real patients and can switch one off.', 'Patient safety needs a named person with clinical training.', ['29-1141', '15-1211'], 'A few hospitals already advertise for people who evaluate or govern their AI tools. The main US hospital accreditor has guidance and a voluntary certification.', 'The task goes to committees and to the clinical informatics staff who are already there.', rf'(Clinical|Medical|Health\w*|Patient|Nurs\w+|Hospital).*{AI}|{AI}.*(Clinical|Medical|Health|Patient|Nurs|Hospital)'),
    ('Authenticity examiner', 'Works out whether a voice, video, picture or document is real, for courts, banks, insurers and newsrooms.', 'A court wants to question a person, not a program.', ['19-4092', '15-1212'], 'In December 2026 the US standards institute asked forensic examiners how they detect AI-made fakes, as a first step to a common method. A few adverts already ask for people who can tell AI-made fakes from real recordings.', 'Cameras and phones sign every file, so there is little left to examine, or digital forensics keeps the work under its old name.', r'Authenticity|Media Authenticat|Deepfake|Synthetic Media|Content Authenticat'),
    ('Language and culture tester for AI', 'Checks whether an AI tool speaks and behaves well in a local language and culture, such as Malay, Tamil or Iban.', 'Only people who live in a language can tell when it sounds wrong or gives offence.', ['27-3091', '25-2031'], 'Adverts for AI language evaluators exist, mostly as short freelance work. Small languages have the least data, so they need people longest.', 'The work stays as piecework for freelancers and never becomes a job with a title.', rf'({AI}|Language Model).*(Language|Linguist|Locali[sz]|Cultur)|(Language|Linguist|Locali[sz]|Cultur).*({AI}|Language Model)'),
    ('AI accident investigator', 'Finds out what went wrong when an AI system causes harm, and what has to change, much like an air accident investigator.', 'Victims, courts and insurers want an independent answer.', ['19-5011', '17-2111'], 'Laws in several places now ask companies to report serious AI incidents. Accident investigators are listed, but none for AI systems. No adverts were found.', 'No law asks for investigations, so each company looks into its own cases.', rf'({AI}|Algorithm\w*|Autonomous \w+).*(Incident|Accident|Investigat)|(Incident|Accident|Investigat).*({AI}|Algorithm|Autonomous)'),
    ('AI learning coach in schools', 'Helps pupils and teachers learn with AI tutors: sets limits, spots pupils who only copy, and keeps the teaching human.', 'Children learn for a person who knows them.', ['25-2021', '25-9031'], 'Some US school districts already advertise posts that help teachers use AI. Instructional coaches are listed, but none for AI.', 'It becomes part of every teacher\'s job, or schools have no money for a new post.', rf'{AI}.*(Coach|Teach|Instruct|Learning|Literacy|Tutor|Educat)|(Coach|Teach|Instruct|Learning|Literacy|Tutor|Educat).*{AI}'),
    ('"Made by humans" certifier', 'Inspects how a book, song or craft was made and certifies that a person made it, much like an organic food label.', 'A label is worth something only if somebody checks.', ['51-9061', '25-4013'], 'Labels for books written by people are spreading. A well-known one takes the author\'s word, with no inspector.', 'Too few buyers care enough to pay for it.', r'Human[- ](Made|Created|Authored|Origin)|(Certif|Inspect).*Human|AI[- ]Free'),
    ('Digital afterlife manager', 'Settles what happens to a person\'s accounts, files and AI likeness after death, as the family and the will ask.', 'Families want a person to talk to, and the law needs someone responsible.', ['39-4031', '23-1011'], 'Estate administrators and memorial advisers are listed. Nothing is listed for digital remains.', 'Lawyers and phone companies handle it as a form to fill in.', r'Digital (Legacy|Estate|Afterlife|Remains|Memorial|Inherit)|(Legacy|Estate|Afterlife|Memorial).*Digital')]
BORN = [('15-2051', '15-2099'), ('15-1255', '15-1134'), ('13-1082', '11-9199'), ('13-2054', '13-2051'), ('25-3041', '25-3099')]  # added in 2018, counted before inside

O = {r['soc']: r for r in json.load(open('data/processed/outlook.json'))['rows']}
z = zipfile.ZipFile('data/raw/onet/db_31_1_csv.zip'); rd = lambda n: pd.read_csv(z.open(f'db_31_1_csv/{n}.csv'), dtype=str)
T = rd('job_titles'); E = rd('emerging_tasks')
hits = {p[0]: sorted(set(t for t in T['Job Title'] if re.search(p[6], t))) for p in P}
for k, v in hits.items():
    print(f'{k}: {len(v)}', v[:8])
if any(hits.values()):
    sys.exit('A prediction is already true: tighten its test')
rows = []
for name, what, why, par, sign, wrong, test in P:
    par = [O[c] for c in par]
    rows.append({'name': name, 'chance': CH[name], 'what': what, 'why': why, 'parents': '|'.join(f"{r['job']}~{r['pay']}~{r['ii_build']}~{r['ii_assure']}~{r['band']}" for r in par), 'sign': sign, 'wrong': wrong, 'test': test, 'not_counted': NOT_COUNTED.get(name, ''), 'titles_today': 0, 'made': FIXED or MADE, 'due': '2030-12-31', 'made_by': 'AI model'})

b = pd.read_excel('data/raw/bls/ai-exposure-categories.xlsx', header=1).iloc[:, [0, 1, 2, 3, 5]]; b.columns = ['title', 'soc', 'e25', 'e35', 'pct']; b['soc'] = b.soc.astype(str).str.strip(); b = b.drop_duplicates('soc').set_index('soc')
x = pd.read_excel('data/raw/crosswalks/soc_2010_to_2018_crosswalk.xlsx', header=None, dtype=str).iloc[:, :4]; x.columns = ['s10', 't10', 's18', 't18']; x = x.dropna(); x = x.assign(**{c: x[c].str.strip() for c in x}); clean = lambda t: re.sub(r'\s*\(#+\)', '', t)
born = []
for new, old in BORN:
    q = x[(x.s18 == new) & (x.s10 == old)]; assert len(q) == 1 and new not in set(x.s10), (new, old)
    born.append({'job': clean(q.t18.iloc[0]), 'before': clean(q.t10.iloc[0]), 'jobs_k': round(float(b.e25[new]), 1), 'pct': round(float(b.e35[new] / b.e25[new] * 100 - 100), 1)})
ai = T[T['Job Title'].str.contains(rf'{AI}|Machine Learning', regex=True) & ~T['Job Title'].str.contains('Insemination')]
total = float(pd.to_numeric(b.e25[b.index.str.match(r'\d\d-\d{4}$')], errors='coerce').sum())  # thousand US jobs in 2025
low, high = 500, 2000  # thousand jobs in occupations that do not exist yet or are too small to measure, by 2035: McKinsey Global Institute, 2026
us = json.load(open('data/processed/usa_sum.json'))['rows'][0]
facts = [{'ai_titles': int(ai['Job Title'].nunique()), 'ai_title_jobs': int(ai['O*NET-SOC Code'].nunique()), 'titles': len(T), 'drone_jobs': int(E[E.Task.str.contains(r'\bdrones?\b', case=False)].Title.nunique()), 'jobs_m': round(total / 1000, 1), 'new_lo': low / 1000, 'new_hi': high / 1000, 'lo_1000': round(low / total * 1000, 1), 'hi_1000': round(high / total * 1000, 1), 'high_1000': round(us['high_pct'] * 10), 'expected': round(sum(r['chance'] for r in rows) / 100, 1), 'n': len(rows), 'made': MADE, 'fixed': FIXED}]
for n, r in (('new_jobs', rows), ('new_jobs_born', born), ('new_jobs_facts', facts)):
    json.dump({'rows': r}, open(f'data/processed/{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if FIXED:
    pd.DataFrame(rows).to_csv(f'data/history/new-jobs-{FIXED}.csv', index=False, quoting=csv.QUOTE_MINIMAL)  # the dated record that the check will use
print(born); print(facts); print([(r['name'], r['parents']) for r in rows])
