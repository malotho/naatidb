# NaatiDB Verification & Docs

Public documentation, per-track verification status cards, buildfarm matrices, benchmark scorecards, and interactive trend charts for **NaatiDB** — published at **https://malotho.github.io/naatidb/**.

## How Verification Works

- **Open-source harness:** Every public track is executed using [`malotho/pg-engine-verify`](https://github.com/malotho/pg-engine-verify) (Apache 2.0) against `USING naati` with differential `heap` parity checks.
- **Independent tracks:** SQL correctness, ACID/Elle isolation, benchmarks, SQLancer fuzzing, endurance soak, and HA failover are verified and reported separately.
- **Static portal:** This repository builds clean Hugo + Hextra scorecards and interactive Apache ECharts charts from published JSON summaries and deploys to GitHub Pages.
