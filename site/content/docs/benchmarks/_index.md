---
title: "Benchmarks & Fair Comparison"
weight: 3
---

Every benchmark published here follows strict apples-to-apples principles (matching `malotho.github.io/naati`):

- **Quiet exclusive target lock:** Benchmarks never run concurrently with SQLancer fuzzers, endurance soaks, or fault-injection tests.
- **External load generation:** All drivers run from an external client host over encrypted connections, keeping load-generator CPU and memory off the database.
- **Full commit disclosure:** Every scorecard records the exact commit SHA and compares `USING naati` directly against standard `heap`.
- **Honest reporting:** Regressions, ties, failures, and `heap` parity checks are published automatically without cherry-picking.

{{< track-detail id="bench" >}}
