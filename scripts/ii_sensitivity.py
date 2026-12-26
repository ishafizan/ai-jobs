"""How much the order of the 75 jobs depends on the weights alone -> data/ii/ii_sensitivity.json
2,000 runs move every weight by up to 25% either way (seed 42). The wider test, which also covers rating error and the
choice of target roles, is in ii_model.ranges()."""
import json, sys
import numpy as np, pandas as pd
sys.path.insert(0, 'scripts')
import ii_model as M

d = pd.read_csv('data/ii/ii_scores.csv'); rng = np.random.default_rng(42); out = {}
for t in M.CRIT:
    X = d[list(M.CRIT[t])].values; W = M.WEIGHTS[t]; base = X @ W; top = set(np.argsort(-base)[:10]); keep, rho = [], []
    for _ in range(2000):
        w = W * rng.uniform(.75, 1.25, 4); s = X @ (w / w.sum()); keep.append(len(top & set(np.argsort(-s)[:10]))); rho.append(pd.Series(base).rank().corr(pd.Series(s).rank()))
    out[t] = {'top10_kept_mean': round(float(np.mean(keep)), 2), 'top10_kept_min': int(min(keep)), 'spearman_min': round(float(min(rho)), 3), 'top10': list(d.occupation.iloc[np.argsort(-base)[:10]])}
json.dump(out, open('data/ii/ii_sensitivity.json', 'w'), indent=1); print(json.dumps(out, indent=1))
