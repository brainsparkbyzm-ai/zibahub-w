# ZibaHub API security review

Review date: 2026-12-09  
Branch: `security/defense-in-depth`  
Scope: source-level review of the Next.js API route handlers and the job-feed ingestion paths.

This is an engineering review record, not a penetration-test certificate or a claim that production has been verified. The applicable OWASP API Security Top 10 edition is API1:2023 through API10:2023.

## API inventory

The automated test `tests/api-route-inventory.test.ts` tracks all 33 current route handlers under `app/api`. Any added, removed, or renamed route causes the inventory test to fail until the new route has been reviewed and the allowlist updated. A regression test also checks that employer company-profile and job-edit writes keep their per-account throttles.

## Risk mapping

| OWASP risk | Current code controls | Verification still required |
|---|---|---|
| API1 Broken Object Level Authorization | Employer job/application mutations scope database access to the signed-in employer/company owner. Candidate and application routes apply role and owner filters. | Automated cross-account IDOR tests for every object-ID endpoint. |
| API2 Broken Authentication | Password hashing, random reset/verification tokens stored as hashes, session verification, secure production cookie migration, login session rotation, IP/account attempt limits. | Full authentication/session lifecycle tests against a configured Preview database and real email provider. |
| API3 Broken Object Property Level Authorization | Zod allowlists and explicit field mapping are used for profile, company, job, alert, report and guest-post writes; employer-created jobs are forced to pending/free. | Property-by-property response and mutation tests for every write route. |
| API4 Unrestricted Resource Consumption | Streaming request-body caps, IP/user rate limits, bounded query lengths, page cap, bounded provider and Redis response sizes, upstream timeouts, and fixed importer page/job/time budgets. | Load/abuse tests under realistic traffic; distributed Redis rate-limit configuration remains optional and is not currently confirmed in Preview. |
| API5 Broken Function Level Authorization | Role guards protect admin, employer, candidate and account actions. Cron endpoints share constant-time secret authorization. | Automated role matrix across all 33 route handlers. |
| API6 Unrestricted Access to Sensitive Business Flows | Rate limits cover login, registration, reset, job applications, checkout, admin writes, candidate saves, job posting/edit/status changes, company-profile updates, alerts, profile updates and affiliate redirects. | Business-abuse tests for checkout, applications, alerts and employer workflow automation. |
| API7 Server-Side Request Forgery | YubHub employer-description fetching uses HTTPS and an explicit host allowlist; redirects are manual and revalidated against the same allowlist. | SSRF regression tests for private IPs, DNS changes and redirect edge cases. |
| API8 Security Misconfiguration | Per-request nonce CSP, secure response headers, HSTS, frame restrictions, secure host-only production session cookie and sanitized production errors. | Inspect deployed response headers and verify provider/Preview configuration; deployment is not production. |
| API9 Improper Inventory Management | Automated route inventory test covers all current 33 route handlers. | Keep API inventory synchronized with deployed versions and any future external/legacy API hosts. |
| API10 Unsafe Consumption of APIs | Jooble and YubHub responses are byte-bounded, time-bounded, parsed as JSON, shape-checked and processed under fixed job/page budgets. | Provider contract/failure tests and live Preview dry-runs. |

## Data integrity and loop controls

- Job source identity is protected by a database unique constraint on `(source, externalId)`; importers also deduplicate within each run.
- Job and profile writes use bounded Zod schemas; salary values are capped before conversion to integer cents.
- Public job pagination is capped at page 500; public list results use a fixed page size of 12.
- Job-feed ingestion bounds upstream response bytes, per-page records, total per-run records, page counts and runtime. Remaining pages are deferred to the next scheduled run when a budget is reached.
- Request readers stop streams after configured byte caps instead of buffering unbounded request bodies.
- Distributed rate-limit responses are capped at 4 KiB and validated before the count is trusted.

## Release gates

1. CI must pass lint, unit tests, Prisma validation, type checking, production build and smoke tests on this exact branch head.
2. Preview must be configured with a dedicated non-production database and test credentials; production secrets must not be copied into Preview.
3. Verify security headers, authentication, authorization, webhook signatures, import dry-runs and error paths in Preview.
4. Run cross-account IDOR/property authorization tests, dependency/security scans and an independent penetration test.
5. Configure and test distributed rate limiting if the selected traffic level requires it; current PostgreSQL fallback is atomic but shares the application database.
6. Production deployment requires separate explicit approval after the preceding gates pass.

A clean CI run or READY Preview deployment does not by itself establish that all OWASP risks have been eliminated.
