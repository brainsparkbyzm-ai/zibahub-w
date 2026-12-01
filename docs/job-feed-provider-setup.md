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

- USAJOBS: request a separate API key and account email before enabling the federal-job adapter. Its search API requires both in request headers.
- Canada Job Bank: request partner XML-feed access; there is no assumed public live API credential.
- EURES: obtain the appropriate access and reuse permission before ingesting or republishing listings.
- Adzuna: obtain app credentials and confirm commercial redistribution terms in writing before enabling.

Do not scrape restricted sites, invent vacancies, or publish expired or unverifiable listings to meet a target count.
