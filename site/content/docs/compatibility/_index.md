---
title: "PostgreSQL 18 Compatibility"
weight: 5
---

NaatiDB extends **PostgreSQL 18** with a columnar-native Table Access Method (`USING naati`), vectorized scans, and `pgvector` support while keeping standard SQL, wire protocol, drivers (`psycopg3`, `SQLAlchemy 2`, Go `pgx/v5`), and `pg_dump`/`pg_restore` intact.

## Reproducing Verification Yourself

Every public run published on this site is driven by the generic, open-source [`malotho/pg-engine-verify`](https://github.com/malotho/pg-engine-verify) harness:

```bash
git clone https://github.com/malotho/pg-engine-verify.git
cd pg-engine-verify
./setup_all.sh --with-endurance-tools

./run_all.sh --track sql,acid --table-am naati --reference-am heap --extension naati
```
