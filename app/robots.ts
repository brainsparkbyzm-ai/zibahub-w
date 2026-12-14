import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Keep public employer/company profiles and public job pages crawlable.
      // Private account and utility routes should not consume crawl budget.
      disallow: [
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
      ],
    },
    sitemap: `${brand.url}/sitemap.xml`,
  };
}
