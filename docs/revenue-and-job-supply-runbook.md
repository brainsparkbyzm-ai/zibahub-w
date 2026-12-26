# ZibaHub revenue and international job-supply runbook

## What the product is selling

Candidates continue to search and apply for jobs free. Employers and recruiters can pay for verified company visibility, vacancy promotion and repeat-hiring membership. A job listing or promotion never guarantees applicants, interviews or hires.

## Introductory employer prices

All values below are the amount charged in the local currency's minor unit, before any taxes Stripe may calculate. They are launch-pilot prices, not a claim of a guaranteed discount or guaranteed reach.

| Core market | Company listing (one-time) | Featured job (one-time) | Premium job (one-time) | Recruiter membership (monthly) |
|---|---:|---:|---:|---:|
| United States | USD 39 | USD 59 | USD 89 | USD 79 |
| Canada | CAD 55 | CAD 79 | CAD 119 | CAD 109 |
| United Kingdom | GBP 29 | GBP 45 | GBP 69 | GBP 59 |
| Germany | EUR 35 | EUR 49 | EUR 79 | EUR 69 |
| France | EUR 35 | EUR 49 | EUR 79 | EUR 69 |
| Australia | AUD 59 | AUD 89 | AUD 129 | AUD 119 |
| New Zealand | NZD 65 | NZD 95 | NZD 139 | NZD 129 |

The recruiter membership includes five Featured upgrades per paid billing month. Credits are non-transferable, apply to active jobs belonging to the paying employer, and reset only when a new Stripe billing period is confirmed. No unused credit rolls over.

Large job-board benchmarks checked on 21 December 2026 included an AGC US construction listing at USD 220 for a member / USD 330 for a non-member, Reed UK Premium credits from GBP 89 + VAT, and Stepstone Germany one-off adverts starting around EUR 1,449. Those products and package durations differ, so these are directional comparisons rather than like-for-like guarantees. See:
- https://www.agc.org/learn/construction-careers
- https://www.reed.com/our-services/recruitment-solutions/post-a-job
- https://www.stepstone.de/e-recruiting/preise/

## Payment activation checklist

1. Complete Stripe account onboarding, including legal entity/representative details, MCC, product description, support phone, statement descriptor, terms acceptance and payout bank account.
2. Confirm the Stripe Dashboard reports `charges_enabled=true` and required payment capability is active.
3. Configure the production webhook at `/api/webhooks/stripe` with Checkout completion, Checkout expiration, and customer subscription created/updated/deleted events.
4. Verify the production signing secret and test one-off and recurring purchases in Stripe test mode first.
5. Set `STRIPE_LIVE_CHARGES_ENABLED=true` only after the above checks are complete. It is deliberately false by default.
6. Run a real low-value purchase with the owner, confirm the webhook, receipt, company/job entitlement, renewal and cancellation portal before public launch.

The current connected ZibaHub Stripe account was checked on 21 December 2026 and returned `charges_enabled=false`, `payouts_enabled=false`, and `details_submitted=false`. Live checkout must remain locked until the account owner completes onboarding.

## Employer acquisition workflow

The admin Employer Leads CRM stores a company, country, relevant trade, website, public source, active hiring evidence and optional public business contact. Review each company manually. The system creates a personalized message draft for human review; it does not automatically send bulk outreach.

Pipeline stages: researched → qualified → draft ready → contacted → replied → demo → trial → paid → renewal / lost. Honour opt-outs, keep a suppression record, use role-based business contacts where possible and follow the marketing rules of the recipient's country. Do not scrape personal emails, send deceptive claims, or claim guaranteed candidate volume.

First commercial milestone: manually qualify 100 employers/recruiters, speak with 10, and convert 3–5 into a paid pilot before optimizing subscription conversion.

## Job supply: sources, capacities and restrictions

The target is at least 1,000 current, unique, relevant vacancies in each core market (7,000 minimum across the seven) and 10,000+ overall after expansion. This is a capacity and supply target, not something to fill with fabricated, expired, unrelated or unauthorized listings. Importers must preserve source URL, employer, location and useful role details, deduplicate, respect closing dates and link candidates to the original application destination.

### Current authorized / configured sources

- **YubHub public feeds:** read endpoints are available publicly; its published licence is CC BY 4.0 and permits commercial reuse with attribution. ZibaHub includes the required "Data by YubHub (https://yubhub.co)" attribution. The API documents a 30 requests/minute limit; the importer now shares a distributed/PostgreSQL rolling-window budget capped below that limit and rotates market/facet requests over scheduled batches. Source inventory varies by country and is not guaranteed to include 1,000 roles in every market. The public country JSON feed provides up to 100 most-recently enriched records per country with full descriptions; the importer validates its x-rights attribution, country facet, employer identity, direct-apply URL, description and posting date, then rotates one country feed per scheduled batch. This feed is a full-description supplement, not a 1,000-job-per-country source on its own.
- **Jooble:** regional API keys are country-specific and the free API documentation states a 100 requests/day limit per country key. Configured in Vercel production at last audit: US, UK and Canada only. Australia, New Zealand, Germany and France still need their own issued keys before those Jooble feeds can run. Do not reuse one country's key against another regional host.
- **USAJOBS:** an official federal vacancy API can supplement United States supply. It requires a registered API key and User-Agent email; both production values were not present in the environment inventory at last audit.
- **Jobiba public job feeds:** Jobiba publishes feeds for the US, UK, Canada, Australia, Germany, France and New Zealand. Its 21 Dec 2026 rules say job sites/aggregators can use the feeds only after approval to read every page; unapproved readers are limited to a first page/few later pages and may be blocked. Approved sites must show "Source: Jobiba.com" linked beside every listing and send job/apply clicks directly to the original Jobiba job page unchanged; no ZibaHub registration wall can appear before that click. ZibaHub has not yet received written feed approval, so do not import or list these jobs until approval is granted. Request approval with the ZibaHub site URL and crawler User-Agent at Jobiba's published contact page.
- **Employer-posted vacancies:** verified employers can publish their own genuine roles after the relevant company listing / moderation rules. This is the highest-value supply source because the employer controls the vacancy and application destination.

### Sources requiring external approval / eligibility

- **Canada Job Bank XML:** its job-board conditions require an active Canadian Business Number and an established Canadian audience with direct employer-originated listings. This is not currently an eligible plug-and-play feed for ZibaHub.
- **France Travail:** the official API catalogue requires licence approval for job-offer API access. Apply and wait for approval before importing.
- **Adzuna:** its API has usage conditions; revenue-generating or lead-generation use requires a separate written agreement. Do not use the free key for commercial resale/lead prospecting without that agreement.
- **Trade Me Jobs:** the API is intended for employers managing their own vacancies; the terms prohibit using it to export/aggregate competing job listings. Do not scrape or mirror its listings.
- **Workforce Australia / New Zealand public services:** do not scrape pages or claim an approved API unless a current developer/API licence is actually issued and its reuse terms are checked.

### Daily operational checks

Report per market: provider requests, records fetched, records validated, new records imported, updates, duplicates skipped, expired records, rejection reasons and current active unique records. Alert when source errors or a country remains below target; do not silently broaden relevance filters to make the count look bigger.

## Features already wired in this implementation branch

- Seven-market local pricing.
- One-off company listing and Featured/Premium checkout using local market currency.
- Monthly recruiter Checkout and Stripe Customer Portal route, with five Featured credits per confirmed paid month.
- Verified webhook synchronization for subscription creation, updates, expiry and cancellation.
- Admin subscriptions/revenue view.
- Admin employer prospect CRM, source evidence, sales stages, notes, next-action dates, opt-out suppression and human-reviewed outreach drafts.
- Higher job-feed import ceilings, rotated market/facet tasks and shared YubHub request throttling.

## Still external / not launch-complete

- Stripe owner onboarding, live account capabilities and production webhook verification.
- Separate Jooble keys for Australia, New Zealand, Germany and France, plus the USAJOBS key and contact address.
- France Travail licence, Canada Job Bank eligibility and any commercial Adzuna agreement.
- At least 1,000 genuine eligible jobs per market and 10,000 overall: must be reached through real provider availability and employer submissions, not guaranteed by code.
- Training-provider and sponsored-placement inventory requires real contracted providers/customers. Do not publish placeholder sponsors or affiliate links without a valid partner approval/link.
- Authenticated mobile/browser QA, live payment rehearsal, and deployment approval.


### Public employer career-board feeds

ZibaHub supports an optional importer for employer-owned Greenhouse, Lever and Ashby job boards. Each board is configured manually; no credentials are needed for the public read endpoints. Official technical references:
- Greenhouse Job Board API: https://docs.greenhouse.io/job-board
- Lever public postings API: https://github.com/lever/postings-api
- Ashby public job postings API: https://developers.ashbyhq.com/docs/public-job-posting-api

**Public API visibility is not blanket permission to republish third-party jobs.** Add a board only after obtaining written permission or another applicable syndication licence from that employer / rights holder. Each configured board must include an HTTPS `rightsReference` document URL. This field records the permission evidence location; the owner must review that it actually authorizes syndication and keep it current.

Set the Vercel Production environment variable `PUBLIC_ATS_JOB_BOARDS` to a JSON array. Example format (the values below are placeholders, not configured employers):

```json
[
  {
    "provider": "greenhouse",
    "board": "employer-board-token",
    "company": "Employer Legal Name",
    "country": "Canada",
    "rightsReference": "https://employer.example/partner-authorization"
  },
  {
    "provider": "lever",
    "board": "employer-site-name",
    "company": "Employer Legal Name",
    "country": "United Kingdom",
    "region": "eu",
    "rightsReference": "https://employer.example/partner-authorization"
  },
  {
    "provider": "ashby",
    "board": "employer-jobs-page",
    "company": "Employer Legal Name",
    "country": "Australia",
    "rightsReference": "https://employer.example/partner-authorization"
  }
]
```

The cron at `/api/cron/public-ats` runs daily at 17:30 UTC (22:30 Pakistan time). It uses the same 32-byte `CRON_SECRET` authorization requirement as other scheduled imports. GET runs the scheduled import; POST defaults to dry-run. Use `?dryRun=true` for a non-mutating scheduled-run preview. The importer caps each run at 20 boards and 1,500 matched listings, validates country, listed status, posting freshness (45 days), complete job description and HTTPS employer application URLs, and deduplicates by source URL and job fingerprint. It only retains explicit trade/industry-title matches.

This adds a provider option, not guaranteed inventory. The owner must curate authorised board slugs and written permission references. No employer board is active until the environment variable is populated with verified consent.
