import Link from "next/link";
import { LogoMark, Wordmark } from "@/components/brand/Logo";
import { MarketSwitcher } from "@/components/layout/MarketSwitcher";
import { FooterNewsletter } from "@/components/layout/FooterNewsletter";

const groups = [
  {
    title: "Job Markets",
    links: [
      ["USA Jobs", "/jobs-in-usa"], ["UK Jobs", "/jobs-in-uk"], ["Canada Jobs", "/jobs-in-canada"],
      ["Germany Jobs", "/jobs-in-germany"], ["France Jobs", "/jobs-in-france"],
      ["Australia Jobs", "/jobs-in-australia"], ["New Zealand Jobs", "/jobs-in-new-zealand"],
      ["North Bay, Ontario Jobs", "/jobs-in-north-bay-ontario"],
      ["Newfoundland and Labrador Jobs", "/jobs-in-newfoundland-labrador"],
    ],
  },
  {
    title: "Trade Directory",
    links: [
      ["All Trades", "/trades"], ["Electrician", "/jobs?q=Electrician"], ["HVAC Technician", "/jobs?q=HVAC"],
      ["Plumber", "/jobs?q=Plumber"], ["Welder", "/jobs?q=Welder"], ["Carpenter", "/jobs?q=Carpenter"],
      ["Construction", "/jobs?q=Construction"],
    ],
  },
  {
    title: "Employers & Industries",
    links: [
      ["Employers", "/employers"], ["For Employers", "/for-employers"], ["Post a Job", "/employer/jobs/new"],
      ["Pricing", "/pricing"], ["Industries", "/industries"], ["Hospitality Jobs", "/jobs?sector=hotels"],
      ["Grocery Jobs", "/jobs?sector=grocery"], ["Fitness & Trainer Jobs", "/jobs?sector=trainers"],
    ],
  },
  {
    title: "Career Tools",
    links: [
      ["Salary Explorer", "/salaries"], ["Trade Calculators", "/calculators"], ["Trade Tools & Workwear", "/tools"],
      ["Apprenticeships", "/apprenticeships"], ["Training Finder", "/training"], ["Saved Jobs", "/jobs/saved"],
    ],
  },
  {
    title: "Company + Guides",
    links: [
      ["About ZibaHub", "/about"], ["Career Guides", "/guides"], ["Articles", "/articles"],
      ["Write for ZibaHub", "/sponsored"], ["Affiliate disclosure", "/affiliate-disclosure"], ["Help & FAQs", "/help"], ["Contact", "/contact"],
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="zh-footer">
      <div className="zh-footer-brand">
        <Link href="/" className="zh-brand">
          <LogoMark size={38} />
          <Wordmark tagline={false} />
        </Link>
        <span className="zh-footer-tagline">Skilled trades. Brighter futures.</span>
      </div>
      {groups.map((group) => (
        <details className="zh-foot-col" key={group.title} open>
          <summary>{group.title}</summary>
          {group.links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              prefetch={href === "/employer/jobs/new" || href === "/jobs/saved" ? false : undefined}
            >
              {label}
            </Link>
          ))}
        </details>
      ))}
      <FooterNewsletter />
      <div className="zh-footer-meta">
        <div className="zh-footer-market">
          <span>Explore your market</span>
          <MarketSwitcher compact />
        </div>
        <div className="zh-footer-legal">
          <small>© {new Date().getFullYear()} ZibaHub. All rights reserved.</small>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </div>
    </footer>
  );
}
