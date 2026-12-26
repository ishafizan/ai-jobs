"""The "Working in ..." cards: one row for each of the 76 jobs, with what Malaysia, Singapore, China and the United States publish about it.

For Malaysia, Singapore and China every figure is about the occupation GROUP that holds the job, because none of them publishes all of it for
single jobs. The United States does, so its figures are for the job itself (scripts/usa.py). Groups differ in
size between countries (9 in Malaysia, about 40 in Singapore, 73 in China), and pay is measured differently, so nothing is converted or ranked.
Sources, read on 26 December 2026:
  Malaysia  people: DOSM 2025 (data/processed/my_dosm_exposure.json). Median pay by group: DOSM Salaries & Wages Survey Report 2025 (21 Sep 2026).
            Shortage list: TalentCorp, MyCOL 2024/2025 (66 occupations). Pass: ESD, revised policy from 1 June 2026.
  Singapore people: MOM table mrsd_69 (data/processed/sg_workers.json). Median pay by group, June 2025, with employer CPF: MOM, Labour Force in Singapore 2025.
            Shortage list: MOM, COMPASS C5 list for applications from 1 January 2027. Pass: MOM, qualifying salary from 1 January 2027.
  China     people: 2020 census (scripts/china.py). Average pay by kind of job in larger firms, 2025: National Bureau of Statistics (15 May 2026).
            No national shortage list newer than the end of 2022 was found.
  USA       Employment 2025, projection to 2035, openings, median pay and usual education: Bureau of Labor Statistics. States: OEWS, May 2025.
Chinese job titles are this project's translations. Run after china.py and usa.py, from the repository root:  python scripts/working_there.py
"""
import json, sys
sys.path.insert(0, 'scripts')
from usa import card  # US figures for one job

load = lambda n: json.load(open(f'data/processed/{n}.json', encoding='utf-8'))['rows']
MY_PAY = {1: 6186, 2: 6124, 3: 3852, 4: 2693, 5: 2035, 6: 1992, 7: 2173, 8: 2083, 9: 1758}
SG_PAY = {1: 11445, 2: 8758, 3: 4853, 4: 3510, 5: 3315, 7: 3270, 8: 2993, 9: 2239}
CN_PAY = {'Managers': 210016, 'Professionals & technicians': 155491, 'Office staff': 94936, 'Service workers': 79857, 'Production workers': 80739}
O, F, R, I, N, T, L = '办事人员', '经济和金融专业人员', '批发与零售服务人员', '信息传输、软件和信息技术服务人员', '新闻出版、文化专业人员', '交通运输、仓储和邮政业服务人员', '租赁和商务服务人员'
E, A, H, K, S, W = '工程技术人员', '文学艺术、体育专业人员', '卫生专业技术人员', '金融服务人员', '科学研究人员', '住宿和餐饮服务人员'
KIND = {**{g: 'Professionals & technicians' for g in (F, N, E, A, H, S, '法律、社会和宗教专业人员', '教学人员', '飞机和船舶技术人员')}, **{g: 'Office staff' for g in (O, '安全和消防人员')},
        **{g: 'Service workers' for g in (R, I, T, L, K, W, '房地产服务人员', '居民服务人员', '修理及制作服务人员', '水利、环境和公共设施管理服务人员')},
        **{g: 'Production workers' for g in ('计算机、通信和其他电子设备制造人员', '生产辅助人员', '建筑施工人员', '木材加工、家具与木制品制作人员')}, '企事业单位负责人': 'Managers', '农业生产人员': None}
# job: (Chinese title, census middle group)
CN = {'Data entry clerks': ('数据录入员', O), 'Typists & word processors': ('打字员', O), 'Transcriptionists': ('速录师', O), 'Insurance claims & policy clerks': ('保险理赔员', K), 'Bookkeeping & accounting clerks': ('记账员', F),
      'Billing & posting clerks': ('账单处理员', F), 'Securities & finance dealers': ('证券交易员', F), 'Financial analysts': ('金融分析师', F), 'Telemarketers': ('电话销售员', R), 'Payroll clerks': ('薪酬专员', F), 'Web developers': ('网页开发员', I),
      'Loan officers & clerks': ('信贷员', K), 'General office clerks': ('行政文员', O), 'Translators & interpreters': ('翻译', N), 'Customer service reps (contact centre)': ('客服专员', L), 'Secretaries & admin assistants': ('秘书、行政助理', O),
      'Bank tellers': ('银行柜员', K), 'Financial advisers': ('理财顾问', F), 'Programmers': ('程序员', I), 'Database administrators': ('数据库管理员', E), 'Receptionists': ('前台接待', O), 'Data scientists & statisticians': ('数据科学家、统计师', E),
      'Travel agents': ('旅行社计调', L), 'Writers & copywriters': ('作家、文案', A), 'Editors': ('编辑', N), 'Market research & marketing': ('市场调研、市场营销', F), 'Economists': ('经济学家', S), 'Software testers': ('软件测试员', I), 'Journalists': ('记者', N),
      'Software developers': ('软件工程师', E), 'Insurance agents': ('保险代理人', K), 'Proofreaders & coding clerks': ('校对员', N), 'Medical records & coding': ('病案编码员', H), 'Accountants & auditors': ('会计师、审计师', F), 'Logistics coordinators': ('物流专员', T),
      'Tax preparers': ('报税员', F), 'Sales representatives': ('销售代表', R), 'Graphic designers': ('平面设计师', A), 'Historians': ('历史学者', S), 'IT & technical support': ('技术支持', I), 'Management consultants': ('管理咨询顾问', F),
      'HR & recruitment specialists': ('人力资源专员', F), 'Postal service clerks': ('邮政营业员', T), 'Cashiers': ('收银员', R), 'Purchasing agents & buyers': ('采购员', R), 'Paralegals & legal assistants': ('律师助理', '法律、社会和宗教专业人员'), 'Shop salespersons': ('营业员', R),
      'Chief executives': ('总经理', '企事业单位负责人'), 'Stock & warehouse clerks': ('仓库管理员', T), 'Architects': ('建筑师', E), 'Lawyers': ('律师', '法律、社会和宗教专业人员'), 'Real estate agents': ('房地产经纪人', '房地产服务人员'), 'Video editors': ('剪辑师', A),
      'Civil engineers': ('土木工程师', E), 'Teachers (secondary)': ('中学教师', '教学人员'), 'Doctors': ('医生', H), 'Waiters': ('餐厅服务员', W), 'Delivery drivers': ('配送司机', T), 'Assemblers & factory workers': ('装配工', '计算机、通信和其他电子设备制造人员'),
      'Pilots': ('飞行员', '飞机和船舶技术人员'), 'Nurses': ('护士', H), 'Truck drivers': ('货车司机', T), 'Security guards': ('保安员', L), 'Electricians': ('电工', '生产辅助人员'), 'Cooks': ('厨师', W), 'Mechanics': ('汽车维修工', '修理及制作服务人员'),
      'Plumbers': ('管道工', '建筑施工人员'), 'Firefighters': ('消防员', '安全和消防人员'), 'Hairdressers': ('美发师', '居民服务人员'), 'Dentists': ('牙医', H), 'Nursing & care assistants': ('护理员', '居民服务人员'), 'Carpenters': ('木工', '木材加工、家具与木制品制作人员'),
      'Dishwashers & kitchen helpers': ('洗碗工、帮厨', W), 'Roofers': ('屋面工', '建筑施工人员'), 'Cleaners': ('保洁员', '水利、环境和公共设施管理服务人员'), 'Farmworkers': ('农业工人', '农业生产人员')}
# job: the entry on the shortage list that names it
MYCOL = {'Accountants & auditors': 'Accountants and Auditors', 'Financial advisers': 'Financial and Investment Advisers', 'Financial analysts': 'Financial Analysts', 'Software developers': 'Software Developers', 'Programmers': 'Application Programmers',
         'Database administrators': 'Database Designers and Administrators', 'Software testers': 'Software and Application Developers and Analysts Not Elsewhere Classified', 'Data scientists & statisticians': 'Data Professionals; Mathematicians, Actuaries, and Statisticians',
         'Market research & marketing': 'Advertising and Marketing Professionals', 'Graphic designers': 'Graphic and Multimedia Designers', 'Civil engineers': 'Civil Engineers', 'Nurses': 'Nursing Professionals', 'Truck drivers': 'Heavy Truck and Lorry Drivers',
         'Mechanics': 'Motor Vehicle Mechanics and Repairers', 'Chief executives': 'Managing Directors and Chief Executives', 'Doctors': 'Specialist Medical Practitioners'}
SOL = {'Software developers': 'Software developer', 'Data scientists & statisticians': 'Data scientist', 'Nurses': 'Registered nurse'}

my = {int(r['group']): r for r in load('my_dosm_exposure')}; sg = {r['code']: r for r in load('sg_workers')}; cn = {r['zh']: r for r in load('china_groups')}
my_all, sg_all = sum(r['dosm_k'] for r in my.values()), sum(r['all'] for r in sg.values())
rows = []
for j in load('world_occupations'):
    c = str(j['isco']); g, s = my[int(c[0])], sg[c[:2]]; zh, m = CN[j['occupation']]
    kind = KIND[m]
    rows.append({'job': j['occupation'], 'zh': zh, 'major': int(c[0]), 'my_group': g['name'], 'my_1000': round(g['dosm_k'] / my_all * 1000, 1), 'my_pay': MY_PAY[int(c[0])], 'my_list': MYCOL.get(j['occupation'], ''),
                 'sg_group': s['name'], 'sg_1000': round(s['all'] / sg_all * 1000, 1), 'sg_pay': SG_PAY.get(int(c[0])), 'sg_list': SOL.get(j['occupation'], ''),
                 'cn_group': cn[m]['name'], 'cn_zh': m, 'cn_1000': round(cn[m]['per1000'], 1), 'cn_kind': kind or '', 'cn_pay': CN_PAY[kind] if kind else None, **card(j['soc'])})
assert len(rows) == 76 and set(CN) == {r['job'] for r in rows} and set(MYCOL) | set(SOL) <= set(CN)
json.dump({'rows': rows}, open('data/processed/work_there.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
pay = [('All regions', 106080, 210016, 155491, 94936, 79857, 80739), ('East', 117017, 244072, 178144, 106554, 87308, 82365), ('Central', 83745, 146120, 109327, 73102, 65613, 72893), ('West', 95942, 173471, 127950, 82694, 70438, 85044), ('North-east', 91712, 169385, 114053, 81503, 74287, 80204)]
json.dump({'rows': [dict(zip(('region', 'all', 'managers', 'professionals', 'office', 'service', 'production'), p)) for p in pay]}, open('data/processed/china_pay.json', 'w'), separators=(',', ':'))
print(len(rows), 'jobs;', len(MYCOL), 'on the Malaysian list,', len(SOL), "on Singapore's"); print(rows[29])
