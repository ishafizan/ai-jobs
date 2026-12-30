"""Ten jobs not yet on the US job list: dated predictions, four earlier jobs that were once new, and early signs -> data/processed/new_jobs*.json

THE PREDICTIONS COME FROM AN AI MODEL. They were first drafted on 26 December 2026. The chances come from chances.py: a measured start and a rule with
judgement in it. FIXED holds the day on which they became final, and AS_OF the date they are stated for. They were set on 30 December 2026, two days
before that date, after every search was run again on O*NET 31.1, the newest release. Do not change the text or the chances after that. The first draft,
with higher chances that could not be defended, is kept in data/history/new-jobs-2026-12-26.csv.
What each prediction says: by the end of 2030, the O*NET list of job titles holds a title with this meaning. `test` is the search used to
look for one. On the day of the prediction every search had to find nothing, otherwise the prediction would be right from the start.
A search only finds candidates: a hit counts when its meaning fits, and the decision is to be written down with the list used.
NOT_COUNTED names close titles that do not count.
Rule for choosing the jobs: a person must take the blame, be on site, or be trusted as a person. Otherwise the work becomes a task inside
other jobs, which is what happened to "prompt engineer".

Needs data/processed/chances.json, outlook.json, data/raw/onet/db_31_1_csv.zip (onetcenter.org), data/raw/bls/ai-exposure-categories.xlsx (bls.gov/emp)
and data/raw/bls/oesm25nat.zip (bls.gov/oes). Run from the repository root:  python scripts/new_jobs.py
"""
import csv, json, re, sys, zipfile
import pandas as pd

MADE, FIXED, AS_OF = '2026-12-26', '2026-12-30', '2027-01-01'  # first draft; the day they were set; the date they are stated for (same in converge.py)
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
PAST = [  # jobs that once had no line of their own in the official list: code, short name, counted before under, on the list since, first count: year and jobs
    # Before: Federal Register, 21 January 2009 (list of 2010) and the 2010 to 2018 code table. First counts, employer survey (OEWS): May 2012 in Monthly Labor
    # Review, May 2013; May 2021 on bls.gov/oes. 2025 is read from the May 2025 file of the same survey. Four examples that grew, not a fair sample.
    ('47-2231', 'Solar panel installers', 'Electricians, roofers and others', 2010, 2012, 4710), ('49-9081', 'Wind turbine technicians', 'Repair workers (other)', 2010, 2012, 3200),
    ('15-1212', 'Information security analysts', 'Network and data analysts', 2010, 2012, 72670), ('15-2051', 'Data scientists', 'Mathematical science jobs (other)', 2018, 2021, 105980)]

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
    rows.append({'name': name, 'chance': CH[name], 'what': what, 'why': why, 'parents': '|'.join(f"{r['job']}~{r['pay']}~{r['ii_build']}~{r['ii_assure']}~{r['band']}" for r in par), 'sign': sign, 'wrong': wrong, 'test': test, 'not_counted': NOT_COUNTED.get(name, ''), 'titles_today': 0, 'made': FIXED or MADE, 'as_of': AS_OF, 'due': '2030-12-31', 'made_by': 'AI model'})

b = pd.read_excel('data/raw/bls/ai-exposure-categories.xlsx', header=1).iloc[:, [0, 1, 2, 3, 5]]; b.columns = ['title', 'soc', 'e25', 'e35', 'pct']; b['soc'] = b.soc.astype(str).str.strip(); b = b.drop_duplicates('soc').set_index('soc')
z = zipfile.ZipFile('data/raw/bls/oesm25nat.zip'); w = pd.read_excel(z.open('oesm25nat/national_M2025_dl.xlsx'), dtype=str); w.columns = [c.upper() for c in w.columns]
now = w[w.O_GROUP == 'detailed'].set_index('OCC_CODE').TOT_EMP.astype(str).str.replace(',', '')
born = [{'job': n, 'before': old, 'listed': yl, 'y0': y0, 'n0': n0, 'n1': int(now[c]), 'times': round(int(now[c]) / n0, 2), 'pct': round(float(b.e35[c] / b.e25[c] * 100 - 100), 1)} for c, n, old, yl, y0, n0 in PAST]
born.sort(key=lambda r: -r['times']); tiny = sum(r['n1'] for r in born if r['n0'] < 10000) / float(w[w.OCC_CODE == '00-0000'].TOT_EMP.iloc[0].replace(',', '')) * 10000
ai = T[T['Job Title'].str.contains(rf'{AI}|Machine Learning', regex=True) & ~T['Job Title'].str.contains('Insemination')]
total = float(pd.to_numeric(b.e25[b.index.str.match(r'\d\d-\d{4}$')], errors='coerce').sum())  # thousand US jobs in 2025
low, high = 500, 2000  # thousand jobs in occupations that do not exist yet or are too small to measure, by 2035: McKinsey Global Institute, 2026
facts = [{'ai_titles': int(ai['Job Title'].nunique()), 'ai_title_jobs': int(ai['O*NET-SOC Code'].nunique()), 'titles': len(T), 'drone_jobs': int(E[E.Task.str.contains(r'\bdrones?\b', case=False)].Title.nunique()), 'jobs_m': round(total / 1000, 1), 'new_lo': low / 1000, 'new_hi': high / 1000, 'open10_m': round(sum(r['open'] or 0 for r in O.values()) / 100), 'tiny_10k': round(tiny, 1), 'expected': round(sum(r['chance'] for r in rows) / 100, 1), 'n': len(rows), 'made': MADE, 'fixed': FIXED, 'as_of': AS_OF}]
for n, r in (('new_jobs', rows), ('new_jobs_born', born), ('new_jobs_facts', facts)):
    json.dump({'rows': r}, open(f'data/processed/{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if FIXED:
    pd.DataFrame(rows).to_csv(f'data/history/new-jobs-{FIXED}.csv', index=False, quoting=csv.QUOTE_MINIMAL)  # the dated record that the check will use
print(born); print(facts); print([(r['name'], r['parents']) for r in rows])
