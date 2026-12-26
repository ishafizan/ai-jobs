"""A SIMULATED panel: an experiment in method, not evidence. Not used in any score on the dashboard.

What was done. On 26 December 2026 one AI model (Claude Opus 5.6, by Anthropic) answered the AI governance tasks form 40 times: as 20
kinds of worker, each at two levels of experience (about 3 years and about 15 years). For each of 36 tasks it said whether
the task is a core part of making sure AI is used lawfully, safely and fairly in that field, sometimes part of it, or not
part of it, and picked 3 to 5 tasks that set the work apart. The answers were written in one session, directly by the model,
with the form in view; they are typed below, so anyone can read or challenge each of them.

What it cannot show. The model has no work experience: "15 years" is a viewpoint it was asked to take. All 40 profiles come
from one source, so agreement between them is not agreement between people, and no test of significance is meaningful.
Published studies find that AI answers vary less than people's do. Real answers are kept apart and will replace these.

Run from the repository root: python3 scripts/simulated_panel.py -> data/simulated/answers.csv, tasks.csv, jobs.csv, summary.json
Needs data/simulated/ai_governance_tasks.json and data/raw/onet/db_31_1_csv.zip.
"""
import itertools, json, sys, zipfile
import numpy as np, pandas as pd
sys.path.insert(0, 'scripts')

T = json.load(open('data/simulated/ai_governance_tasks.json'))['tasks']; N = len(T)
# core for both | core only at about 15 years (sometimes at 3) | core only at about 3 years (sometimes at 15) | sometimes for both | sets the work apart: 15 years | 3 years
P = {
 'AI governance lead': ('1 3 5 8 9 12 25 31 34', '2 7 11 32 33 35', '10 26 27', '4 6 13 14 15 16 18 19 20 21 22 24 28 29 30 36', '2 9 12 25 32', '3 8 9 31'),
 'Compliance officer in a bank': ('4 5 30 31 33', '2 9 25 27 32', '3 16 34', '1 6 8 11 12 13 14 17 18 22 24 26 28 29 35 36', '5 30 32 33', '3 5 31 33'),
 'Technology lawyer': ('4 5 6 13 14', '8 11 12 33 35', '1 17 31', '2 3 7 9 16 24 25 27 28 29 32 34 36', '4 6 12 33', '4 6 13'),
 'Data protection officer': ('4 5 13 14 16 17', '2 8 9 32 33', '3 18 31', '1 6 7 10 11 12 15 24 27 29 30 34 36', '8 13 14 17', '14 16 17'),
 'Internal auditor': ('3 5 22 30 31', '2 9 32 35', '13 18 19', '1 4 6 8 12 14 15 17 20 24 25 26 27 33', '2 5 22 30', '5 30 31'),
 'Risk manager': ('8 9 11 26 27 32', '2 7 25 35', '3 22 31', '1 4 5 6 12 14 18 19 21 24 28 30 33 34', '9 11 25 32', '8 9 27'),
 'Machine learning engineer': ('19 20 22 23 24 26', '7 9 12 25 28', '13 15 21', '3 5 8 11 14 16 18 27 30 31 34 36', '19 20 22 28', '19 20 23'),
 'Software product manager': ('7 8 10 11 25 36', '2 9 12 35', '3 29 31', '1 4 5 6 14 15 19 20 22 26 27 28 30 32 34', '7 11 12 25', '8 10 36'),
 'Cybersecurity analyst': ('14 16 18 21 26 27', '9 11 28 32', '3 19 34', '1 2 5 6 12 13 17 22 23 25 30 31 33', '18 21 28', '16 18 21'),
 'Safety engineer': ('8 9 19 22 27 28 30', '11 12 25 33', '3 26 31', '1 2 4 5 7 18 20 21 24 32 34 35', '9 12 25 28', '27 28 30'),
 'Doctor': ('8 12 19 22 24 36', '2 7 25 27', '14 28 29', '1 4 5 9 10 11 13 15 16 17 20 26 30 31 32 34', '8 12 25 36', '12 24 36'),
 'Nurse': ('10 12 14 27 28 36', '8 26 34', '16 29 31', '1 2 5 7 9 11 15 17 19 20 22 24 25 30 32 35', '8 12 27 28', '10 28 36'),
 'Schoolteacher': ('7 10 12 16 34 36', '1 8 11', '14 20 29', '2 4 5 6 9 13 15 17 24 25 26 27 31 35', '7 11 12 34', '10 16 36'),
 'Professor of ethics': ('8 10 11 12 20 24', '1 2 7 35', '13 15 31', '4 5 9 14 17 25 27 29 30 32 33 34 36', '7 8 11 12', '8 10 24'),
 'Laboratory scientist': ('13 15 19 20 22 31', '7 9 24 25', '23 26 30', '3 5 8 11 12 14 16 18 21 27 34 36', '15 19 22 24', '13 19 22'),
 'Human resources manager': ('5 12 14 20 29 34 36', '1 2 7 10 35', '16 17 31', '4 6 8 9 11 15 22 24 25 27 30 32 33', '12 20 29 35', '14 20 29'),
 'Civil servant writing rules': ('1 4 8 10 11 33', '2 7 12 32 35', '3 29 31', '5 6 9 13 14 16 17 20 24 25 27 30 34 36', '1 4 11 12', '1 4 10'),
 'Journalist': ('8 10 12 13 24 36', '1 7 11 27', '20 29 31', '2 4 5 14 15 16 17 22 30 32 33 34', '8 11 13 24', '13 24 36'),
 'Factory supervisor': ('12 26 27 28 30 34', '7 9 25 35', '10 29 31', '1 2 3 5 8 11 18 19 22 32 33 36', '9 12 28 30', '26 28 34'),
 'Customer service manager': ('12 16 26 29 34 36', '2 7 10 11 35', '17 30 31', '1 4 5 8 9 14 18 19 20 22 24 25 27 28 32', '7 12 29 36', '26 29 36')}
S = lambda s: set(map(int, s.split())); R = {}
for r, v in P.items():
    b, sr, jr, some, a15, a3 = map(S, v); assert not (b & sr or b & jr or sr & jr or some & (b | sr | jr)), r
    for y, core, may, ap in ((15, b | sr, some | jr, a15), (3, b | jr, some | sr, a3)):
        assert ap <= core and 3 <= len(ap) <= 5, (r, y, ap - core); R[r, y] = (core, may, ap)
prof = list(R); C = np.array([[i + 1 in R[p][0] for i in range(N)] for p in prof]); M_ = np.array([[i + 1 in R[p][1] for i in range(N)] for p in prof]); A = np.array([[i + 1 in R[p][2] for i in range(N)] for p in prof])
pd.DataFrame([{'role': r, 'years': y, 'task': T[i][2], 'answer': 'core' if C[k, i] else 'sometimes' if M_[k, i] else 'not part', 'sets_apart': int(A[k, i])} for k, (r, y) in enumerate(prof) for i in range(N)]).to_csv('data/simulated/answers.csv', index=False)
yr = np.array([y for _, y in prof]); t = pd.DataFrame({'group': [x[0] for x in T], 'function': [x[1] for x in T], 'task': [x[2] for x in T], 'core_of_40': C.sum(0), 'core_of_20_at_3_years': C[yr == 3].sum(0), 'core_of_20_at_15_years': C[yr == 15].sum(0), 'sets_apart_of_40': A.sum(0), 'onet_activity': [bool(x[3]) for x in T]}); t.to_csv('data/simulated/tasks.csv', index=False)
json.dump({'rows': [{'task': x.task, 'group': x.group, 'core': int(x.core_of_40), 'y3': int(x.core_of_20_at_3_years), 'y15': int(x.core_of_20_at_15_years), 'apart': int(x.sets_apart_of_40), 'match': int(x.onet_activity)} for x in t.itertuples()]}, open('data/simulated/tasks.json', 'w'), indent=0)  # what the dashboard reads
J = lambda a, b: len(a & b) / len(a | b); roles = list(P); d = [J(R[a, 15][0], R[b, 15][0]) for a, b in itertools.combinations(roles, 2)]; same = [J(R[r, 3][0], R[r, 15][0]) for r in roles]

# a trial: would tasks find closer jobs than general skills? weight = share of the 40 profiles that call a task core; a job scores a task when O*NET lists one of its activities
import ii_model as II
z = zipfile.ZipFile('data/raw/onet/db_31_1_csv.zip'); w = pd.read_csv(z.open('db_31_1_csv/tasks_to_dwas.csv'), dtype=str); have = w.groupby('O*NET-SOC Code')['DWA Element Name'].agg(set); known = set(w['DWA Element Name']); miss = [a for x in T for a in x[3] if a not in known]; assert not miss, miss
freq = w.groupby('DWA Element Name')['O*NET-SOC Code'].nunique(); codes = [c for c in II.codes if c in have.index]; n = len(have)
rare = lambda a: np.log(n / freq[a]); use = [i for i in range(N) if T[i][3]]; wt = C.mean(0)
sc = lambda c: sum(wt[i] * max([rare(a) for a in T[i][3] if a in have[c]], default=0) for i in use) / sum(wt[i] * max(rare(a) for a in T[i][3]) for i in use) * 100
Q = pd.Series({c: sc(c) for c in codes}).sort_values(ascending=False); names = II.TITLE; ii = II.scores({c: [c] for c in codes}).ii_assure
jobs = pd.DataFrame({'title': [names[c] for c in Q.index], 'task_match': Q.round(1).values, 'ii_assure': ii.reindex(Q.index).values}, index=Q.index); jobs.to_csv('data/simulated/jobs.csv', index_label='code')
comp = pd.Series(['Compliance' in names[c] or 'Regulatory' in names[c] for c in codes], index=codes); auc = lambda s, y: float((s.rank()[y].sum() - y.sum() * (y.sum() + 1) / 2) / (y.sum() * (~y).sum()))
wide = lambda s, m: round(auc(s.reindex(codes), m), 2); title = pd.read_csv(z.open('db_31_1_csv/job_titles.csv'), dtype=str); gov = set(title[title['Job Title'].str.contains(r'\bgovernance\b|privacy|data protection|responsible AI|risk officer|risk manager', case=False, regex=True)]['O*NET-SOC Code']); g = pd.Series([c in gov for c in codes], index=codes)
summ = {'profiles': len(prof), 'roles': len(P), 'tasks': N, 'no_onet_activity': int((~t.onet_activity).sum()), 'overlap_between_roles_median': round(float(np.median(d)), 2), 'overlap_3_and_15_years_median': round(float(np.median(same)), 2), 'gov_titles': sorted(names[c] for c in codes if g[c]), 'tasks_auc': wide(Q, g), 'ii_assure_auc': wide(ii, g)}
json.dump(summ, open('data/simulated/summary.json', 'w'), indent=1)
print(t.sort_values('core_of_40', ascending=False).to_string()); print(summ); print(jobs.head(20).to_string()); print('II-Assure top', ii.sort_values(ascending=False).head(12).rename(names).round(0).to_dict()); print('rank corr', round(jobs.task_match.rank().corr(jobs.ii_assure.rank()), 2))
