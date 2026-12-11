import Link from "next/link";
import { ApiForm } from "@/components/forms/ApiForm";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Contact ZibaHub Support",
  description: "Contact ZibaHub about job listings, candidate accounts, employer accounts, billing or safety concerns.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <div className="shell page prose">
      <p className="kicker jobs-kicker">ZibaHub support</p>
      <h1 className="page-title">Contact ZibaHub</h1>
      <p>Send a support request about jobs, your account, employer recruitment, billing or a safety concern. Do not include passwords, payment-card details or sensitive identity documents.</p>
      <section className="card">
        <h2>Send a support request</h2>
        <ApiForm action="/api/support" submitLabel="Send support request">
          <label htmlFor="support-name">Your name</label>
          <input id="support-name" name="name" required minLength={2} maxLength={80} autoComplete="name" />
          <label htmlFor="support-email">Email for our reply</label>
          <input id="support-email" name="email" type="email" required maxLength={254} autoComplete="email" />
          <label htmlFor="support-topic">What do you need help with?</label>
          <select id="support-topic" name="topic" defaultValue="other" required>
            <option value="jobs">Job listing or application</option>
            <option value="candidate-account">Candidate account</option>
            <option value="employer-account">Employer account or job posting</option>
            <option value="billing">Billing or payment</option>
            <option value="safety-report">Report a suspicious listing or safety concern</option>
            <option value="other">Something else</option>
          </select>
          <label htmlFor="support-message">Message</label>
          <textarea id="support-message" name="message" rows={6} minLength={20} maxLength={4000} required />
          <div aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0, 0, 0, 0)" }}>
            <label htmlFor="support-website">Leave this field empty</label>
            <input id="support-website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
        </ApiForm>
        <p>Support messages are rate-limited to reduce spam. If the form is unavailable, use the <Link href="/help">Help Centre</Link> for account and listing guidance.</p>
      </section>
      <section className="card">
        <h2>Job seekers</h2>
        <p>For third-party vacancies, verify the job and application instructions with the original employer or source.</p>
      </section>
      <section className="card">
        <h2>Employers</h2>
        <p>For company profiles, job submissions and featured listings, review the <Link href="/for-employers">Employer Guide</Link> and <Link href="/pricing">Pricing</Link>.</p>
      </section>
    </div>
  );
}
