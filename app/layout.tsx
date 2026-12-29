import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { BottomTabBar } from "@/components/layout/BottomTabBar";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { brand } from "@/config/brand";
import Script from "next/script";

const noIndexSite = process.env.SITE_NOINDEX === "true";
const isProductionDeployment =
  process.env.NETLIFY === "true"
    ? process.env.CONTEXT === "production"
    : process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";
const shouldLoadAdSense = isProductionDeployment && !noIndexSite;

export const metadata: Metadata = {
  metadataBase: new URL(brand.url),
  title: { default: "ZibaHub", template: "%s · ZibaHub" },
  description: brand.description,
  applicationName: "ZibaHub",
  keywords: ["skilled trades jobs", "trade careers", "HVAC jobs", "electrician jobs", "plumber jobs", "construction jobs", "apprenticeships", "trade salaries", "ZibaHub"],
  openGraph: { siteName: "ZibaHub", type: "website", title: "ZibaHub — Skilled Trades Jobs, Careers & Tools", description: brand.description },
  twitter: { card: "summary_large_image", title: "ZibaHub — Skilled Trades Jobs, Careers & Tools", description: brand.description },
  robots: noIndexSite
    ? { index: false, follow: false, noarchive: true, nosnippet: true }
    : { index: true, follow: true },
  verification: noIndexSite ? undefined : { google: "KGyhVM7j0iFJnhoDV1CK1_LOQXvd2oOYHQXJn-g3uPE" },
};

export const dynamic = "force-dynamic";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "ZibaHub",
    alternateName: "ZibaHub Skilled Trades",
    slogan: brand.tagline,
    url: brand.url,
    description: brand.description,
    knowsAbout: [
      "Skilled trades jobs and careers",
      "Electrician, HVAC and plumbing careers",
      "Welding, carpentry and construction jobs",
      "Millwright and industrial maintenance careers",
      "Skilled-trade apprenticeships and career guidance",
      "Recruitment for skilled-trade employers",
    ],
  };
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="zh-app">
        {shouldLoadAdSense ? (
          <Script
            id="google-adsense"
            async
            strategy="beforeInteractive"
            src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7163092460294347"
            crossOrigin="anonymous"
          />
        ) : null}
        <a className="zh-skip-link" href="#main-content">Skip to main content</a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }} />
        <SiteHeader />
        <main id="main-content" tabIndex={-1}>{children}</main>
        <SiteFooter />
        <BottomTabBar />
      </body>
    </html>
  );
}
