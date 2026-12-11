import Link from "next/link";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

type DuplicateCandidateGroup = {
  title: string;
  employer: string;
  country: string;
  city: string | null;
  region: string | null;
  postedOn: Date;
  listingCount: number;
  descriptionVariants: number;
  payVariants: string[];
  slugs: string[];
  sourceUrls: Array<string | null>;
};

export default async function DuplicateReviewPage() {
  const groups = await db.$queryRaw<DuplicateCandidateGroup[]>(Prisma.sql`
    SELECT
      MIN(j.title) AS title,
      COALESCE(NULLIF(MIN(c.name), ''), NULLIF(MIN(j."externalCompanyName"), ''), 'Employer not listed') AS employer,
      j.country AS country,
      MIN(j.city) AS city,
      MIN(j.region) AS region,
      j."postedAt"::date AS "postedOn",
      COUNT(*)::int AS "listingCount",
      COUNT(DISTINCT md5(j.description))::int AS "descriptionVariants",
      ARRAY_AGG(DISTINCT CONCAT_WS(
        ' ',
        j."salaryCurrency",
        j."salaryType",
        CASE WHEN j."salaryMin" IS NULL THEN NULL ELSE (j."salaryMin" / 100.0)::text END,
        CASE WHEN j."salaryMax" IS NULL THEN NULL ELSE (j."salaryMax" / 100.0)::text END
      )) AS "payVariants",
      ARRAY_AGG(j.slug ORDER BY j."postedAt" DESC, j.id ASC) AS slugs,
      ARRAY_AGG(j."sourceUrl" ORDER BY j."postedAt" DESC, j.id ASC) AS "sourceUrls"
    FROM "Job" j
    LEFT JOIN "Company" c ON c.id = j."companyId"
    WHERE
      j.status = 'ACTIVE'
      AND j."isSeed" = false
      AND (j."expiresAt" IS NULL OR j."expiresAt" > NOW())
    GROUP BY
      LOWER(TRIM(j.title)),
      LOWER(TRIM(COALESCE(c.name, j."externalCompanyName", ''))),
      j.country,
      COALESCE(LOWER(TRIM(j.city)), ''),
      COALESCE(LOWER(TRIM(j.region)), ''),
      j."postedAt"::date
    HAVING COUNT(*) > 1
    ORDER BY COUNT(*) DESC, j."postedAt"::date DESC
    LIMIT 100
  `);

  return (
    <div>
      <h1 className="page-title">Potential duplicate jobs</h1>
      <p>Read-only review of active listings sharing the same normalized title, employer, location and posting date. These are candidates for manual review, not automatic deletions: distinct vacancies can legitimately share a title, and different descriptions or pay details may need confirmation from the source.</p>
      {groups.length === 0 ? (
        <div className="notice">No potential duplicate groups were found in the current active, non-sample listings.</div>
      ) : (
        <div className="list">
          {groups.map((group, index) => (
            <article className="card" key={`${group.title}-${group.country}-${group.postedOn}-${index}`}>
              <h2>{group.title} · {group.listingCount} listings</h2>
              <p>{group.employer} · {[group.city, group.region, group.country].filter(Boolean).join(", ")} · Posted {formatDate(group.postedOn)}</p>
              <p>{group.descriptionVariants} distinct description(s); {group.payVariants.length} pay variant(s).</p>
              {group.payVariants.length ? <p><strong>Observed pay metadata:</strong> {group.payVariants.join(" · ")}</p> : null}
              <ul>
                {group.slugs.map((slug, itemIndex) => (
                  <li key={`${slug}-${itemIndex}`}>
                    <Link href={`/jobs/${slug}`} target="_blank" rel="noopener noreferrer">Open listing {itemIndex + 1}</Link>
                    {group.sourceUrls[itemIndex] ? <> · <a href={group.sourceUrls[itemIndex] || undefined} target="_blank" rel="nofollow noopener noreferrer">Original source</a></> : null}
                  </li>
                ))}
              </ul>
              <p className="meta">Compare the source opening, posting date, employer reference, location, description and pay period before changing any listing.</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
