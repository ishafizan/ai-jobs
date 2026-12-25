# ai-jobs: which jobs is AI really coming for?

An open analysis of which occupations are most exposed to AI tools, what that means for a country's workforce (Malaysia first, with more countries planned), and which jobs are closest to two kinds of AI work, using **Ishafizan's Index of AI readiness (II)**. Everything here comes from public data.

**Live dashboard:** _add the public link here_

## What's inside

| Part | What it answers |
|---|---|
| World | How exposed 76 common occupations are to AI tools that read, write and summarise (ILO 2025), set beside actual chatbot use (Microsoft) and employers' outlook to 2030 (WEF). |
| Malaysia | How many Malaysian workers are in exposed occupations (ILO levels applied to DOSM and ILO employment counts), and the 84 roles TalentCorp's Impact Study flags as highly impacted. |
| AI readiness (II) | How close each job's current skills are to AI engineering (**II-Build**) and to AI compliance and governance (**II-Assure**), from O*NET 31.1. |
| Students and parents | Fields of study (ISCED-F 2013), the graduate jobs they lead to, and MOHE's 2024 graduate employment rate per field. |
| The viral posters | Three widely shared "AI will take your job" posters checked against the data. |

## AI readiness index (II): method in brief

- **Targets.** II-Build: Data Scientists (15-2051.00) and Computer and Information Research Scientists (15-1221.00). II-Assure: Compliance Officers (13-1041.00) and Regulatory Affairs Specialists (13-1041.07).
- **Criteria.** Four skill criteria per track, built from O*NET skill, knowledge and work-activity level ratings, plus two shared head-start signals: ILO exposure and Microsoft AI applicability.
- **Scoring.** For each element, a job's level is placed on a line from the average of all 910 rated O*NET occupations (0) to the target level (1), clamped. A criterion's score is 10 times the mean position of its elements.
- **Weights.** The skill criteria share 80 points in proportion to how much more the target roles need each one than the average job does (O*NET importance). The two head-start signals get 10 points each, a stated judgement. II = Σ(weight × score) / 10, giving 0 to 100.
- **Checks.** In 2,000 random weight sets (each weight ±25%), at least 9 of each track's top 10 stay in the top 10, and the rank correlation never falls below 0.98.

The full method, with known limits, is in [`data/ii/ii_method.txt`](data/ii/ii_method.txt).

## Adding a country

The world view and the AI readiness index are country-neutral. A country view needs employment by occupation (ISCO-08 major groups or finer) and, where available, a national study of at-risk roles. Requests and contributions for other countries are welcome: open an issue naming the country and its official sources.

## Repository layout

```
dashboard/          page source (HTML + scripts) as published
scripts/            data preparation and II computation (run from the repository root)
data/processed/     the tables the dashboard reads
data/ii/            O*NET extracts, averages, parameters, II scores, sensitivity results, method
data/raw/microsoft/ Microsoft "Working with AI" applicability scores (CC BY 4.0)
```

Recompute II:

```bash
pip install pandas numpy
python scripts/ii_compute.py      # II for the 76 occupations -> data/ii/ii_scores.csv
python scripts/ii_sensitivity.py  # weight sensitivity -> data/ii/ii_sensitivity.json
python scripts/merge_ii.py        # adds II to data/processed/world_occupations.*
python scripts/role_ii.py         # II for TalentCorp's 84 roles
```

The dashboard page runs on Claude's artifact runtime (its `dash` API supplies data and charts), so `dashboard/` is published for transparency rather than as a standalone site.

## Sources and licences

| Source | Use | Licence or terms |
|---|---|---|
| ILO Working Paper 140, Gmyrek et al. (2025), github.com/pgmyrek/2025_GenAI_scores_ISCO08 | Exposure scores and levels | CC BY 4.0 |
| Microsoft Research, *Working with AI* (Tomlinson et al., 2025), github.com/microsoft/working-with-ai | AI applicability scores | CC BY 4.0 |
| O*NET 31.1 Database, National Center for O*NET Development | Skill, knowledge and work-activity ratings | CC BY 4.0 |
| World Economic Forum, *Future of Jobs Report 2025* | Fastest-growing and declining job lists (membership only) | Quoted with citation |
| TalentCorp, *Impact Study of AI, Digital and Green Economy on the Malaysian Workforce*, Phase 1 | Sector figures and flagged roles | Figures quoted with citation; the report is TalentCorp's |
| DOSM, salaries and wages by occupation 2025 (open.dosm.gov.my) and ILOSTAT modelled estimates | Malaysian employment by occupation group | Per each publisher's open-data terms |
| Ministry of Higher Education, *Statistik Pendidikan Tinggi 2024*, chapter 7, table 7.4 | Graduate employment by field of study | Figures quoted with citation |

The posters are third-party content and are not included here; `data/processed/poster3.*` holds only the numbers typed from one of them, for checking.

This repository includes information from the O*NET 31.1 Database by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA), used under the CC BY 4.0 licence. O*NET® is a trademark of USDOL/ETA. USDOL/ETA has not approved, endorsed or tested these modifications.

**Code** in this repository is released under the MIT licence (see `LICENSE`). **Derived data** produced here (job families, hand matches, II scores) is released under CC BY 4.0: please credit "Ishafizan Ishak, Which jobs is AI really coming for?". Third-party data stays under its original terms.

## Limits

O*NET describes US jobs, so for Malaysia it is a proxy. Exposure measures what AI tools could do, not job losses. Matches between classifications (ISCO, US SOC, WEF titles, TalentCorp roles, study fields) were made by hand and are listed in `scripts/`. See the dashboard's *Data sources* tab and `data/ii/ii_method.txt` for the full list.

## Support this work

If this analysis helped you, you can support it through GitHub Sponsors (the **Sponsor** button above, once enabled) or through the *Support this work* tab of the dashboard.
