# ZibaHub Funnel Dashboard — 3 December 2026

## Employer funnel

| Stage | Verified count | Notes |
|---|---:|---|
| Original employer pipeline records | 100 | Existing records; not all are qualified, active or willing to pay. |
| New live-vacancy leads researched | 6 | Babcock, Rosendin, Bosch Building Technologies, De Klusbaas, Ledcor, GEC Power (research snapshot 2 Dec). |
| New watchlist leads | 1 | Hodapp; current skilled-trade vacancy availability remains unconfirmed. |
| Existing pipeline records enriched | 2 | M Group Services and Modern Niagara Building Services; no duplicates added. |
| New leads with public paid recruitment-marketing evidence | 4 | Babcock, Rosendin, Bosch, De Klusbaas. These are historical/currently documented paid social campaigns, not proof of present job-board spend. |
| New leads with no paid-platform evidence found | 2 | Ledcor and GEC Power. |
| Employer invitations sent in current dated log | 10 | Five on 28 Nov and five on 1 Dec; no new messages sent in this run. |
| Hard bounces | 1 | Studley Ltd; SMTP 550 5.7.1. Suppressed; do not retry same address. |
| Employer replies / interested / not-now / no / opt-out | 0 / 0 / 0 / 0 / 0 | Inbox reviewed through 3 Dec; no replies from target employers found. Jooble support correspondence is vendor support, not an employer lead. |
| Registered employers / active employers / paid customers | Unknown / unknown / unknown | No connected verified registration or payment report reviewed. |

## Investor funnel

| Stage | Verified count | Notes |
|---|---:|---|
| Investor target objective | 250–300 | Target only; not an existing investor network or backing claim. |
| Investor prospects researched | 41 | 37 funds / angel groups plus 4 ecosystem sourcing networks; one conditional Canadian B2B fund added 3 Dec. |
| Investor emails sent / replies / meetings | 0 / 0 / 0 | No investor email sent; founder approval and missing readiness facts remain outstanding. |
| Soft circles / signed commitments / funds received | 0 / 0 / 0 | No commitments or funding verified. |

## First-party traffic and indexation — 3 December check

Search Console property: https://zibahub.vercel.app/  
Performance window returned: 3–30 November 2026 (Pacific Time; recent data may be incomplete).

- Total returned page rows: 3; 5 clicks and 13 impressions combined.
- Homepage: 4 clicks / 10 impressions; CTR 40%; average position 24.8.
- /training: 1 click / 2 impressions; CTR 50%; average position 15.5.
- /guides/how-to-read-a-sample-listing: 0 clicks / 1 impression; average position 2.
- Query report returned only two low-volume rows (3 impressions, 0 clicks); no meaningful non-brand query demand can be inferred.
- GA4: no connected properties visible. Sessions, referral visits, signups and conversion events remain unmeasured.

Search Console URL inspection sample: 7/10 indexed; 3/10 unknown to Google.
- Indexed: /, /jobs, /for-employers, /pricing, /trades, /apprenticeships, /training.
- Unknown: /markets, /markets/germany, /markets/france.
- Last crawls for indexed core pages were 2 Dec 2026 UTC.
- This is a 10-URL sample, not a whole-site indexation count.

## Gmail, suppression and deliverability

- Inbox review found no employer replies in the recent target outreach.
- Jooble support confirmed the Canada key is registered and authorised for Canada; correct endpoint supplied: https://ca.jooble.org/api/{your_api_key}.
- Jooble confirmed a separate UK key is now visible under the account and asked for a fresh UK API test; Canada must also be retested after the earlier 403. Do not expose API keys in email or logs.
- Studley address remains on hard-bounce suppression after SMTP 550 5.7.1; this is delivery suppression, not an opt-out.
- Five messages sent on 1 Dec omitted opt-out language. Pause cold employer outreach until sender legal identity, postal address and compliant opt-out are resolved. Do not send corrective follow-ups to the review-hold batch.

## Commercial readiness blockers

- Founder name and verified investor contact: unknown.
- Legal entity / incorporation country / cap table: unknown.
- Funding ask, valuation, budget and use-of-funds allocation: unknown.
- Employer/candidate registration counts: not verified.
- Revenue / paid customers: not verified.
- Main-branch code defaults remain $149 Featured / $299 Premium one-time. Production SiteSetting override and Stripe checkout amounts have not been read/verified.
- Proposed $49 / $99 prices remain unimplemented; do not quote as live.
- The public pricing page PR #40 is merged, but that does not prove the current production database or checkout amounts.

## Development / deployment status

- Germany + France YubHub importer PR #46 is open, not merged. Its latest commit's Vercel status check is success; prior commits generated failed preview notifications. Latest success is a preview check, not production deployment or live import.
- Research sprint PR #43 is open, not merged; its latest commit's Vercel status check is success. Research files and drafts remain unmerged.
- Do not merge, deploy, change prices, Stripe, SiteSetting or launch configuration without approval.
