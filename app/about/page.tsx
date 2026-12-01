import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "About ZibaHub",
  description: "Learn about ZibaHub, a skilled-trades careers platform for jobs, apprenticeships, training, salaries and employer hiring.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <main className="shell page prose">
      <p className="kicker jobs-kicker">About ZibaHub</p>
      <h1 className="page-title">A clearer place to explore skilled-trade careers</h1>
      <p>ZibaHub is an online careers platform focused on skilled trades and the people and employers who work across them. It brings job listings, employer-submitted vacancies, apprenticeships, training, salary information, career guides and practical tools into one place.</p>
      <h2>For candidates</h2>
      <p>Explore roles by trade and location, review the details supplied with each vacancy, save opportunities, create job alerts and follow the application instructions shown on the listing. Some vacancies are hosted by third-party sources, so applications may continue on the original employer or job-board website.</p>
      <h2>For employers</h2>
      <p>Employers can create a company profile and submit genuine vacancies for review. Company profiles and job posts may require approval before they appear publicly. Free job submission is available, with optional one-time Featured and Premium visibility upgrades for eligible published jobs.</p>
      <h2>Markets and coverage</h2>
      <p>ZibaHub supports employer job submissions across the United States, United Kingdom, Canada, Germany, France, the Netherlands, Ireland, Spain and Italy. The number of live vacancies in each market depends on verified employer submissions and authorised job-data sources; availability can vary by country and trade.</p>
      <h2>Our approach</h2>
      <ul>
        <li>Make job locations, pay details and application routes clear when the source provides them.</li>
        <li>Keep employer-submitted profiles and vacancies subject to review.</li>
        <li>Link candidates to the original application destination where required.</li>
        <li>Do not promise employment, interviews or outcomes from using the platform.</li>
      </ul>
      <p><Link href="/jobs">Explore jobs</Link> · <Link href="/for-employers">Employer information</Link> · <Link href="/help">Help and FAQs</Link></p>
    </main>
  );
}
