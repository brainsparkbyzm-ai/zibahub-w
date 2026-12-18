"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/jobs", label: "Jobs", icon: "briefcase" },
  { href: "/search", label: "Search", icon: "search" },
  { href: "/jobs/saved", label: "Saved", icon: "heart" },
  { href: "/dashboard", label: "Account", icon: "user" },
] as const;

export function BottomTabBar() {
  const pathname = usePathname();
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/employer") || pathname.startsWith("/admin")) return null;
  function active(href: string) {
    if (href === "/") return pathname === "/";
    if (href === "/jobs") return pathname === "/jobs" || (pathname.startsWith("/jobs/") && !pathname.startsWith("/jobs/saved"));
    if (href === "/jobs/saved") return pathname === "/jobs/saved";
    if (href === "/dashboard") return pathname.startsWith("/dashboard") || pathname.startsWith("/employer") || pathname.startsWith("/admin") || pathname === "/sign-in" || pathname === "/sign-up";
    return pathname === href || pathname.startsWith(href + "/");
  }
  return (
    <nav className="zh-bottom-tabs" aria-label="Mobile quick navigation">
      {items.map((item) => (
        <Link key={item.href} href={item.href} prefetch={item.href === "/jobs/saved" || item.href === "/dashboard" ? false : undefined} aria-current={active(item.href) ? "page" : undefined}>
          <TabIcon name={item.icon} />
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}

function TabIcon({ name }: { name: (typeof items)[number]["icon"] }) {
  const common = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  if (name === "home") return <svg {...common}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /></svg>;
  if (name === "briefcase") return <svg {...common}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" /></svg>;
  if (name === "search") return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
  if (name === "heart") return <svg {...common}><path d="M20.5 8.8c0 4.3-8.5 10-8.5 10s-8.5-5.7-8.5-10A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.5 2.2Z" /></svg>;
  return <svg {...common}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>;
}
