import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Privacy Policy",
  description: "Read how ZibaHub handles information when visitors browse jobs, create accounts and use employer and career features.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <div className="shell page prose">
      <p className="kicker jobs-kicker">Legal information</p>
      <h1 className="page-title">Privacy Policy</h1>
      <p><strong>Last updated: 4 December 2026</strong></p>
      <p>This page explains, at a general level, how information may be handled when you use ZibaHub. The final policy must be reviewed against the site's actual hosting, analytics, email, payment and advertising providers and the laws that apply to its operator.</p>
      <h2>Information you provide</h2>
      <p>Depending on the features you use, you may provide account and profile details, job preferences, saved jobs, employer and company information, vacancy details, newsletter preferences and information submitted through platform forms.</p>
      <h2>Information collected when you use the site</h2>
      <p>Our systems and service providers may process technical information such as device and browser details, IP address, log data, security events and pages or features requested. Cookies or similar technologies may be used where enabled for essential operation, preferences, analytics or advertising.</p>
      <h2>How information is used</h2>
      <ul>
        <li>To operate accounts, job search, applications links, employer listings and platform features.</li>
        <li>To provide requested messages, alerts and service communications.</li>
        <li>To maintain security, prevent abuse, troubleshoot and improve the service.</li>
        <li>To process payments through payment providers when you purchase an eligible service.</li>
        <li>To meet applicable legal obligations.</li>
      </ul>
      <h2>Sharing and service providers</h2>
      <p>Information may be processed by providers that support hosting, databases, email delivery, payment processing, analytics, security or advertising. Job details and application links may also direct you to third-party websites. Those websites operate under their own privacy policies.</p>
      <h2>Retention and security</h2>
      <p>Information should be retained only for as long as needed for the purposes described above or as required by law. Reasonable technical and organisational safeguards are used, but no internet service can guarantee absolute security.</p>
      <h2>Your choices and rights</h2>
      <p>Depending on your location, you may have rights to access, correct, delete, restrict or object to certain processing, or withdraw consent where processing relies on consent. You may also manage account information and communication preferences through available account features. Applicable rights and response procedures depend on the laws governing your request.</p>
      <h2>Children</h2>
      <p>ZibaHub is intended for people seeking employment and employers. It is not designed for children to create accounts or submit personal information.</p>
      <h2>Changes and contact</h2>
      <p>This policy may be updated as the service and its providers change. For general assistance, visit the <a href="/help">Help Centre</a> or the <a href="/contact">Contact page</a>.</p>
      <p><strong>Operator review required:</strong> Before relying on this as the final legal policy, the site operator should add the legal entity name, business address, privacy contact, actual cookie/analytics/advertising disclosures, retention periods and jurisdiction-specific rights and notices.</p>
    </div>
  );
}
