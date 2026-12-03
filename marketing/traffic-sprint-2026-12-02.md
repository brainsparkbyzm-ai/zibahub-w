# ZibaHub Traffic Sprint — 2–3 December 2026 (updated 3 Dec)

## First-party baseline — Google Search Console

Property: https://zibahub.vercel.app/  
Latest complete returned window: 3–30 November 2026 (Pacific Time; last ~3 days can be incomplete).

Page report returned three rows:
- Homepage: 4 clicks, 10 impressions, 40% CTR, average position 24.8.
- /training: 1 click, 2 impressions, 50% CTR, average position 15.5.
- /guides/how-to-read-a-sample-listing: 0 clicks, 1 impression, average position 2.
- Combined returned page rows: 5 clicks / 13 impressions. This is not necessarily a full-site total if more rows exist beyond the returned sample.
- Query report returned two low-volume rows: 3 impressions and 0 clicks total; no meaningful non-brand demand is yet demonstrated.

GA4: no connected properties are visible in the connected Google account. Sessions, referral visits, employer leads, signups and conversion rates therefore cannot be reported from GA4.

## Indexation sample — 3 Dec recheck

Ten core URLs inspected; 7 indexed and 3 unknown:
- Indexed: /, /jobs, /for-employers, /pricing, /trades, /apprenticeships, /training.
- Unknown to Google: /markets, /markets/germany, /markets/france.
- The seven indexed pages were last crawled on 2 Dec 2026 UTC; canonical URLs matched the requested URLs in the returned inspection.
- This is a 10-URL sample, not a complete site indexation count.

## Actions and verified development state

1. Main branch remains at commit 3ed4065932ea4be71e9883a93ca75d9429ed47a5 (1 Dec 2026); no production merge or deployment was made in this run.
2. Germany + France YubHub importer PR #46 is open and unmerged. The latest head commit has a successful Vercel status check. Earlier preview notifications for older commits failed. The PR reports 374 German and 257 French source records at an initial live source check, but only 4 Germany and 2 France candidate roles passed the focused matcher; these are candidates, not imported production jobs. The source-only dry run and production import remain unverified.
3. Research sprint PR #43 is open and unmerged; its latest head commit has a successful Vercel status check. It contains dated employer/investor pipelines, a traffic report, one-pager and drafts. No investor email was sent and no article was published.
4. Search Console inspection is a read-only check; no manual Request Indexing action is claimed in this run.
5. No production code, pricing, Stripe settings, SiteSetting, or launch configuration was changed.

## Highest-priority traffic work for 3–4 December

1. Resolve crawl discovery for /markets, /markets/germany and /markets/france: verify production internal links, sitemap inclusion and canonical metadata; request indexing manually in Search Console if the pages are useful and complete.
2. Prioritise country + trade combinations with actual current inventory, not thin permutations. Do not manufacture pages for every trade/city without unique vacancies and useful local context.
3. Strengthen the 12 short pages identified in the 50-page sample with distinct, source-linked country and trade information before mass indexing.
4. Publish only after founder approval and final fact-check; add contextual internal links from trades, countries, apprenticeships and salary pages.
5. Share a small number of verified job highlights through official ZibaHub social channels and relevant trade communities only after confirming the vacancy remains live. Apply through employer's own portal unless a live ZibaHub listing supports on-platform application.
6. Ask relevant trade associations and moderators for permission to share a useful resource rather than posting unsolicited sales messages.
7. Connect GA4 and configure meaningful events for employer lead submission, employer registration, candidate registration and outbound job application. Keep GSC clicks/impressions separate from GA4 visits and conversion events.

## Useful legitimate distribution routes

- USA: Apprenticeship.gov sponsor finder and local apprenticeship sponsors; relevant IBEW / NECA / IEC training and contractor communities (ask moderators first).
- UK: ECA, JIB, Go Construct and National Careers Service resources; seek editorial or member-resource collaboration.
- Canada: Canadian Apprenticeship Forum, Red Seal trade profiles, Job Bank employer resources and ICBA Employment Network.
- Europe: EURES and EFBWW as potential partnership / distribution contacts, not places to dump links.

## Shareable job-content drafts — not posted

**UK — Babcock Vehicle Mechanic:** multiple roles at Bovington, Ashchurch, Warminster and Lulworth; up to £33,889 plus a £1,000 incentive; closing 10 Dec 2026. Apply via Babcock's own careers portal.  
Source: https://jobs.babcockinternational.com/Babcock/job/Warminster%2C-Bath-Vehicle-Mechanic-BA12-0BS/1061843501

**UK — GEC Power Air Conditioning Installation Engineer:** two roles around Greater Manchester and Leeds; F-Gas Category 1 required; posted 23 Nov and closes 22 Dec 2026. Apply directly to GEC Power.  
Source: https://www.jobs.service.gov.uk/jobs/6b0335f7d5788322381beaf3

**Canada — Ledcor Heavy Equipment Mechanic:** Journeyperson / Apprentice Heavy Equipment Mechanic at Leduc Repair Shop near Edmonton; job ID R31827, posted 30 Nov 2026. A second current Heavy Duty Mechanic vacancy in Calgary was posted 26 Nov 2026 (R31925). Apply through Ledcor's own careers portal.  
Sources: https://jobs.ledcor.com/jobs/18504917-journeyperson-slash-apprentice-heavy-equipment-mechanic-leduc-repair-shop and https://jobs.ledcor.com/jobs/18521958-heavy-duty-mechanic

## Measurement dashboard

| Metric | Current verified value | Source / limitation |
|---|---:|---|
| GSC clicks | 5 | Sum of 3 returned page rows, 3–30 Nov |
| GSC impressions | 13 | Sum of 3 returned page rows, 3–30 Nov |
| GSC CTR | 38.5% | 5 / 13 across returned rows; small sample |
| Indexed core URLs | 7 / 10 | Read-only URL inspection sample |
| Unknown core URLs | 3 / 10 | /markets, /markets/germany, /markets/france |
| GA4 sessions / referrals | Unknown | No GA4 property connected |
| Employer leads / signups | Unknown | No connected conversion dashboard verified |
| Published articles this run | 0 | Draft only |
| Social/community posts this run | 0 | Draft only |
