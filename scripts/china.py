"""China: workers in highly exposed occupations, from the 2020 population census.

Input: China Population Census Yearbook 2020, long-form tables 4-6 (province) and 4-7 (age), employed people aged 16 and over by
occupation middle group (stats.gov.cn, files B0406.xls and B0407.xls, saved here as CSV). The long form went to 10% of households,
so counts are used only as shares. China uses its own occupation list (GB/T 6565), not ISCO-08. Each middle group is matched by hand
to the ISCO-08 unit groups it holds (MATCH), and split by the share of those unit groups at each exposure level: the same rule as
sg_workers.py and asean_detailed.py. The census does not say how many people do each job inside a group, so 2,000 runs give the
jobs in each group random weights; the middle 95% of the results is the range.
Run from the repository root:  python scripts/china.py
"""
import collections
import csv
import json
import numpy as np

B = ['High', 'Moderate', 'Minimal', 'Not exposed']
BAND = {'Exposed: Gradient 4': 'High', 'Exposed: Gradient 3': 'High', 'Exposed: Gradient 2': 'Moderate',
        'Exposed: Gradient 1': 'Moderate', 'Minimal Exposure': 'Minimal', 'Not Exposed': 'Not exposed'}
ilo = {r['ISCO_08']: BAND[r['gradient']] for r in csv.DictReader(open('data/processed/ilo_occupations.csv', encoding='utf-8'))}

# census middle group: English name (this project's translation), ISCO-08 unit groups or prefixes
MATCH = {
    '中国共产党机关负责人': ('Party organisation heads', '1111 1114'), '国家机关负责人': ('Government heads', '1111 1112'),
    '民主党派和工商联负责人': ('Other party and business federation heads', '1114'),
    '人民团体和群众团体、社会组织及其他成员组织负责人': ('Heads of social organisations', '1114'), '基层群众自治组织负责人': ('Village and neighbourhood committee heads', '1113 1112'),
    '企事业单位负责人': ('Heads of enterprises and institutions', '1120 12 13 14'),
    '科学研究人员': ('Scientific researchers', '2111 2112 2113 2114 2120 2131 2631 2632 2633'),
    '工程技术人员': ('Engineers, including software and IT', '2133 214 215 2161 2162 2163 2164 2165 251 252 311'),
    '农业技术人员': ('Agricultural specialists', '2132 2250 3142 3143 3240'), '飞机和船舶技术人员': ('Aircraft and ship officers', '315'),
    '卫生专业技术人员': ('Health professionals', '221 222 223 226 3211 3212 3213 3221 3230 3251 3255'),
    '经济和金融专业人员': ('Accounting, finance & business professionals', '2411 2412 2413 2421 2423 2431 2433 2631 2120 3311 3313 3315 3321'),
    '法律、社会和宗教专业人员': ('Legal, social & religious professionals', '261 2634 2635 2636 3411 3412 3413'),
    '教学人员': ('Teachers', '2310 2320 2330 2341 2342 2351 2352 2359'), '文学艺术、体育专业人员': ('Arts & sports professionals', '265 3421 3422 3431 3432 2641'),
    '新闻出版、文化专业人员': ('News, publishing & culture professionals', '2642 2641 2643 2656 2621 2622 3433 4413'), '其他专业技术人员': ('Other professionals', '2 3'),
    '办事人员': ('Office & administrative staff', '4110 4120 4131 4132 3341 3343 3352 3353 3354 3359 4415 4416 4419'),
    '安全和消防人员': ('Security & fire staff', '541 3355'), '其他办事人员和有关人员': ('Other office staff', '4110 4120 4131 4132 3341 3343 3352 3353 3354 3359 4415 4416 4419'),
    '批发与零售服务人员': ('Wholesale & retail workers', '3322 3323 3324 5211 5221 5222 5223 5230 5242 5243 5244'),
    '交通运输、仓储和邮政业服务人员': ('Transport, storage & delivery workers', '8311 8312 8321 8322 8331 8332 5111 5112 4321 4323 4412 9333 9621'),
    '住宿和餐饮服务人员': ('Hotel & restaurant workers', '5120 5131 5132 5151 5246 4224 9411 9412 3434'),
    '信息传输、软件和信息技术服务人员': ('Telecom, software & IT service workers', '2512 2513 2514 2519 2522 351 3521 3522 7422'),
    '金融服务人员': ('Bank, insurance & securities service workers', '4211 4213 4312 3311 3312 3315 3321'), '房地产服务人员': ('Property service workers', '3334 5151 5153'),
    '租赁和商务服务人员': ('Business, travel & security service workers', '3331 3332 3333 3339 4221 4222 4225 4227 5113 5414'),
    '技术辅助服务人员': ('Technical support & design workers', '2163 2166 3111 3112 3118 3119 3431 3432 7543'),
    '水利、环境和公共设施管理服务人员': ('Cleaning & environmental workers', '3132 5164 6113 7544 9112 9214 9611 9613'),
    '居民服务人员': ('Household & personal service workers', '5141 5142 5152 5162 5163 5164 5169 5311 5322 9111 9121'),
    '电力、燃气及水供应服务人员': ('Power, gas & water service workers', '4229 7126 7413 9623'), '修理及制作服务人员': ('Repair workers', '7126 7127 7231 7234 7311 7412 7421 7422'),
    '文化、体育和娱乐服务人员': ('Culture, sports & leisure workers', '3421 3422 3423 3431 3433 3521 4212'), '健康服务人员': ('Health support workers', '3221 3253 3254 3256 5321 5329'),
    '其他社会生产和生活服务人员': ('Other service workers', '5'),
    '农业生产人员': ('Crop farmers', '611 613 631 9211'), '林业生产人员': ('Forestry workers', '6210 9215'), '畜牧业生产人员': ('Livestock farmers', '612 632 9212'),
    '渔业生产人员': ('Fishery workers', '6221 6222 6223 9216'), '农林牧渔生产辅助人员': ('Farm support workers', '8341 7233 9213'), '其他农、林、牧、渔业生产加工人员': ('Other farm workers', '6 92'),
    '农副产品加工人员': ('Farm produce processors', '7511 7513 7514 8160'), '食品、饮料生产加工人员': ('Food & drink makers', '7512 7513 7515 8160'), '烟草及其制品加工人员': ('Tobacco workers', '7516'),
    '纺织、针织、印染人员': ('Textile workers', '8151 8152 8154'), '纺织品、服装和皮革、毛皮制品加工制作人员': ('Garment, leather & shoe makers', '7531 7532 7533 7535 7536 8153 8155 8156'),
    '木材加工、家具与木制品制作人员': ('Wood & furniture makers', '7521 7522 7523 8172 7534'), '纸及纸制品生产加工人员': ('Paper makers', '8171 8143'), '印刷和记录媒介复制人员': ('Printers', '7321 7322 7323'),
    '文教、工美、体育和娱乐用品制造人员': ('Craft, toy & sports goods makers', '7312 7313 7314 7316 7317 7318 8219'), '石油加工和炼焦、煤化工生产人员': ('Oil & coal processing workers', '3134 8131'),
    '化学原料和化学制品制造人员': ('Chemical workers', '3133 8131'), '医药制造人员': ('Medicine makers', '8131 8183'), '化学纤维制造人员': ('Chemical fibre workers', '8131 8151'),
    '橡胶和塑料制品制造人员': ('Rubber & plastics workers', '8141 8142'), '非金属矿物制品制造人员': ('Glass, cement & ceramics workers', '7314 7315 8114 8181'), '采矿人员': ('Miners', '8111 8112 8113 9311'),
    '金属冶炼和压延加工人员': ('Metal smelting workers', '3135 8121'), '机械制造基础加工人员': ('Machinists & welders', '7211 7212 7221 7222 7223 7224 8122'), '金属制品制造人员': ('Metal product makers', '7213 7214 7221 7222 8122'),
    '通用设备制造人员': ('General machinery makers', '8211'), '专用设备制造人员': ('Special machinery makers', '8211'), '汽车制造人员': ('Car makers', '8211'), '铁路、船舶、航空设备制造人员': ('Rail, ship & aircraft makers', '8211 7214 7232'),
    '电气机械和器材制造人员': ('Electrical equipment makers', '8212'), '计算机、通信和其他电子设备制造人员': ('Computer & electronics makers', '8212'), '仪器仪表制造人员': ('Instrument makers', '7311 8212'),
    '废弃资源综合利用人员': ('Recycling workers', '9612'), '电力、热力、气体、水生产和输配人员': ('Power & water plant workers', '3131 3132 8182 7412'), '建筑施工人员': ('Construction workers', '711 712 713 7411 9312 9313'),
    '运输设备和通用工程机械操作人员及有关人员': ('Crane, digger & train operators', '8311 8342 8343 8344 8350'), '生产辅助人员': ('Maintenance, packing & quality workers', '7233 7412 7543 8183 9321 9329'), '其他生产制造及有关人员': ('Other production workers', '7 81 82'),
}
UN = '不便分类的其他从业人员'
AGE = ['16-19', '20-24', '25-29', '30-34', '35-39', '40-44', '45-49', '50-54', '55-59', '60-64', '65-69', '70-74', '75+']
PROV = {'北京': 'Beijing', '天津': 'Tianjin', '河北': 'Hebei', '山西': 'Shanxi', '内蒙古': 'Inner Mongolia', '辽宁': 'Liaoning', '吉林': 'Jilin', '黑龙江': 'Heilongjiang', '上海': 'Shanghai', '江苏': 'Jiangsu', '浙江': 'Zhejiang',
        '安徽': 'Anhui', '福建': 'Fujian', '江西': 'Jiangxi', '山东': 'Shandong', '河南': 'Henan', '湖北': 'Hubei', '湖南': 'Hunan', '广东': 'Guangdong', '广西': 'Guangxi', '海南': 'Hainan', '重庆': 'Chongqing', '四川': 'Sichuan',
        '贵州': 'Guizhou', '云南': 'Yunnan', '西藏': 'Tibet', '陕西': 'Shaanxi', '甘肃': 'Gansu', '青海': 'Qinghai', '宁夏': 'Ningxia', '新疆': 'Xinjiang'}


def units(spec):
    out = []
    for p in spec.split():
        u = [k for k in ilo if k.startswith(p)]
        assert u, ('no unit group', p)
        out += [k for k in u if k not in out]
    return out


def table(path):
    g = list(csv.reader(open(path, encoding='utf-8')))
    major, head = g[2], g[3]
    cols = [i for i, h in enumerate(head) if h and h != '小计'] + [next(i for i, h in enumerate(major) if h == UN)]
    names = [head[i] or UN for i in cols]
    assert set(names) - {UN} == set(MATCH), set(names) ^ set(MATCH)
    rows = [(r[0], int(r[1]), np.array([int(r[i] or 0) for i in cols], float)) for r in g[4:] if r[1]]
    for n, t, v in rows:
        assert abs(v.sum() - t) < 1, (path, n, t, v.sum())  # every row adds up to its printed total
    return names, rows


names, age = table('data/china/census2020_4-7_age_occupation.csv')
names2, prov = table('data/china/census2020_4-6_province_occupation.csv')
assert names == names2 and np.array_equal(age[0][2], prov[0][2])
k = [i for i, n in enumerate(names) if n != UN]
U = [units(MATCH[names[i]][1]) for i in k]
S = np.array([[sum(ilo[u] == b for u in us) / len(us) for b in B] for us in U])
HI = [np.array([ilo[u] == 'High' for u in us], float) for us in U]
rng = np.random.default_rng(42)
runs = np.array([[rng.dirichlet(np.ones(len(h))) @ h for h in HI] for _ in range(2000)])
pct = lambda v, s: float(v[k] @ s / v[k].sum() * 100)
rng95 = lambda v: [round(float(q), 1) for q in np.percentile(runs @ v[k] / v[k].sum() * 100, [2.5, 97.5])]

half = [i for i, r in enumerate(age) if r[0] in ('男', '女')]
tot, men, women = age[0][2], age[half[0]][2], age[half[1]][2]
assert np.array_equal(men + women, tot)
base = tot[k].sum()
groups = [{'zh': names[i], 'name': MATCH[names[i]][0], 'n_occ': len(U[j]), 'per1000': round(tot[i] / base * 1000, 2), 'women_pct': round(women[i] / tot[i] * 100, 1),
           **{'share_' + b: round(float(S[j, m]), 4) for m, b in enumerate(B)}} for j, i in enumerate(k)]
ages = [{'age': a, 'high_pct': round(pct(r[2], S[:, 0]), 1), 'lo': rng95(r[2])[0], 'hi': rng95(r[2])[1], 'farm_pct': round(float(r[2][[names.index(n) for n in names if n in ('农业生产人员', '林业生产人员', '畜牧业生产人员', '渔业生产人员', '农林牧渔生产辅助人员', '其他农、林、牧、渔业生产加工人员')]].sum() / r[2][k].sum() * 100), 1),
         'workers_pct': round(float(r[2].sum() / tot.sum() * 100), 1)} for a, r in zip(AGE, age[1:14])]
pv = [{'zh': r[0], 'name': PROV[r[0]], 'high_pct': round(pct(r[2], S[:, 0]), 1), 'lo': rng95(r[2])[0], 'hi': rng95(r[2])[1], 'workers_pct': round(float(r[2].sum() / tot.sum() * 100), 1)} for r in prov[1:32]]
assert len(pv) == 31 and abs(sum(p['workers_pct'] for p in pv) - 100) < 1
pv.sort(key=lambda r: -r['high_pct'])
off = [names.index(n) for n in ('办事人员', '其他办事人员和有关人员')]
hi = tot[k] * S[:, 0]
summ = {'high_pct': round(pct(tot, S[:, 0]), 1), 'lo': rng95(tot)[0], 'hi': rng95(tot)[1], 'any_pct': round(pct(tot, S[:, 0] + S[:, 1]), 1), 'women_pct': round(pct(women, S[:, 0]), 1), 'men_pct': round(pct(men, S[:, 0]), 1),
        'office_share': round(float(sum(hi[k.index(i)] for i in off) / hi.sum() * 100)), 'top3_share': round(float(np.sort(hi)[::-1][:3].sum() / hi.sum() * 100)), 'unclassified_pct': round(float(tot[names.index(UN)] / tot.sum() * 100), 1),
        'farm_pct': round(float(tot[[names.index(g['zh']) for g in groups if g['zh'] in ('农业生产人员', '林业生产人员', '畜牧业生产人员', '渔业生产人员', '农林牧渔生产辅助人员', '其他农、林、牧、渔业生产加工人员')]].sum() / tot.sum() * 100), 1), 'n_groups': len(k), 'sample': int(age[0][1])}
out = lambda n, rows: json.dump({'rows': rows}, open(f'data/processed/{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
out('china_groups', groups); out('china_age', ages); out('china_prov', pv); out('china_sum', [summ])
if __name__ == '__main__':
    print(summ)
    for g in sorted(groups, key=lambda g: -g['per1000'] * g['share_High'])[:14]:
        print(g['name'], g['zh'], g['per1000'], g['share_High'], round(g['per1000'] * g['share_High'], 1), g['n_occ'])
    print([(a['age'], a['high_pct'], a['lo'], a['hi'], a['farm_pct']) for a in ages])
    print([(p['name'], p['high_pct'], p['lo'], p['hi']) for p in pv])
