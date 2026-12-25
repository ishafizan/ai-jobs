"""II index: AI readiness, two tracks. Inputs: O*NET 31.1 extract, ILO 2025 scores, Microsoft applicability."""
import pandas as pd, numpy as np, json, sys
sys.path.insert(0,'scripts')
from occ_map import OCC
on=pd.read_csv('data/ii/onet_31_1_extract.csv',dtype={'value':float})
on['key']=on.file.str[0]+':'+on.element
CRIT={
 'build':{'B1':('Programming and systems',['t:Programming','t:Systems Analysis','t:Systems Evaluation','t:Technology Design']),
          'B2':('Quantitative foundation',['e:Mathematics','e:Science','k:Mathematics']),
          'B3':('Computing knowledge',['k:Computers and Electronics','k:Engineering and Technology']),
          'B4':('Data work',['w:Analyzing Data or Information','w:Processing Information','w:Working with Computers'])},
 'assure':{'A1':('Rules and regulation',['k:Law and Government']),
          'A2':('Compliance checking',['w:Evaluating Information to Determine Compliance with Standards']),  # Quality Control Analysis dropped: target roles need it less than the average job
          'A3':('Judgement',['t:Judgment and Decision Making','e:Critical Thinking','t:Complex Problem Solving']),
          'A4':('Documentation',['w:Documenting/Recording Information','e:Writing'])}}
TARGET={'build':['15-2051.00','15-1221.00'],'assure':['13-1041.00','13-1041.07']}
ILO_MAX, MS_MAX = 0.70, 0.4922   # highest scores in the full ILO (427 occ.) and Microsoft (785 occ.) datasets
SHARE_SKILLS, W_EXPOSURE, W_AIUSE = 80, 10, 10
MEAN=json.load(open('data/ii/onet_all_means.json'))  # mean IM/LV across all 910 O*NET occupations, release 31.1

codes=sorted(on.onet_soc.unique())
CROSSWALK={'51-2028':['51-2022.00','51-2023.00']}  # SOC 2018 merged these two O*NET occupations
def onet_codes(soc):
    if soc in CROSSWALK: return CROSSWALK[soc]
    if soc+'.00' in codes: return [soc+'.00']
    p=soc[:6] if soc.endswith('0') else soc
    return [c for c in codes if c.startswith(p)]
piv={s:on[on.scale==s].pivot_table(index='onet_soc',columns='key',values='value',aggfunc='mean') for s in ['LV','IM']}
def prof(clist,scale): return piv[scale].loc[clist].mean()

ilo=pd.read_csv('data/processed/world_occupations.csv',dtype={'isco':str}).set_index('occupation')
ms=pd.read_csv('data/raw/microsoft/ai_applicability_scores.csv').set_index('SOC Code')
assert abs(ms.ai_applicability_score.max()-MS_MAX)<1e-3, ms.ai_applicability_score.max()
ilo_all=pd.read_csv('data/processed/ilo_occupations.csv'); assert abs(ilo_all['mean'].max()-ILO_MAX)<1e-9

weights={}; tgt_lv={}
for tr,cr in CRIT.items():
    lv=prof(TARGET[tr],'LV'); im=prof(TARGET[tr],'IM'); tgt_lv[tr]=lv
    # distinctiveness: how much more important the element is for the target than for the average occupation
    raw={c:float(np.mean([max(0.0,im[e]-MEAN[e]['IM']) for e in els])) for c,(n,els) in cr.items()}
    tot=sum(raw.values())
    w={c:SHARE_SKILLS*v/tot for c,v in raw.items()}
    # round to whole numbers summing to 80 (largest remainder)
    fl={c:int(np.floor(v)) for c,v in w.items()}; rem=SHARE_SKILLS-sum(fl.values())
    for c in sorted(w,key=lambda c:w[c]-fl[c],reverse=True)[:rem]: fl[c]+=1
    weights[tr]={**fl, ('B5' if tr=='build' else 'A5'):W_EXPOSURE, ('B6' if tr=='build' else 'A6'):W_AIUSE}
    weights[tr+'_distinct']={c:round(v,3) for c,v in raw.items()}

rows=[]
for n,g,isc,soc,p1,p2,w in OCC:
    cl=sorted({c for s in soc for c in onet_codes(s)})
    cl=[c for c in cl if c in piv['LV'].index and piv['LV'].loc[c].notna().all()]
    r={'occupation':n,'group':g,'onet_codes':' '.join(cl)}
    if not cl: rows.append(r); continue
    lv=prof(cl,'LV')
    for tr,cr in CRIT.items():
        for c,(nm,els) in cr.items():
            # position between the average occupation (0) and the target role (10), per element, clamped
            vals=[min(max((lv[e]-MEAN[e]['LV'])/(tgt_lv[tr][e]-MEAN[e]['LV']),0.0),1.0) for e in els if tgt_lv[tr][e]>MEAN[e]['LV']]
            r[c]=round(10*float(np.mean(vals)),2) if vals else 0.0
    e=round(10*min(ilo.loc[n,'ilo_score']/ILO_MAX,1),2)
    u=round(10*min(np.mean([ms.loc[s,'ai_applicability_score'] for s in soc])/MS_MAX,1),2)
    r['B5']=r['A5']=e; r['B6']=r['A6']=u
    for tr,pre in [('build','B'),('assure','A')]:
        r['ii_'+tr]=round(sum(weights[tr][pre+str(k)]*r[pre+str(k)] for k in range(1,7))/10,1)
    rows.append(r)
df=pd.DataFrame(rows)
miss=df[df.ii_build.isna()]; print('missing O*NET:', list(miss.occupation))
df.to_csv('data/ii/ii_scores.csv',index=False)
json.dump({'weights':weights,'targets':TARGET,'target_lv':{k:v.round(2).to_dict() for k,v in tgt_lv.items()},'crit':{t:{c:[n,e] for c,(n,e) in cr.items()} for t,cr in CRIT.items()}},open('data/ii/ii_params.json','w'),indent=1)
print(json.dumps({k:v for k,v in weights.items()},indent=0))
for tr in ['build','assure']:
    print('\nTOP', tr); print(df.sort_values('ii_'+tr,ascending=False)[['occupation','ii_'+tr]].head(12).to_string(index=False))
    print('BOTTOM', tr); print(df.sort_values('ii_'+tr)[['occupation','ii_'+tr]].head(5).to_string(index=False))
