"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const links = [
  ["/jobs", "Jobs"],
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
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    drawerRef.current?.querySelector<HTMLElement>("a[href]")?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }

      if (event.key === "Tab") {
        const items = drawerRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
        if (!items?.length) {
          event.preventDefault();
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (!drawerRef.current?.contains(target) && !menuButtonRef.current?.contains(target)) {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <>
      <button
        ref={menuButtonRef}
        className="zh-menu"
        type="button"
        aria-expanded={open}
        aria-controls="zh-mobile-nav"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setOpen((value) => !value)}
      >
        Menu
      </button>
      <nav ref={drawerRef} id="zh-mobile-nav" className="zh-drawer" aria-label="Mobile navigation" hidden={!open}>
        {links.map(([href, label]) => (
          <Link key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>
        ))}
        {signedIn ? <Link href={accountHref} onClick={() => setOpen(false)}>{accountLabel}</Link> : null}
        {!signedIn ? <Link href="/sign-in" onClick={() => setOpen(false)}>Sign In</Link> : null}
        <Link href={postJobHref} onClick={() => setOpen(false)}>Post a Job</Link>
      </nav>
    </>
  );
}
