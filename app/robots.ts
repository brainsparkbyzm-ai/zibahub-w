import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";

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
    rules: {
      userAgent: "*",
      allow: "/",
      // Keep page crawling enabled so search engines can read noindex metadata
      // on staging. Private account and utility routes remain disallowed.
      disallow: privateRoutes,
    },
    ...(process.env.SITE_NOINDEX === "true" ? {} : { sitemap: `${brand.url}/sitemap.xml` }),
  };
}
