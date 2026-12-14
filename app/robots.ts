import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Public job and employer profile pages remain crawlable. Query-based
      // discovery variants use the clean /jobs canonical and are not sitemap URLs.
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
