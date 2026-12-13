import Image from "next/image";
import Link from "next/link";
import { salaryRange, titleCaseEnum, formatDate } from "@/lib/format";
import { SampleBadge } from "@/components/ui/States";

type JobCard = {
  slug: string;
  title: string;
  city: string | null;
  region: string | null;
  country: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  salaryType: string;
  employmentType: string;
  locationType: string;
  tier: string;
  source?: string | null;
  isSeed: boolean;
  postedAt: Date;
  company?: { name: string; isSeed?: boolean } | null;
  externalCompanyName?: string | null;
  trade?: { name: string } | null;
};

function jobImage(tradeName: string | undefined) {
  const value = (tradeName || "").toLowerCase();
  if (value.includes("electric")) return "/brand/job-electrician.webp";
  if (value.includes("hvac")) return "/brand/guide-electrician.jpg";
  if (value.includes("plumb")) return "/brand/guide-tools.jpg";
  if (value.includes("weld") || value.includes("construct") || value.includes("carpent")) return "/brand/guide-tools.jpg";
  return "/brand/guide-resume.jpg";
}

export function JobList({ jobs }: { jobs: JobCard[] }) {
  return (
    <div className="list job-card-grid">
      {jobs.map((job) => {
        const isPremium = job.tier === "PREMIUM";
        const isFeatured = job.tier === "FEATURED";
        const locationText = [job.city, job.region, job.country].filter(Boolean).join(", ");
        const tradeName = job.trade?.name || "Skilled Trade";
        const companyName = job.externalCompanyName || job.company?.name || "Employer";
        return (
          <article key={job.slug} className={`card job-row ${isPremium ? "job-row-premium" : isFeatured ? "job-row-featured" : ""}`}>
            <Link href={`/jobs/${job.slug}`} className="job-card-image" aria-label={`View ${job.title}`}>
              <Image src={jobImage(job.trade?.name)} alt={`${tradeName} work illustration`} width={560} height={310} />
              {isPremium || isFeatured ? <span className="job-card-featured">{isPremium ? "Premium" : "Featured"}</span> : null}
            </Link>
            <div className="job-card-content">
              <div className="job-card-meta">
                <span>{tradeName}</span>
                {job.isSeed || job.company?.isSeed ? <SampleBadge /> : null}
                <small>{job.source === "YUBHUB" ? "Source updated" : "Posted"} {formatDate(job.postedAt)}</small>
              </div>
              <h3><Link href={`/jobs/${job.slug}`}>{job.title}</Link></h3>
              <p className="job-card-company">{companyName}</p>
              {locationText ? <p className="job-card-location">⌖ {locationText}</p> : null}
              <div className="job-card-tags">
                <span>{titleCaseEnum(job.employmentType)}</span>
                <span>{titleCaseEnum(job.locationType)}</span>
              </div>
              <div className="job-card-bottom">
                <strong>{salaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryType)}</strong>
                <div>
                  <form action={`/api/jobs/${job.slug}/save`} method="post"><button type="submit" className="job-card-save" aria-label={`Save ${job.title}`}>♡</button></form>
                  <Link className="btn btn-amber" href={`/jobs/${job.slug}`}>View Job</Link>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
