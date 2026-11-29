import type { Metadata } from "next";
import { brand } from "@/config/brand";

export function pageMeta(input: { title: string; description: string; path: string }): Metadata {
  const url = `${brand.url}${input.path}`;
  const title = input.title.replace(/\s*[|·]\s*ZibaHub$/i, "").trim();
  const normalizedDescription = input.description.replace(/\s+/g, " ").trim();
  const description = normalizedDescription.length <= 160
    ? normalizedDescription
    : `${normalizedDescription.slice(0, 157).replace(/\s+\S*$/, "")}...`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: brand.name,
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
