"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
  ["/tools", "Tools"],
  ["/calculators", "Calculators"],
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
  const pathname = usePathname();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const isActive = (href: string) =>
    pathname === href ||
    (href !== "/jobs" && pathname.startsWith(`${href}/`)) ||
    (href === "/jobs" && pathname.startsWith("/jobs/") && !pathname.startsWith("/jobs/saved"));

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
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
        const focusIsInsideDrawer = drawerRef.current?.contains(document.activeElement);

        if (!focusIsInsideDrawer) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        } else if (event.shiftKey && document.activeElement === first) {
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
        const clickedControl =
          target instanceof Element &&
          target.closest('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!clickedControl) menuButtonRef.current?.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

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
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            {label}
          </Link>
        ))}
        {signedIn ? <Link href={accountHref} aria-current={isActive(accountHref) ? "page" : undefined} onClick={() => setOpen(false)}>{accountLabel}</Link> : null}
        {!signedIn ? <Link href="/sign-up" aria-current={isActive("/sign-up") ? "page" : undefined} onClick={() => setOpen(false)}>Sign Up</Link> : null}
        {!signedIn ? <Link href="/sign-in" aria-current={isActive("/sign-in") ? "page" : undefined} onClick={() => setOpen(false)}>Sign In</Link> : null}
        <Link href={postJobHref} aria-current={isActive(postJobHref) ? "page" : undefined} onClick={() => setOpen(false)}>Post a Job</Link>
      </nav>
    </>
  );
}
