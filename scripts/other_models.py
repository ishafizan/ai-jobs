"""What other AI models answered to the same questions -> data/processed/others.json, others_ideas.json, others_facts.json

Raw answers: data/future-jobs/<model>/message-1..3, one new chat for each model, 26 December 2026, pasted in by hand. The three questions are in the same
folder. No model was shown this project's chances. NotebookLM is read but not counted: its ten "own" jobs are ten of this project's jobs with the same
chances, so it had read the project. Copilot reported that it used the web.
Set A asks about twelve phrases that were on no title in O*NET 27.1 (November 2022). KEY says which were in O*NET 31.1 (December 2026).
The ideas were grouped by reading the answers, so a count can differ by one. Run after chances.py:  python scripts/other_models.py
"""
import json, os, re, statistics as st
D, OUT = 'data/future-jobs/', 'notebooklm'
KEY = dict(zip([f'A{i}' for i in range(1, 13)], (1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0)))
IDS = {'B1': 'Digital afterlife manager', 'B2': 'Care robot coordinator', 'B3': 'AI auditor', 'B4': 'Fair decisions advocate', 'B5': 'Legal engineer', 'B6': 'Language and culture tester for AI', 'B7': 'Robot site manager', 'B8': 'AI accident investigator', 'B9': 'Robot and drone fleet technician', 'B10': 'AI agent supervisor', 'B11': '"Made by humans" certifier', 'B12': 'Clinical AI safety officer', 'B13': 'AI companion safety reviewer', 'B14': 'AI learning coach in schools', 'B15': 'Authenticity examiner', 'B16': 'Building and grid cyber technician'}
IDEAS = [  # idea, what it is, titles as the models wrote them
    ('Rescuing stuck robots and driverless vehicles', 'Goes out, or takes over from a distance, when a machine stops in the street or on the floor. Partly covered here by the robot and drone fleet technician.', {'chatGPT': 'Robot Fleet Recovery Specialist', 'deepseek': 'Robot Fleet Dispatcher', 'duck.ai': 'Robot Fleet Recovery Specialist', 'gemini': 'Autonomous Fleet Recovery Technician', 'grok': 'AV remote intervention operator', 'kimi': 'Autonomous-vehicle roadside recovery technician'}),
    ('Running robots on farms and plantations', 'Plans, moves and repairs shared robots and drones for small farms, oil palm or rubber.', {'chatGPT': 'Micro-Farm Robotics Service Operator', 'copilot': 'Tropical Agricultural Robot Field Adaptation Specialist', 'duck.ai': 'Small-Farm Robot Route Operator', 'grok': 'Plantation robotics supervisor'}),
    ('Setting up and fixing robots at home', 'Fits a robot to the house and the family, teaches it, and repairs it.', {'copilot': 'Household Robot Integration Technician', 'duck.ai': 'Personal Robot Home-Fit Assessor', 'grok': 'Domestic robot maintenance tech', 'qwen': 'Robot Behavior Coach'}),
    ('Negotiating rights to data, voices and faces', 'Agrees what an AI company may use, for how long and at what price.', {'chatGPT': 'Synthetic Content Rights Negotiator', 'duck.ai': 'AI Training Data Rights Negotiator', 'qwen': 'Personal Data Union Negotiator'}),
    ('Checking that AI follows halal rules', 'Audits AI used in food supply and Islamic finance against halal and shariah standards.', {'deepseek': 'AI Halal Compliance Auditor', 'gemini': 'Halal AI Governance Officer', 'qwen': 'AI Halal Compliance Auditor'})]

def load(m, n):  # one answer; some were pasted from a page and carry its marks
    f = next(x for x in os.listdir(D + m) if f'message-{n}' in x); t = open(f'{D}{m}/{f}', encoding='utf-8').read()
    if '&#x20;' in t: t = re.sub(r'\\\n', '\n', t).replace('&#x20;', ' ')
    t = re.sub(r'\\(?!["\\/bfnrtu])', '', t); return json.loads(t[t.find('{'):t.rfind('}') + 1])

M = sorted(m for m in os.listdir(D) if os.path.isdir(D + m)); P = [m for m in M if m != OUT]; A = {(m, n): load(m, n) for m in M for n in (1, 2, 3)}
first = {m: {x['id']: x['chance'] for x in A[m, 2]['set_b']} for m in M}; after = {m: {x['id']: x['after'] for x in A[m, 3]['set_b']} for m in M}
assert all(set(first[m]) == set(after[m]) == set(IDS) for m in M)
ours = {r['name']: r['chance'] for r in json.load(open('data/processed/chances.json'))['rows']}; assert set(ours) == set(IDS.values())
rows = [{'name': n, 'ours': ours[n], 'first': st.median(first[m][k] for m in P), 'after': st.median(after[m][k] for m in P), 'lo': min(after[m][k] for m in P), 'hi': max(after[m][k] for m in P)} for k, n in IDS.items()]
for _, _, t in IDEAS:
    for m, x in t.items(): assert x in [j['title'] for j in A[m, 1]['jobs']], (m, x)
ideas = [{'idea': i, 'what': w, 'n': len(t), 'of': len(P), 'titles': '; '.join(sorted(set(t.values())))} for i, w, t in IDEAS]
brier = {m: sum((A[m, 2]['set_a'][k] / 100 - v) ** 2 for k, v in KEY.items()) / len(KEY) for m in M}; same = sum((1 / 3 - v) ** 2 for v in KEY.values()) / len(KEY)
mean = lambda d: round(st.mean(st.mean(d[m].values()) for m in P))
facts = [{'n': len(P), 'first_mean': mean(first), 'after_mean': mean(after), 'ours_mean': round(st.mean(ours.values())), 'past_n': len(KEY), 'past_yes': sum(KEY.values()), 'beat': sum(brier[m] < same for m in P), 'worse50': sum(brier[m] > 0.25 for m in P), 'prompt_hi': sum(A[m, 2]['set_a']['A5'] >= 95 for m in P), 'made': '2026-12-26'}]
for n, d in (('others', rows), ('others_ideas', ideas), ('others_facts', facts)): json.dump({'rows': d}, open(f'data/processed/{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(facts); print({m: (A[m, 1].get('model'), A[m, 1].get('used_web'), round(brier[m], 3)) for m in M}); print(round(same, 3), [(r['name'], r['ours'], r['after']) for r in sorted(rows, key=lambda r: r['ours'] - r['after'])])
