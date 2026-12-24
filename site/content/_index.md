---
title: NaatiDB
layout: hextra-home
---

{{< hextra/hero-badge link="docs/verification/" >}}
  <span>Powered by open-source pg-engine-verify</span>
  {{< icon name="arrow-circle-right" attributes="height=14" >}}
{{< /hextra/hero-badge >}}

{{< hextra/hero-headline >}}
  PostgreSQL 18, Continuously Verified.
{{< /hextra/hero-headline >}}

{{< hextra/hero-subtitle >}}
  Columnar-native storage (`USING naati`), exact `heap` parity, 6 clear verification tracks, and honest public scorecards.
{{< /hextra/hero-subtitle >}}

{{< hextra/hero-button text="View All 6 Verification Tracks" link="docs/verification/" >}}

{{< verification-subset ids="sql,acid,bench,fuzz,soak,chaos" >}}

{{< hextra/feature-grid >}}
  {{< hextra/feature-card
    title="6 Clear Independent Tracks"
    subtitle="SQL correctness, ACID/Elle isolation, benchmarks, SQLancer fuzzing, endurance soak, and HA failover — each on its own clean card and page."
    link="docs/verification/"
  >}}
  {{< hextra/feature-card
    title="Buildfarm Matrix & Trends"
    subtitle="Scan recent commits at a glance with clickable status pills, suite-by-run matrices, and interactive Apache ECharts trend plots."
    link="docs/verification/"
  >}}
  {{< hextra/feature-card
    title="Fair & Reproducible Benchmarks"
    subtitle="Isolated benchmark windows, external load generation, exact heap parity checks, and honest reporting of both wins and anomalies."
    link="docs/benchmarks/"
  >}}
{{< /hextra/feature-grid >}}
