"""Job adverts by field, ten countries -> data/demand/field_adverts.csv. Needs the internet. Run from the repository root before demand.py.

Source: Indeed Hiring Lab, Job Postings Index (github.com/hiring-lab/job_postings_tracker, CC BY 4.0, refreshed weekly). Seasonally adjusted index of
all open adverts. yoy = average of the last 91 days against the same 91 days a year (365 days) earlier, in %. field ALL = every advert in the country.
Six countries are published by field (US, GB, CA, AU, DE, FR); Ireland, the Netherlands, Spain and Italy only as a total.
"""
import csv, datetime as D, io, urllib.request
from collections import defaultdict
URL = 'https://raw.githubusercontent.com/hiring-lab/job_postings_tracker/master/{c}/{f}_{c}.csv'
ISO = dict(US='USA', GB='GBR', CA='CAN', AU='AUS', DE='DEU', FR='FRA', IE='IRL', NL='NLD', ES='ESP', IT='ITA'); BY_FIELD = list(ISO)[:6]
def rows(c, f): return csv.DictReader(io.StringIO(urllib.request.urlopen(URL.format(c=c, f=f), timeout=90).read().decode('utf-8')))
def yoy(s, end):
    def mean(e):
        v = [s.get(str(e - D.timedelta(i))) for i in range(91)]; assert None not in v, 'days missing'
        return sum(v) / 91
    return round((mean(end) / mean(end - D.timedelta(365)) - 1) * 100, 1)
out = []
for c, iso in ISO.items():
    S = defaultdict(dict); S['ALL'] = {r['date']: float(r['indeed_job_postings_index_SA']) for r in rows(c, 'aggregate_job_postings') if r['variable'] == 'total postings'}
    if c in BY_FIELD:
        for r in rows(c, 'job_postings_by_sector'):
            if r['variable'] == 'total postings' and r['indeed_job_postings_index']: S[r['display_name']][r['date']] = float(r['indeed_job_postings_index'])
    end = D.date.fromisoformat(max(S['ALL'])); out += [[iso, k, yoy(s, end), end] for k, s in S.items()]; print(iso, end, len(S) - 1, 'fields, all adverts', out[-len(S)][2])
w = csv.writer(open('data/demand/field_adverts.csv', 'w', newline='', encoding='utf-8')); w.writerow(['iso3', 'field', 'yoy', 'end']); w.writerows(out)
