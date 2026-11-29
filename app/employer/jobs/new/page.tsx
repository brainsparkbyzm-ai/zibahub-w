import { requirePageRole } from "@/lib/page-auth";
import { publishedTrades } from "@/services/content";
import { JobForm } from "@/features/jobs/JobForm";
export default async function NewJobPage() {
  await requirePageRole(["EMPLOYER", "ADMIN"], "/employer/jobs/new");
  const trades = await publishedTrades().catch(() => []);
  return <div className="shell page employer-job-new"><h1 className="page-title">Post a job</h1><JobForm action="/api/employer/jobs" trades={trades} /></div>;
}
