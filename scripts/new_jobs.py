"""Jobs that do not exist yet: ten dated predictions, how earlier new jobs were born, and early signs -> data/processed/new_jobs*.json

THE PREDICTIONS COME FROM AN AI MODEL. They were made on 26 December 2026. The chances are its judgement, not a calculation.
What each prediction says: by the end of 2030, the O*NET list of job titles holds a title with this meaning. `test` is the search used to
look for one. On the day of the prediction every search had to find nothing, otherwise the prediction would be right from the start.
A search only finds candidates: a hit counts when its meaning fits, and the decision is to be written down with the list used.
Rule for choosing the jobs: a person must take the blame, be on site, or be trusted as a person. Otherwise the work becomes a task inside
other jobs, which is what happened to "prompt engineer".

Needs data/processed/outlook.json, data/raw/onet/db_31_1_csv.zip (onetcenter.org), data/raw/bls/ai-exposure-categories.xlsx (bls.gov/emp)
and data/raw/crosswalks/soc_2010_to_2018_crosswalk.xlsx (bls.gov/soc). Run from the repository root:  python scripts/new_jobs.py
"""
import csv, json, re, sys, zipfile
import pandas as pd

MADE = '2026-12-26'
AI = r'(\bAI\b|Artificial Intelligence)'
P = [  # name, chance %, what, why it stays a job, parents (US occupation codes), early sign, wrong if, test
    ('AI agent supervisor', 85, 'Runs a team of AI agents in an office: hands out the work, checks samples, stops an agent that goes wrong and answers for the result.', 'Someone has to answer to the customer when an agent makes a mistake.', ['43-1011', '13-1082'], 'The US job title list already has "AI Orchestration Specialist" and "AI Operator". None is about supervising agents yet.', 'Every manager does this as a small part of the day, and nobody is hired for it.', rf'({AI}|Digital|Automation) Agents?\b.*(Supervis|Manag|Lead|Orchestrat|Operat)|\bAgent (Orchestrat|Fleet)|Agentic'),
    ('Robot and drone fleet technician', 75, 'Keeps many robots or drones working across several sites: repairs, updates, batteries, flight or route permits.', 'Machines break on site, and a person has to go there.', ['17-3024', '49-9041'], 'Technicians for a single robot or drone are already listed. Using drones is listed as a new task in 54 US occupations, among them bricklayers and forest workers.', 'The makers look after their own machines, or the work stays with ordinary mechanics.', r'(Robot\w*|Drone|Autonomous|Unmanned).*Fleet|Fleet.*(Robot|Drone|Autonomous|Unmanned)'),
    ('AI auditor', 70, 'Tests an AI system before and after it goes into use, and signs a report that a regulator, insurer or customer can rely on.', 'A signature needs a person or a firm that can be held liable.', ['13-2011', '13-1041'], 'IT auditors are listed. "AI Approval and Quality Lead" is listed too, as a role inside software testing.', 'Checking AI becomes one more chapter in ordinary audits.', rf'({AI}|Algorithm\w*).*(Audit|Assurance)|(Audit|Assurance).*({AI}|Algorithm)'),
    ('Clinical AI safety officer', 60, 'Decides which AI tools a hospital may use, watches how they do on real patients and can switch one off.', 'Patient safety needs a named person with clinical training.', ['29-1141', '15-1211'], 'Clinical informatics specialists and patient safety coordinators are listed, but as separate jobs.', 'The task goes to committees and to the clinical informatics staff who are already there.', rf'(Clinical|Medical|Health\w*|Patient|Nurs\w+|Hospital).*{AI}|{AI}.*(Clinical|Medical|Health|Patient|Nurs|Hospital)'),
    ('Authenticity examiner', 55, 'Works out whether a voice, video, picture or document is real, for courts, banks, insurers and newsrooms.', 'A court wants to question a person, not a program.', ['19-4092', '15-1212'], 'Digital forensics examiners and forensic document examiners are listed. AI-made fakes give them a new kind of case.', 'Cameras and phones sign every file, so there is little left to examine, or digital forensics keeps the work under its old name.', r'Authenticity|Media Authenticat|Deepfake|Synthetic Media|Content Authenticat'),
    ('Language and culture tester for AI', 45, 'Checks whether an AI tool speaks and behaves well in a local language and culture, such as Malay, Tamil or Iban.', 'Only people who live in a language can tell when it sounds wrong or gives offence.', ['27-3091', '25-2031'], 'Data annotators are among the fast-growing job titles of 2026. Small languages have the least data, so they need people longest.', 'The work stays as piecework for freelancers and never becomes a job with a title.', rf'({AI}|Language Model).*(Language|Linguist|Locali[sz]|Cultur)|(Language|Linguist|Locali[sz]|Cultur).*({AI}|Language Model)'),
    ('AI accident investigator', 40, 'Finds out what went wrong when an AI system causes harm, and what has to change, much like an air accident investigator.', 'Victims, courts and insurers want an independent answer.', ['19-5011', '17-2111'], 'Accident investigators are listed in insurance and police work. None is listed for AI systems.', 'No law asks for investigations, so each company looks into its own cases.', rf'({AI}|Algorithm\w*|Autonomous \w+).*(Incident|Accident|Investigat)|(Incident|Accident|Investigat).*({AI}|Algorithm|Autonomous)'),
    ('AI learning coach in schools', 40, 'Helps pupils and teachers learn with AI tutors: sets limits, spots pupils who only copy, and keeps the teaching human.', 'Children learn for a person who knows them.', ['25-2021', '25-9031'], 'Instructional coaches are listed. AI training and teaching roles are among the fast-growing job adverts outside technology.', 'It becomes part of every teacher\'s job, or schools have no money for a new post.', rf'{AI}.*(Coach|Teach|Instruct|Learning|Literacy|Tutor|Educat)|(Coach|Teach|Instruct|Learning|Literacy|Tutor|Educat).*{AI}'),
    ('"Made by humans" certifier', 15, 'Inspects how a book, song or craft was made and certifies that a person made it, much like an organic food label.', 'A label is worth something only if somebody checks.', ['51-9061', '25-4013'], 'No such title is listed. Food labels show the pattern: when buyers cannot see the difference, some pay for a check.', 'Too few buyers care enough to pay for it.', r'Human[- ](Made|Created|Authored|Origin)|(Certif|Inspect).*Human|AI[- ]Free'),
    ('Digital afterlife manager', 10, 'Settles what happens to a person\'s accounts, files and AI likeness after death, as the family and the will ask.', 'Families want a person to talk to, and the law needs someone responsible.', ['39-4031', '23-1011'], 'Estate administrators and memorial advisers are listed. Nothing is listed for digital remains.', 'Lawyers and phone companies handle it as a form to fill in.', r'Digital (Legacy|Estate|Afterlife|Remains|Memorial|Inherit)|(Legacy|Estate|Afterlife|Memorial).*Digital')]
BORN = [('15-2051', '15-2099'), ('15-1255', '15-1134'), ('13-1082', '11-9199'), ('13-2054', '13-2051'), ('25-3041', '25-3099')]  # added in 2018, counted before inside

O = {r['soc']: r for r in json.load(open('data/processed/outlook.json'))['rows']}
z = zipfile.ZipFile('data/raw/onet/db_31_1_csv.zip'); rd = lambda n: pd.read_csv(z.open(f'db_31_1_csv/{n}.csv'), dtype=str)
T = rd('job_titles'); E = rd('emerging_tasks')
hits = {p[0]: sorted(set(t for t in T['Job Title'] if re.search(p[7], t))) for p in P}
for k, v in hits.items():
    print(f'{k}: {len(v)}', v[:8])
if any(hits.values()):
    sys.exit('A prediction is already true: tighten its test')
rows = []
for name, chance, what, why, par, sign, wrong, test in P:
    par = [O[c] for c in par]
    rows.append({'name': name, 'chance': chance, 'what': what, 'why': why, 'parents': '|'.join(f"{r['job']}~{r['pay']}~{r['ii_build']}~{r['ii_assure']}~{r['band']}" for r in par), 'sign': sign, 'wrong': wrong, 'test': test, 'titles_today': 0, 'made': MADE, 'due': '2030-12-31', 'made_by': 'AI model'})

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
facts = [{'ai_titles': int(ai['Job Title'].nunique()), 'ai_title_jobs': int(ai['O*NET-SOC Code'].nunique()), 'titles': len(T), 'drone_jobs': int(E[E.Task.str.contains(r'\bdrones?\b', case=False)].Title.nunique()), 'jobs_m': round(total / 1000, 1), 'new_lo': low / 1000, 'new_hi': high / 1000, 'lo_1000': round(low / total * 1000, 1), 'hi_1000': round(high / total * 1000, 1), 'high_1000': round(us['high_pct'] * 10), 'expected': round(sum(r['chance'] for r in rows) / 100, 1), 'n': len(rows), 'made': MADE}]
for n, r in (('new_jobs', rows), ('new_jobs_born', born), ('new_jobs_facts', facts)):
    json.dump({'rows': r}, open(f'data/processed/{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
pd.DataFrame(rows).to_csv(f'data/history/new-jobs-{MADE}.csv', index=False, quoting=csv.QUOTE_MINIMAL)  # the dated record that the check will use
print(born); print(facts); print([(r['name'], r['parents']) for r in rows])
