"""How the chances of the sixteen predicted jobs were set -> data/processed/chances.json, chance_rates.json, title_check.csv

Step 1, measured. How often did a job title that was missing from the O*NET list get onto it within four years?
  - 42 jobs that two reports imagined in 2017 and 2018 (Cognizant, "21 Jobs of the Future" and "21 More Jobs of the Future"), Nov 2018 -> Nov 2022
  - 48 titles that grew fastest in the US (LinkedIn, "Jobs on the Rise" 2022 and 2023, two titles are on both lists), Nov 2022 -> Dec 2026
  Titles were matched by meaning, generously: any title that is loosely similar counts. That decision is written in CHECK below.
  The lists of 2018 and 2022 were read in a browser from https://www.onetcenter.org/db_releases.html. To repeat the check, save
  db_23_1_text.zip, db_27_1_text.zip and db_31_1_csv.zip in data/raw/onet/. Files that are missing are skipped, and the script says so.
Step 2, a rule with judgement in it. A job starts at the measured rate that fits it: many adverts, growing fast (32%), some adverts (halfway, 23%)
  or none found (14%). Each point for or against multiplies or divides the odds by 1.5. The result is rounded to 5.
Adverts were checked twice on 26 December 2026. The second check covered four jobs where other AI models (other_models.py) were far above
these chances, so the models steered what was checked again. Adverts level:
fleet technician some -> many (25 -> 30), authenticity examiner none -> some (25 -> 40), building and grid cyber technician (30) and AI auditor (40) unchanged.
The fleet technician then also got the point "several names would count", which most of the other jobs already had (30 -> 40). That gap was noticed after
the other models' higher answers had been read. The same gap was then closed for robot site manager and care robot coordinator (15 -> 25 each),
after Ishafizan questioned the first. Adverts for that work exist, but under ordinary titles, so the adverts level stayed at "some".
Run this before new_jobs.py and converge.py, which take their chances from chances.json:  python scripts/chances.py
"""
import collections, csv, json, os, re, zipfile

STEP = 1.5
LISTED, ADDED, NOT = 'listed at the start', 'added', 'not added'
I = [  # imagined jobs: title, search, result after four years, matching title
    ('Data detective', r'Data (Detective|Investigat)', NOT, ''), ('Bring your own IT facilitator', r'(Bring Your Own|BYO|Shadow IT|IT Facilitat)', NOT, ''), ('Ethical sourcing manager', r'(Ethic|Responsib|Sustainab)\w*.*(Sourc|Procure|Purchas|Supply)|(Sourc|Procure|Purchas|Supply).*(Ethic|Responsib|Sustainab)', LISTED, 'Sustainability Purchasing Agent'),
    ('AI business development manager', r'(\bAI\b|Artificial Intell).*(Business|Sales|Develop)', NOT, ''), ('Master of edge computing', r'Edge Comput', NOT, ''), ('Walker/talker', r'Walker|Companion', LISTED, 'Elderly Companion'), ('Fitness commitment counsellor', r'(Fitness|Wellness|Health) (Coach|Counsel)', LISTED, 'Online Health and Fitness Coach'),
    ('AI-assisted healthcare technician', r'(\bAI\b|Artificial Intell).*(Health|Medic|Clinic)|(Telehealth|Telemedicine).*Tech', NOT, ''), ('Cyber city analyst', r'(Cyber|Smart) ?Cit|City.*(Data|Cyber)', NOT, ''), ('Genomic portfolio director', r'Genom\w*.*(Director|Portfolio|Manager)', NOT, ''), ('Man-machine teaming manager', r'(Human|Man)[- ](Machine|Robot|AI|Computer).*Manag', NOT, ''),
    ('Financial wellness coach', r'Financial (Wellness|Coach|Health)', LISTED, 'Financial Wellness Coach'), ('Digital tailor', r'Digital (Tailor|Fashion)|Virtual (Tailor|Fit)', NOT, ''), ('Chief trust officer', r'Trust (and|&) Safety|Chief.*Trust', NOT, ''), ('Quantum machine learning analyst', r'Quantum.*(Comput|Machine|Analy)', NOT, ''), ('Virtual store sherpa', r'(Virtual|E-Commerce|Online).*(Store|Shop)|Sherpa', ADDED, 'E-Commerce Personal Shopper'),
    ('Personal data broker', r'Data Broker', NOT, ''), ('Personal memory curator', r'Memor(y|ies) (Cur|Keep)|Personal Histor|Reminisc', NOT, ''), ('Augmented reality journey builder', r'Augmented|Mixed Reality|Extended Reality|\bXR\b|AR/VR', NOT, ''), ('Highway controller', r'Drone Traffic|Unmanned.*Traffic|Traffic.*(Unmanned|Autonomous)', NOT, ''), ('Genetic diversity officer', r'Genetic Diversity|Genetic.*(Officer|Equal)', NOT, ''),
    ('Data trash engineer', r'Data (Trash|Clean|Quality|Hygiene|Curat)', ADDED, 'Data Quality Analyst'), ('Juvenile cybercrime rehabilitation counsellor', r'(Juvenile|Youth).*Cyber|Cyber\w*.*(Counsel|Rehab)', NOT, ''), ('Joy adjutant', r'Happiness', NOT, ''), ('Head of business behaviour', r'Behavio\w+.*(Business|Insight|Econom)|Business Behavio|People Analytics', NOT, ''), ('Uni4Life coordinator', r'Life-?long', NOT, ''), ('E-sports arena builder', r'E-?sports.*(Build|Arena|Design)', NOT, ''),
    ('Tidewater architect', r'Tidewater|Coastal.*(Architect|Engineer|Resil)', ADDED, 'Coastal Engineer'), ('Virtual reality arcade manager', r'(Virtual Reality|\bVR\b|Arcade).*Manag', NOT, ''), ('Vertical farm consultant', r'(Vertical|Urban|Indoor) (Farm|Agri)', NOT, ''), ('Subscription management specialist', r'Subscription.*Manag', NOT, ''), ('Chief purpose planner', r'Purpose (Officer|Plan)', NOT, ''), ('Cyber attack agent', r'Cyber.*(Attack|Offen|Operat|Warfare)|Red Team|Ethical Hack', LISTED, 'Certified Ethical Hacker'),
    ('Voice UX designer', r'Voice.*(UX|User|Interface|Design)|Conversation\w*.*Design', NOT, ''), ('Smart home design manager', r'Smart Home|Home Automation', ADDED, 'Smart Home Expert'), ('Algorithm bias auditor', r'Algorithm\w*.*(Bias|Audit)|Bias.*Audit', NOT, ''), ('Cyber calamity forecaster', r'Cyber.*(Forecast|Threat|Risk)', ADDED, 'Cybersecurity Threat Analyst'), ('Virtual identity defender', r'Identity.*(Defend|Protect|Access|Theft|Verif)|Deepfake', NOT, ''),
    ('Head of machine personality design', r'(Machine|Robot|Bot|\bAI\b).*Personality|Chatbot', NOT, ''), ('Machine risk officer', r'(Model|Machine|\bAI\b) Risk', NOT, ''), ('Flying car developer', r'Flying Car|(eVTOL|Air Mobility|Air Taxi).*(Develop|Engineer|Design)', NOT, ''), ('Haptic interface designer', r'Haptic', NOT, '')]
G = [  # titles growing fast in hiring: same columns
    ('Vaccine Specialist', r'Vaccin', LISTED, 'Vaccinator'), ('Diversity and Inclusion Manager', r'Diversity', LISTED, 'Diversity Manager'), ('Customer Marketing Manager', r'Customer Market', NOT, ''), ('Machine Learning Engineer', r'Machine Learning Eng', LISTED, 'Machine Learning Engineer'), ('Process Development Scientist', r'Process Development', LISTED, 'Process Development Engineer'), ('Business Development Representative', r'Business Development Rep', LISTED, 'Business Development Representative'),
    ('Search Marketing Manager', r'Search (Engine )?Market', LISTED, 'Search Marketing Specialist'), ('User Experience Researcher', r'User (Experience|Research).*Research|UX Research', ADDED, 'UX Researcher (User Experience Researcher)'), ('Business System Administrator', r'Business Systems? Admin', NOT, ''), ('Analyst Relations Specialist', r'Analyst Relations', NOT, ''), ('Technical Product Manager', r'Technical Product (Man|Own)', NOT, ''), ('Talent Acquisition Specialist', r'Talent Acquisition', LISTED, 'Talent Acquisition Specialist'),
    ('Head of Financial Planning', r'Financial Planning', LISTED, 'Financial Planning Manager'), ('Surgical Intensive Care Nurse', r'Surgical (Intensive|ICU)|SICU', NOT, ''), ('Back End Developer', r'Back[- ]?End', LISTED, 'Back-End Web Developer'), ('Mergers and Acquisitions Manager', r'Merger', LISTED, 'Mergers and Acquisitions Associate (M and A Associate)'), ('Postpartum Nurse', r'Postpartum', LISTED, 'Postpartum Nurse'), ('Enterprise Account Director', r'Enterprise (Account|Sales)', LISTED, 'Enterprise Salesperson'),
    ('Customer Solutions Engineer', r'Solutions Eng', LISTED, 'Solutions Engineer'), ('Land Development Manager', r'Land Develop', LISTED, 'Land Development Manager'), ('Site Reliability Manager', r'Site Reliab', LISTED, 'Site Reliability Engineer'), ('Molecular Biologist', r'Molecular Biolog', LISTED, 'Molecular Biologist'), ('Head of Sales Operations', r'Sales Operations', LISTED, 'Sales Operations Analyst'), ('Strategic Sales Specialist', r'Strategic (Sales|Account)', NOT, ''), ('Chief Human Resources Officer', r'Chief Human Res', NOT, ''),
    ('Head of Revenue Operations', r'Revenue Op', NOT, ''), ('Human Resources Analytics Manager', r'(Human Resources?|HR|People|Workforce) Analy', LISTED, 'HR Analyst (Human Resources Analyst)'), ('Truck Driver', r'^Truck Driver', LISTED, 'Truck Driver'), ('Employee Experience Manager', r'Employee Experience', ADDED, 'Employee Experience Specialist'), ('Sales Enablement Specialist', r'Enablement', NOT, ''), ('Advanced Practice Provider', r'Advanced Practice Prov', LISTED, 'Advanced Practice Provider'), ('Growth Marketing Manager', r'Growth (Hack|Market|Special)', LISTED, 'Growth Hacker'),
    ('Data Governance Manager', r'Data Govern', ADDED, 'Data Governance Analyst'), ('Grants Management Specialist', r'Grants? Manage', LISTED, 'Grant Manager'), ('Molecular Technologist', r'Molecular Tech', ADDED, 'Molecular Technologist'), ('Content Designer', r'Content Design', NOT, ''), ('Sustainability Analyst', r'Sustainability (Analyst|Specialist)', LISTED, 'Sustainability Analyst'), ('Strategy and Operations Manager', r'Strategy (and|&) Op', NOT, ''), ('Chief People Officer', r'Chief People', NOT, ''), ('Sales Development Representative', r'Sales Development', LISTED, 'Sales Development Representative'),
    ('Online Campaign Manager', r'Campaign Manager', LISTED, 'Campaign Manager'), ('Product Operations Manager', r'Product Operations', NOT, ''), ('Sales Compensation Manager', r'Sales Comp', ADDED, 'Sales Compensation Analyst'), ('Head of Rewards', r'Rewards', ADDED, 'Total Rewards Manager'), ('Deal Manager', r'\bDeal (Man|Desk)', NOT, ''), ('Customer Success Associate', r'Customer Success', ADDED, 'Customer Success Manager'), ('Channel Account Executive', r'Channel (Account|Sales|Manager)', LISTED, 'Channel Manager'), ('Director of Bioinformatics', r'Bioinformatics (Director|Manager)|Director of Bioinf', NOT, '')]
AI_TITLES = [('Nov 2018', 2), ('Nov 2020', 4), ('Nov 2021', 4), ('Nov 2022', 5), ('Nov 2023', 9), ('Nov 2024', 9), ('Dec 2025', 11), ('Dec 2026', 22)]  # titles about AI or machine learning on the list
TEN, SIX = 'Future jobs', 'Where jobs converge'
J = [  # name, view, adverts today, points for, points against
    ('AI agent supervisor', TEN, 'many', ['adverts grew more than tenfold in a year', 'several names would count', 'cybersecurity brought managers of its own'], ['"AI Orchestration Specialist" is already listed']),
    ('Robot and drone fleet technician', TEN, 'many', ['several names would count', 'cybersecurity brought a technician'], ['robotics technicians and fleet technicians are already listed']),
    ('AI auditor', TEN, 'some', ['a law and a professional credential name the work', 'several names would count', 'cybersecurity brought an assessor'], ['information systems auditors are already listed']),
    ('Clinical AI safety officer', TEN, 'some', ['the main US hospital accreditor has guidance and a certification for it', 'several names would count'], ['clinical informatics and patient safety titles are already listed']),
    ('Authenticity examiner', TEN, 'some', ['a US standards body has started work on how to do it', 'several names would count', 'cybersecurity brought forensic analysts'], ['document examiners and digital media analysts are already listed']),
    ('Language and culture tester for AI', TEN, 'some', ['several names would count', 'cybersecurity brought testers'], ['most adverts are for short freelance work']),
    ('AI accident investigator', TEN, 'none', ['laws in several places ask for reports of serious AI incidents', 'several names would count', 'cybersecurity brought incident responders'], []),
    ('AI learning coach in schools', TEN, 'some', ['several names would count', 'cybersecurity brought instructors'], ['instructional coaches are already listed']),
    ('"Made by humans" certifier', TEN, 'none', [], ['a well-known label takes the author\'s word, with no inspector']),
    ('Digital afterlife manager', TEN, 'none', [], ['estate administrators are already listed']),
    ('Legal engineer', SIX, 'many', ['adverts grew more than tenfold in a year', 'several names would count'], []),
    ('Building and grid cyber technician', SIX, 'some', ['several names would count', 'cybersecurity brought a technician'], ['control systems technicians are already listed']),
    ('Care robot coordinator', SIX, 'some', ['several names would count'], ['robotics technicians are already listed']),
    ('Robot site manager', SIX, 'some', ['several names would count'], ['construction managers can take it on']),
    ('AI companion safety reviewer', SIX, 'none', ['a California law asks for safety protocols and yearly reports', 'several names would count'], []),
    ('Fair decisions advocate', SIX, 'none', ['a Colorado law gives a right to human review from 2027'], ['ombudsmen and appeals specialists are already listed'])]

def titles(v):  # the title list of one release, or None when the file is not here
    p = f"data/raw/onet/db_{v}_{'csv' if v >= '31' else 'text'}.zip"
    if not os.path.exists(p):
        return None
    z = zipfile.ZipFile(p); n = next(n for n in z.namelist() if re.search(r'(job_titles\.csv|(Alternate|Job) Titles\.txt)$', n)); r = csv.reader(z.open(n).read().decode('utf-8-sig').splitlines(), delimiter=',' if n.endswith('csv') else '\t', quoting=csv.QUOTE_MINIMAL if n.endswith('csv') else csv.QUOTE_NONE)
    h = next(r); i = next(k for k, c in enumerate(h) if c in ('Job Title', 'Alternate Title')); return {q[i] for q in r if len(q) > i}

rates, out = {}, []
for key, rows, a, b, y in (('imagined', I, '23_1', '27_1', '2018 to 2022'), ('growing', G, '27_1', '31_1', '2022 to 2026')):
    A, B = titles(a), titles(b); n = collections.Counter(r[2] for r in rows); rates[key] = (n[ADDED], n[ADDED] + n[NOT])
    print(key, dict(n), 'checked against', [v for v, t in ((a, A), (b, B)) if t] or 'no list (files not here)')
    for t, s, res, m in rows:
        re.compile(s); out.append({'group': key, 'years': y, 'title': t, 'result': res, 'match': m, 'search': s})
        if B is not None and res == NOT: assert not any(re.search(s, x) for x in B), (t, [x for x in B if re.search(s, x)])
        if B is not None and res == ADDED: assert m in B, (t, m)
        if A is not None and res != LISTED: assert not any(re.search(s, x) for x in A), (t, [x for x in A if re.search(s, x)])
        if A is not None and res == LISTED: assert m in A, (t, m)
now = titles('31_1')
if now:
    k = sum(bool(re.search(r'\bAI\b|Artificial Intelligence|Machine Learning', x)) and 'Insemination' not in x for x in now); assert k == AI_TITLES[-1][1], k

lo, hi = (rates[k][0] / rates[k][1] for k in ('imagined', 'growing')); START = {'many': hi, 'some': (lo + hi) / 2, 'none': lo}
def chance(level, up, down, step=STEP):
    o = START[level] / (1 - START[level]) * step ** (up - down); return 5 * round(100 * o / (1 + o) / 5)
rows = [{'name': n, 'view': v, 'adverts': a, 'start': round(100 * START[a]), 'up': len(f), 'down': len(g), 'for': '; '.join(f), 'against': '; '.join(g), 'chance': chance(a, len(f), len(g))} for n, v, a, f, g in J]
tot = lambda s: sum(chance(a, len(f), len(g), s) for _, _, a, f, g in J) / 100
def spread(ch, cover=0.9):  # the middle range of how many come true, if the chances are fair and the jobs are independent
    p = [1.0]
    for c in ch: p = [(p[i] if i < len(p) else 0) * (1 - c / 100) + (p[i - 1] * c / 100 if i else 0) for i in range(len(p) + 1)]
    cum = [sum(p[:i + 1]) for i in range(len(p))]; t = (1 - cover) / 2; return next(i for i, c in enumerate(cum) if c > t), next(i for i, c in enumerate(cum) if c >= 1 - t)
ten, six = ([r['chance'] for r in rows if r['view'] == v] for v in (TEN, SIX)); s10, s6, s16 = spread(ten), spread(six), spread(ten + six)
facts = [{'im_hit': rates['imagined'][0], 'im_n': rates['imagined'][1], 'im_pct': round(100 * lo), 'gr_hit': rates['growing'][0], 'gr_n': rates['growing'][1], 'gr_pct': round(100 * hi), 'mid_pct': round(50 * (lo + hi)), 'all_n': len(rows), 'all_exp': round(tot(STEP), 1), 'all_mean': round(100 * tot(STEP) / len(rows)), 'low_exp': round(min(tot(1.3), tot(2)), 1), 'high_exp': round(max(tot(1.3), tot(2)), 1),
          'ten_lo': s10[0], 'ten_hi': s10[1], 'six_lo': s6[0], 'six_hi': s6[1], 'all_lo': s16[0], 'all_hi': s16[1], 'ai_2018': AI_TITLES[0][1], 'ai_2022': AI_TITLES[3][1], 'ai_2025': AI_TITLES[6][1], 'ai_2026': AI_TITLES[7][1]}]
for n, d in (('chances', rows), ('chance_rates', facts)):
    json.dump({'rows': d}, open(f'data/processed/{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
w = csv.DictWriter(open('data/processed/title_check.csv', 'w', newline='', encoding='utf-8'), out[0].keys()); w.writeheader(); w.writerows(out)
print(facts); print([(r['name'], r['start'], r['chance']) for r in rows])
