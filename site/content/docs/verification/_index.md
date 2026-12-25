---
title: "Verification Tracks"
weight: 2
sidebar:
  open: true
---

NaatiDB runs **6 independent public verification tracks** powered by open-source [`malotho/pg-engine-verify`](https://github.com/malotho/pg-engine-verify). Every track executes in isolation against `USING naati` with differential checks against standard PostgreSQL `heap`.

{{< verification-overview >}}
