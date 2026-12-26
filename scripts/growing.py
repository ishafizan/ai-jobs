"""Jobs that are growing fast now, as clues to where work is going -> data/processed/growing.json, growing_my.json

Lists: LinkedIn, "Jobs on the Rise 2026", 25 jobs in the United States and 15 in Singapore, January 2026. It ranks titles by how fast the number of
members starting them grew (US: 1 January 2023 to 31 July 2025) and also asks for enough job adverts. It gives ranks, not sizes. Read through press
copies of the lists. No list for Malaysia was found. The six groups are this project's own reading, not the publisher's.
Malaysia: Jobstreet by SEEK, AI Gauge, 30 November 2026, share of job adverts that contain an AI term, by field (six-month averages, 2024 and 2026).
Run from the repository root:  python scripts/growing.py
"""
import json
CLUES = [  # name, what it says, US (rank, title), Singapore
    ('Building AI', 'People who make AI work for a business, and people who prepare what it learns from.', [(1, 'AI engineer'), (2, 'AI consultant and strategist'), (4, 'Data annotator'), (5, 'AI and machine learning researcher')], [(1, 'AI engineer'), (2, 'Head of AI'), (3, 'Machine learning researcher')]),
    ('Building the places AI runs in', 'Data centres need people on site who build, test and repair.', [(11, 'Commissioning manager'), (17, 'Data centre technician'), (22, 'Construction project lead')], [(13, 'Health, safety and environment engineer')]),
    ('Caring and teaching', 'Work where people want a person, not a program.', [(19, 'Psychiatric nurse practitioner')], [(6, 'Guidance counsellor'), (7, 'Teacher'), (9, 'Medical officer'), (10, 'Psychologist')]),
    ('Money, rules and checking', 'Somebody has to get the numbers, the claims and the facts right.', [(6, 'Healthcare reimbursement specialist'), (15, 'Background investigator'), (20, 'Quantitative researcher and analyst'), (21, 'Financial adviser and planner'), (23, 'Legal researcher'), (25, 'Benefits adviser')], [(4, 'Payment operations specialist'), (8, 'Quantitative researcher')]),
    ('Meeting and persuading people', 'Selling, raising money and speaking for an organisation.', [(3, 'New home sales specialist'), (8, 'Advertising sales specialist'), (10, 'Sales executive'), (13, 'Field marketing representative'), (14, 'Fundraising officer'), (16, 'Business development executive'), (18, 'Travel adviser'), (24, 'Public affairs specialist')], [(5, 'Fundraising manager'), (11, 'Business development manager'), (14, 'Marketing representative')]),
    ('Working for yourself', 'More people start a firm or sell their own advice.', [(7, 'Strategic adviser and independent consultant'), (9, 'Founder'), (12, 'Venture partner')], [(12, 'Strategic adviser'), (15, 'Founder')])]
for k, n in ((2, 25), (3, 15)): assert sorted(r for c in CLUES for r, _ in c[k]) == list(range(1, n + 1))
rows = [{'clue': c, 'what': w, 'us_n': len(u), 'sg_n': len(s), 'us': '|'.join(f'{r}~{t}' for r, t in u), 'sg': '|'.join(f'{r}~{t}' for r, t in s)} for c, w, u, s in CLUES]
MY = [('Information and communication technology', 5.5, 15.4, 0), ('Advertising, arts and media', 3.0, 10.0, 0), ('Marketing and communications', 2.1, 7.7, 0), ('Consulting and strategy', 2.0, 7.5, 1), ('Design and architecture', 1.5, 6.0, 1), ('All job adverts', 1.0, 3.2, 0)]  # last column: 1 = the source gives a rounded figure
for n, d in (('growing', rows), ('growing_my', [{'field': f, 'y2024': a, 'y2026': b, 'about': q} for f, a, b, q in MY])):
    json.dump({'rows': d}, open(f'data/processed/{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print([(r['clue'], r['us_n'], r['sg_n']) for r in rows])
