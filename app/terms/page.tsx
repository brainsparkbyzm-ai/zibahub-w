import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Terms of Use",
  description: "Terms for using ZibaHub job listings, career resources, employer profiles and paid visibility features.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <div className="shell page prose">
      <p className="kicker jobs-kicker">Legal information</p>
      <h1 className="page-title">Terms of Use</h1>
      <p><strong>Last updated: 4 December 2026</strong></p>
      <p>These terms describe basic expectations for using ZibaHub. They are a publication draft and should be reviewed by the site operator and qualified legal counsel before being treated as final binding terms.</p>
      <h2>Using ZibaHub</h2>
      <p>You agree to use the service lawfully and not to interfere with its operation, security or other users. You are responsible for keeping your account credentials secure and for activity carried out through your account.</p>
      <h2>Job listings and third-party sources</h2>
      <p>ZibaHub may display vacancies supplied by employers or external job-data sources. Listings can change, expire or be removed without notice. We do not guarantee that a vacancy remains available, that its details are complete or that an employer will respond. Check important details with the employer and follow the application instructions on the listing.</p>
      <h2>Employer responsibilities</h2>
      <p>Employers must provide accurate company and vacancy information, have the right to publish the material they submit, and keep application destinations current. Misleading, discriminatory, unlawful, duplicate or fraudulent listings may be rejected or removed.</p>
      <h2>Accounts and content</h2>
      <p>You must provide information that is accurate to the best of your knowledge. You retain responsibility for content you submit and must not upload content that infringes another person's rights or violates applicable law. ZibaHub may moderate or remove content that breaches these terms or creates risk to users or the service.</p>
      <h2>Paid features</h2>
      <p>Prices, currencies, eligibility and the scope of any paid visibility feature are shown on the relevant pricing and checkout screens. A payment is subject to the terms displayed at checkout and the payment provider's applicable terms. Do not assume a paid placement guarantees clicks, applications, interviews or hiring outcomes.</p>
      <h2>Career information</h2>
      <p>Salary information, guides, training details and other career resources are provided for general information. They are not a guarantee of earnings, employment, certification, licensing or professional outcomes. Verify requirements with the relevant employer, training provider or regulator.</p>
      <h2>Availability and liability</h2>
      <p>We aim to keep the service useful and available, but features may change or be interrupted. To the extent permitted by applicable law, ZibaHub does not warrant that the service or third-party listings will be uninterrupted, error-free, complete or suitable for every purpose. Nothing in these terms excludes rights or liability that cannot lawfully be excluded.</p>
      <h2>Changes and contact</h2>
      <p>These terms may be updated as the platform changes. Continued use after updated terms are published may be subject to the revised terms where permitted by law. For general assistance, visit the <a href="/help">Help Centre</a> or <a href="/contact">Contact page</a>.</p>
      <p><strong>Operator review required:</strong> Before launch as final terms, add and verify the contracting legal entity, business address, governing law, dispute process, cancellation/refund rules, subscription rules if applicable, intellectual-property terms and any required local consumer notices.</p>
    </div>
  );
}
