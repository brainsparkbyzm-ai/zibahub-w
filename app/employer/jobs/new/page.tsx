import Link from "next/link";
import { publishedTrades } from "@/services/content";
import { JobForm } from "@/features/jobs/JobForm";

export const metadata = { title: "Post a Skilled Trade Job | ZibaHub", robots: { index: false, follow: true } };

export default async function NewJobPage() {
  const trades = await publishedTrades().catch(() => []);
  return (
    <div className="zh-post-job-page">
      <header className="zh-post-job-hero">
        <div><p className="kicker">Home / Employers / Post a Job</p><h1>Post a <em>Skilled Trade Job</em></h1><p>Reach tradespeople across our supported markets. Complete the details below and submit your vacancy for review.</p><div className="zh-post-job-tags"><span>Trade-focused roles</span><span>Employer workspace</span><span>Review before publication</span></div></div>
      </header>
      <div className="shell page">
        <div className="zh-post-job-intro"><Link href="/employer">← Employer dashboard</Link><p>Complete the five steps to prepare and submit your job listing. You can review the information before sending it for moderation.</p></div>
        <JobForm action="/api/employer/jobs" trades={trades} />
      </div>
    </div>
  );
}
