# ai-jobs: which jobs is AI really coming for?
It started at home. My daughter was thinking about her future, and most of what I could find about AI and jobs was a scary poster with no source. So I went and read the sources. Then I couldn't stop.

- 712 US jobs, 175 countries, and a closer look at Malaysia, Singapore, China, the United States and Pakistan
- every figure has a source, and where the answer is "nobody knows", it says so
- free and open, with no ads and no sign-up
- made by a team of one. I am also the tea lady

An open, source-checked analysis of which occupations are most exposed to AI tools, what that means for each country's workforce, and how close each job's skills are to AI engineering and to compliance work, using **Ishafizan's Index of AI readiness (II)**. Everything here comes from public data, and every figure can be rerun from this repository.

**Live dashboard: [main version on Claude](https://claude.ai/artifact/EdWjQQvNJ1tbs3mAFwDVte)** · **Backup, no account needed:** [jobsandai.github.io](https://jobsandai.github.io/) · **Run it locally:** see [View the dashboard on your computer](#view-the-dashboard-on-your-computer)

**Follow on Facebook:** [Jobs and AI](https://www.facebook.com/jobsandai), for short posts on what the data shows.

**If you have a Claude account, you can also ask the dashboard about your own job:** https://claude.ai/artifact/EdWjQQvNJ1tbs3mAFwDVte

Signed out, the Claude version shows only a sign-in message. The backup version has the same data and opens for everyone, but has no assistant.

![World map: share of workers in highly exposed jobs, 175 countries](docs/img/countries-map.png)

## What's inside

| Tab | What it answers |
|---|---|
| World | How exposed 76 common occupations are to AI tools that read, write and summarise (ILO 2025), set beside actual chatbot use (Microsoft), employers' outlook to 2030 (WEF) and US median salary (BLS). |
| AI readiness (II) | How close each job's current skills are to AI engineering (**II-Build**) and, as an experimental measure, to compliance and regulatory work, which AI governance draws on (**II-Assure**), from O*NET 31.1. Every score has a range. |
| For students and parents | School subjects and the jobs that rely on them (712 US occupations: salary, exposure, and a two-subject picker with its own takeaways). How far to study: salary, exposure and outlook by study level. Plan A and plan B for 44 courses: the jobs each leads to and the closest other jobs. All three also show AI readiness (II-Build and II-Assure), worked out for the 712 occupations. Fields of study (ISCED-F 2013), the graduate jobs they lead to, and, where a national tracer study exists, graduate employment by field. |
| Jobs Outlook | A prediction for 2035. One chart that answers four widely shared questions about losing a job to AI: 712 US jobs sorted into six groups by AI exposure, chatbot use, what robots can do, and the official job projection to 2035. Also cooler jobs for people whose job is burnt, openings, jobs in demand across countries, courses, ten jobs not yet on the US job list (predictions from an AI model, each with a chance and a check), how the chances of all sixteen predictions were set, what eight other AI models said about them, where unlike jobs already share titles and six pairs that could converge next, and dated predictions that can be checked later. |
| Countries | 175 countries on one map (ILO exposure levels applied to ILO modelled employment by occupation group, 2025), a searchable country picker, takeaways for every country in three cards (what the data shows, what it means, and what to consider), and a section on jobs in demand, which says so where there is not enough data. ASEAN countries add a comparison from detailed occupation groups. Malaysia adds national sources: TalentCorp, DOSM and the Ministry of Higher Education. Singapore adds the Ministry of Manpower's detailed occupation table and its survey of firms using AI, the finance jobs map for generative AI, and the joint graduate survey. China adds the 2020 census (73 occupation groups, 31 provinces, age), pay by kind of job, and what studies of job adverts show. The United States adds 820 occupations counted one by one, all 50 states, entry education, the official projection to 2035 and the Census Bureau's survey of firms. For people looking for work, "Working in ..." shows any of 76 jobs in the selected country: pay, shortage list, work pass and, for China, the Chinese job title. |
| Key takeaways | What the data shows, what it means and what to consider, for the world, Malaysia, Singapore, China, the United States and Pakistan. |
| Data sources | How the analysis works, four widely shared "AI will take your job" posters checked against the data, and every source. |

## A look inside

**Most exposed jobs, ranked (ILO 2025)**, with employers' outlook (▲ ▼) and the top 10 for AI engineering (◆) and for compliance and regulatory work (◇, experimental):

![Sankey: job groups to AI exposure levels to 76 occupations](docs/img/world-sankey.png)

Band width is the number of jobs, and the number after each job is its exposure score. The same jobs as a ranked list, with employers' outlook:

![Occupations ranked by ILO exposure score](docs/img/world-ranked.png)

**What AI could do vs what people already use it for** (ILO against Microsoft; dot size is the job's AI readiness):

![ILO exposure against Microsoft AI applicability](docs/img/world-scatter.png)

**Salary against exposure**: do better-paid jobs face more AI exposure? Hardly. Across 76 jobs, the rank correlation between US median salary and exposure is 0.08, where 0 means no link.

- 22 of the 35 highly exposed jobs pay more than the US median of $50,980, mostly in technology, finance and analysis.
- The other 13 are mostly clerical and customer contact jobs.
- No highly exposed job in the list pays more than about $136,000. The best-paid jobs, such as doctors, pilots and chief executives, are less exposed.

![US median salary against ILO exposure score](docs/img/world-salary.png)

Salaries are US medians for employees (Bureau of Labor Statistics, May 2025). They are shown beside exposure and are not part of the AI readiness index.

**Use against exposure**: which jobs use chatbots more, or less, than their exposure suggests.

![Chatbot use above or below what exposure suggests](docs/img/world-use-gap.png)

**AI readiness: where each job stands on the two tracks**

![II-Build against II-Assure](docs/img/ii-quadrant.png)

**From exposure to readiness**: 23 of the 34 highly exposed jobs with skill ratings are under halfway on both tracks.

![Sankey: job groups to exposure levels to AI readiness](docs/img/ii-sankey.png)

**How firm is each score?** Every job was scored 2,000 times, varying the skill ratings within their published error, the target roles and the weights. Green stays at halfway or more, amber is too close to call:

![Score ranges on II-Build](docs/img/ii-ranges.png)

**Skills map** (principal component analysis of the eight skill criteria): jobs that need similar AI-related skills sit close together.

![Skills map](docs/img/ii-skills-map.png)

**3D landscape**: where jobs crowd together on the two tracks. The surface is smoothed, so it shows shape, not exact scores.

![3D landscape of the two tracks](docs/img/ii-landscape.png)

**Nearest jobs by skill**: jobs joined when their 161 ratings of skills, knowledge, abilities and work activities are alike. For 30 of the 34 highly exposed jobs, the closest match is highly exposed too.

![Network of jobs with similar skills](docs/img/ii-nearest.png)

**What drives each score** (criterion scores from red, at the average job, to green, at the target roles):

![Criterion heat table](docs/img/ii-drivers.png)

**For students and parents: school subjects and the jobs that use them** (712 US occupations; dot size is the number of jobs). Among jobs that usually need a degree, those that rely on maths and a science have a median salary of $109,370, against $96,015 for maths without a science.

![Subjects by salary and AI exposure of the jobs that rely on them](docs/img/students-subjects.png)

The same subjects by closeness to AI engineering. Jobs that rely on maths and computing together average 68 on II-Build; with only one of the two, the average is 41 or less.

![Subjects by salary and II-Build of the jobs that rely on them](docs/img/students-subjects-ii.png)

**How far to study**: a diploma can beat a degree. 24 of 164 diploma-level jobs (dark outlines) pay at least as much as the typical first-degree job, and AI tools reach little of the work in 20 of them. Most diploma-level jobs still pay less than most degree jobs.

![US jobs by usual study level and salary](docs/img/students-levels.png)

**Plan A, plan B**: the jobs a course leads to, and the closest other jobs that need no longer study. A green ring marks jobs halfway or more on either AI readiness track.

![Mechanical engineering: plan A and plan B jobs](docs/img/students-plans.png)

**How many doors does each course leave open?** Health courses sit low partly by design: jobs that need their own professional degree or licence are not counted as open doors.

![Courses by number of close other jobs and AI exposure](docs/img/students-doors.png)

**Fields of study and the graduate jobs they lead to**

![Fields of study by AI readiness of their graduate jobs](docs/img/students-fields.png)

**Key takeaways for each of the 175 countries**, written by the same rules, with national data added where there is any

![Country takeaways](docs/img/countries-takeaways.png)

**ASEAN compared**, from about 40 detailed occupation groups per country (hollow circle: the broad 8-group estimate for the same survey):

![Share of workers in highly exposed jobs in ASEAN countries](docs/img/asean.png)

**Malaysia: the 84 roles TalentCorp flagged, by sector, job family and exposure**

![TalentCorp roles Sankey](docs/img/malaysia-sankey.png)

**Singapore: residents by detailed occupation and exposure** (41 occupation groups, a finer method than the country comparison)

![Singapore residents by occupation group and AI exposure](docs/img/singapore-workers.png)

**Singapore: 134 finance roles, by expected change, function and exposure**

![Singapore finance roles Sankey](docs/img/singapore-finance-sankey.png)

**Singapore: what firms report after adopting AI** (first and third quarter of 2026)

![Workforce changes reported by Singapore firms using AI](docs/img/singapore-firms.png)

**Jobs Outlook: how burnt is your job?** 28 of 712 US jobs show all three signs of trouble: AI tools could do much of the work, people already use chatbots for it, and the number of jobs is expected to fall by 2035. They employ about 12.0 million people, and that is expected to fall by 6.2%. Exposure alone says almost nothing about shrinking: across the 712 jobs its rank correlation with the projection is 0.02. In this chart, 129 jobs are under heat, 34 are changing but growing, robots could change 142 more, 37 shrink for other reasons, and 342 are cooler for now.

![712 US jobs by AI exposure and expected change to 2035](docs/img/outlook-burnt.png)

**Robots and manual work.** Robots run on AI too. Rule version 2 (28 December 2026) adds a robot exposure index: 84 shrinking jobs moved to "feeling the heat", such as hand packers and sewing machine operators, and 142 jobs that are not expected to shrink are marked "robots could change it", such as truck drivers and machinists. The 28 burnt jobs stayed the same. The rank correlation between the robot score and the projection is −0.27. The scores were made by an AI model, and they say what robots can do, not what employers buy.

![712 US jobs by what robots can do and expected change to 2035](docs/img/outlook-robots.png)

**If your job is burnt**: cooler jobs with skills close to those of the 28 burnt jobs.

![Burnt jobs linked to cooler jobs with close skills](docs/img/outlook-ways-out.png)

**Where the openings are**, by the education level usually needed to get in:

![US jobs with the most openings a year](docs/img/outlook-openings.png)

**The hottest jobs for 2027.** In the United States, 41 of 712 jobs pass the forecast test (growth to 2035 at least twice the average, many openings, pay at or above the middle worker's). They were put through four more: US adverts for the job, US adverts for its field, Malaysian adverts and critical list, and adverts for its field in six countries. Three pass all five: industrial, mechanical and electrical engineers. Financial managers, construction managers, electricians and plumbers pass four. The list counts tests and does not weigh them, and some tests overlap. Used on the official forecasts of 2010, 2012 and 2014, the forecast test picked jobs that beat the average 89%, 71% and 83% of the time, against 34% to 38% for any job. A second list covers work with AI, grouped and not ranked, because new titles are counted only by private firms. In Malaysia, adverts for 18 critical job groups rose faster than all adverts (+11.3%) between the third quarters of 2025 and 2026, while others on the same critical list fell, such as application programmers (-40%) and nurses (-26%). One year of adverts is a short time.

**Exposed to AI, but still wanted?** (World tab) Exposure and hiring are different questions. Across 33 Malaysian job groups the more exposed ones tend to grow more slowly (rank correlation -0.4); across 712 US forecasts there is almost no link (0.02). The groups were chosen, so they do not stand for all work.

**Close to AI engineering, and in demand?** (AI readiness tab) Programmers score 86 on II-Build, but the US forecast is down 7.3% and adverts in Malaysia fell. Electrical engineers (84) and mechanical engineers (68) are close to AI work and rising in both countries.

**Six countries, one method.** Job adverts by field, each compared with all adverts in the same country over one year. Industrial engineering is ahead in all six (United States, United Kingdom, Canada, Australia, Germany, France), and electrical and mechanical engineering in every country with a figure. Teaching, childcare, insurance, sales and social science are behind in most. Software development is split: ahead in three, behind in three.

**Jobs in demand, country by country.** Every country on the Countries tab has this section. Malaysia shows adverts by job and the share of adverts that mention AI (1.0% in January 2024, 3.2% in October 2026). The United States shows the forecast, two sources of adverts and the 25 fastest-growing jobs. Singapore shows its 15 fastest-growing jobs, China a reading of its degree changes, and Pakistan the jobs that grew between two national surveys. The United Kingdom, Canada, Australia, Germany and France show adverts by field. For the rest the section says that there is not enough data.

**Courses: where their jobs are heading**

![44 courses by the expected change of the jobs they lead to](docs/img/outlook-courses.png)

**Ten jobs not yet on the US job list: predictions from an AI model.** They are stated as of 1 January 2027. The searches were run again and the chances set on 30 December 2026, and they will not be edited. Each is the chance that a job with this meaning is on O*NET's list of job titles by the end of 2030. Today a search for each finds none.

![Family tree: two jobs of today join into each future job, and the branch length is its chance](docs/img/outlook-family-tree.png)

**Yesterday's future jobs.** It has happened before: solar installers, wind turbine technicians, information security analysts and data scientists were once counted under older jobs. These are examples of jobs that grew, not a fair sample.

![Four jobs that were once new, by how many times as many jobs there are in 2025 as at the first count](docs/img/outlook-yesterday.png)

Each predicted job has a card with the reason, an early sign and what would prove it wrong:

![Four of the ten predicted jobs, with chance, parent jobs, early sign and what would prove it wrong](docs/img/outlook-new-jobs.png)

The skills they may need, on the two AI readiness scores. Circle size is the chance. Halfway between the two parent jobs is an assumption, not a measurement.

![Map of the ten future jobs by II-Build and II-Assure](docs/img/outlook-future-map.png)

**How the chances were set.** Of 37 jobs that experts imagined in 2017 and 2018, 14% had a similar title on the list four years later. Of 22 titles that were already growing fast in 2022 and 2023, 32% did. Each prediction starts from one of these rates, or halfway between them, and then moves with points for and against. The start is measured. The points are judgement. All sixteen predictions, the ten here and the six further down, are set by the same rule in `scripts/chances.py`, and every old title and decision is in `data/processed/title_check.csv`.

![Starting rate and final chance of the sixteen predicted jobs](docs/img/outlook-chances.png)

**What other AI models said.** Eight other AI models got the same question about the same sixteen jobs. Their average was 52%, and 41% after they read the past rates above. The average here is 30%. On twelve job titles from 2022, four of the eight did worse than saying 50% every time. Their answers led to a second look at the job adverts for four jobs, and two chances rose. Work they named that is not among the sixteen is shown without a chance. The questions and raw answers are in `data/future-jobs/`.

![Chance on the page beside the answers of eight other AI models, and five ideas that are missing](docs/img/outlook-other-models.png)

**Most openings will be in jobs you already know.** Over the ten years to 2035, existing US jobs are expected to have about 156 million openings, mostly because people retire or move on. New AI occupations may hold 0.5 to 2 million jobs by 2035 (McKinsey Global Institute, 2026).

![Ten years of openings in existing US jobs beside new kinds of AI jobs by 2035](docs/img/outlook-new-jobs-count.png)

**Where jobs converge.** Of 253,116 pairs among 712 US jobs, 723 come from different job families, need unlike skills, and still share at least one job title. This describes today. It does not predict new jobs: tested on 22 jobs that got their own line in the official US list in 2018, it scored 0.40, where 0.50 is chance.

![Circle of job families joined by the job titles they share](docs/img/outlook-converge-circle.png)

**Six pairs that could converge next: predictions from an AI model**, with the same rule, the same dates and the same kind of check as the ten above:

![Family tree of six possible convergences](docs/img/outlook-converge-next.png)

**Where the sources disagree**: employers and the official projection point in opposite directions for some jobs, such as accountants and programmers.

![Employers' outlook against the official projection](docs/img/outlook-disagree.png)

The projection covers the United States only and counts every cause, not only AI. No forecast is made for Malaysia or Singapore.

**Working in Malaysia, Singapore, China, the United States or Pakistan**: look up any of 76 jobs in the selected country (37 in Pakistan, where the survey is smaller). Countries with national data are outlined in amber on the map.

![Software developers in China: how common, pay, shortage list and work pass](docs/img/working-there.png)

**Pakistan: a labour force survey of 99,555 workers.** About 2.4% are in highly exposed jobs (4.7% in towns and cities). The section also tests whether jobs in Pakistan follow the US projection. So far they do not: the rank correlation across 93 jobs is 0.02.

**Governments, their own jobs, and AI**: for ten countries, what happened to government jobs and how staff are being trained in AI, each with what is counted, the date and the source. The countries count different things, so they are not ranked. The sources do not say that AI caused the cuts.

**China: workers by occupation group and exposure**, from the 2020 census. About 8.9% of workers were in highly exposed jobs. The range is 6.3% to 12.5%, because the census does not say how many people do each job inside a group.

![Chinese occupation groups by exposure level](docs/img/china-groups.png)

**China: the 31 provinces**

![Share of workers in highly exposed jobs by province](docs/img/china-provinces.png)

**United States: jobs by occupation group and exposure**, 2025. 14.5% of jobs are highly exposed, about 24.5 million, and office support holds 59% of them. US statistics count each occupation, so this is more precise than the figure on the map (13.3%). Exposure levels could be linked to 820 occupations, which hold 99% of all jobs. The Jobs Outlook and student tabs use 712 of them, those that also have skill ratings and a published salary.

![US occupation groups by exposure level](docs/img/usa-groups.png)

**United States: where the numbers are heading.** The official projection expects highly exposed jobs to stand still by 2035 while all others grow by about 4%.

![Projected change in US jobs by exposure level](docs/img/usa-ahead.png)

**United States: the states.** The gap between the highest and the lowest is small.

![Share of employees in highly exposed jobs by state](docs/img/usa-states.png)

## View the dashboard on your computer

The [backup version](https://jobsandai.github.io/) of the dashboard runs from this repository on GitHub Pages. You can run the same page and data on your own computer, with no build step and no internet connection needed.

1. Get the code:
   ```bash
   git clone https://github.com/ishafizan/ai-jobs.git
   cd ai-jobs
   ```
2. Start a local web server from the repository's main folder (Python 3 comes with one):
   ```bash
   python3 -m http.server 8000
   ```
3. Open <http://localhost:8000/> in your browser. Opening `index.html` directly as a file will not work, because browsers block file-to-file data loading.

The screenshots of the four posters are not part of this repository, because they belong to other people. The page describes them instead.

The backup version counts visits, to see which posts bring readers. It uses no cookies and stores no personal data, and the numbers are private (`viewer/counter.js`). Copies on other addresses and on your own computer are not counted.

After changing anything in `dashboard/`, `data/` or `viewer/`, run `python3 scripts/stamp_site.py` before you push. It makes browsers fetch the new files.

### Rebuild the data

```bash
pip install pandas numpy openpyxl
python3 scripts/ii_compute.py        # II for the dashboard's occupations, ranges and skills map -> data/ii/, data/processed/
python3 scripts/ii_sensitivity.py    # how far the order depends on the weights -> data/ii/ii_sensitivity.json
python3 scripts/merge_us_pay.py      # adds US median salary to data/processed/world_occupations.*
python3 scripts/nearest_jobs.py      # nearest jobs by skill -> data/processed/nearest_jobs.json
python3 scripts/subjects.py          # subjects that jobs rely on -> data/processed/subjects.json
python3 scripts/courses.py           # courses, plan A and plan B jobs (run subjects.py first) -> data/processed/courses.json
python3 scripts/outlook.py           # Jobs Outlook groups, courses, cooler jobs, checks -> data/processed/outlook*.json, data/history/
python3 scripts/outlook_extra.py     # cards for surgeons and cardiologists (outside the 712 jobs) and SEO specialists (inside a wider group) -> data/processed/outlook_extra.json
python3 scripts/simulated_panel.py   # an experiment, not used in any score -> data/simulated/
python3 scripts/role_ii.py           # II for TalentCorp's 84 roles
python3 scripts/country_exposure.py  # 175 countries + world
python3 scripts/asean_detailed.py    # ASEAN comparison from detailed occupations
python3 scripts/sg_national.py       # Singapore: firm survey, finance roles, graduates
python3 scripts/sg_workers.py        # Singapore: residents by detailed occupation
python3 scripts/china.py             # China: 2020 census by occupation, age and province -> data/processed/china_*.json
python3 scripts/usa.py               # United States: groups, education, projection, states (uses us_levels.py) -> data/processed/usa_*.json
python3 scripts/chances.py            # how the chances of the sixteen predictions were set -> data/processed/chances.json, chance_rates.json, title_check.csv
python3 scripts/other_models.py       # what eight other AI models answered (run chances.py first) -> data/processed/others*.json
python3 scripts/field_adverts.py      # job adverts by field, ten countries (downloads) -> data/demand/field_adverts.csv
python3 scripts/demand.py             # jobs in demand: US forecast and adverts, Malaysian adverts (run outlook.py and build_world.py first) -> data/processed/demand_*.json
python3 scripts/growing.py            # fastest-growing jobs (United States, Singapore) and adverts that mention AI (Malaysia) -> data/processed/growing*.json
python3 scripts/new_jobs.py           # ten predicted jobs, four earlier jobs that were once new, early signs (run outlook.py, usa.py and chances.py first) -> data/processed/new_jobs*.json, data/history/
python3 scripts/converge.py          # shared job titles between unlike jobs, six predicted convergences (run outlook.py and chances.py first) -> data/processed/converge*, data/history/
python3 scripts/pakistan.py          # Pakistan: Labour Force Surveys 2024-25 and 2020-21 -> data/processed/pak_*.json (download the survey files first, see the script)
python3 scripts/government.py        # government jobs and AI training of staff, ten countries, typed from the sources named in it -> data/processed/government_ai.json
python3 scripts/working_there.py     # "Working in ..." cards (run china.py first; reads usa.py) -> data/processed/work_there.json
python3 scripts/poster4.py           # Poster 4's scores against the source data
npm install && node scripts/map_paths.mjs   # world map shapes, map positions, nearest neighbours
python3 scripts/snapshot.py save     # dated record of every job's scores -> data/history/
```

## AI readiness index (II): method in brief

This is version 2. Version 1 also gave points for exposure to AI tools and for current AI use; version 2 counts skills only.

- **Targets, set by a rule.** II-Build: every rated O*NET occupation with "machine learning" among its job titles (Computer and Information Research Scientists, Computer Systems Engineers/Architects, Data Scientists). II-Assure: every rated occupation with "Compliance" or "Regulatory" in its name (five occupations). O*NET has no AI governance occupation, which is one reason II-Assure is marked experimental.
- **Criteria.** Four skill criteria per track, built from O*NET skill, knowledge and work-activity ratings.
- **Scoring.** For each element, a job's level is placed on a line from the average of all 910 rated O*NET occupations (0) to the target level (1), and kept within that range. A criterion's score is 10 times the mean position of its elements.
- **Weights.** The criteria share 100 points in proportion to how much more important each one is for the target roles than for the average job. II = Σ(weight × score) / 10, giving 0 to 100.
- **Ranges.** 2,000 runs vary the ratings within their standard errors, the target roles and the weights. The middle 95% is the range. A job is clearly halfway or more if its whole range is 50 or above, clearly under if all of it is below 50, and otherwise too close to call.
- **Checks.** II-Build tells occupations that list Python among their software from the rest very well (0.93, where 0.5 is chance). II-Assure is weaker (0.74 to 0.76 for compliance and regulatory tasks and job titles). Version 2 is not more accurate than version 1 on these tests (0.94, and 0.74 to 0.79); it is simpler, rule-based and shows its uncertainty.

The full method, with known limits, is in [`data/ii/ii_method.txt`](data/ii/ii_method.txt).

### An experiment: AI playing 20 kinds of worker

`data/simulated/` holds answers written by one AI model (Claude Opus 5.6) on 26 December 2026. It took the viewpoint of 20 kinds of worker, each with about 3 and about 15 years of experience, and said which of 36 AI governance tasks are a core part of the work in that field. **These are not survey answers, and no score uses them.** They were made to test a questionnaire before real people see it, and they are published so that others can study the method and its failures.

The most useful result is about the job data: 9 of the 36 tasks have no close match among O*NET's detailed work activities, including the one called core most often, "Decide where a person must make the final decision". The roles, the 36 tasks and their O*NET matches are all in the repository. Limits: one model, one session, no real experience, and less variation than real people would show.

## Tracking changes over time

`data/history/` keeps a dated record of all 76 jobs: exposure, chatbot use, employers' outlook, US salary, and both AI readiness scores and ranks. The first record is 26 December 2026 (`2026-12-26`, II version 1); `2026-12-26-v2` is the same day with II version 2. After a data update, save a new record and compare the two:

```bash
python3 scripts/snapshot.py save
python3 scripts/snapshot.py compare 2026-12-26-v2 <new date>
```

`outlook-2026-12-26.csv` records the Outlook group and signals of all 712 US jobs, so that the dated predictions on the Jobs Outlook tab can be checked against later data. `outlook-2026-12-28.csv` is the record after robots were added (rule version 2); the two groups that the predictions of 26 December are about are identical in both. `new-jobs-2026-12-26.csv` and `converge-2026-12-26.csv` are the first drafts of the sixteen predictions. Their chances were judgement alone and mostly higher: they are kept so that the change can be seen, and they will not be scored. The final records are `new-jobs-2026-12-30.csv` and `converge-2026-12-30.csv`, named after the day they were set and stated as of 1 January 2027. Do not rerun `new_jobs.py` or `converge.py` over them with changed text or chances.

Scores move only when a source publishes new data or the method changes, so each record also stores its sources and weights.

## Adding a country

The world view and the AI readiness index are country-neutral. A country view needs employment by occupation (ISCO-08 major groups or finer) and, where available, a national study of at-risk roles. Requests and contributions for other countries are welcome: open an issue naming the country and its official sources.

## Repository layout

```
dashboard/          page source (HTML + scripts) as published
index.html          the backup version (GitHub Pages)
viewer/             what the public page and the local copy run on (stand-in for the hosted runtime, bundled d3)
support/            QR codes of the Donate tab
docs/img/           chart snapshots used in this README
scripts/            data preparation, II computation, country estimates, map (run from the repository root)
data/processed/     the tables the dashboard reads
data/history/       dated records of every job's scores, for tracking changes
data/china/         two occupation tables of the 2020 population census, as published by the National Bureau of Statistics
data/usa/           employees and median pay by state and occupation, May 2025: columns taken from the state file (oesm25st.zip) of bls.gov/oes/tables.htm
data/future-jobs/   three questions on future jobs and the raw answers of nine AI models (opinions, not evidence)
data/simulated/     answers written by an AI model to test a questionnaire (not evidence)
data/robots/        robot exposure index for 923 US occupations, Legate-Yang and Massenkoff 2026 (CC BY 4.0)
data/ii/            O*NET extract, parameters, II scores with ranges, sensitivity results, method
data/raw/microsoft/ Microsoft "Working with AI" applicability scores (CC BY 4.0)
data/raw/ilostat/   ILOSTAT modelled employment by occupation, 2025, all countries
data/raw/onet/      not included: download the O*NET 31.1 database (CSV, all files) from onetcenter.org/database.html as db_31_1_csv.zip to rerun nearest_jobs.py (the II scripts use the extract in data/ii/)
data/raw/crosswalks/ not included: download ISCO_SOC_Crosswalk.xls and soc_2010_to_2018_crosswalk.xlsx from bls.gov/soc to rerun subjects.py and usa.py, and CIP2020_SOC2018_Crosswalk.xlsx from nces.ed.gov/ipeds/cipcode to rerun courses.py
data/raw/mom/       not included: download mrsd_69_Emp_Res_DetailedOcc_Sex.xlsx from stats.mom.gov.sg to rerun sg_workers.py
data/raw/bls/       not included: download oesm25nat.zip (May 2025, National, XLSX) from bls.gov/oes/tables.htm to rerun merge_us_pay.py, and ai-exposure-categories.xlsx (AI exposure categories and 2025-35 projections) from bls.gov/emp to rerun outlook.py and usa.py
data/raw/ilo-explorer/ not included: export "Employment by sex and occupation - ISCO level 2 (thousands)", annual, South-Eastern Asia, from the ILOSTAT data explorer to rerun asean_detailed.py
```

Recompute II:

```bash
pip install pandas numpy
python scripts/ii_compute.py      # the dashboard's occupations -> data/ii/ and data/processed/
python scripts/ii_sensitivity.py  # weights alone -> data/ii/ii_sensitivity.json
python scripts/role_ii.py         # TalentCorp's 84 roles
```

The page in `dashboard/` was written for Claude's artifact runtime, whose `dash` API supplies data and charts. `viewer/dash-shim.js` does that job on the public page and on your computer.

## Sources and licences

| Source | Use | Licence or terms |
|---|---|---|
| ILO Working Paper 140, Gmyrek et al. (2025), github.com/pgmyrek/2025_GenAI_scores_ISCO08 | Exposure scores and levels | CC BY 4.0 |
| Microsoft Research, *Working with AI* (Tomlinson et al., 2025), github.com/microsoft/working-with-ai | AI applicability scores | CC BY 4.0 |
| Legate-Yang and Massenkoff, *What work can robots do?*, Anthropic (2026), huggingface.co/datasets/Anthropic/EconomicIndex | Robot exposure index, 0 to 3, rated by an AI model | CC BY 4.0 |
| O*NET 31.1 Database, National Center for O*NET Development | Skill, knowledge and work-activity ratings | CC BY 4.0 |
| World Economic Forum, *Future of Jobs Report 2025* | Fastest-growing and declining job lists (membership only) | Quoted with citation |
| US Bureau of Labor Statistics, *Occupational Employment and Wage Statistics*, May 2025, national and state files; first counts of four jobs from May 2012 and May 2021 | US median salary by occupation; employees by state; four jobs that were once new | Public domain, cited |
| US Bureau of Labor Statistics, *Employment Projections 2025-35* and AI exposure categories | Expected change in jobs, openings, usual education | Public domain, cited |
| Autor, Chin, Salomons and Seegmiller (2024, 2026); McKinsey Global Institute, *Workforce in motion* (2026); Harris, *The New Work of Generative AI* (2026); Indeed Hiring Lab (July 2026); Motghare, GLO Discussion Paper 1885 (2026) | New jobs: history, size, early signs. Read as abstracts, summaries or in part | Findings quoted with citation |
| Stanford Digital Economy Lab, *Canaries in the Coal Mine?* (Brynjolfsson, Chandar and Chen) | Jobs of young workers in exposed occupations | Figures quoted with citation |
| NIST, *AI Risk Management Framework 1.0*, and MOSTI, *National Guidelines on AI Governance and Ethics* (Malaysia, 2024) | Basis for the 36 tasks in data/simulated | Tasks are this project's wording |
| ILOSTAT, *Employment by sex and occupation, ISCO level 2* | ASEAN comparison | Per ILOSTAT terms, cited |
| TalentCorp, *Impact Study of AI, Digital and Green Economy on the Malaysian Workforce*, Phase 1 | Sector figures and flagged roles | Figures quoted with citation; the report is TalentCorp's |
| DOSM, Big Data Analytics: Job Market Insights, job adverts by occupation group, Q3 2025 and Q3 2026 (statsbdaai.dosm.gov.my) | Jobs in demand, Malaysia | Read one group at a time from the public charts, rounded to 100 adverts; quoted with citation |
| Indeed Hiring Lab, Job Postings Index by sector, ten countries (github.com/hiring-lab/job_postings_tracker), to 4 December 2026 | Jobs in demand, adverts by field | CC BY 4.0 |
| Revelio Labs, open US job adverts by occupation, 12 weeks to 30 November 2026; CyberSN; 365 Data Science | Jobs in demand, US adverts by job; new AI job titles | Figures quoted with citation |
| DOSM, salaries and wages by occupation 2025 (open.dosm.gov.my) and ILOSTAT modelled estimates | Malaysian employment by occupation group | Per each publisher's open-data terms |
| Ministry of Higher Education, *Statistik Pendidikan Tinggi 2024*, chapter 7, table 7.4 | Graduate employment by field of study | Figures quoted with citation |
| Ministry of Manpower, Singapore, Comprehensive Labour Force Survey, *Number of Employed Residents by Detailed Occupation and Sex* (stats.mom.gov.sg) | Singapore residents by occupation group, 2025 | Per the publisher's terms; cite MRSD, MOM |
| Ministry of Manpower, Singapore, *Labour Market Report Third Quarter 2026* press release | Changes reported by firms using AI | Figures quoted with citation |
| MAS and IBF, *Generative AI Jobs Transformation Map* for financial services (2025) | Finance job titles and impact groups | Titles quoted with citation; functions and occupation matches are this project's |
| Pakistan Bureau of Statistics, *Labour Force Survey* 2024-25 and 2020-21 (survey records and tables 17 and 46) | Pakistan: workers by occupation, pay, test against the US projection | Totals worked out for this project; the survey records are not redistributed |
| State Bank of Pakistan, read through Profit by Pakistan Today (21 July 2026) | Pakistan: freelance income | Figures quoted with citation |
| Official statistics, budgets and replies to parliament of ten governments, some read in the press (listed with links in `scripts/government.py`) | Government jobs and AI training of staff | Figures quoted with citation |
| National Bureau of Statistics of China, *China Population Census Yearbook 2020* (tables 4-6 and 4-7) and average pay 2025 (15 May 2026) | China: workers by occupation, pay | Figures quoted with citation |
| PwC, Bloomberg News, ShanghaiTech University (job adverts), MyCOS (graduates), all 2026 | China: published findings | Findings quoted with citation |
| US Census Bureau, *Business Trends and Outlook Survey*, 17 December 2026 (read through a published summary) | What US firms that use AI report | Figures quoted with citation |
| US Citizenship and Immigration Services; US Department of Labor (Schedule A) | "Working in the United States" card: visas, shortage list | Rules summarised with citation |
| DOSM *Salaries & Wages Survey Report 2025*, TalentCorp *MyCOL 2024/2025*, Expatriate Services Division; Ministry of Manpower, Singapore (pay 2025, shortage occupation list for 2027, Employment Pass) | "Working in ..." cards | Figures quoted with citation |
| *Joint Autonomous Universities Graduate Employment Survey 2025*, Singapore | Graduate employment and pay by course cluster | Figures quoted with citation |

The posters are third-party content and are not included here; `data/processed/poster3.*` and `poster4*` hold only the numbers typed from two of them, for checking.

This repository includes information from the O*NET 31.1 Database by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA), used under the CC BY 4.0 licence. O*NET® is a trademark of USDOL/ETA. USDOL/ETA has not approved, endorsed or tested these modifications.

**Code** in this repository is released under the MIT licence (see `LICENSE`). The **text, charts and derived data** produced here (job families, hand matches, II scores) are released under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): please credit "Ishafizan Ishak, Which jobs is AI really coming for?", link to this repository and the licence, and say what you changed. Third-party data stays under its original terms.

## Limits

O*NET describes US jobs, so for Malaysia it is a proxy. Exposure measures what AI tools could do, not job losses. Matches between classifications (ISCO, US SOC, WEF titles, TalentCorp roles, study fields) were made by hand and are listed in `scripts/`. See the dashboard's *Data sources* tab and `data/ii/ii_method.txt` for the full list.

## If it helped you

You don't owe me anything. Really. But if it saved your family one bad night of worrying, here is what keeps it going:

- 🧠 **Share what you know.** The *Support this work* tab of the dashboard has a form of about 5 minutes. Its questions change with your field and experience, and the answers will be used to improve the analysis and the II score. Nothing is sent or stored online: you copy your answers, then post them as an [issue](https://github.com/ishafizan/ai-jobs/issues) (public) or send them in private.
- 🔍 **Tell me where I'm wrong.** [Open an issue](https://github.com/ishafizan/ai-jobs/issues). It stings for about ten minutes. Then the data is right.
- 🍚 **Buy me lunch.** [Any amount](#donate). I count things for a living, so believe me, I will appreciate every ringgit.

What a contribution really buys is time, and time is how the next country gets added.

## Donate

Contributions are voluntary and do not buy access, features or influence over the analysis.

**From Malaysia:** a DuitNow QR code for Malaysian banks and e-wallets is in the [*Donate* tab](https://jobsandai.github.io/#donate) of the dashboard. On a phone, take a screenshot of it and upload it from your gallery on the scan screen of your app.

**PayPal:** [open the PayPal page](https://www.paypal.com/qrcodes/p2pqrc/2HJV9V8899ZCJ). The payment goes to Ishafizan bin Ishak.

**Bitcoin:**

```text
3QuPvZkw342TD9JbQkei3m3H3z5HZPbi5K
```

Send BTC on the Bitcoin network only. Coins sent on another network, or any other coin, will be lost.
