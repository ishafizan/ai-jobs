"""Government jobs and AI training of government staff, by country, for the Countries tab.

Every figure was typed from the source named beside it and checked on 31 December 2026. The countries count different things (people or
posts, national or all government), so the figures are never ranked, added up or drawn on one chart. Differences and percentages that a
source does not print are worked out below from the figures it does print.
Run from the repository root:  python3 scripts/government.py  -> data/processed/government_ai.json
"""
import json
from pathlib import Path

OFFICIAL, PRESS = 'official page', 'official figure, read in the press'
n = '{:,}'.format

# ---------- figures as printed ----------
us_now, us_left, us_joined, us_deferred = 2020602, 526221, 266824, 141157
ca_peak, ca_now, ca_posts, ca_exec = 368000, 332000, 17977, 832
uk_now, uk_year_before, uk_2024, uk_trained = 560000, 554000, 546000, 221000
ar_now, ar_before, ar_estimated = 262759, 282493, 7377
lk_now, lk_before = 893797, 917137
in_now, in_posts, in_before, in_posts_before = 3099556, 3923212, 3055876, 4035203

# ---------- worked out here, and checked against what the sources print ----------
us_change = us_joined - us_left; assert us_change == -259397
us_pct = -us_change / (us_now - us_change) * 100; assert round(us_pct) == 11
assert round((ca_peak - ca_now) / ca_peak * 100, 1) == 9.8  # printed as "nearly 10%"
assert uk_now - uk_year_before == 6000
assert round((ar_now / ar_before - 1) * 100, 1) == -7.0 and round(ar_estimated / ar_now * 100, 1) == 2.8
lk_change = lk_now - lk_before; assert lk_change == -23340
lk_pct = -lk_change / lk_before * 100
in_vacant = in_posts - in_now; assert in_vacant == 823656

FIELDS = ('iso3', 'name', 'place', 'dir', 'jobs_big', 'jobs_label', 'jobs_text', 'jobs_counts', 'jobs_how', 'jobs_src', 'jobs_url', 'jobs_read',
          'train', 'train_big', 'train_label', 'train_text', 'train_src', 'train_url', 'train_read', 'as_of', 'check_again')
ROWS = [
    ('ARG', 'Argentina', 'Argentina', 'Fewer staff', '−7.0%', 'national government staff, October 2025 to October 2026',
     f'{n(ar_now)} people in October 2026, against {n(ar_before)} a year before. State companies are included. 14 of the 121 bodies did not report, so the statistics office estimated their staff (2.8% of the total).',
     'People. National government and state companies; the armed and security forces are left out', 'Not stated',
     'National statistics office (INDEC), staff report for October 2026', 'https://www.indec.gob.ar/uploads/informesdeprensa/dotacion_personal_apn_11_26472425F7B7.pdf', OFFICIAL,
     'None found', '', '', 'No count was found for the national government. Some provinces report their own: Santa Fe says it has trained 10,000 public staff.',
     'Government of Santa Fe', 'https://www.santafe.gov.ar/noticias/noticia/286660/', OFFICIAL, 'October 2026', 'April 2027'),
    ('CAN', 'Canada', 'Canada', 'Fewer staff', 'About −36,000', 'federal public service, from the 2023-24 peak to August 2026',
     f'From about {n(ca_peak)} people to about {n(ca_now)}, nearly 10% fewer. The plan is about 330,000 by 2028-29. By 8 December 2026, {n(ca_posts + ca_exec)} posts in the core departments had been marked to go.',
     'People for the total, posts for those marked to go. Federal only', 'Early retirement, other voluntary departures and not replacing people who leave, as far as possible. Some posts end through a formal process',
     'Budget 2026, chapter 6, and the federal page on workforce reductions', 'https://budget.canada.ca/2026/report-rapport/chap6-en.html', OFFICIAL,
     'Took part', '50,000+', 'public servants had AI training in the 2025-26 financial year', 'A spokesperson for the Treasury Board gave this figure to the press. It was not found in an official document.',
     'Press report on the federal AI register, December 2026', 'https://ca.headtopics.com/news/ottawa-updates-federal-ai-register-amid-union-training-90473285', PRESS, 'August to December 2026', 'April 2027'),
    ('IND', 'India', 'India', 'No cut in staff found', n(in_now), 'regular civilian staff of the central government, March 2024',
     f'In March 2021 there were {n(in_before)}. Approved posts fell from {n(in_posts_before)} to {n(in_posts)} in the same three years, and {n(in_vacant)} of them were vacant in March 2024. No newer count was found.',
     'People and approved posts. Central government only, not the states', 'Not stated',
     'Finance ministry reply to an information request (2024) and reply to parliament (2021)', 'https://www.newsgram.com/india/2026/10/07/vacant-posts-youth-unemployment', PRESS,
     'Finished a course', '3.65 million', 'staff finished at least one AI course by the 2026 national learning week', 'Central and state staff together. The operating chief of the government\'s learning platform gave the figure in an interview. It counts courses finished, not skills tested.',
     'Interview in Elets eGov, 30 September 2026', 'https://egov.eletsonline.com/2026/09/the-intelligent-civil-service-reimagining-learning-for-a-digital-nation/', PRESS, 'March 2024 (jobs), September 2026 (training)', 'June 2027'),
    ('MYS', 'Malaysia', 'Malaysia', 'No cut found', '30,000', 'people the Public Service Commission aimed to appoint in 2026',
     'It appointed 25,000 in 2025. The commission says the target reflects the need to replace people who retire.',
     'Appointments, not the total number of staff', 'Does not apply',
     'Public Service Commission, through the national news agency, 25 January 2026', 'https://www.bernama.com/bm/news.php?id=2516535', PRESS,
     'Took part', '6,691', 'civil servants in 81 AI workshops, August 2025 to November 2026', 'The Digital Minister told parliament. The ministry has also announced AI tools and training for 445,000 civil servants. No count of how many of them have been trained was found.',
     'Digital Minister in parliament, The Star, 30 November 2026', 'https://www.thestar.com.my/news/nation/2026/11/30/over-6600-civil-servants-trained-in-ai-to-boost-public-service-efficiency-says-gobind', PRESS, 'January 2026 (jobs), November 2026 (training)', 'June 2027'),
    ('PAK', 'Pakistan', 'Pakistan', 'Fewer posts', '48,909', 'federal posts abolished by December 2026',
     'Another 11,321 posts will end when the people in them leave. The plan covers 43 ministries and is not finished. In February 2026, when the count was 44,286, officials said that the abolished posts were vacant.',
     'Posts, not people. Federal only', 'Vacant posts, according to officials. The rest end as people leave',
     'Cabinet Division reply to the National Assembly, Business Recorder, 15 December 2026', 'https://www.brecorder.com/news/40453674/na-told-48909-posts-abolished-in-downsizing-drive', PRESS,
     'Started', '10,000', 'government officials in a training programme launched in February 2026', 'The reports do not give the officials\' grades, or how many have finished.',
     'Associated Press of Pakistan, 25 February 2026', 'https://www.app.com.pk/national/10000-govt-officials-receiving-training-in-ai-skills/', PRESS, 'December 2026 (jobs), February 2026 (training)', 'June 2027'),
    ('SGP', 'Singapore', 'Singapore', 'No cut found', 'About 158,000', 'public officers in ministries and statutory boards',
     'About 89,000 of them work in the ministries. Other government pages give 150,000 to 154,000 without a date, so no change over time is shown here.',
     'People. The whole public service', 'Does not apply',
     'Careers@Gov, page updated on 16 November 2026', 'https://www.careers.gov.sg/who-we-are/the-singapore-public-service/', OFFICIAL,
     'Target', '150,000+', 'public officers to have practical digital, data and AI skills by the end of 2028', 'So far, more than 1,000 have been through hands-on AI projects since May 2026.',
     'Ministry of Digital Development and Information, reply to parliament, 3 November 2026', 'https://www.mddi.gov.sg/newsroom/mddi-s-response-to-pq-on-measuring-institute-of-digital-government-s-effectiveness-beyond-course-completion-rates/', OFFICIAL, 'November 2026', 'June 2027'),
    ('LKA', 'Sri Lanka', 'Sri Lanka', 'Fewer staff', '−' + n(-lk_change), 'public service staff, June 2025 to June 2026',
     f'From {n(lk_before)} to {n(lk_now)}, or {lk_pct:.1f}% fewer. About 4,600 of the fall is in two bodies whose figures changed without an explanation. Approved posts rose in the same year, and the 2027 budget approves recruiting for 148,940 vacancies.',
     'People. State companies are left out', 'Not stated',
     'Department of Management Services staff reports, Daily Mirror, 27 November 2026', 'https://www.dailymirror.lk/breaking-news/Public-service-shrinks--but-salary-bill-keeps-rising/108-355853', PRESS,
     'None found', '', '', 'No count of government staff trained in AI was found.', '', '', '', 'June 2026', 'December 2027'),
    ('THA', 'Thailand', 'Thailand', 'Cut planned', '30,000+', 'posts to go, by the government\'s first estimate',
     'In August 2026 the cabinet agreed to end 11 kinds of support post as the people in them retire, starting in the 2027 financial year. The civil service office says that people now in these posts are not affected. Agencies were also asked to find work that technology can take over.',
     'Posts, not people', 'Posts end when people retire. Some unfilled posts end too',
     'Deputy Prime Minister after the cabinet meeting, Thairath, 12 August 2026', 'https://en.thairath.co.th/scoop/theissue/2952223', PRESS,
     'Target', '100,000+', 'civil servants to be offered AI training, announced in April 2025', 'About 2,000 signed up for one course in 2025. No later total was found.',
     'Announcement of the national AI skills programme, Bangkok Post', 'https://www.bangkokpost.com/thailand/pr/3007709/thai-academy-empowers-over-one-million-with-ai-', PRESS, 'August 2026 (jobs), 2025 (training)', 'April 2027'),
    ('GBR', 'United Kingdom', 'the United Kingdom', 'More staff', '+' + n(uk_now - uk_year_before), 'civil servants, September 2025 to September 2026',
     f'{n(uk_now)} people in September 2026. In June 2024 there were {n(uk_2024)}.',
     'People. The civil service only, not the whole public sector', 'Does not apply',
     'Office for National Statistics, 15 December 2026', 'https://www.ons.gov.uk/employmentandlabourmarket/peopleinwork/publicsectorpersonnel/bulletins/publicsectoremployment/september2026', OFFICIAL,
     'Took part', f'{n(uk_trained)}', 'civil servants took part in the 2025 AI course for all staff', 'The course ran from October 2025 to February 2026 and was open to the whole civil service. A second one, on using AI at work, followed in 2026.',
     'National School of Government, One Big Thing', 'https://nationalschool.gov.uk/one-big-thing/', OFFICIAL, 'September 2026 (jobs), February 2026 (training)', 'April 2027'),
    ('USA', 'United States', 'the United States', 'Fewer staff', '−' + n(-us_change), 'federal civilian staff, 20 January 2025 to October 2026',
     f'{n(us_now)} people in October 2026, about {us_pct:.0f}% fewer. {n(us_left)} left and {n(us_joined)} joined. Of those who left, {n(us_deferred)} took an offer to resign with pay until a later date. The source warns that some defence figures for September 2026 are incomplete.',
     'People. Federal civilian staff only', 'Resignations, retirements, ended contracts and layoffs together',
     'Office of Personnel Management, Federal Workforce Data', 'https://data.opm.gov/explore-data/analytics/workforce-changes', OFFICIAL,
     'None found', '', '', 'No count for the whole federal government was found.', '', '', '', 'October 2026', 'April 2027'),
]
rows = [dict(zip(FIELDS, r, strict=True)) for r in ROWS]
assert len(rows) == 10 and [r['name'] for r in rows] == sorted(r['name'] for r in rows)
assert {r['dir'] for r in rows} <= {'Fewer staff', 'Fewer posts', 'Cut planned', 'No cut found', 'No cut in staff found', 'More staff'}
assert {r['train'] for r in rows} <= {'Target', 'Started', 'Took part', 'Finished a course', 'None found'}
for r in rows:
    assert r['jobs_url'].startswith('https://') and (r['train_url'].startswith('https://') or r['train'] == 'None found')
Path('data/processed/government_ai.json').write_text(json.dumps({'rows': rows}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(len(rows), 'countries')
