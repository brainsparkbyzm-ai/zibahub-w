import Link from "next/link";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Privacy Notice",
  description: "How ZibaHub handles account, profile, application, employer and technical information.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className="shell page prose" style={{ maxWidth: 860 }}>
      <p className="kicker jobs-kicker">ZibaHub policies</p>
      <h1 className="page-title">Privacy notice</h1>
      <p><strong>Last updated: 22 December 2026</strong></p>
      <p>This notice describes the main categories of information ZibaHub may process when candidates, employers and visitors use the careers platform. It does not replace privacy rights that apply under the laws of your country.</p>
      <h2>Information we process</h2>
      <ul>
        <li><strong>Account details:</strong> name, email address, password hash, account role, status and email-verification state.</li>
        <li><strong>Candidate profile:</strong> optional phone, headline, biography, location, experience, skills, trade preference and resume link you provide.</li>
        <li><strong>Employer information:</strong> company name, website, logo link, description, location, size and submitted job details.</li>
        <li><strong>Career activity:</strong> applications, cover letters, saved jobs, alerts, notifications, reports and preferences linked to an account.</li>
        <li><strong>Technical and security data:</strong> session records, expiry, limited user-agent details, one-way IP fingerprints, audit events and request-security signals.</li>
        <li><strong>Messages and payments:</strong> support messages and payment status or transaction references returned by payment providers.</li>
      </ul>
      <h2>How we use information</h2>
      <p>We use information to create and secure accounts, operate candidate and employer features, display vacancies and profiles, process applications, deliver requested alerts and notifications, respond to support requests, administer payments, prevent abuse, investigate reports and maintain platform reliability.</p>
      <h2>Passwords and session security</h2>
      <p>Passwords are stored as hashes, not readable passwords. Authentication uses protected session cookies and server-side session records. Password-reset and email-verification tokens are stored as hashes. We also apply access controls, request limits and security logging; no online service can guarantee absolute security.</p>
      <h2>Applications and public information</h2>
      <p>Candidate profile details and application materials may be made available to the relevant employer when needed to operate an application or hiring feature. Approved company profiles, job listings and other content marked public may be visible to visitors and search engines. Review information before publishing or submitting it.</p>
      <p>Some job listings come from third-party sources or link to an employer's external application website. When you follow such a link, the provider's own privacy notice and practices apply.</p>
      <h2>Service providers and sharing</h2>
      <p>We use providers for hosting and database services, transactional email, payment processing and job information. They process information needed to provide those services under their own terms and applicable safeguards. We do not publish passwords, session tokens or payment-card details in public profiles.</p>
      <p>Information may also be disclosed when necessary to respond to lawful requests, protect users or the platform, investigate suspected abuse or enforce platform terms.</p>
      <h2>Cookies</h2>
      <p>ZibaHub uses an essential HTTP-only session cookie to keep signed-in users authenticated and protect account areas. It is not intended for advertising. Disabling essential cookies may prevent sign-in features from working.</p>
      <h2>Advertising and third-party technologies</h2>
      <p>ZibaHub is preparing to use Google AdSense to display advertising after Google has reviewed and approved the site. When advertisements are served, Google and other advertising partners may use cookies, web beacons, IP addresses, device identifiers or similar technologies to collect information about visits, deliver and measure ads, limit repeated impressions, detect invalid activity and, where permitted, personalize advertising. Third parties may place and read cookies in a visitor's browser or use web beacons, IP addresses and similar identifiers as a result of ad serving on ZibaHub.</p>
      <p>Where personalized advertising is enabled and permitted, Google and its partners may use information about a visitor's previous visits to ZibaHub and other websites to select ads. Visitors can manage personalized advertising in <a href="https://adssettings.google.com/" rel="noopener noreferrer">Google Ads Settings</a> and read <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer">how Google uses data on partner sites and apps</a>. Google's use of data is also subject to Google's own privacy information and controls.</p>
      <p>For visitors in the European Economic Area, the United Kingdom and Switzerland, ZibaHub will use a Google-certified consent management platform that integrates with the IAB Transparency and Consent Framework before requesting personalized ads where required by Google's publisher policies. The consent experience will identify the relevant consent provider and advertising technology partners, explain the available choices and provide a way to change or withdraw consent. Until the required consent setup is active, ZibaHub will not enable personalized advertising for visitors in those regions.</p>
      <h2>Retention and your choices</h2>
      <p>Account and activity information is retained while needed to provide the service, maintain account security, resolve disputes and meet applicable obligations. Specific retention periods depend on record type and operational or legal requirements. You may request access, correction or deletion by contacting us; some records may need to be retained where the law permits or requires it.</p>
      <p>You can update profile information through your account where those controls are available. Do not include passwords, payment-card numbers or authentication links in support messages.</p>
      <h2>Changes and contact</h2>
      <p>We may update this notice when the platform or its data practices change. The date above indicates the latest revision. For a privacy question or request, use the <Link href="/contact">Contact page</Link>. See also our <Link href="/terms">Terms of use</Link>.</p>
    </div>
  );
}
