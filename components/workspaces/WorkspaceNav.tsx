"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type WorkspaceNavGroup = {
  label: string;
  links: { href: string; label: string; exact?: boolean }[];
};

export function WorkspaceNav({
  eyebrow,
  title,
  description,
  groups,
}: {
  eyebrow: string;
  title: string;
  description: string;
  groups: WorkspaceNavGroup[];
}) {
  const pathname = usePathname();
  const links = groups.map((group) => group.links).flat();
  const activeLabel = links.find((item) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/"),
  )?.label;

  function renderGroups() {
    return groups.map((group) => (
      <section className="zh-workspace-nav-group" key={group.label} aria-label={group.label}>
        <h3>{group.label}</h3>
        {group.links.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              className={active ? "zh-workspace-nav-link is-active" : "zh-workspace-nav-link"}
              href={item.href}
              key={item.href}
              aria-current={active ? "page" : undefined}
            >
              <span>{item.label}</span>
              {active ? <span className="zh-workspace-nav-current" aria-hidden="true">Current</span> : null}
            </Link>
          );
        })}
      </section>
    ));
  }

  return (
    <aside className="zh-workspace-nav">
      <header className="zh-workspace-nav-head">
        <span>{eyebrow}</span>
        <strong>{title}</strong>
        <p>{description}</p>
      </header>
      <div className="zh-workspace-nav-desktop">
        <nav aria-label={title}>{renderGroups()}</nav>
      </div>
      <details className="zh-workspace-nav-mobile">
        <summary><span>Workspace menu</span><b>{activeLabel || "Overview"}</b></summary>
        <nav aria-label={title}>{renderGroups()}</nav>
      </details>
    </aside>
  );
}
