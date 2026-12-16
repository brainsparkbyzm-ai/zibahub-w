"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

const markets = [
  { name: "United States", short: "USA", flag: "🇺🇸", href: "/jobs-in-usa" },
  { name: "United Kingdom", short: "UK", flag: "🇬🇧", href: "/jobs-in-uk" },
  { name: "Canada", short: "Canada", flag: "🇨🇦", href: "/jobs-in-canada" },
  { name: "Germany", short: "Germany", flag: "🇩🇪", href: "/jobs-in-germany" },
  { name: "France", short: "France", flag: "🇫🇷", href: "/jobs-in-france" },
  { name: "Australia", short: "Australia", flag: "🇦🇺", href: "/jobs-in-australia" },
  { name: "New Zealand", short: "New Zealand", flag: "🇳🇿", href: "/jobs-in-new-zealand" },
] as const;

const STORAGE_KEY = "zibahub-market";

export function MarketSwitcher({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<(typeof markets)[number]>(markets[0]);
  const activeMarket = markets.find((market) => pathname === market.href || pathname.startsWith(market.href + "/"));

  useEffect(() => {
    if (activeMarket) {
      setSelected(activeMarket);
      try {
        window.localStorage.setItem(STORAGE_KEY, activeMarket.name);
      } catch {
        // Market selection remains available for the current page without storage.
      }
      return;
    }
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      const match = markets.find((market) => market.name === saved);
      if (match) setSelected(match);
    } catch {
      setSelected(markets[0]);
    }
  }, [activeMarket]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  function choose(market: (typeof markets)[number]) {
    setSelected(market);
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, market.name);
    } catch {
      // Navigation still works if local storage is blocked.
    }
  }

  return (
    <div className={compact ? "zh-market-switcher zh-market-compact" : "zh-market-switcher"} ref={rootRef}>
      <button
        ref={triggerRef}
        className="zh-market-trigger"
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={selected.short + ": choose job market. Current market: " + selected.name}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="zh-market-flag" aria-hidden="true">{selected.flag}</span>
        <span>{compact ? selected.short : selected.name}</span>
        <svg className="zh-market-caret" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m5 7 5 5 5-5" /></svg>
      </button>
      {open ? (
        <div className="zh-market-menu" id={menuId} role="menu" aria-label="Choose a job market">
          {markets.map((market) => (
            <Link
              key={market.name}
              href={market.href}
              role="menuitem"
              aria-current={activeMarket?.name === market.name ? "page" : undefined}
              onClick={() => choose(market)}
            >
              <span className="zh-market-flag" aria-hidden="true">{market.flag}</span>
              <span>{market.name}</span>
              {activeMarket?.name === market.name ? <span aria-hidden="true">✓</span> : null}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
