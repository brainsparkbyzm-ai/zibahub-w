export const brand = {
  name: "ZibaHub",
  legalName: "ZibaHub",
  tagline: "Skilled trades. Brighter futures.",
  description:
    "Find skilled-trade jobs, apprenticeships, training, salary information and career resources across the United States, United Kingdom, Canada, Germany, France, Australia and New Zealand.",
  url: process.env.APP_URL || "https://www.zibahub.site",
  colors: {
    paper: "#F7F5EF",
    ink: "#20231F",
    amber: "#E8412C",
    arc: "#9CAF88",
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
