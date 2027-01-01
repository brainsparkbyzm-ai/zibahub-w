import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { isNoIndexDeployment } from "@/lib/deployment";

const privateRoutes = [
  "/admin$",
  "/admin/",
  "/dashboard$",
  "/dashboard/",
  "/employer$",
  "/employer/",
  "/api",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/jobs/saved",
  "/jobs/alerts",
  "/jobs?*q=",
  "/jobs?*sector=",
  "/jobs?*sort=",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Keep page crawling enabled so search engines can read noindex metadata
        // on preview deployments. Private account and utility routes remain disallowed.
        disallow: privateRoutes,
      },
      {
        // Explicitly permit Google's ad-content and site-verification crawlers.
        // Keep private account, API and utility routes excluded for these bots too.
        userAgent: ["Mediapartners-Google", "Google-Display-Ads-Bot"],
        allow: "/",
        disallow: privateRoutes,
      },
      {
        // AdsBot checks ad landing-page quality; it should only reach public pages.
        userAgent: ["AdsBot-Google", "AdsBot-Google-Mobile"],
        allow: "/",
        disallow: privateRoutes,
      },
    ],
    ...(!isNoIndexDeployment() ? { sitemap: `${brand.url}/sitemap.xml` } : {}),
  };
}
