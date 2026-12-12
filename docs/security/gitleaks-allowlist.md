# Gitleaks allowlist

This file documents the only historical Gitleaks exceptions currently allowlisted. Every entry is an exact fingerprint (commit + file + rule + line); there are no blanket path, rule, entropy or regex exclusions.

## Historical CI test fixtures

- Six fingerprints from `tests/production-smoke.mjs` identify a fixed synthetic password previously used solely to register/login temporary candidate, employer and admin accounts in the isolated, ephemeral PostgreSQL smoke-test service. It was not a provider credential or a Production account password. The current smoke test generates a cryptographically random one-time password at runtime and does not keep a reusable value in source.
- Six other fingerprints from earlier revisions of `tests/production-smoke.mjs` identify synthetic test account passwords used in the same isolated CI-only registration/login flow. Those older test lines were subsequently replaced.
- Three fingerprints from an earlier `tests/auth-validation.test.ts` file identify schema-validation fixtures for password and reset-token tests. That old test file is not present on the current PR head; its values were test data, not application credentials.

All allowlisted values have been removed from current source. No `.env` file, provider configuration, production secret or live credential was identified by these 15 Gitleaks findings. The allowlist intentionally preserves the historical commits' audit trail without suppressing future findings in those files.

Do not add broad path, rule or regex allowlists. Remove entries only after the corresponding historical finding has been eliminated by a carefully coordinated repository history rewrite or after the scanner's exact finding has otherwise been resolved. Any new Gitleaks finding must be investigated independently and must not be automatically added here.
