"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/jobs", label: "Jobs" },
  { href: "/industries", label: "Industries" },
  { href: "/trades", label: "Trades" },
  { href: "/apprenticeships", label: "Apprenticeships" },
  { href: "/salaries", label: "Salaries" },
  { href: "/training", label: "Training" },
  { href: "/guides", label: "Guides" },
];

export function PrimaryNav() {
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href
    || (pathname.startsWith(`${href}/`) && !(href === "/jobs" && pathname.startsWith("/jobs/saved")));
  return (
    <nav className="zh-nav-links zh-primary-nav" aria-label="Primary">
      {links.map((item) => (
        <Link key={item.href} href={item.href} aria-current={isActive(item.href) ? "page" : undefined}>{item.label}</Link>
      ))}
    </nav>
  );
}
