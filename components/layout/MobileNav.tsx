"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MarketSwitcher } from "@/components/layout/MarketSwitcher";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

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
  ["/calculators", "Calculators"],
  ["/tools", "Tools & Workwear"],
] as const;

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
    (href !== "/jobs" && pathname.startsWith(href + "/")) ||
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
        const clickedControl = target instanceof Element && target.closest('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])');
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
        {open ? "Close" : "Menu"}
      </button>
      <nav ref={drawerRef} id="zh-mobile-nav" className="zh-drawer" aria-label="Mobile navigation" hidden={!open}>
        <div className="zh-drawer-market">
          <MarketSwitcher />
          <div className="zh-drawer-theme"><span>Appearance</span><ThemeToggle /></div>
        </div>
        {links.map(([href, label]) => (
          <Link key={href} href={href} aria-current={isActive(href) ? "page" : undefined} onClick={() => setOpen(false)}>
            {label}
          </Link>
        ))}
        <div className="zh-drawer-actions">
          {signedIn ? <Link href={accountHref} aria-current={isActive(accountHref) ? "page" : undefined} onClick={() => setOpen(false)}>{accountLabel}</Link> : <Link href="/sign-in" onClick={() => setOpen(false)}>Sign In</Link>}
          <Link className="zh-post" href={postJobHref} onClick={() => setOpen(false)}>Post a Job</Link>
        </div>
      </nav>
    </>
  );
}
