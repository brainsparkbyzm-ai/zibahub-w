import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { redirect } from "next/navigation";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Post a Job or Find Work",
  description: "Separate candidate sign-in and employer registration. Employers can list skilled-trade vacancies and company documents on ZibaHub.",
  path: "/post-job",
});

export default async function PostJobEntryPage() {
  const user = await getCurrentUser();
  if (user?.role === "EMPLOYER" && !user.emailVerifiedAt) redirect("/verify-email");
  if (user?.role === "EMPLOYER") redirect("/employer/jobs/new");
  if (user?.role === "ADMIN") redirect("/employer/jobs/new");

  return (
    <main className="shell page" style={{ maxWidth: 1040 }}>
      <header className="jobs-hero">
        <div className="jobs-hero-copy">
          <p className="kicker jobs-kicker">ZibaHub · Skilled trades marketplace</p>
          <h1 className="page-title">What would you like to do?</h1>
          <p className="jobs-intro">Candidates and employers have separate workspaces, with one simple starting page.</p>
        </div>
      </header>
      <div className="pricing-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))" }}>
        <section className="card" style={{ display: "grid", alignContent: "start", gap: 12 }}>
          <p className="kicker">For candidates</p>
          <h2>Find your next job</h2>
          <p>Search skilled-trade roles, save vacancies, manage applications and build your candidate profile.</p>
          <Link className="btn btn-ghost" href="/sign-in">Candidate sign in</Link>
          <Link href="/sign-up?role=USER">Create candidate account</Link>
          {user?.role === "USER" ? <p>You are currently signed in as a candidate. Your candidate account remains separate from employer tools.</p> : null}
        </section>
        <section className="card" style={{ display: "grid", alignContent: "start", gap: 12 }}>
          <p className="kicker">For companies & recruiters</p>
          <h2>Post a job</h2>
          <p>Create your company listing, add vacancies, upload licences and certificates, and promote high-paying jobs as Featured or Premium.</p>
          <Link className="btn btn-amber" href="/sign-up?role=EMPLOYER">Create employer account</Link>
          <Link href="/sign-in">Already have an employer account? Sign in</Link>
          <p>Company listing is a one-time paid listing. Once payment is confirmed, your company and pending jobs publish automatically.</p>
          <Link href="/pricing">View employer pricing</Link>
        </section>
      </div>
    </main>
  );
}
