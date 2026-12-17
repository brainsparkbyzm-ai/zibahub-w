# Job feed provider setup

## Jooble regional API keys

ZibaHub keeps one API key per country. A key issued for one Jooble country domain must not be reused against another country's endpoint.

| Market | Vercel environment variable | API host |
|---|---|---|
| United States | `JOOBLE_API_KEY` | `jooble.org` |
| United Kingdom | `JOOBLE_UK_API_KEY` | `uk.jooble.org` |
| Canada | `JOOBLE_CA_API_KEY` | `ca.jooble.org` |
| Germany | `JOOBLE_DE_API_KEY` | `de.jooble.org` |
| France | `JOOBLE_FR_API_KEY` | `fr.jooble.org` |
| Netherlands | `JOOBLE_NL_API_KEY` | `nl.jooble.org` |
| Ireland | `JOOBLE_IE_API_KEY` | `ie.jooble.org` |
| Spain | `JOOBLE_ES_API_KEY` | `es.jooble.org` |
| Italy | `JOOBLE_IT_API_KEY` | `it.jooble.org` |

Obtain each key from that market's official Jooble REST API registration page (for example, `https://uk.jooble.org/api/about` or `https://ca.jooble.org/api/about`). Store the key as a sensitive Vercel environment variable for Production and Preview as appropriate. Never commit API keys to Git.

The importer skips markets without a configured key. It does not try the US key against another market. For each configured country key, one daily run makes at most 13 searches × 5 pages = 65 requests, below Jooble's documented 100 requests/day per country key. The actual number of imported jobs depends on current relevant listings, pagination results, freshness and duplicate filtering; this is not a guaranteed inventory count.

## Other official sources

- **USAJOBS (USA federal jobs):** register for an API token and configure `USAJOBS_API_KEY` plus `USAJOBS_USER_AGENT_EMAIL` (the email used in the API registration). The adapter searches only public federal vacancies, retains official announcement/application links and a retrieval-date/non-affiliation notice, and rejects unrelated or stale listings. This source does not cover private-sector hiring. The current API Terms describe designated Public Data as open-licensed, while older embedded API/codelist text still contains restrictive reuse language. As a conservative safeguard, imported USAJOBS jobs are not eligible for ZibaHub partner syndication unless OPM confirms the applicable terms for the registered consumer in writing.
- **Canada Job Bank:** its XML-feed network is an application-based partnership. Job-board eligibility includes an active Canadian Business Number, real Canadian vacancies posted directly by employers, and free seeker access; feed recipients must link applicants back to Job Bank. Apply before importing.
- **Greenhouse, Lever and Ashby:** these ATS vendors expose public employer-specific job-board endpoints. Use them only for an employer board whose public endpoint/identifier is known, respect provider crawl limits, preserve the employer's canonical posting/application URL, and review each vendor's current terms before redistribution.
- **Bundesagentur für Arbeit (Germany):** treat as a separate official API onboarding task; obtain and review its current API registration and reuse conditions before enabling.
- **EURES / Adzuna:** request access and confirm the relevant content reuse, display and redistribution rights before importing or republishing.

## ZibaHub partner API and syndication rules

- POST /api/admin/job-feed-clients creates an outbound partner credential. The raw zh_live_ key is shown once; only its SHA-256 hash is stored. Restrict each key by country and revoke it with DELETE /api/admin/job-feed-clients.
- GET /api/partner/jobs requires Authorization: Bearer <key>. It returns only active, unexpired, non-seed jobs with redistributionAllowed=true, and enforces each partner key's country allowlist.
- Employer-owned jobs default to **not shared**. The employer may explicitly opt each job into approved partner feeds from the job form.
- Jobs imported from Jooble/YubHub default to **not shareable**. Do not switch that flag on unless the provider's current licence or written permission allows onward distribution. A source URL and public visibility alone are not proof of redistribution rights.
- Each partner must use the supplied source attribution, canonical ZibaHub job URL, employer/application destination and expiry. Do not republish candidate data, private employer documents, or internal company records.

Do not scrape restricted sites, invent vacancies, or publish expired or unverifiable listings to meet a target count.
