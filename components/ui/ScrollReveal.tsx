"use client";

import { useEffect } from "react";

export function ScrollReveal() {
  useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const targets = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".zh-home-v2 > section, .zh-industry-card, .zh-directory-page .card, .jobs-page .job-row, .pricing-grid > .card"
      )
    );

    const pending: HTMLElement[] = [];
    const viewportCut = window.innerHeight * 0.94;

    for (const el of targets) {
      const rect = el.getBoundingClientRect();
      if (rect.top > viewportCut) {
        el.classList.add("zh-reveal-pending");
        pending.push(el);
      }
    }

    if (!pending.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            el.classList.remove("zh-reveal-pending");
            el.classList.add("zh-reveal-visible");
            observer.unobserve(el);
          }
        }
      },
      { rootMargin: "0px 0px -36px 0px", threshold: 0.04 }
    );

    for (const el of pending) observer.observe(el);

    return () => observer.disconnect();
  }, []);

  return null;
}
