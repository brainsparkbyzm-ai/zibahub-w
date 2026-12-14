# ZibaHub Staging Release Gates

Last reviewed: 2026-12-12

This runbook applies only to the isolated Vercel project `zibahub-staging` and Neon project `zibahub-staging`. Do not point this project at Production credentials or data.

## Current staging infrastructure

- Vercel project: `zibahub-staging`
- Neon project: `zibahub-staging`
- Staging database: `neondb`
- App database role: `zibahub_app` (scoped read/write; do not use the owner role in the app)
- Staging app URL: `https://staging.zibahub.com`
- Staging app variables are separate from the Production project and must remain marked Sensitive where they contain credentials.

## DNS requirement

The domain `zibahub.com` is externally hosted on Cloudflare nameservers. In Cloudflare DNS, add only this staging record:

| Type | Name | Target | Proxy |
| --- | --- | --- | --- |
| CNAME | `staging` | `34e3874c99f0ff0e.vercel-dns-017.com` | DNS only |

Do not replace apex records or change nameservers. Confirm that `staging.zibahub.com` resolves before testing.

## Redeploy and health check

After DNS is live and the staging-only environment variables have been configured, deploy the security branch to the staging project. A fresh deployment is required to read updated environment variables.

Verify:

- `GET /api/health` returns HTTP 200 with `{"ok":true}`.
- Public routes render successfully.
- Unauthenticated protected routes redirect to Sign In.
- Candidate, Employer, and Admin test accounts are synthetic and staging-only.
- Mail uses a sink or test provider; payments and third-party integrations use test credentials only.

## Load-test constraints

The guarded runner `scripts/security-load-test.mjs` accepts only a clearly labelled staging custom hostname and explicitly rejects Production hosts and shared `.vercel.app` hostnames.

Run the 100, 500 and 1,000 virtual-user phases only after health is green. It measures the `/api/health` route only; it is not a substitute for authenticated workflow/load testing. Stop the ramp if any non-2xx response or network error occurs.

## Release gates that require external access

- GitHub `main` branch protection / required checks: configure and verify with repository administration access.
- Neon branch protection: requires a plan that supports protected branches.
- WAF false-positive assessment: retain sufficient request logs and review log-mode managed rules before enabling deny/block.
- Independent penetration test: external security firm, written scope, findings and retest.
- Privacy Notice / Terms: business must confirm legal entity/controller, jurisdictions, legal bases, retention, service providers/transfers and rights/contact handling; qualified counsel must approve.

A green CI run or Ready deployment is not a security certification. Do not mark unresolved external gates as passed. Never merge this PR or deploy Production without the normal release approval.
