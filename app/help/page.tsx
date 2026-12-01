import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Help Centre & FAQs",
  description: "Answers about finding skilled-trade jobs, applying, employer job posts, paid visibility, job alerts and ZibaHub accounts.",
  path: "/help",
});

const faqs = [
  ["How do I apply for a job?", "Open the vacancy and follow its application instructions. Some listings link to the original employer or job-board website; others may offer an application flow on ZibaHub when enabled."],
  ["How can an employer post a vacancy?", "Create an employer account, complete your company profile and submit a genuine vacancy with its trade, location, employment details and working application route. Company profiles and vacancies may be reviewed before publication."],
  ["Is job posting free?", "Employers can submit a standard job for free. Featured and Premium are optional one-time visibility upgrades for eligible jobs after the company profile and vacancy have been approved and published."],
  ["Where can I see current employer prices?", "Current configured prices are shown on the public pricing page and again in the checkout flow. The checkout amount and currency are the values submitted for payment."],
  ["Are all country pages guaranteed to have live vacancies?", "No. Country pages are available for browsing, but live vacancy counts depend on authorised data sources and employer submissions. Check the country and trade filters for current listings."],
  ["How do job alerts work?", "Signed-in candidates can create and manage job alerts from the alerts area of their dashboard, where available frequency options are shown."],
  ["How do I reset my password?", "Use the Forgot password link on the sign-in page and follow the instructions sent to your account email. If email delivery is unavailable, the site will report that rather than claiming a message was sent."],
  ["Who verifies third-party job listings?", "ZibaHub displays source information and application destinations where available, but third-party vacancies can change or close on the original source. Confirm the role, requirements and availability with the employer before applying."],
];

export default function HelpPage() {
  return (
    <main className="shell page prose">
      <p className="kicker jobs-kicker">ZibaHub support</p>
      <h1 className="page-title">Help centre and frequently asked questions</h1>
      <p>Quick answers for candidates and employers using ZibaHub.</p>
      {faqs.map(([question, answer]) => (
        <section key={question} className="card">
          <h2>{question}</h2>
          <p>{answer}</p>
        </section>
      ))}
      <p><Link href="/sign-in">Sign in</Link> · <Link href="/sign-up">Create an account</Link> · <Link href="/pricing">Employer pricing</Link> · <Link href="/for-employers">Employer guide</Link></p>
    </main>
  );
}
