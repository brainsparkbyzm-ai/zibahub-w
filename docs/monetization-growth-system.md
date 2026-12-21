# ZibaHub Monetization & Employer Acquisition System

## Goal
Build a compliant international skilled-trades job marketplace that converts candidate traffic into employer revenue. Keep candidate job search free. Do not promise applicants, guaranteed hires, or guaranteed traffic.

## Revenue priorities
1. Paid job listings: launch with transparent one-off pricing (Starter $49, Featured $99, Premium $149; validate willingness to pay before treating these as fixed).
2. Employer subscriptions: monthly plans for repeat hiring, with clear posting limits and cancellation terms.
3. Sponsored placements: featured employer profiles, sponsored jobs, and clearly labelled sponsored editorial placements.
4. Training partners: paid course/apprenticeship promotion with provider verification and clear disclosures.
5. Affiliate partnerships: relevant tools, PPE, workwear, certifications and training resources; disclose affiliate relationships.
6. Display ads: add only after ad network approval and preserve a good candidate experience.

## First customer segment
Start with small and mid-sized skilled-trades employers and specialist recruitment agencies in the USA, Canada, UK and Australia. Prioritize trades with recurring vacancies: electricians, welders, HVAC technicians, millwrights, mechanics, plumbers and construction trades.

## Acquisition workflow
- Build a manually reviewed prospect list from public company websites and legitimate business directories.
- Store company name, country, trade focus, public business contact, source URL, date checked, status, and opt-out/suppression status.
- Score prospects by evidence of current hiring, relevant trade vacancies, geography served, and contactability.
- Generate a personalized email draft referencing a verified public vacancy or hiring page. Human reviews and sends; no bulk spam, scraped personal addresses, deceptive claims, or automated unsolicited blasts.
- Track stages: researched -> qualified -> draft ready -> contacted -> replied -> demo -> trial -> paid -> renewal/lost.
- Follow up only where lawful and appropriate; honor opt-outs immediately and maintain suppression lists.

## Product implementation phases
### Phase 1 — Revenue foundation
- Audit existing employer, job-posting, pricing, checkout, and payment flows before changing code.
- Publish pricing and employer landing pages with clear terms, refund/cancellation rules, and support contact.
- Ensure paid listings are labelled, moderated, and separated from external-feed jobs.
- Connect Stripe Checkout using server-side price IDs and verified webhooks; never trust client-supplied payment status.
- Add invoice/receipt and employer billing history.

### Phase 2 — Employer conversion
- Add a short employer lead form and book-a-demo/contact route.
- Add verified employer profiles and featured placement controls.
- Add CRM pipeline, notes, source attribution, next-action date, and opt-out state.
- Create reusable personalized outreach drafts for human review.

### Phase 3 — Retention and expansion
- Add subscription plans only after repeat demand is demonstrated.
- Add employer analytics: views, clicks, applications where measurable; explain metric definitions.
- Add training/affiliate partner pages with disclosures and partner verification.
- Add weekly revenue, pipeline, conversion, refund and renewal reporting.

## Trust, legal and quality guardrails
- Never sell candidate personal data or promise hiring outcomes.
- Clearly distinguish employer-paid listings from imported third-party jobs.
- Verify employers and moderate suspicious vacancies.
- Show sponsorship and affiliate disclosures.
- Collect only necessary lead data; publish privacy and retention practices.
- Respect CAN-SPAM, CASL, UK PECR/UK GDPR, GDPR and applicable local marketing rules. Obtain jurisdiction-specific review before outreach campaigns.
- Do not automate sending at scale until consent/legal basis, provider rules, suppression handling, and deliverability controls are verified.

## Success metrics
- Qualified employer leads per week
- Lead-to-reply, reply-to-demo, demo-to-paid conversion
- First paid employer count and monthly recurring revenue
- Average revenue per employer
- Renewal/churn and refund rates
- Job quality, employer verification rate, candidate engagement

## First 30-day execution target
- Interview 10 employers/recruiters.
- Manually qualify 100 prospects across two initial countries.
- Convert 3-5 employers into paid pilot listings.
- Measure willingness to pay before locking public pricing.
- Ship payment only after auditing the existing implementation and testing webhook/idempotency/refund paths.
