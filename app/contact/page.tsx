import Link from "next/link";
import { ApiForm } from "@/components/forms/ApiForm";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Contact ZibaHub",
  description: "Contact ZibaHub for help with jobs, candidate accounts, employer accounts, billing or a safety report.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <main className="shell page prose" style={{ maxWidth: 760 }}>
      <p className="kicker jobs-kicker">ZibaHub support</p>
      <h1 className="page-title">Contact our support team</h1>
      <p>
        Send a message about a job listing, your candidate or employer account,
        billing, or a safety concern. Do not include passwords, payment-card
        details or other sensitive account information.
      </p>
      <ApiForm action="/api/support" submitLabel="Send message">
        <label>
          Your name
          <input name="name" type="text" autoComplete="name" minLength={2} maxLength={80} required />
        </label>
        <label>
          Email address
          <input name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
        <label>
          What can we help with?
          <select name="topic" defaultValue="jobs" required>
            <option value="jobs">Job listing or application</option>
            <option value="candidate-account">Candidate account</option>
            <option value="employer-account">Employer account</option>
            <option value="billing">Billing or payments</option>
            <option value="safety-report">Safety or suspicious listing report</option>
            <option value="other">Something else</option>
          </select>
        </label>
        <label>
          Message
          <textarea name="message" minLength={20} maxLength={4000} rows={7} required />
        </label>
        <div aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0, 0, 0, 0)" }}>
          <label>
            Leave this field empty
            <input name="website" type="text" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      </ApiForm>
      <p>
        For general questions, visit the <Link href="/help">Help Centre</Link>.
        Employers can also review our <Link href="/for-employers">employer guide</Link>.
      </p>
    </main>
  );
}
