"""II for TalentCorp's 84 roles -> data/processed/talentcorp_roles.json and .csv. Method: see ii_model.py.
Roles whose ISCO code matches a dashboard job take that job's scores (the average if several share the code); the other
22 ISCO codes are matched by hand to one O*NET occupation."""
import json, sys
import pandas as pd
sys.path.insert(0, 'scripts')
import ii_model as M

ISCO_ONET = {2141: '17-2112.00', 2145: '17-2041.00', 2149: '17-2141.00', 2424: '13-1151.00', 2511: '15-1211.00', 2522: '15-1244.00', 2529: '15-1212.00', 3111: '19-4031.00',
 3119: '17-3026.00', 3122: '51-1011.00', 3257: '19-5011.00', 3339: '13-1023.00', 3432: '27-1025.00', 3511: '15-1232.00', 3513: '15-1231.00', 4322: '43-5061.00', 4415: '43-4071.00',
 4416: '43-4161.00', 7233: '49-9041.00', 8160: '51-3092.00', 8344: '53-7051.00', 9329: '51-9198.00'}
NOTE = {2149: 'Field Engineer (pharma) matched to Mechanical Engineers; approximate', 3339: 'Contract specialist matched to Purchasing Agents',
        2529: 'Security analyst roles matched to Information Security Analysts', 3119: 'QA technician matched to Industrial Engineering Technologists'}
W = pd.DataFrame(json.load(open('data/processed/world_occupations.json'))['rows']); cols = ['ii_' + k.lower() for t in M.CRIT for k in M.CRIT[t]] + ['ii_build', 'ii_assure']
s = M.scores({i: [c] for i, c in ISCO_ONET.items()}); s.columns = [c if c.startswith('ii_') else 'ii_' + c.lower() for c in s.columns]
def quad(b, a):  # same 50-point cut-offs as the AI readiness tab
    return 'No II data' if b is None else 'Halfway or more on both' if b >= 50 and a >= 50 else 'Closer to building' if b >= 50 else 'Closer to compliance' if a >= 50 else 'Under halfway on both'
R = json.load(open('data/processed/talentcorp_roles.json'))
for r in R['rows']:
    for k in [k for k in r if k.startswith('ii_')]: del r[k]
    i = r['isco']; m = W[W.isco == i].dropna(subset=['ii_build'])
    if len(m): v, b = m[cols].mean(), 'world occupation: ' + ' + '.join(m.occupation)
    elif i in ISCO_ONET: v, b = s.loc[i, cols], 'O*NET ' + ISCO_ONET[i] + (' (' + NOTE[i] + ')' if i in NOTE else '')
    else: v, b = None, 'no O*NET skill ratings for the matched occupation'
    for c in cols: r[c] = None if v is None else round(float(v[c]), 1)
    r['ii_basis'] = b; r['ii_quad'] = quad(r['ii_build'], r['ii_assure'])
json.dump(R, open('data/processed/talentcorp_roles.json', 'w'), separators=(',', ':')); d = pd.DataFrame(R['rows']); d.to_csv('data/processed/talentcorp_roles.csv', index=False)
print(d.ii_quad.value_counts().to_dict()); print(d.groupby('sector')[['ii_build', 'ii_assure']].mean().round(1))
