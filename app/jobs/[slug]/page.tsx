import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicJob, listRelatedJobs, recordJobView } from "@/services/jobs";
import { load } from "@/lib/safe";
import { DatabaseNotice, SampleBadge } from "@/components/ui/States";
import { renderMarkdown } from "@/lib/markdown";
import { salaryRange, titleCaseEnum, formatDate } from "@/lib/format";
import { brand } from "@/config/brand";
import { ShareBar } from "@/features/jobs/ShareBar";
import { pageMeta } from "@/lib/seo";
import { isIndexableJob, isJobPostingSchemaEligible } from "@/lib/job-indexability";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await load(() => getPublicJob(slug));

  if (!result.ok || !result.data) {
    return {
      title: "Skilled Trade Job",
      robots: { index: false, follow: false },
    };
  }

  const job = result.data;
  const location = [job.city, job.region, job.country].filter(Boolean).join(", ");
  const titleLocation = [job.city, job.region].filter(Boolean).join(", ") || job.country;
  const roleTitle = job.title.replace(/\s+/g, " ").trim();
  const titleParts = roleTitle.split(/\s*[-–—]\s*/).filter(Boolean);
  const tradeName = job.trade?.name?.trim();
  // Keep the full title when it already contains the trade classification.
  // If a feed appends a more specific trade (for example,
  // "Maintenance Technician - Millwright"), use that final trade term.
  const tradeAppearsInTitle = Boolean(
    tradeName && roleTitle.toLocaleLowerCase().includes(tradeName.toLocaleLowerCase()),
  );
  const focusRole = tradeAppearsInTitle || titleParts.length < 2
    ? roleTitle
    : titleParts[titleParts.length - 1];
  const titleSuffix = titleLocation ? ` Jobs in ${titleLocation}` : " Jobs";
  const maxRoleLength = Math.max(16, 58 - titleSuffix.length);
  const conciseRole = focusRole.length > maxRoleLength
    ? `${focusRole.slice(0, maxRoleLength - 1).trimEnd()}…`
    : focusRole;
  const conciseTitle = `${conciseRole}${titleSuffix}`;

  const descriptionSnippet = (job.description || "")
    .replace(/[#*_\x60>\[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[.\s…]+/, "")
    .slice(0, 88);
  const employer = job.externalCompanyName || job.company?.name;
  const description = [
    `${job.title} job${location ? ` in ${location}` : ""}`,
    employer ? `at ${employer}` : "",
    descriptionSnippet,
  ].filter(Boolean).join(". ").slice(0, 160);

  const metadata = pageMeta({
    title: conciseTitle,
    description,
    path: `/jobs/${slug}`,
  });

  return isIndexableJob(job) && job.source !== "JOBIBA"
    ? metadata
    : { ...metadata, robots: { index: false, follow: true } };
}
export default async function JobDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await load(() => getPublicJob(slug));
  if (!result.ok) return <div className="shell page zh-detail-page zh-job-detail"><DatabaseNotice /></div>;
  if (!result.data) notFound();
  const job = result.data;
  const employerName = job.externalCompanyName || job.company?.name || "Employer";
  const hasSalary = job.salaryMin != null || job.salaryMax != null;
  const jobDescriptionHtml = renderMarkdown(job.description);
  const salaryUnit = job.salaryType === "HOURLY"
    ? "HOUR"
    : job.salaryType === "DAILY"
      ? "DAY"
      : job.salaryType === "ANNUAL"
        ? "YEAR"
        : null;
  // Google requires JobPosting baseSalary to be employer-provided. External
  // feed salary estimates are not asserted as employer-provided ZibaHub data.
  const baseSalary = job.companyId && salaryUnit && hasSalary
    ? {
        "@type": "MonetaryAmount",
        currency: job.salaryCurrency,
        value: {
          "@type": "QuantitativeValue",
          ...(job.salaryMin != null ? { minValue: job.salaryMin / 100 } : {}),
          ...(job.salaryMax != null ? { maxValue: job.salaryMax / 100 } : {}),
          unitText: salaryUnit,
        },
      }
    : undefined;
  const employmentTypeSchema: Record<string, { employmentType: string }> = {
    FULL_TIME: { employmentType: "FULL_TIME" },
    PART_TIME: { employmentType: "PART_TIME" },
    CONTRACT: { employmentType: "CONTRACTOR" },
    TEMPORARY: { employmentType: "TEMPORARY" },
    SEASONAL: { employmentType: "TEMPORARY" },
    // APPRENTICESHIP is intentionally omitted: Google does not support it.
  };
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: brand.url },
      { "@type": "ListItem", position: 2, name: "Jobs", item: `${brand.url}/jobs` },
      { "@type": "ListItem", position: 3, name: job.title, item: `${brand.url}/jobs/${job.slug}` },
    ],
  };
  const tradeSlug = job.trade?.slug;
  const relatedResult = tradeSlug ? await load(() => listRelatedJobs(tradeSlug, job.slug)) : null;
  const relatedJobs = relatedResult?.ok ? relatedResult.data : [];
  await recordJobView(job.id).catch(() => undefined);
  const schema = job.isSeed || job.source === "JOBIBA" || !isJobPostingSchemaEligible(job) ? null : {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: jobDescriptionHtml,
    datePosted: job.postedAt.toISOString(),
    ...(job.expiresAt ? { validThrough: job.expiresAt.toISOString() } : {}),
    ...(employmentTypeSchema[job.employmentType] || {}),
    ...(job.externalId ? {
      identifier: {
        "@type": "PropertyValue",
        name: employerName,
        value: job.externalId,
      },
    } : {}),
    ...(baseSalary ? { baseSalary } : {}),
    ...(job.locationType === "REMOTE" ? {
      jobLocationType: "TELECOMMUTE",
      applicantLocationRequirements: { "@type": "Country", name: job.country },
    } : {}),
    hiringOrganization: {
      "@type": "Organization",
      name: employerName,
      ...(job.company?.website ? { sameAs: job.company.website } : {}),
    },
    ...(job.locationType !== "REMOTE" ? {
      jobLocation: {
        "@type": "Place",
        address: {
          "@type": "PostalAddress",
          addressLocality: job.city || undefined,
          addressRegion: job.region || undefined,
          addressCountry: job.country,
        },
      },
    } : {}),
    directApply: job.applicationMethod === "ONSITE",
  };
  return (
    <div className="shell page zh-detail-page zh-job-detail">
      {schema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} /> : null}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <p className="kicker">{job.trade?.name || "Trade role"}</p>
      <h1 className="page-title">{job.title}</h1>
      <p className="meta">
        {job.isSeed ? <SampleBadge /> : null}
        {job.company ? <Link href={`/employers/${job.company.slug}`}>{employerName}</Link> : <span>{employerName}</span>}
        {job.source === "JOBIBA" && job.applicationTarget ? <a href={job.applicationTarget} target="_blank" rel="nofollow noopener noreferrer">Source: Jobiba.com</a> : null}
        <span>{[job.city, job.region, job.country].filter(Boolean).join(", ")}</span>
        <span>{titleCaseEnum(job.locationType)}</span>
        <span>{titleCaseEnum(job.employmentType)}</span>
        <span>Posted {formatDate(job.postedAt)}</span>
      </p>
      <p><strong>{salaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryType)}</strong></p>
      <section className="card" aria-labelledby="role-details-title">
        <h2 id="role-details-title">Role details and application checks</h2>
        <p>This listing is categorized as {job.trade?.name || job.title} in {[job.city, job.region, job.country].filter(Boolean).join(", ") || job.country}. The stated work arrangement is {titleCaseEnum(job.locationType)} and the employment type is {titleCaseEnum(job.employmentType)}. {hasSalary ? `Advertised pay: ${salaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryType)}.` : "Pay is not listed; confirm the rate, currency and pay frequency with the employer before accepting an offer."}</p>
        <p>Use the employer-provided description and requirements to confirm any required licence or certification, relevant experience, shift pattern, travel, tools and safety expectations. These details vary by employer and local rules; ZibaHub does not infer qualifications that are not stated in the listing. Check the application destination and closing date before sharing personal information.</p>
        {job.sourceUrl ? <p><a href={job.sourceUrl} target="_blank" rel="nofollow noopener noreferrer">View original job listing</a></p> : null}
      </section>
      {job.country === "Canada" && /newfoundland/i.test([job.city, job.region].filter(Boolean).join(" ")) ? (
        <section className="card" aria-label="Regional skilled-trades jobs">
          <h2>More skilled-trades jobs in Newfoundland and Labrador</h2>
          <p>Browse current regional openings, including millwright and industrial maintenance roles when employers have active vacancies.</p>
          <Link className="btn btn-ghost" href="/jobs-in-newfoundland-labrador">Explore Newfoundland and Labrador jobs</Link>
        </section>
      ) : null}
      {job.isSeed ? <div className="notice">Sample listing for development. Do not treat the employer, pay, or requirements as a verified opening.</div> : null}
      <div className="grid-2">
        <article className="prose card" dangerouslySetInnerHTML={{ __html: renderMarkdown(job.description) }} />
        <aside className="card">
          <h2>Apply</h2>
          {job.applicationMethod === "ONSITE" ? <Link className="btn btn-amber" href={`/jobs/${job.slug}/apply`}>Apply on ZibaHub</Link> : job.applicationMethod === "URL" && job.applicationTarget ? <a className="btn" href={job.applicationTarget} rel="nofollow noopener noreferrer">Employer application</a> : job.applicationMethod === "EMAIL" && job.applicationTarget ? <a className="btn" href={`mailto:${job.applicationTarget}`}>Email the employer</a> : <p>Application method is not configured.</p>}
          <form action={`/api/jobs/${job.slug}/save`} method="post"><button className="btn-line" type="submit">Save job</button></form>
          <ShareBar url={`${brand.url}/jobs/${job.slug}`} />
          <h3>Report</h3>
          <form action={`/api/jobs/${job.slug}/report`} method="post" style={{ display: "grid", gap: 8 }}>
            <input name="reason" required placeholder="Reason" />
            <textarea name="details" placeholder="What looks wrong?" />
            <button className="btn-line" type="submit">Report listing</button>
          </form>
        </aside>
      </div>
      {relatedJobs.length ? (
        <section className="card" aria-labelledby="related-jobs-title">
          <h2 id="related-jobs-title">More {job.trade?.name || "skilled trade"} jobs</h2>
          <p>Explore other active openings in this trade. Compare each employer, location, pay details and requirements before applying.</p>
          <ul>
            {relatedJobs.map((related) => (
              <li key={related.slug}>
                <Link href={`/jobs/${related.slug}`}>{related.title}</Link>
                {" — "}{[related.city, related.region, related.country].filter(Boolean).join(", ")}
                {" · "}{salaryRange(related.salaryMin, related.salaryMax, related.salaryCurrency, related.salaryType)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {job.requirements ? <section className="card"><h2>Requirements</h2><div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(job.requirements) }} /></section> : null}
      {job.benefits ? <section className="card"><h2>Benefits</h2><div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(job.benefits) }} /></section> : null}
      {job.skills.length ? <p className="chips">{job.skills.map((skill) => <span className="chip" key={skill}>{skill}</span>)}</p> : null}
      {job.trade ? (
        <nav className="card" aria-label="Related career resources">
          <h2>Explore this trade</h2>
          <p>Learn about the career path, compare pay and discover training routes related to this vacancy.</p>
          <div className="chips">
            <Link className="chip" href={`/trades/${job.trade.slug}`}>Trade career guide</Link>
            <Link className="chip" href={`/salaries/${job.trade.slug}`}>Salary information</Link>
            <Link className="chip" href="/apprenticeships">Apprenticeships</Link>
          </div>
        </nav>
      ) : null}
    </div>
  );
}

