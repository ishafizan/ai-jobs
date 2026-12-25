import pandas as pd, json
from occ_map import OCC
ilo=pd.read_csv('data/processed/ilo_occupations.csv',dtype={'ISCO_08':str}).set_index('ISCO_08')
ms=pd.read_csv('data/raw/microsoft/ai_applicability_scores.csv').set_index('SOC Code')
lvl={'Exposed: Gradient 4':'Highest','Exposed: Gradient 3':'Significant','Exposed: Gradient 2':'Moderate','Exposed: Gradient 1':'Low','Minimal Exposure':'Minimal','Not Exposed':'Not exposed'}
rows=[]
for n,g,isc,soc,p1,p2,w in OCC:
    i=ilo.loc[isc[0]]
    mss=[ms.loc[s,'ai_applicability_score'] for s in soc]
    msv=sum(mss)/len(mss)
    rows.append(dict(occupation=n,group=g,isco=isc[0],isco_title=i.Title,ilo_score=round(float(i['mean']),2),ilo_sd=round(float(i.sd),2),
        ilo_level=lvl[i.gradient],soc=", ".join(soc),soc_title="; ".join(ms.loc[s,'title'] for s in soc),ms_score=round(float(msv),3),
        wef=w or "", poster1=p1, poster2=p2))
df=pd.DataFrame(rows).sort_values(['ilo_score','ms_score'],ascending=False).reset_index(drop=True)
df.insert(0,'rank',range(1,len(df)+1))
df['ilo_pct']=(df.ilo_score*100).round().astype(int)
df.to_csv('data/processed/world_occupations.csv',index=False)
out=json.loads(df.to_json(orient='records'))
json.dump({'rows':out,'meta':[{'label':'Built by','value':'build_world.py + occ_map.py','type':'note'}]},open('data/processed/world_occupations.json','w'))
print(df[['rank','occupation','ilo_score','ilo_level','ms_score','wef','poster1','poster2']].to_string())
print(df.ilo_level.value_counts())
