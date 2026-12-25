import pandas as pd, json
ilo=pd.read_csv('data/processed/ilo_occupations.csv',dtype={'ISCO_08':str})
ilo['g']=ilo.ISCO_08.str[0]
band={'Exposed: Gradient 4':'High','Exposed: Gradient 3':'High','Exposed: Gradient 2':'Moderate','Exposed: Gradient 1':'Moderate','Minimal Exposure':'Minimal','Not Exposed':'Not exposed'}
ilo['band']=ilo.gradient.map(band)
names={'1':'Managers','2':'Professionals','3':'Technicians & associate professionals','4':'Clerical support workers','5':'Service & sales workers','6':'Skilled agricultural workers','7':'Craft & trades workers','8':'Plant & machine operators','9':'Elementary occupations'}
# DOSM 2025, both sexes, recipients ('000) - Malaysian citizen employees
dosm={'1':330.5,'2':1945.4,'3':1527.9,'4':1360.1,'5':2305.7,'6':87.7,'7':723.9,'8':1290.8,'9':809.7}
assert abs(sum(dosm.values())-10381.6)<0.2, sum(dosm.values())
# ILO modelled estimates 2025 ('000), all employed; 6 and 9 combined as '96'
ilom={'1':852.821,'2':2054.879,'3':1848.658,'4':1623.115,'5':4185.922,'7':1920.042,'8':2130.629,'96':2981.325}
assert abs(sum(ilom.values())-17597.392)<0.01, sum(ilom.values())
rows=[]
for g,nm in names.items():
    sub=ilo[ilo.g==g]
    sh=sub.band.value_counts(normalize=True)
    r={'group':g,'name':nm,'ilo_mean':round(sub['mean'].mean(),3),'n_occ':len(sub),
       'dosm_k':dosm[g]}
    for b in ['High','Moderate','Minimal','Not exposed']:
        r['share_'+b]=round(float(sh.get(b,0)),4)
        r['dosm_'+b]=round(dosm[g]*float(sh.get(b,0)),1)
    rows.append(r)
df=pd.DataFrame(rows)
# ILO modelled (groups 6+9 pooled)
mrows=[]
for g,emp in ilom.items():
    sub=ilo[ilo.g.isin(list(g))] if g=='96' else ilo[ilo.g==g]
    sh=sub.band.value_counts(normalize=True)
    r={'group':g,'name':'Skilled agricultural + elementary' if g=='96' else names[g],'ilo_mean':round(sub['mean'].mean(),3),'emp_k':emp}
    for b in ['High','Moderate','Minimal','Not exposed']:
        r['emp_'+b]=round(emp*float(sh.get(b,0)),1)
    mrows.append(r)
mf=pd.DataFrame(mrows)
df.to_csv('data/processed/my_dosm_exposure.csv',index=False); mf.to_csv('data/processed/my_ilomodel_exposure.csv',index=False)
print(df[['group','name','ilo_mean','n_occ','dosm_k','share_High','dosm_High','dosm_Moderate','dosm_Minimal','dosm_Not exposed']].to_string())
for b in ['High','Moderate','Minimal','Not exposed']:
    print('DOSM',b,round(df['dosm_'+b].sum()),'k', round(df['dosm_'+b].sum()/10381.6*100,1),'%','| ILO model',round(mf['emp_'+b].sum()),'k',round(mf['emp_'+b].sum()/17597.392*100,1),'%')
