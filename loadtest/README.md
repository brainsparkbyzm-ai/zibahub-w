# ZibaHub controlled load testing

This test is deliberately limited to a dedicated staging environment. It refuses to run unless `LOAD_TEST_APPROVED=YES` is explicitly supplied.

## Baseline test

Install k6, then set a staging URL and run:

```bash
LOAD_TEST_APPROVED=YES BASE_URL=https://YOUR-STAGING-HOST k6 run loadtest/k6-staging.js
```

PowerShell:

```powershell
$env:LOAD_TEST_APPROVED = "YES"
$env:BASE_URL = "https://YOUR-STAGING-HOST"
k6 run loadtest/k6-staging.js
```

The default profile ramps through 25, 100, 250 and 500 virtual users. It checks the health, jobs-list and search endpoints and applies latency/error thresholds.

## One-million-user capacity validation

Do not run a one-million-user test from a single developer machine or against production without a written test window, infrastructure approval, monitoring and rollback plan. One million *registered users* is not the same as one million *simultaneous active requests*. A million concurrent clients requires distributed load generators, an agreed arrival-rate model, Vercel capacity confirmation, a pooled/replicated database sized for measured query concurrency, and a cache/CDN strategy. Run progressively (500, 2k, 10k, then larger distributed stages) and stop automatically if error rate, p95 latency, database saturation or spend exceeds agreed limits.

The script does not create users, write data, submit applications, trigger emails or payments, or call administrative endpoints.
