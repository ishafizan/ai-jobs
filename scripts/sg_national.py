"""Singapore national sources for the Countries tab.

1. sg_firms.json      MOM quarterly AI survey, 1Q and 3Q 2026 (press release, 21 Dec 2026).
2. sg_graduates.json  Joint Autonomous Universities Graduate Employment Survey 2025, by course cluster.
3. sg_fin_roles.json  134 job titles in the Gen AI Jobs Transformation Map for financial services (MAS, IBF),
                      each with a function and closest ISCO-08 occupation chosen by hand for this project.
Figures are typed from the published pages. Run from the repository root:  python scripts/sg_national.py
"""
import csv
import json

BAND = {'Exposed: Gradient 4': 'High', 'Exposed: Gradient 3': 'High', 'Exposed: Gradient 2': 'Moderate',
        'Exposed: Gradient 1': 'Moderate', 'Minimal Exposure': 'Minimal', 'Not Exposed': 'Not exposed'}
ilo = {r['ISCO_08']: r for r in csv.DictReader(open('data/processed/ilo_occupations.csv', encoding='utf-8'))}
FIX = {'2522': 'Systems Administrators'}


def save(name, rows):
    json.dump({'rows': rows}, open(f'data/processed/{name}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))


save('sg_firms', [
    {'measure': 'Firms using AI', 'base': 'All firms surveyed', 'q1': 21.1, 'q3': 26.6},
    {'measure': 'Redesigned jobs', 'base': 'Firms using AI', 'q1': 18.9, 'q3': 23.5},
    {'measure': 'Reduced hiring', 'base': 'Firms using AI', 'q1': 8.5, 'q3': 19.9},
    {'measure': 'Created AI-related roles', 'base': 'Firms using AI', 'q1': 13.9, 'q3': 17.5},
    {'measure': 'Redeployed workers', 'base': 'Firms using AI', 'q1': 11.2, 'q3': 17.4},
    {'measure': 'Reduced headcount', 'base': 'Firms using AI', 'q1': 6.2, 'q3': 16.1}])

# cluster, full-time permanent % 2025, 2024, in any work % 2025, 2024, median gross monthly salary S$ 2025, 2024
save('sg_graduates', [dict(zip(['cluster', 'ftp25', 'ftp24', 'emp25', 'emp24', 'pay25', 'pay24'], r)) for r in [
    ('Arts, design & media', 50.0, 62.0, 77.5, 82.3, 3840, 3800),
    ('Built environment', 78.2, 81.4, 84.8, 88.5, 4268, 4100),
    ('Business', 77.8, 83.8, 87.0, 90.7, 4400, 4350),
    ('Engineering', 72.1, 77.2, 80.0, 83.2, 4600, 4528),
    ('Health sciences', 89.2, 92.1, 94.7, 94.8, 4050, 4000),
    ('Humanities & social sciences', 70.7, 72.1, 82.2, 86.2, 4350, 4250),
    ('Information & digital technologies', 78.3, 82.7, 86.5, 89.7, 5500, 5500),
    ('Sciences', 69.1, 72.3, 80.1, 83.1, 4200, 4125)]])

F = {'S': 'Sales & relationships', 'C': 'Customer service & experience', 'O': 'Operations', 'R': 'Risk',
     'K': 'Compliance & financial crime', 'A': 'Finance & accounting', 'I': 'Investment & trading', 'P': 'Product & marketing',
     'U': 'Actuarial & underwriting', 'T': 'Technology & data', 'L': 'Legal & audit', 'B': 'Business & transformation'}
# title | function | ISCO-08. Heads, directors and managers of teams take a management code.
MORE = """Accountant/Senior accounts executive|A|2411
Agency director/Segment lead|S|1346
Applications support engineer|T|3512
Artificial intelligence applied researcher|T|2519
Associate applications support engineer|T|3512
Associate infrastructure engineer|T|2523
Associate software engineer|T|2512
Associate systems support engineer|T|3512
Business analyst/Artificial intelligence translator|T|2511
Compliance advisory manager|K|1219
Credit and lending operations manager|O|1346
Customer experience executive/User experience executive|C|2431
Customer experience manager/User experience manager|C|1221
Customer service manager|C|1346
Customer service officer/Bank teller|C|4211
Digital transformation executive|B|2421
Digital transformation manager|B|1219
Financial planning and analysis manager|A|1211
Head of business management|B|1219
Head of client investment performance and reporting|I|1346
Head of client service/Client support services director|C|1346
Head of compliance|K|1219
Head of customer experience/Head of user experience|C|1221
Head of customer service|C|1346
Head of digital transformation|B|1219
Head of financial crime compliance|K|1219
Head of KYC/Customer due diligence/Head of client lifecycle|K|1219
Head of legal|L|1349
Head of market and liquidity risk management|R|1211
Head of operational risk management|R|1219
Head of operations|O|1346
Head of operations risk and control|R|1219
Head of portfolio management|I|1346
Head of product desk/Head of product sales|P|1221
Head of product management|P|1221
Head of product marketing|P|1221
Head of reserving and pricing actuarial|U|1346
Head of risk analytics/Head of compliance analytics|R|1219
Head of risk strategy|R|1219
Head of sales and distribution/Head of coverage|S|1221
Head of software engineering|T|1330
Head of technology, information, and cybersecurity risk management|R|1330
Head of trading desk/Head of trading floor/Head of dealing/Head of execution|I|1346
Head of underwriting|U|1346
Head of wealth planning/Director of wealth planning|S|1346
Infrastructure engineer|T|2523
Infrastructure engineering manager|T|1330
Internal audit senior manager/Internal audit manager|L|1211
Investment counsellor team lead|I|1346
KYC/Customer due diligence manager|K|1219
Operational risk manager|R|1219
Operations risk and control analyst|R|2421
Operations risk and control manager|R|1219
Paralegal/Legal executive|L|3411
Product manager|P|1221
Product marketing manager|P|1221
Product development manager|P|1221
Product specialist/Product sales specialist|P|3311
Relationship management director – Commercial|S|1346
Relationship management director – Corporate and large MNCs|S|1346
Relationship management director – Financial institutions and non-bank financial institutions|S|1346
Relationship management director – Private banking/Team leader|S|1346
Relationship management director – Retail/Head of personal banking|S|1346
Relationship management director – SMEs|S|1346
Relationship manager – Commercial|S|2412
Relationship manager – Corporate and large multinational companies (MNCs)|S|2412
Relationship manager – Financial institutions and non-bank financial institutions|S|2412
Relationship manager – Private banking|S|2412
Relationship manager – Retail banking/Personal banking manager|S|2412
Relationship manager – SMEs|S|2412
Reserving and pricing actuarial manager|U|1346
Software engineering manager|T|1330
Software engineer|T|2512
Systems support engineer|T|3512
Transaction banking operations manager|O|1346
Treasury operations manager/Market operations manager|O|1346
Underwriting manager|U|1346
Underwriting executive|U|3321"""
NEW = """Account operations analyst|O|4312
Account operations manager|O|1346
Accounts executive/Accounts assistant|A|4311
Agency manager/Team lead|S|1346
Assistant relationship manager – Private banking|S|2412
Assistant relationship manager – Retail banking/Personal banking executive|S|2412
Assistant relationship manager/Relationship associate|S|2412
Assistant relationship manager/Relationship associate – SMEs|S|2412
Assistant relationship manager/Relationship associate – Commercial|S|2412
Assistant relationship manager/Relationship associate – Corporate and large MNCs|S|2412
Assistant wealth planner|S|2412
Accounting executive|A|3313
Business manager|B|1219
Credit and lending operations analyst|O|4312
Client investment performance and reporting analyst|I|2413
Client portfolio analyst|I|2413
Client portfolio manager|I|2412
Client service manager/Client support service manager|C|1346
Client service officer/Client support service officer|C|4229
Compliance advisory executive|K|2422
Compliance analyst|K|2422
Data analyst|T|2511
Execution trader|I|3311
Financial crime compliance executive|K|2422
Financial crime compliance manager|K|1219
Financial planner/Insurance agent/Bancassurance specialist|S|3321
Investment counsellor|I|2412
Investment counsellor assistant|I|2412
KYC/Customer due diligence analyst|K|4312
Legal counsel|L|2611
Management accountant/Financial planning and analysis analyst/Business analyst|A|2411
Market and liquidity risk analyst|R|2413
Market and liquidity risk manager|R|1211
Operational risk analyst|R|2421
Operational risk assistant|R|4312
Pricing actuarial executive|U|2120
Portfolio analyst/Investment analyst/Fund management assistant|I|2413
Portfolio manager/Investment manager/Fund manager|I|2412
Product analyst|P|2431
Product development analyst|P|2431
Product marketing executive|P|2431
Project manager/Scrum master|T|2421
Quantitative trader|I|3311
Research analyst|I|2413
Reserving actuarial executive|U|2120
Risk analytics analyst/Compliance analytics analyst|R|2413
Risk analytics manager/Compliance analytics manager|R|1219
Risk strategy manager|R|1219
Sales and distribution specialist/Coverage officer|S|3311
Senior internal auditor/Internal auditor|L|2411
Technology, information, and cybersecurity risk analyst|R|2529
Technology, information, and cybersecurity risk manager|R|1330
Trader|I|3311
Transaction banking operations analyst|O|4312
Treasury operations analyst/Market operations analyst|O|4312
Wealth planner|S|2412"""
rows = []
for impact, block in (('Do more', MORE), ('Do more and do new', NEW)):
    for line in block.splitlines():
        title, f, code = line.split('|')
        o = ilo[code]
        rows.append({'id': len(rows) + 1, 'role': title, 'impact': impact, 'function': F[f], 'isco': code,
                     'isco_title': FIX.get(code, o['Title']), 'score': float(o['mean']), 'band': BAND[o['gradient']],
                     'manager': 1 if code[0] == '1' else 0})
save('sg_fin_roles', rows)
if __name__ == '__main__':
    for i in ('Do more', 'Do more and do new'):
        s = [r for r in rows if r['impact'] == i]
        n = [r for r in s if not r['manager']]
        print(i, len(s), 'high', sum(r['band'] == 'High' for r in s), 'managers', len(s) - len(n),
              '| non-managers high', sum(r['band'] == 'High' for r in n), 'of', len(n))
