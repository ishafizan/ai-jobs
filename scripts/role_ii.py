"""II scores for TalentCorp's 84 roles. Roles whose ISCO code matches a world occupation take that occupation's
scores (average if two share the code); the other 22 ISCO codes are matched by hand to one O*NET occupation."""
import pandas as pd, numpy as np, json
src=open('scripts/ii_compute.py').read().split('rows=[]')[0]
exec(src)   # CRIT, TARGET, MEAN, weights, tgt_lv, ILO_MAX, MS_MAX, ms
ISCO_ONET={2141:'17-2112.00',2145:'17-2041.00',2149:'17-2141.00',2424:'13-1151.00',2511:'15-1211.00',2522:'15-1244.00',
 2529:'15-1212.00',3111:'19-4031.00',3119:'17-3026.00',3122:'51-1011.00',3257:'19-5011.00',3339:'13-1023.00',3432:'27-1025.00',
 3511:'15-1232.00',3513:'15-1231.00',4322:'43-5061.00',4415:'43-4071.00',4416:'43-4161.00',7233:'49-9041.00',8160:'51-3092.00',
 8344:'53-7051.00',9329:'51-9198.00'}
NOTE={2149:'Field Engineer (pharma) matched to Mechanical Engineers; approximate',3339:'Contract specialist matched to Purchasing Agents',
      2529:'Security analyst roles matched to Information Security Analysts',3119:'QA technician matched to Industrial Engineering Technologists'}
ex=pd.read_csv('data/ii/onet_31_1_extract_roles.csv'); ex['key']=ex.file.str[0]+':'+ex.element
lvp=ex.pivot_table(index='onet_soc',columns='key',values='value')
W=pd.DataFrame(json.load(open('data/processed/world_occupations.json'))['rows'])
cols=['ii_b1','ii_b2','ii_b3','ii_b4','ii_b5','ii_b6','ii_a1','ii_a2','ii_a3','ii_a4','ii_a5','ii_a6','ii_build','ii_assure']
R=json.load(open('data/processed/talentcorp_roles.json'))
for r in R['rows']:
    m=W[W.isco==r['isco']].dropna(subset=['ii_build'])
    if len(m):
        for c in cols: r[c]=round(float(m[c].mean()),1)
        r['ii_basis']='world occupation: '+' + '.join(m.occupation); continue
    if r['isco'] not in ISCO_ONET:
        for c in cols: r[c]=None
        r['ii_basis']='no O*NET skill ratings for the matched occupation'; continue
    code=ISCO_ONET[r['isco']]; lv=lvp.loc[code]; s={}
    for tr,cr in CRIT.items():
        for c,(nm,els) in cr.items():
            v=[min(max((lv[e]-MEAN[e]['LV'])/(tgt_lv[tr][e]-MEAN[e]['LV']),0),1) for e in els if tgt_lv[tr][e]>MEAN[e]['LV']]
            s[c]=10*float(np.mean(v))
    e=10*min(r['ilo_score']/ILO_MAX,1); u=10*min(float(ms.loc[{'13-1023':'13-1020'}.get(code[:7],code[:7]),'ai_applicability_score'])/MS_MAX,1)
    s['B5']=s['A5']=e; s['B6']=s['A6']=u
    for c in ['B1','B2','B3','B4','B5','B6','A1','A2','A3','A4','A5','A6']: r['ii_'+c.lower()]=round(s[c],1)
    r['ii_build']=round(sum(weights['build']['B%d'%k]*s['B%d'%k] for k in range(1,7))/10,1)
    r['ii_assure']=round(sum(weights['assure']['A%d'%k]*s['A%d'%k] for k in range(1,7))/10,1)
    r['ii_basis']='O*NET '+code+(' ('+NOTE[r['isco']]+')' if r['isco'] in NOTE else '')
json.dump(R,open('data/processed/talentcorp_roles.json','w'),separators=(',',':'))
d=pd.DataFrame(R['rows']); d.to_csv('data/processed/talentcorp_roles.csv',index=False)
print(d.sort_values('ii_build',ascending=False)[['role','sector','ii_build','ii_assure']].head(8).to_string(index=False))
print(d.sort_values('ii_assure',ascending=False)[['role','sector','ii_build','ii_assure']].head(6).to_string(index=False))
print(d.groupby('sector')[['ii_build','ii_assure']].mean().round(1)); print(d.groupby('family')[['ii_build','ii_assure']].mean().round(1).sort_values('ii_build'))
print('nulls',d.ii_build.isna().sum())
# readiness quarter, same 50-point cut-offs as the AI readiness tab
def quad(r):
    b,a=r.get('ii_build'),r.get('ii_assure')
    if b is None: return 'No II data'
    return 'Halfway or more on both' if b>=50 and a>=50 else 'Closer to building' if b>=50 else 'Closer to assurance' if a>=50 else 'Under halfway on both'
for r in R['rows']: r['ii_quad']=quad(r)
json.dump(R,open('data/processed/talentcorp_roles.json','w'),separators=(',',':'))
pd.DataFrame(R['rows']).to_csv('data/processed/talentcorp_roles.csv',index=False)
