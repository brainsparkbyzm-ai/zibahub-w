export const brand = {
  name: "ZibaHub",
  legalName: "ZibaHub",
  tagline: "Careers for the skilled trades.",
  description:
    "ZibaHub connects skilled-trade professionals with jobs, apprenticeships, training, salary insights and employers across the USA, UK, Canada and Europe.",
  url: process.env.APP_URL || "http://localhost:3000",
  colors: {
    paper: "#f4f0e8",
    ink: "#1b1915",
    amber: "#c45c12",
    arc: "#0f6e78",
  },
  countries: ["United States", "United Kingdom", "Canada"] as const,
};

export type BrandCountry = (typeof brand.countries)[number];
