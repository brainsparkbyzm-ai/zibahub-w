# ZibaHub isolated staging verification runbook

Preparation guide only; staging is not yet configured or verified.

## Isolation
- Create a dedicated non-production PostgreSQL database with synthetic data only.
- Use a dedicated staging custom hostname beginning with `staging.` or `stage.`; never use Production or a shared `.vercel.app` hostname for load tests.
- Configure Preview/staging-only `DATABASE_URL`, a new random `AUTH_SECRET` (32+ bytes), a separate `CRON_SECRET` (32+ bytes), and exact HTTPS `APP_URL`.
- Configure dedicated staging `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` if Redis is provisioned. Use a mail sandbox for SMTP. Keep Stripe disabled unless separate test-mode keys are configured. Never copy Production secrets or data.
- Check environment variable names and scope without printing values; redeploy only the staging Preview branch.

## Staging verification

Run from a trusted runner with this branch checked out:

```powershell
npm ci
npx prisma validate
npm run lint
npm test
npm run typecheck
npm run build
```

On the staging host, verify `/`, `/jobs`, `/api/health`, security headers, anonymous denial of protected actions, USER/EMPLOYER/ADMIN role boundaries, cross-employer object isolation, protected-field rejection, cron secret rejection, invalid Stripe webhook signatures, and password/email flows through a test mail sink. Keep importer runs in dry-run mode. Record commit SHA, deployment ID, role used, response status, and sanitized evidence; never record credentials, tokens, cookies, or connection strings.

## Redis

Verify the staging rate-limited endpoint returns 429 after its configured threshold. Test Redis outage behavior only in isolated staging; protected actions should fail closed. If Redis is absent, record distributed rate limiting as pending: the PostgreSQL fallback is not equivalent across serverless instances.

## Controlled load test

`scripts/security-load-test.mjs` probes only `/api/health`; it is not a business-flow load test or penetration test. It refuses Production hosts and shared Vercel hostnames and requires explicit opt-in. Run only after staging isolation and operator approval:

```powershell
$env:LOAD_TEST_BASE_URL = "https://staging.example.com"
$env:CONFIRM_STAGING_LOAD_TEST = "YES"
$env:LOAD_TEST_DURATION_SECONDS = "15"
npm run test:load
```

It ramps 100, 500, then 1,000 concurrent clients, records status counts and p50/p95/p99 latency, and stops when a phase has non-2xx/network failures. Never target Production.

## Remaining release gates

- Complete route-by-route cross-account IDOR and role testing for all 34 handlers; inventory classification is not full coverage.
- Complete property-level mutation and sensitive-response-field tests.
- Test SSRF private/reserved IPs, DNS rebinding, redirect chains, and staging network egress.
- Run dependency/secret scans and remediate actionable findings.
- Complete independent penetration testing and retest.
- Complete mobile/tablet and end-to-end regression testing.
- Review WAF logs before enforcement changes; do not change project-wide firewall rules without separate approval.
- Obtain explicit approval before PR merge or Production deployment.

Do not mark 10/10 or release-ready until every gate has evidence, critical/high findings are closed, and independent retesting has no unresolved critical/high findings. CI PASS or READY Preview alone is insufficient.
