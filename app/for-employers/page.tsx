import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Hire Skilled Tradespeople | Employer Recruitment",
  description: "List your company, publish skilled-trade job vacancies and upload business certificates on ZibaHub.",
  path: "/for-employers",
});

export default function ForEmployersPage() {
  return (
    <main className="shell page">
      <h1 className="page-title">Hire skilled tradespeople with ZibaHub</h1>
      <p>Create one employer account to publish your company page, post standard vacancies and manage candidates across electrical, HVAC, plumbing, welding, construction and related trades.</p>
      <section className="card">
        <h2>Start hiring in a few steps</h2>
        <ol>
          <li>Create a separate employer account and verify its email address.</li>
          <li>Complete your company profile and upload optional certificates, licences, insurance or registration papers.</li>
          <li>Pay the one-time company listing fee through secure checkout.</li>
          <li>Your company page and valid pending jobs publish automatically after payment confirmation. No manual approval queue.</li>
          <li>Post standard jobs for free. Choose Featured or Premium for individual vacancies when extra visibility is useful.</li>
        </ol>
        <p><Link className="btn btn-amber" href="/post-job">Get started</Link> <Link href="/pricing">View employer pricing</Link></p>
      </section>
      <section>
        <h2>What to include in a strong vacancy</h2>
        <ul>
          <li>Exact trade, job title, work location and employment type.</li>
          <li>Required experience, licences, tickets or certifications for that jurisdiction.</li>
          <li>Pay range and pay period where possible, plus hours, overtime and travel expectations.</li>
          <li>Clear responsibilities, safety expectations and a working application destination.</li>
        </ul>
      </section>
    </main>
  );
}
