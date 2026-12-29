# Robot exposure of jobs

`robot_exposure_occupations.csv` is an unchanged copy, taken on 28 December 2026, from
https://huggingface.co/datasets/Anthropic/EconomicIndex (folder `robot_exposure`), licence CC BY 4.0.

Russell Legate-Yang and Maxim Massenkoff, "What work can robots do?", Anthropic, 30 September 2026. It contains modified O*NET 29.3 content
from the US Department of Labor, which has not endorsed the changes. O*NET is a trademark of USDOL/ETA.

Each physical task is rated from 0 to 3: no robot can do it (0), only in a place built for the robot (1), in an orderly workplace built for people (2),
or anywhere, such as a private home or a building site (3). A job's index is the average over its tasks by working time; tasks that are not physical count as 0.

Limits: the ratings were made by an AI model with web search, some rest on demonstrations, and they say what robots can do, not what employers buy.
