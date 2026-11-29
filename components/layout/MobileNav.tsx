"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const links = [
  ["/jobs", "Jobs"],
  ["/markets", "Markets"],
  ["/industries", "Industries"],
  ["/trades", "Trades"],
  ["/apprenticeships", "Apprenticeships"],
  ["/salaries", "Salaries"],
  ["/training", "Training"],
  ["/guides", "Guides"],
  ["/search", "Search"],
  ["/jobs/saved", "Saved jobs"],
  ["/employers", "Employers"],
  ["/calculators", "Tools"],
];

export function MobileNav({
  signedIn,
  accountHref,
  accountLabel,
  postJobHref,
}: {
  signedIn: boolean;
  accountHref: string;
  accountLabel: string;
  postJobHref: string;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button className="zh-menu" type="button" aria-expanded={open} aria-controls="zh-mobile-nav" aria-label={open ? "Close navigation menu" : "Open navigation menu"} onClick={() => setOpen((value) => !value)}>
        Menu
      </button>
      {open ? (
        <nav id="zh-mobile-nav" className="zh-drawer" aria-label="Mobile navigation">
          {links.map(([href, label]) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>
          ))}
          {signedIn ? <Link href={accountHref} onClick={() => setOpen(false)}>{accountLabel}</Link> : null}
          {!signedIn ? <Link href="/sign-in" onClick={() => setOpen(false)}>Sign In</Link> : null}
          <Link href={postJobHref} onClick={() => setOpen(false)}>Post a Job</Link>
        </nav>
      ) : null}
    </>
  );
}
