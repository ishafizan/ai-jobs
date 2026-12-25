import pandas as pd, numpy as np, json
d=pd.read_csv('data/ii/ii_scores.csv').dropna(subset=['ii_build']); p=json.load(open('data/ii/ii_params.json'))
rng=np.random.default_rng(42); out={}
for tr,pre in [('build','B'),('assure','A')]:
    W=np.array([p['weights'][tr][pre+str(k)] for k in range(1,7)],float); X=d[[pre+str(k) for k in range(1,7)]].values
    base=X@W/10; top=set(np.argsort(-base)[:10]); keep=[]; rho=[]
    for _ in range(2000):
        w=W*rng.uniform(0.75,1.25,6); w=w/w.sum()*100; s=X@w/10
        keep.append(len(top & set(np.argsort(-s)[:10]))); rho.append(pd.Series(base).corr(pd.Series(s),method='spearman'))
    one=[]
    for i in range(6):
        for f in (0.75,1.25):
            w=W.copy(); w[i]*=f; w=w/w.sum()*100; s=X@w/10; one.append(len(top & set(np.argsort(-s)[:10])))
    out[tr]={'top10_kept_mean':round(float(np.mean(keep)),2),'top10_kept_min':int(min(keep)),'share_runs_8plus':round(float(np.mean(np.array(keep)>=8)),3),
             'spearman_min':round(float(min(rho)),3),'one_at_a_time_min_kept':int(min(one)),'top10':list(d.iloc[sorted(top,key=lambda i:-base[i])].occupation)}
json.dump(out,open('data/ii/ii_sensitivity.json','w'),indent=1); print(json.dumps(out,indent=1))
