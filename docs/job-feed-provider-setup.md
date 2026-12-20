# Job feed provider setup

## Jooble regional API keys

ZibaHub keeps one API key per country. A key issued for one Jooble country domain must not be reused against another country's endpoint.

| Market | Vercel environment variable | API host |
|---|---|---|
| United States | `JOOBLE_API_KEY` | `jooble.org` |
| United Kingdom | `JOOBLE_UK_API_KEY` | `uk.jooble.org` |
| Canada | `JOOBLE_CA_API_KEY` | `ca.jooble.org` |
| Australia | `JOOBLE_AU_API_KEY` | `au.jooble.org` |
| New Zealand | `JOOBLE_NZ_API_KEY` | `nz.jooble.org` |
| Germany | `JOOBLE_DE_API_KEY` | `de.jooble.org` |
| France | `JOOBLE_FR_API_KEY` | `fr.jooble.org` |
| Netherlands | `JOOBLE_NL_API_KEY` | `nl.jooble.org` |
| Ireland | `JOOBLE_IE_API_KEY` | `ie.jooble.org` |
| Spain | `JOOBLE_ES_API_KEY` | `es.jooble.org` |
| Italy | `JOOBLE_IT_API_KEY` | `it.jooble.org` |

Obtain each key from that market's official Jooble REST API registration page (for example, `https://uk.jooble.org/api/about` or `https://ca.jooble.org/api/about`). Store the key as a sensitive Vercel environment variable for Production and Preview as appropriate. Never commit API keys to Git.

The importer skips markets without a configured key. It does not try the US key against another market. For each configured country key, the importer runs 14 trade/industry searches with a maximum of 7 pages each (98 requests), keeping the theoretical worst case below Jooble's documented 100 requests/day per country key. The actual number of imported jobs depends on current relevant listings, pagination results, freshness and duplicate filtering; this is not a guaranteed inventory count.

## Other official sources

- **USAJOBS (USA federal jobs):** register for an API token and configure `USAJOBS_API_KEY` plus `USAJOBS_USER_AGENT_EMAIL` (the email used in the API registration). The adapter searches only public federal vacancies, retains official announcement/application links and a retrieval-date/non-affiliation notice, and rejects unrelated or stale listings. This source does not cover private-sector hiring. The current API Terms describe designated Public Data as open-licensed, while older embedded API/codelist text still contains restrictive reuse language. As a conservative safeguard, imported USAJOBS jobs are not eligible for ZibaHub partner syndication unless OPM confirms the applicable terms for the registered consumer in writing.
- **Canada Job Bank:** its XML-feed network is an application-based partnership. Job-board eligibility includes an active Canadian Business Number, real Canadian vacancies posted directly by employers, and free seeker access; feed recipients must link applicants back to Job Bank. Apply before importing.
- **France Travail:** its job-offers API currently reports restricted access while distribution and reuse terms are being reviewed. Organisations must request access and accept the applicable licence/contract; do not automate public-site scraping while access is unavailable.
- **Germany:** third-party Jobsuche API wrappers/documentation exist, but I have not verified an official, authorised public API licence or redistribution permission from Bundesagentur für Arbeit. Do not use the unofficial endpoint until the agency confirms access and permitted use.
- **Greenhouse and Lever:** both document employer-specific public job-board/postings endpoints. They are not global job-search indexes: each employer's board token/site slug is needed. Use server-side requests, retain canonical employer application links, and obtain the employer/provider permission needed to display listings on a third-party aggregator.
- **Ashby:** its official `jobPosting.list` API requires the `jobsRead` permission. Treat it as an authenticated employer integration, not a free anonymous public search API.
- **UK Find an apprenticeship:** GOV.UK documents a Display Adverts API for apprenticeship adverts, which is narrower than general trade vacancies and requires employer-service API credentials. It can be added separately once the appropriate account access is available.
- **EURES / Adzuna:** request access and confirm the relevant content reuse, display and redistribution rights before importing or republishing.

## ZibaHub partner API: inbound and outbound

- **Create/revoke credentials:** `POST /api/admin/job-feed-clients` creates a scoped partner credential; `DELETE` revokes it. The raw `zh_live_...` key is returned once and only its SHA-256 hash is stored. Keys can be restricted by country and expire within 12 months.
- **Combined outbound feed:** `GET /api/partner/jobs` requires the `jobs:read` scope and an Authorization: Bearer header. It returns only active, unexpired, non-seed records with an explicit employer consent record, enforces the partner's country allowlist, and returns the canonical ZibaHub detail URL plus source/application attribution.
- **ZibaHub-owned employer feed:** `GET /api/partner/employer-jobs` returns only employer-owned vacancies (`companyId` set), and only when the employer has created an explicit sharing-consent record. Company profiles must be published.
- **External provider feed:** `GET /api/partner/external-jobs` returns only authorised external listings (`companyId` null), and only if an explicit sharing-consent record exists; external imports do not receive this record by default. Jooble/YubHub/USAJOBS imports stay excluded by default. Use optional `country`, `page`, `limit` and (combined/external only) `source` filters.
- **External redistribution approval:** administrators review external rows in `/admin/job-feeds`. Approval requires an active, unexpired, non-sample listing plus a recorded written licence/permission reference. The admin-only `POST /api/admin/job-syndication` route can approve or revoke an external listing. Every decision records the administrator and evidence reference; employer-owned opt-ins remain under employer control.
- **Inbound feed:** `POST /api/partner/jobs/import` requires `jobs:write`. Administrators may grant that scope only after recording confirmation of the partner's written right/licence to submit its job content. Submit JSON as `{"jobs":[...]}` with up to 50 jobs per request. Each job must include its external ID, title, meaningful description (at least 160 characters), employer, HTTPS source and application URLs, approved trade slug, country, pay/currency/period, employment and work arrangement, and posting date. Optional fields include location, experience, skills, requirements, benefits and expiry.
- Inbound vacancies are placed in **PENDING** status for administrator moderation. They are not immediately public and are never automatically redistributed to another partner. Duplicate source URLs and identical title/employer/location/description fingerprints are rejected. Stale, expired, non-HTTPS, unclassified or out-of-allowlist listings are rejected.
- Employer-owned jobs default to **not shared**. The employer may explicitly opt each job into approved outbound partner feeds from the job form.
- Jobs imported from Jooble, YubHub, USAJOBS or partner feeds default to **not shareable**. Do not enable onward distribution unless the source's applicable licence or written permission allows it. A source URL and public visibility alone are not proof of redistribution rights.
- Partner feeds must never contain candidate data, resumes, private employer documents or confidential company records.

Do not scrape restricted sites, invent vacancies, or publish expired or unverifiable listings to meet a target count.
