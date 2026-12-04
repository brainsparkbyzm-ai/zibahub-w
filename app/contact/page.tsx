import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Contact ZibaHub",
  description: "Get help using ZibaHub, finding jobs, managing an employer account or understanding job listings.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="shell page prose">
      <p className="kicker jobs-kicker">ZibaHub support</p>
      <h1 className="page-title">Contact ZibaHub</h1>
      <p>Need help with jobs, your account or an employer vacancy? Start with the support information below.</p>
      <section className="card">
        <h2>Job seekers</h2>
        <p>For help finding, saving or understanding a vacancy, visit the <Link href="/help">Help Centre</Link>. For third-party listings, use the application destination shown on the original listing and confirm the vacancy is still open.</p>
      </section>
      <section className="card">
        <h2>Employers</h2>
        <p>For company profiles, job submissions and featured listings, review the <Link href="/for-employers">Employer Guide</Link> and <Link href="/pricing">Pricing</Link>.</p>
      </section>
      <section className="card">
        <h2>Account and website questions</h2>
        <p>For sign-in and account questions, visit the <Link href="/help">Help Centre</Link> or use the account options on the <Link href="/sign-in">Sign In</Link> page.</p>
      </section>
      <p>When contacting a vacancy's employer, use the contact details provided on that employer's original job advertisement. ZibaHub does not claim to represent the employers advertising third-party vacancies.</p>
    </div>
  );
}
