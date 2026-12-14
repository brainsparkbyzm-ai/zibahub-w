# ZibaHub API security review

Review date: 2026-12-12  
Branch: `security/mainline-hardening-2026-12-12`  
Scope: source-level review of the Next.js API route handlers and the job-feed ingestion paths.

This is an engineering review record, not a penetration-test certificate or a claim that production has been verified. The applicable OWASP API Security Top 10 edition is API1:2023 through API10:2023.

## API inventory

The automated tests in `tests/api-route-inventory.test.ts` track all 34 current route handlers and require every route to remain classified as either role/session protected or explicitly public/token-based with its expected abuse/signature controls. Any added, removed, or renamed route fails CI until it is reviewed and classified. Additional tests cover employer rate limits, property-level field allowlists, SSRF redirects, DB-backed owner scoping, concurrent PostgreSQL rate limiting, and authenticated HTTP authorization on the CI-only staging server.

## Risk mapping

| OWASP risk | Current code controls | Verification still required |
|---|---|---|
| API1 Broken Object Level Authorization | Employer job, job-status, billing, and application mutations scope data access to the signed-in employer/company owner. Candidate and application routes apply role and owner filters. CI now tests cross-employer job edit/status, billing, and application access at service/HTTP level. | Full route-by-route cross-account IDOR tests for every remaining object-ID endpoint and data model. |
| API2 Broken Authentication | Password hashing, random reset/verification tokens stored as hashes, session verification, secure production cookie migration, login session rotation, IP/account attempt limits. | Full authentication/session lifecycle tests against a configured Preview database and real email provider. |
| API3 Broken Object Property Level Authorization | Zod allowlists and explicit field mapping are used for profile, company, job, alert, report and guest-post writes; employer-created jobs are forced to pending/free. Regression tests verify client-supplied role, status, tier, company/owner IDs and seed flags are stripped from job/profile/company input. | Property-by-property response and mutation tests for every remaining write route and sensitive response field. |
| API4 Unrestricted Resource Consumption | Streaming request-body caps, IP/user rate limits, bounded query lengths, page cap, bounded provider and Redis response sizes, upstream timeouts, and fixed importer page/job/time budgets. PostgreSQL rate buckets provide shared atomic state across serverless instances; CI tests 12 concurrent requests and verifies exactly five succeed under a limit of five. | 100/500/1000-user controlled load testing. Optional Redis can isolate rate state and improve throughput, but is not required for cross-instance consistency. |
| API5 Broken Function Level Authorization | A CI route matrix locks the intended role/session or public/token control for all 34 routes. Authenticated HTTP tests verify candidate denial of employer/admin actions, admin denial of employer-only candidate saving, employer denial of another company's job/application access, company ownership/moderation-field protection, suspended/admin candidate rejection, and per-user application/save/alert/notification isolation. Cron endpoints share constant-time secret authorization. | Full runtime role matrix for every handler and role, beyond the selected CI HTTP cases. |
| API6 Unrestricted Access to Sensitive Business Flows | Rate limits cover login, registration, reset, job applications, checkout, admin writes, candidate saves, job posting/edit/status changes, company-profile updates, alerts, profile updates and affiliate redirects. | Business-abuse tests for checkout, applications, alerts and employer workflow automation. |
| API7 Server-Side Request Forgery | YubHub employer-description fetching uses HTTPS and an explicit host allowlist; redirects are manual and revalidated. It rejects credentialed URLs, non-standard ports, non-allowlisted hosts and redirect targets, and caps redirect hops. CI includes private-network and untrusted-redirect regression cases. | DNS rebinding/private-address resolution and network-egress verification still require isolated staging/infrastructure testing. |
| API8 Security Misconfiguration | Per-request nonce CSP, secure response headers, HSTS, frame restrictions, secure host-only production session cookie and sanitized production errors. | Inspect deployed response headers and verify provider/Preview configuration; deployment is not production. |
| API9 Improper Inventory Management | Automated route inventory test covers all current 34 route handlers. | Keep API inventory synchronized with deployed versions and any future external/legacy API hosts. |
| API10 Unsafe Consumption of APIs | Jooble and YubHub responses are byte-bounded, time-bounded, parsed as JSON, shape-checked and processed under fixed job/page budgets. | Provider contract/failure tests and live Preview dry-runs. |

## Data integrity and loop controls

- Job source identity is protected by a database unique constraint on `(source, externalId)`; importers also deduplicate within each run.
- Job and profile writes use bounded Zod schemas; salary values are capped before conversion to integer cents.
- Public job pagination is capped at page 500; public list results use a fixed page size of 12.
- Job-feed ingestion bounds upstream response bytes, per-page records, total per-run records, page counts and runtime. Remaining pages are deferred to the next scheduled run when a budget is reached.
- Request readers stop streams after configured byte caps instead of buffering unbounded request bodies.
- Employer-description requests accept only exact `text/html` media types, cap response bytes, reject credentialed URLs and non-standard ports, and revalidate every manually followed redirect against the fixed HTTPS host allowlist.
- A guarded load-test runner is available at `scripts/security-load-test.mjs` through `npm run test:load`. It refuses Production hosts and requires an explicit approval flag plus a clearly labelled staging custom domain. It runs 100, 500, then 1,000 concurrent clients against `/api/health`, records throughput and p50/p95/p99 latency, and stops ramping when non-2xx/network failures occur.
- Distributed rate-limit responses are capped at 4 KiB and validated before the count is trusted.
- PostgreSQL is the shared atomic rate-limit fallback across application instances. Upstash Redis is an optional higher-throughput backend; its credentials are not configured in Production.

## Automated supply-chain and code scanning

- The full npm dependency tree passed `npm audit --audit-level=low` with 0 reported vulnerabilities on the last fully verified security PR head.
- CI repeats the audit on every push and pull request.
- CodeQL analyzes JavaScript/TypeScript with the extended security query suite on pushes, pull requests and a weekly schedule. The CodeQL scan passed on the preceding verified head; the latest scan is running.
- The full npm audit runs on every push and PR and is repeated in a dedicated dependency-audit workflow; the last completed full audit found 0 vulnerabilities.
- The GitHub Dependency Review action was not usable because repository Dependency Graph is disabled. The replacement npm audit check is active; enable Dependency Graph in repository Settings to restore GitHub's diff-based Dependency Review feature.
- Dependabot checks npm and GitHub Actions weekly. Automated scans do not replace secret scanning configuration or independent penetration testing.

## Infrastructure snapshot (12 December 2026)

- Vercel Firewall is enabled. Bot Protection is active in challenge mode, and a custom `/api/auth/` edge rule limits requests to 30 per IP per 60 seconds.
- Managed core rules for SQL injection, cross-site scripting, remote-code execution and generic attack patterns are currently in log mode, not deny mode. They should not be switched to blocking until WAF logs and false positives have been reviewed.
- The Vercel active-attack status endpoint denied access to the current integration (HTTP 403), so no attack-status claim is made.
- Neon Production database branch protection is not available on the current Neon plan (the platform returned this explicit limitation). GitHub branch-protection settings could not be read through the installed GitHub connection, so their state is unverified.
- The repository now has CodeQL, Dependency Review, Dependabot, and a private vulnerability-reporting policy.

## Release gates

1. CI must pass lint, unit tests, Prisma validation, type checking, production build and smoke tests on this exact branch head.
2. Preview must be configured with a dedicated non-production database and test credentials; production secrets must not be copied into Preview.
3. Verify security headers, authentication, authorization, webhook signatures, import dry-runs and error paths in Preview. The current Vercel Preview request path returns a Security Checkpoint (HTTP 429), and a dedicated Preview database/auth environment is not configured, so these live Preview gates remain blocked. The CI-only isolated PostgreSQL server runs the authenticated API smoke checks.
4. Complete the remaining route-by-route cross-account IDOR/property authorization matrix and an independent penetration test. Current CI exercises selected role/user-data isolation paths and employer object ownership, including company profiles and candidate eligibility, but it does not yet provide a complete runtime matrix for every API route.
5. Configure a dedicated staging database/auth/email environment, then run `npm run test:load` from an approved runner against the staging custom domain. The load runner has not been executed because no isolated staging host/database is currently configured. PostgreSQL already provides atomic shared rate state; Redis is optional for higher scale.
6. Verify GitHub branch-protection required checks and obtain access to Vercel WAF event/attack telemetry. Neon branch protection cannot be enabled on the current plan.
7. Production deployment requires separate explicit approval after the preceding gates pass.

A clean CI run or READY Preview deployment does not by itself establish that all OWASP risks have been eliminated.
