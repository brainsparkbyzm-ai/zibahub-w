import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  metadataBase: new URL(brand.url),
  title: { default: "ZibaHub", template: "%s · ZibaHub" },
  description: brand.description,
  applicationName: "ZibaHub",
  keywords: ["skilled trades jobs", "trade careers", "HVAC jobs", "electrician jobs", "plumber jobs", "construction jobs", "apprenticeships", "trade salaries", "ZibaHub"],
  openGraph: { siteName: "ZibaHub", type: "website", title: "ZibaHub — Skilled Trades Jobs, Careers & Tools", description: brand.description },
  twitter: { card: "summary_large_image", title: "ZibaHub — Skilled Trades Jobs, Careers & Tools", description: brand.description },
  robots: { index: true, follow: true },
  verification: { google: "KGyhVM7j0iFJnhoDV1CK1_LOQXvd2oOYHQXJn-g3uPE" },
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "ZibaHub",
    url: brand.url,
    description: brand.description,
  };
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="zh-app">
        <a className="zh-skip-link" href="#main-content">Skip to main content</a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }} />
        <SiteHeader />
        <main id="main-content" tabIndex={-1}>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
