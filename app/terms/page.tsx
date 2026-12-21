import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Terms of Use",
  description: "Terms governing candidate, employer and visitor use of the ZibaHub careers platform.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <div className="shell page prose" style={{ maxWidth: 860 }}>
      <p className="kicker jobs-kicker">ZibaHub policies</p>
      <h1 className="page-title">Terms of use</h1>
      <p><strong>Last updated: 20 December 2026</strong></p>
      <p>These terms describe the basic rules for using ZibaHub. By accessing the platform, creating an account or submitting content, you agree to use the service lawfully and responsibly. If you do not agree, do not use the account or submission features.</p>
      <h2>What ZibaHub provides</h2>
      <p>ZibaHub is a careers marketplace and information platform for skilled trades. It provides job listings, employer profiles, applications, apprenticeships, training information, salary information, career resources and related tools. The platform is not an employer and is not a party to an employment agreement between a candidate and an employer.</p>
      <h2>Accounts and security</h2>
      <ul>
        <li>Provide accurate account and company information and keep it up to date.</li>
        <li>Keep passwords, sign-in links and session access private.</li>
        <li>Use your own account and do not impersonate another person or organisation.</li>
        <li>Tell us through the <Link href="/contact">Contact page</Link> if you suspect unauthorised account use.</li>
        <li>We may restrict access where an account is suspended, compromised or used in breach of these terms.</li>
      </ul>
      <h2>Candidate responsibilities</h2>
      <p>Candidates are responsible for the accuracy of profile information, resumes and application materials they submit. Review job requirements, pay, location, employer identity and application destinations before applying. A listing does not guarantee that a vacancy remains open or that an employer will contact, interview or hire an applicant.</p>
      <h2>Employer responsibilities</h2>
      <p>Employers must be authorised to represent the organisation and submit genuine, accurate and lawful vacancies. Posts must not be misleading, discriminatory, fraudulent, unlawful or designed to collect sensitive information improperly. Employers are responsible for their hiring decisions, workplace conditions, licences and legal obligations. Company profiles and vacancies may be reviewed, delayed, rejected or removed.</p>
      <h2>Content and acceptable use</h2>
      <p>Do not upload malware, bypass security controls, scrape or overload the service, probe accounts or APIs without permission, misuse personal information, submit false reports or interfere with another user's access. Do not post content that infringes rights or violates applicable law. You must have the rights needed to submit text, images, logos and other materials.</p>
      <p>You retain rights you already hold in submitted content. You give ZibaHub permission to host, process, review and display that content as needed to operate the service and the features you choose, including publishing approved public job or company information.</p>
      <h2>Third-party listings, affiliate links and sponsored placements</h2>
      <p>Some opportunities and links are provided by third parties. ZibaHub does not control every external website, employer, vacancy, course, product or payment provider. Verify important details with the original provider and review its terms and privacy notice before continuing. External links are not a guarantee or endorsement of the external service.</p>
      <p>Some links to tools, workwear, equipment, training or other products may be affiliate links. If you make a qualifying purchase or take another eligible action through such a link, ZibaHub may receive a commission or referral fee at no extra cost to you. Where a product page includes an affiliate merchant link, a disclosure is shown near that link. See our <Link href="/affiliate-disclosure">Affiliate Disclosure</Link> for details.</p>
      <p>Paid advertising and sponsored content or placements are identified as Sponsored or Advertising where published. Payment does not guarantee an editorial recommendation, positive review or employment outcome.</p>
      <h2>Fees, subscriptions and payments</h2>
      <p>Standard candidate job search is free. Employers may pay for company listings, job promotions, featured employer profiles, sponsored training placements or sponsored editorial submissions. The available products, local currency, duration and price are shown before checkout. Paid placement does not guarantee views, applicants, interviews or hires.</p>
      <p>Recruiter memberships are recurring monthly subscriptions. The monthly price, included Featured job credits and renewal terms are shown before the customer confirms checkout. A subscription renews automatically until cancelled through the Stripe billing portal or by contacting support. Cancellation stops future renewals; access and unused benefits remain subject to the period and package rules shown at purchase. Any refund or cancellation rights required by applicable law remain unaffected.</p>
      <p>One-off payments are charged once for the product shown. A payment is treated as complete only after confirmation from the payment provider. Company/job visibility, monthly credits and sponsored placement entitlements activate only after verified payment confirmation. Sponsored articles and training courses still require editorial or content moderation; payment does not guarantee acceptance or publication.</p>
      <h2>Moderation and availability</h2>
      <p>We may review, limit, suspend or remove accounts, listings or content to protect users, investigate reports, enforce these terms or comply with law. We work to keep the platform available but do not promise uninterrupted access, error-free operation or that every feature will always be available.</p>
      <h2>Disclaimers</h2>
      <p>Job, salary, training and career information is provided for general information and may be incomplete, delayed or supplied by third parties. Verify material facts independently. To the extent allowed by applicable law, ZibaHub does not guarantee employment outcomes or the accuracy or continued availability of third-party opportunities. Nothing here excludes a right that cannot lawfully be excluded.</p>
      <h2>Updates and contact</h2>
      <p>We may update these terms as the platform changes. The date above indicates the latest revision. For questions, use the <Link href="/contact">Contact page</Link>. Read the <Link href="/privacy">Privacy notice</Link> for information about data handling.</p>
    </div>
  );
}
