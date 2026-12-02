# ZibaHub Traffic Sprint — 2–3 December 2026

## First-party baseline (Google Search Console)

Property: https://zibahub.vercel.app/  
Date range returned: 2–29 November 2026.

- Homepage row: 3 clicks, 8 impressions, 37.5% CTR, average position 4.3.
- Page-level report returned only the homepage row.
- Query report returned `site:vercel.app` with 2 impressions and 0 clicks; this is not meaningful non-brand query traction.
- No Google Analytics property is connected. Sessions, referral visits, employer leads, signups and conversion rates cannot be measured from GA4 at present.

## Indexation sample

Nine important URLs were inspected in Search Console:
- Homepage: **Submitted and indexed**, last crawl 27 Nov 2026 19:11 UTC.
- `/jobs`, `/jobs-in-usa`, `/jobs-in-uk`, `/jobs-in-canada`, `/for-employers`, `/pricing`, `/trades`, `/apprenticeships`: **URL is unknown to Google**.

The site audit found 50/50 sampled pages returning HTTP 200, indexable and present in the sitemap; no missing titles or image alt text and no sampled page over 1 second response time. The audit stopped at its 50-page crawl limit, so it is not a full-site audit.

Twelve sampled pages have fewer than 200 words:
- /articles (167)
- /employers (178)
- /guides (174)
- /jobs-in-france (199)
- /jobs-in-germany (199)
- /jobs-in-ireland (198)
- /jobs-in-italy (199)
- /jobs-in-spain (199)
- /sponsored (168)
- /tools (164)
- /trades (186)
- /training (180)

These pages should receive unique, useful local/trade context before being pushed aggressively for indexing. Do not bulk-index thin or duplicate pages.

## Actions completed

1. Verified that the latest Vercel production deployment is **READY** on main, and that the deployed commit is a descendant of the merged transparent-pricing/footer PR. The production alias includes https://zibahub.vercel.app/.
2. Confirmed the IndexNow key file already exists and is hosted.
3. Submitted three recently updated URLs to IndexNow: homepage, /for-employers and /pricing. The IndexNow service returned status `submitted` for all three URLs on host zibahub.vercel.app. **IndexNow is not Google indexing**; it does not replace Search Console URL Inspection / Request Indexing.
4. No production code, pricing, Stripe settings or launch configuration was changed in this sprint.

## Highest-intent URLs to request in Google Search Console

1. https://zibahub.vercel.app/jobs
2. https://zibahub.vercel.app/jobs-in-usa
3. https://zibahub.vercel.app/jobs-in-uk
4. https://zibahub.vercel.app/jobs-in-canada
5. https://zibahub.vercel.app/for-employers
6. https://zibahub.vercel.app/pricing
7. https://zibahub.vercel.app/trades
8. https://zibahub.vercel.app/apprenticeships

The connected inspection links are in the Search Console property. Request indexing manually for the core URLs and verify that the XML sitemap is submitted and processed. No Google indexing request was issued by this automation.

## Two-day sprint priorities

### 2 December
- Manually request Google indexing for the eight core URLs above; inspect sitemap processing and canonical status.
- Strengthen the 12 low-word-count pages with genuinely unique country / trade details, source links, salary context and clear next actions; do not add filler.
- Finish and fact-check the electrician career-path article draft in the adjacent article file.
- Share one or two verified job highlights through the official ZibaHub social account and relevant communities only after checking the job is still live and making clear that the application is on the employer's own portal unless the job is actually listed on ZibaHub.
- Pause all cold employer sends: the 1 Dec batch of five emails omitted an opt-out line, and one hard-bounced with SMTP 550 5.7.1. The 28 Nov batch included opt-out language. No corrective follow-up has been sent; legal sender identity and postal address also need confirmation.

### 3 December
- Publish only after founder approval and final fact-check; add contextual internal links from trade, country, apprenticeship and salary pages.
- Ask relevant trade associations / community moderators for permission to share a useful career resource rather than posting unsolicited sales messages.
- Verify the live pricing page, production SiteSetting and Stripe checkout before quoting any price to employers.
- Measure Search Console clicks/impressions and employer-lead activity separately; do not infer visits or signups from impressions.

## Useful legitimate distribution routes

- **USA:** Apprenticeship.gov job / partner finder and local apprenticeship sponsors; relevant IBEW / NECA / IEC training and contractor communities (request permission before sharing).
- **UK:** Electrical Contractors' Association (ECA), Joint Industry Board (JIB), Go Construct and National Careers Service resources; seek editorial or member-resource collaboration, not unsolicited promotion.
- **Canada:** Canadian Apprenticeship Forum, Red Seal trade profiles, Job Bank employer resources and ICBA Employment Network; offer a useful trade-career resource and ask before posting.
- **Europe:** EURES is a free service for employers and jobseekers, with daily-updated vacancies and adviser support; EFBWW is a federation of construction / woodworker unions, not a job board. Treat these as partnership / distribution contacts, not places to dump links.

## Shareable job-content drafts (not posted)

**UK — Babcock Vehicle Mechanic:** multiple permanent roles at Bovington, Ashchurch, Warminster and Lulworth; up to £33,889 plus a £1,000 incentive; closing 10 Dec 2026. Apply through Babcock's own careers page. Draft CTA: “Looking for vehicle-mechanic work in the UK? Babcock is listing multiple roles with a 10 December closing date. Check the exact location, shift pattern and eligibility on the employer's page. Explore more trade opportunities on ZibaHub.”  
Source: https://jobs.babcockinternational.com/Babcock/job/Warminster%2C-Bath-Vehicle-Mechanic-BA12-0BS/1061843501

**UK — GEC Power Air Conditioning Installation Engineer:** two roles around Greater Manchester and Leeds; F-Gas Category 1 required; posted 23 Nov and closes 22 Dec 2026. Apply directly to GEC Power. Draft CTA: “GEC Power is recruiting AC installation engineers around Greater Manchester and Leeds. Check the F-Gas requirement and full role details on the employer's vacancy page. Search ZibaHub for more HVAC and refrigeration opportunities.”  
Source: https://www.jobs.service.gov.uk/jobs/6b0335f7d5788322381beaf3

**Canada — Ledcor Heavy Equipment Mechanic:** Journeyperson / Apprentice Heavy Equipment Mechanic at Leduc Repair Shop near Edmonton; job ID R31827, posted 30 Nov 2026. Apply through Ledcor's own careers portal. Draft CTA: “Heavy-equipment mechanics: Ledcor has a current Leduc-area role for a journeyperson or apprentice. Check the employer's job page for requirements and application details. Explore more skilled-trade roles on ZibaHub.”  
Source: https://www.ledcor.com/careers/

## Measurement dashboard

| Metric | Baseline / current verified value |
|---|---|
| Search Console clicks (2–29 Nov) | 3 on homepage row |
| Search Console impressions (2–29 Nov) | 8 on homepage row |
| Search Console CTR | 37.5% on homepage row |
| Indexed URLs in 9-URL sample | 1 |
| Unknown-to-Google URLs in 9-URL sample | 8 |
| IndexNow URLs submitted this run | 3 |
| GA4 sessions / referrals | Not available; no GA4 property connected |
| Employer leads / signups / paid conversions from analytics | Not verified |
| Published article pages from this sprint | 0; draft only |

No rankings, instant traffic spike or indexing result is promised.
