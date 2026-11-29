import Link from "next/link";
import { requirePageRole } from "@/lib/page-auth";
export default async function EmployerSettings() {
  const user = await requirePageRole(["EMPLOYER", "ADMIN"], "/employer");
  return (
    <div className="shell page">
      <h1 className="page-title">Employer settings</h1>
      <section className="card">
        <h2>Account</h2>
        <p>Signed in as <strong>{user?.email}</strong>.</p>
        <p>Manage your company information and public profile from the company page.</p>
        <Link className="btn-line" href="/employer/profile">Manage company profile</Link>
      </section>
      <section className="card">
        <h2>Sign-in and security</h2>
        <p>Use account settings to sign out of ZibaHub. Your employer access follows your account role.</p>
        <Link className="btn-line" href="/dashboard/settings">Account settings</Link>
      </section>
      <section className="card">
        <h2>Hiring tools</h2>
        <p>Manage job listings, applications, saved candidates and billing from your employer workspace.</p>
        <div className="action-row"><Link href="/employer/jobs">Jobs</Link><Link href="/employer/applications">Applications</Link><Link href="/employer/candidates">Candidates</Link><Link href="/employer/billing">Billing</Link></div>
      </section>
    </div>
  );
}
