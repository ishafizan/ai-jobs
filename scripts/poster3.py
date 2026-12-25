import pandas as pd, numpy as np
cols=['Gemini','ChatGPT','DeepSeek','Grok','Claude','Muse','Perplexity']
P=[("Plumber",3,[2,3,5,5,2,2,2]),("Electrician",4,[2,4,8,5,2,3,2]),("Nurse",6,[5,8,6,10,3,4,3]),("Construction Manager",9,[12,12,10,10,6,6,7]),
("Robotics Engineer",11,[15,10,15,15,10,7,8]),("Civil Engineer",12,[18,12,10,15,10,8,8]),("Electrical Engineer",14,[20,15,12,20,12,10,10]),("Mechanical Engineer",14,[20,15,14,20,12,9,10]),
("Enterprise Sales",15,[18,20,18,15,12,12,12]),("Cybersecurity",23,[32,25,20,30,18,18,15]),("Product Manager",23,[30,30,22,20,20,20,20]),("Senior Software Developer",29,[48,35,25,25,30,22,18]),
("Recruiter",41,[55,45,45,35,35,35,35]),("Accountant",42,[50,50,50,40,30,38,30]),("Graphic Designer",50,[62,70,50,45,48,40,35]),("Paralegal",53,[68,65,55,50,45,45,40]),
("Data Analyst",53,[72,65,45,55,50,42,40]),("Junior Web Developer",67,[80,80,70,65,68,58,50]),("Copywriter",68,[82,80,72,70,62,62,50]),("Bookkeeper",69,[82,75,75,70,62,60,60]),
("Manual QA Tester",71,[84,85,80,60,65,65,55]),("Cold Caller",71,[78,85,80,60,68,55,70]),("Tier 1 Support",77,[88,85,78,75,72,68,70]),("Data Entry",89,[95,95,90,85,82,88,85]),("Transcriptionist",89,[94,95,88,90,88,85,85])]
# ISCO mapping (ILO)
M={"Plumber":"7126","Electrician":"7411","Nurse":"2221","Construction Manager":"1323","Robotics Engineer":"2149","Civil Engineer":"2142","Electrical Engineer":"2151","Mechanical Engineer":"2144",
"Enterprise Sales":"2433","Cybersecurity":"2529","Product Manager":"1213","Senior Software Developer":"2512","Recruiter":"2423","Accountant":"2411","Graphic Designer":"2166","Paralegal":"3411",
"Data Analyst":"2120","Junior Web Developer":"2513","Copywriter":"2641","Bookkeeper":"4311","Manual QA Tester":"2519","Cold Caller":"5244","Tier 1 Support":"4222","Data Entry":"4132","Transcriptionist":"4131"}
ilo=pd.read_csv('data/processed/ilo_occupations.csv',dtype={'ISCO_08':str}).set_index('ISCO_08')
rows=[]
for n,avg,v in P:
    a=np.array(v); i=ilo.loc[M[n]]
    rows.append(dict(occupation=n,poster_avg=avg,calc_avg=round(a.mean(),1),**dict(zip(cols,v)),spread=int(a.max()-a.min()),isco=M[n],isco_title=i.Title,ilo_score=float(i['mean']),ilo_level=i.gradient))
d=pd.DataFrame(rows)
print(d[['occupation','poster_avg','calc_avg','spread','ilo_score','isco_title']].to_string())
print('avg mismatch >0.5:', d[abs(d.calc_avg-d.poster_avg)>0.5][['occupation','poster_avg','calc_avg']].to_string())
print('pearson',round(d.poster_avg.corr(d.ilo_score),2),'spearman',round(d.poster_avg.corr(d.ilo_score,method='spearman'),2))
print('model means', {c:round(d[c].mean(),1) for c in cols})
print('pairwise min corr', round(d[cols].corr().values.min(),2))
d.to_csv('data/processed/poster3.csv',index=False)
