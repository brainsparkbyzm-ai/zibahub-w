# Jobiba feed access approval request

**To:** info@jobiba.com  
**Subject:** Approval request — ZibaHub skilled-trades job site feed access

Hello Jobiba team,

ZibaHub (https://www.zibahub.site) is an international skilled-trades job-search site serving candidates in the United States, United Kingdom, Canada, Germany, France, Australia and New Zealand.

We would like to request approval to read the country JSON feeds for those seven markets, including all subsequent pages, under your Job Feeds rules.

Our intended use is to display relevant open skilled-trades vacancies to job seekers and send each visitor directly to the corresponding Jobiba job page to view and apply. We will not resell, redistribute or use the free feed as a separate data product.

Our proposed crawler User-Agent is:

`ZibaHubJobAggregator/1.0 (+https://www.zibahub.site)`

We will:
- Read each country feed no more than once per hour.
- Follow the `next_url` links only after approval for full-page access.
- Show **Source: Jobiba.com** linked to the corresponding Jobiba job page beside every imported vacancy.
- Send View and Apply clicks directly to the exact `url` / `apply_url` provided in the feed, without a ZibaHub account wall or intermediate redirect.
- Remove vacancies no longer present in a fully completed feed read.
- Preserve employer, location, description and salary values exactly as supplied, applying only the relevance and safety filters required for a skilled-trades directory.

Please confirm in writing whether ZibaHub is approved to read every page of the seven country feeds, and advise if you require any additional site details or changes to the crawler.

Thank you,

ZibaHub  
https://www.zibahub.site
