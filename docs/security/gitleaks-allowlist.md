# Gitleaks allowlist

This file documents the only historical Gitleaks exceptions currently allowlisted.

All six fingerprints refer to the same fixed, synthetic CI smoke-test password previously embedded in `tests/production-smoke.mjs`. That value was only used to create and log in to temporary CI accounts in the isolated, ephemeral PostgreSQL service; it was not a provider credential or Production account password. The smoke test now generates a cryptographically random password at runtime and never stores it in source.

Each entry is scoped to one exact commit, file, rule and line fingerprint. Do not add broad path, rule or regex allowlists. Remove an entry only after the corresponding historical finding has been eliminated by a carefully coordinated history rewrite or after the scanner's exact finding has otherwise been resolved.
