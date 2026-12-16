"use client";

import { usePathname } from "next/navigation";
import { NewsletterForm } from "@/features/home/NewsletterForm";

export function FooterNewsletter() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return (
    <section className="zh-footer-news" aria-label="Newsletter signup">
      <div className="zh-footer-news-copy">
        <strong>Get job and career updates</strong>
        <span>Useful trade opportunities, salary context and training news. Unsubscribe anytime.</span>
      </div>
      <NewsletterForm />
    </section>
  );
}
