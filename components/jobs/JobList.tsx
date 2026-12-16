import { JobCard, type JobCardData } from "@/components/jobs/JobCard";

export function JobList({ jobs }: { jobs: JobCardData[] }) {
  return (
    <div className="list">
      {jobs.map((job) => <JobCard key={job.slug} job={job} />)}
    </div>
  );
}
