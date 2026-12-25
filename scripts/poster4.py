"""Poster 4 ("How replaceable is your job by AI in 2027?", betterwavefinance): 40 jobs checked against the source data.

Scores were typed from the image. "lower_pay" marks jobs below the poster's $90K line; "above_us_median" marks those of
them that pay more than the US median for all jobs, $50,980. All 40 were checked against BLS OEWS, May 2025.
Run from the repository root:  python scripts/poster4.py
"""
import csv
import json

MS = {r['title']: float(r['ai_applicability_score']) for r in csv.DictReader(open('data/raw/microsoft/ai_applicability_scores.csv', encoding='utf-8-sig'))}
# poster label | poster score | title in the source data | below the $90K line | above the US median
T = """Oral surgeons|2.6|Oral and Maxillofacial Surgeons|0|1
Nurse anesthetists|7.5|Nurse Anesthetists|0|1
Airline pilots|9.9|Airline Pilots, Copilots, and Flight Engineers|0|1
CEOs|15.6|Chief Executives|0|1
Dentists|4.6|Dentists, General|0|1
Lawyers|18.0|Lawyers|0|1
Physicists|23.5|Physicists|0|1
Veterinarians|15.5|Veterinarians|0|1
Software developers|27.8|Software Developers|0|1
Astronomers|28.1|Astronomers|0|1
Data scientists|35.7|Data Scientists|0|1
Political scientists|39.1|Political Scientists|0|1
Mathematicians|38.6|Mathematicians|0|1
Mechanical engineers|25.7|Mechanical Engineers|0|1
Civil engineers|20.5|Civil Engineers|0|1
Architects|17.5|Architects, Except Landscape and Naval|0|1
Registered nurses|12.2|Registered Nurses|0|1
Financial analysts|27.8|Financial and Investment Analysts|0|1
Web developers|35.3|Web Developers|0|1
Police officers|14.3|Police and Sheriff's Patrol Officers|1|1
Accountants|19.5|Accountants and Auditors|1|1
Plumbers|7.4|Plumbers, Pipefitters, and Steamfitters|1|1
Electricians|15.1|Electricians|1|1
Carpenters|5.6|Carpenters|1|1
Massage therapists|1.2|Massage Therapists|1|1
Firefighters|7.0|Firefighters|1|1
Chefs|15.1|Chefs and Head Cooks|1|1
Flight attendants|23.9|Flight Attendants|1|1
Graphic designers|22.8|Graphic Designers|1|1
Editors|36.7|Editors|1|1
Writers & authors|45.4|Writers and Authors|1|1
Journalists|38.3|News Analysts, Reporters, and Journalists|1|1
Interpreters & translators|49.2|Interpreters and Translators|1|1
Barbers|9.5|Barbers|1|0
Security guards|13.9|Security Guards|1|0
Dishwashers|1.8|Dishwashers|1|0
Bartenders|17.8|Bartenders|1|0
Customer service|40.8|Customer Service Representatives|1|0
Telemarketers|40.4|Telemarketers|1|0
Cashiers|29.8|Cashiers|1|0"""
jobs = []
for l in T.splitlines():
    n, s, t, lo, ab = l.split('|')
    jobs.append({'job': n, 'poster_score': float(s), 'source_title': t, 'source_score': round(MS[t] * 100, 1), 'lower_pay': int(lo), 'above_us_median': int(ab)})
assert len(jobs) == 40
v = sorted(x * 100 for x in MS.values())
bins = [{'from': a, 'to': a + 5, 'all_jobs': sum(a <= x < a + 5 for x in v), 'poster_jobs': sum(a <= j['source_score'] < a + 5 for j in jobs),
         'poster_names': ', '.join(j['job'] for j in jobs if a <= j['source_score'] < a + 5)} for a in range(0, 50, 5)]
assert sum(b['all_jobs'] for b in bins) == len(v) == 785 and sum(b['poster_jobs'] for b in bins) == 40
summary = {'n': 40, 'match': sum(abs(j['poster_score'] - j['source_score']) < 0.06 for j in jobs), 'all_n': len(v), 'median': round(v[len(v) // 2], 1), 'max': round(v[-1], 1),
           'poster_over20': sum(j['source_score'] >= 20 for j in jobs), 'poster_over20_pct': round(sum(j['source_score'] >= 20 for j in jobs) / 40 * 100),
           'all_over20_pct': round(sum(x >= 20 for x in v) / len(v) * 100), 'lower_n': sum(j['lower_pay'] for j in jobs),
           'lower_above_median': sum(j['lower_pay'] and j['above_us_median'] for j in jobs)}
for name, rows in (('poster4', jobs), ('poster4_bins', bins), ('poster4_summary', [summary])):
    json.dump({'rows': rows}, open(f'data/processed/{name}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(summary)
print([(b['from'], b['all_jobs'], b['poster_jobs']) for b in bins])
