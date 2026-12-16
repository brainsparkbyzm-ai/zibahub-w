import Link from "next/link";
import { salaryRange, titleCaseEnum, formatDate } from "@/lib/format";
import type { JobCardData } from "@/components/jobs/JobCard";
import { SaveJobButton } from "@/components/jobs/SaveJobButton";

export function JobsResultsTable({ jobs, savedSlugs = [] }: { jobs: JobCardData[]; savedSlugs?: string[] }) {
  const saved = new Set(savedSlugs);
  return (
    <div className="zh-jobs-table-wrap">
      <table className="zh-jobs-table">
        <thead>
          <tr>
            <th scope="col">Trade</th>
            <th scope="col">Job title</th>
            <th scope="col">Employer</th>
            <th scope="col">Location</th>
            <th scope="col">Employment</th>
            <th scope="col">Work mode</th>
            <th scope="col">Pay</th>
            <th scope="col">Posted</th>
            <th scope="col"><span className="sr-only">Save job</span></th>
            <th scope="col"><span className="sr-only">View job</span></th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => {
            const employer = job.externalCompanyName || job.company?.name || "Employer";
            const location = [job.city, job.region, job.country].filter(Boolean).join(", ");
            return (
              <tr key={job.slug}>
                <td data-label="Trade"><span className="zh-jobs-trade">{job.trade?.name || "Skilled Trade"}</span></td>
                <td data-label="Job title">
                  <strong className="zh-jobs-title"><Link href={"/jobs/" + job.slug}>{job.title}</Link></strong>
                  {job.tier === "PREMIUM" ? <small className="zh-jobs-tier">Premium listing</small> : job.tier === "FEATURED" ? <small className="zh-jobs-tier">Featured listing</small> : null}
                </td>
                <td data-label="Employer"><span className="zh-jobs-employer">{employer}</span>{job.source ? <small className="zh-jobs-source">Source: {job.source === "YUBHUB" ? "YubHub" : job.source}</small> : null}</td>
                <td data-label="Location">{location || "Location not listed"}</td>
                <td data-label="Employment">{titleCaseEnum(job.employmentType)}</td>
                <td data-label="Work mode">{titleCaseEnum(job.locationType)}</td>
                <td data-label="Pay"><strong className="zh-jobs-pay">{salaryRange(job.salaryMin, job.salaryMax, job.salaryCurrency, job.salaryType)}</strong></td>
                <td data-label="Posted">{formatDate(job.postedAt)}</td>
                <td data-label="Save"><SaveJobButton slug={job.slug} initialSaved={saved.has(job.slug)} /></td>
                <td data-label="Action"><Link className="zh-jobs-view" href={"/jobs/" + job.slug}>View role <span aria-hidden="true">→</span></Link></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
