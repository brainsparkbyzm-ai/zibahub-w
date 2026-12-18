"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type KeyboardEvent, type SyntheticEvent } from "react";

const menus = [
  {
    href: "/jobs",
    label: "Jobs",
    columns: [
      { title: "Browse opportunities", links: [["All jobs", "/jobs"], ["New in the last 7 days", "/jobs?posted=7"], ["Apprenticeships", "/apprenticeships"], ["Saved jobs", "/jobs/saved"]] },
      { title: "Job markets", links: [["USA", "/jobs-in-usa"], ["United Kingdom", "/jobs-in-uk"], ["Canada", "/jobs-in-canada"], ["Germany", "/jobs-in-germany"], ["France", "/jobs-in-france"], ["Australia", "/jobs-in-australia"], ["New Zealand", "/jobs-in-new-zealand"]] },
    ],
  },
  {
    href: "/industries",
    label: "Industries",
    columns: [
      { title: "Industry directories", links: [["All industries", "/industries"], ["Hotels & hospitality", "/jobs?sector=hotels"], ["Grocery & supermarket", "/jobs?sector=grocery"], ["Fitness & trainers", "/jobs?sector=trainers"]] },
      { title: "Specialist sectors", links: [["Engineering", "/jobs?sector=engineering"], ["Manufacturing", "/jobs?sector=manufacturing"], ["Warehouse & logistics", "/jobs?sector=warehousing"], ["Facilities & maintenance", "/jobs?sector=maintenance"], ["Industrial operations", "/jobs?sector=operations"]] },
    ],
  },
  {
    href: "/trades",
    label: "Trades",
    columns: [
      { title: "Popular trades", links: [["Electrician", "/jobs?q=Electrician"], ["Plumber", "/jobs?q=Plumber"], ["HVAC technician", "/jobs?q=HVAC"], ["Welder", "/jobs?q=Welder"], ["Carpenter", "/jobs?q=Carpenter"], ["Construction", "/jobs?q=Construction"]] },
      { title: "Explore careers", links: [["Trade directory", "/trades"], ["Heavy equipment", "/jobs?q=Heavy%20Equipment"], ["Industrial maintenance", "/jobs?q=Industrial%20Maintenance"], ["Career path finder", "/trades"]] },
    ],
  },
] as const;

const links = [
  { href: "/apprenticeships", label: "Apprenticeships" },
  { href: "/salaries", label: "Salaries" },
  { href: "/training", label: "Training" },
  { href: "/guides", label: "Guides" },
];

export function PrimaryNav() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const isActive = (href: string) => pathname === href
    || (pathname.startsWith(href + "/") && !(href === "/jobs" && pathname.startsWith("/jobs/saved")));
  const closeMenus = () => {
    navRef.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((item) => { item.open = false; });
  };
  useEffect(() => {
    closeMenus();
  }, [pathname]);
  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (target && !navRef.current?.contains(target)) {
        closeMenus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);
  function onMenuToggle(event: SyntheticEvent<HTMLDetailsElement>) {
    const current = event.currentTarget;
    if (!current.open) return;
    navRef.current?.querySelectorAll<HTMLDetailsElement>("details[open]").forEach((item) => {
      if (item !== current) item.open = false;
    });
  }
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Escape") return;
    const openMenu = navRef.current?.querySelector<HTMLDetailsElement>("details[open]");
    if (!openMenu) return;
    event.preventDefault();
    openMenu.open = false;
    openMenu.querySelector<HTMLElement>("summary")?.focus();
  }

  return (
    <nav ref={navRef} className="zh-nav-links zh-primary-nav" aria-label="Primary" onKeyDown={onKeyDown}>
      {menus.map((menu) => (
        <details className="zh-mega-item" key={menu.href} onToggle={onMenuToggle}>
          <summary aria-label={"Open " + menu.label + " menu"} aria-current={isActive(menu.href) ? "page" : undefined}>
            {menu.label}
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m5 7 5 5 5-5" /></svg>
          </summary>
          <div className="zh-mega-menu" role="region" aria-label={menu.label + " links"}>
            {menu.columns.map((column) => (
              <div className="zh-mega-column" key={column.title}>
                <strong>{column.title}</strong>
                {column.links.map(([label, href]) => (
                  <Link
                    key={href + label}
                    href={href}
                    prefetch={href === "/jobs/saved" ? false : undefined}
                    onClick={closeMenus}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </details>
      ))}
      {links.map((item) => (
        <Link key={item.href} href={item.href} aria-current={isActive(item.href) ? "page" : undefined}>{item.label}</Link>
      ))}
    </nav>
  );
}
