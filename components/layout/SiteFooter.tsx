import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="zh-footer">
      <FooterCol title="Job Markets" links={[
        ["United States", "/jobs-in-usa"], ["Canada", "/jobs-in-canada"],
        ["United Kingdom", "/jobs-in-uk"], ["Germany", "/jobs-in-germany"],
        ["France", "/jobs-in-france"], ["Netherlands", "/jobs-in-netherlands"],
      ]} />
      <FooterCol title="Trade Directory" links={[
        ["Electricians", "/trades/electrician"], ["HVAC Technicians", "/trades/hvac-technician"],
        ["Plumbers", "/trades/plumber"], ["Welders", "/trades/welder"],
        ["Carpenters", "/trades/carpenter"], ["Heavy Equipment", "/trades/heavy-equipment-operator"],
      ]} />
      <FooterCol title="Career Tools" links={[
        ["Salary Calculator", "/calculators"], ["Trade Certifications", "/training"],
        ["Apprenticeships", "/apprenticeships"], ["Resume Builder", "/dashboard/profile"],
        ["Employer Directory", "/employers"],
      ]} />
      <FooterCol title="Company" links={[
        ["About Us", "/about"], ["Careers", "/jobs"], ["Contact Support", "/contact"],
        ["Privacy Policy", "/privacy"], ["Terms of Service", "/terms"],
      ]} />
      <div className="zh-footer-meta">
        <small>© {new Date().getFullYear()} ZibaHub. All rights reserved.</small>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <nav className="zh-foot-col" aria-label={title}>
      <strong>{title}</strong>
      {links.map(([label, href]) => <Link key={label} href={href}>{label}</Link>)}
    </nav>
  );
}
