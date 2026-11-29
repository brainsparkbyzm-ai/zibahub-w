import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicJob, getRelatedJobs, recordJobView } from "@/services/jobs";
import { load } from "@/lib/safe";
import { DatabaseNotice, SampleBadge } from "@/components/ui/States";
import { renderMarkdown } from "@/lib/markdown";
import { salaryRange, titleCaseEnum, formatDate } from "@/lib/format";
import { brand } from "@/config/brand";
import { ShareBar } from "@/features/jobs/ShareBar";
import { JobList } from "@/components/jobs/JobList";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await load(() => getPublicJob(slug));

  if (!result.ok || !result.data) {
    return {
      ...pageMeta({
        title: "Skilled Trade Job | ZibaHub",
        description: "Explore skilled-trade job opportunities across the United States, United Kingdom, Canada and Europe.",
        path: `/jobs/${slug}`,
      }),
      robots: { index: false, follow: true },
    };
  }

  const job = result.data;
  const employerName = job.externalCompanyName || job.company?.name || "Employer";
  const location = [job.city, job.region, job.country].filter(Boolean).join(", ");
  const description = (job.description || `Explore the ${job.title} opportunity at ${employerName}.`)
    .replace(/[#*_\x60>\[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);

  const roleTitle = job.title.replace(/\s+/g, " ").trim();
  const localContext = [job.city, job.region].filter(Boolean).join(", ");
  const titleContext = localContext || (employerName !== "Employer" ? employerName : job.country);
  const uniqueToken = job.slug.split("-").slice(-1)[0];
  const titleSuffix = `${titleContext} · ${uniqueToken}`;
  const conciseTitle = `${roleTitle.slice(0, Math.max(18, 59 - titleSuffix.length)).trimEnd()} | ${titleSuffix}`.slice(0, 60);

  return pageMeta({
    title: conciseTitle,
    description: `${location ? `${location}. ` : ""}${description}`.slice(0, 160),
    path: `/jobs/${slug}`,
  });
}
export default async function JobDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await load(() => getPublicJob(slug));
  if (!result.ok) return <div className="shell page"><DatabaseNotice /></div>;
  if (!result.data) notFound();
  const job = result.data;
  const employerName = job.externalCompanyName || job.company?.name || "Employer";
  await recordJobView(job.id).catch(() => undefined);
  const relatedJobs = job.trade ? await getRelatedJobs(job.id, job.trade.id) : [];
  const schema = job.isSeed ? null : {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    datePosted: job.postedAt.toISOString(),
    ...(job.expiresAt ? { validThrough: job.expiresAt.toISOString() } : {}),
    employmentType: job.employmentType,
    hiringOrganization: { "@type": "Organization", name: employerName },
    ...(job.locationType === "REMOTE" ? { jobLocationType: "TELECOMMUTE" } : {}),
    jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: job.city || undefined, addressRegion: job.region || undefined, addressCountry: job.country } },
    ...(job.salaryMin != null || job.salaryMax != null ? {
      baseSalary: {
        "@type": "MonetaryAmount",
        currency: job.salaryCurrency,
        value: {
          "@type": "QuantitativeValue",
          ...(job.salaryMin != null ? { minValue: job.salaryMin / 100 } : {}),
          ...(job.salaryMax != null ? { maxValue: job.salaryMax / 100 } : {}),
          ...(job.salaryType !== "UNSPECIFIED" ? { unitText: job.salaryType === "HOURLY" ? "HOUR" : job.salaryType === "DAILY" ? "DAY" : "YEAR" } : {}),
        },
      },
    } : {}),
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
  return (
    <div className="shell page">
      {schema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} /> : null}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <p className="kicker">{job.trade?.name || "Trade role"}</p>
      <h1 className="page-title">{job.title}</h1>
      <p className="meta">
        {job.isSeed ? <SampleBadge /> : null}
        {job.company ? <Link href={`/employers/${job.company.slug}`}>{employerName}</Link> : <span>{employerName}</span>}
        <span>{[job.city, job.region, job.country].filter(Boolean).join(", ")}</span>
        <span>{titleCaseEnum(job.locationType)}</span>
        <span>{titleCaseEnum(job.employmentType)}</span>
        <span>Posted {formatDate(job.postedAt)}</span>
        {job.source === "ARBEITNOW" && job.sourceUrl ? <span>Source: <a href={job.sourceUrl} rel="nofollow noopener noreferrer">Arbeitnow</a></span> : null}
      </p>
      <p><strong>{salaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryType)}</strong></p>
      {job.isSeed ? <div className="notice">Sample listing for development. Do not treat the employer, pay, or requirements as a verified opening.</div> : null}
      <div className="grid-2">
        <article className="prose card" dangerouslySetInnerHTML={{ __html: renderMarkdown(job.description) }} />
        <aside className="card">
          <h2>Apply</h2>
          {job.applicationMethod === "ONSITE" ? <Link className="btn btn-amber" href={`/jobs/${job.slug}/apply`}>Apply on ZibaHub</Link> : job.applicationMethod === "URL" && job.applicationTarget ? <a className="btn" href={job.applicationTarget} rel="nofollow noopener noreferrer">{job.source === "ARBEITNOW" ? "View job on Arbeitnow" : "Employer application"}</a> : job.applicationMethod === "EMAIL" && job.applicationTarget ? <a className="btn" href={`mailto:${job.applicationTarget}`}>Email the employer</a> : <p>Application method is not configured.</p>}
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
      {job.requirements ? <section className="card"><h2>Requirements</h2><div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(job.requirements) }} /></section> : null}
      {job.benefits ? <section className="card"><h2>Benefits</h2><div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(job.benefits) }} /></section> : null}
      {job.skills.length ? <section className="card"><h2>Skills for this role</h2><p className="chips">{job.skills.map((skill) => <span className="chip" key={skill}>{skill}</span>)}</p></section> : null}
      {job.trade ? (
        <section className="card">
          <h2>Explore {job.trade.name} careers</h2>
          <p>{job.trade.summary}</p>
          <p>Explore the trade profile for more information about this occupation, related opportunities and career pathways.</p>
          <Link href={`/trades/${job.trade.slug}`}>Explore {job.trade.name} careers</Link>
        </section>
      ) : null}
      {relatedJobs.length ? (
        <section className="card">
          <h2>More {job.trade?.name || "skilled trade"} jobs</h2>
          <p>Explore other active opportunities in the same trade.</p>
          <JobList jobs={relatedJobs} />
        </section>
      ) : null}
    </div>
  );
}

