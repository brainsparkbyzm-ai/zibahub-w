export const brand = {
  name: "ZibaHub",
  legalName: "ZibaHub",
  tagline: "Skilled trades. Brighter futures.",
  description:
    "Find skilled-trade jobs, apprenticeships, training, salary information and career resources across the United States, United Kingdom, Canada, Germany, France, Australia and New Zealand.",
  url: process.env.APP_URL || "https://zibahub.vercel.app",
  colors: {
    paper: "#f1f5f9",
    ink: "#1f2937",
    amber: "#f59e0b",
    arc: "#0f766e",
  },
  countries: [
    "United States",
    "United Kingdom",
    "Canada",
    "Germany",
    "France",
    "Australia",
    "New Zealand",
  ] as const,
};

export type BrandCountry = (typeof brand.countries)[number];
