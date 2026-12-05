export const brand = {
  name: "ZibaHub",
  legalName: "ZibaHub",
  tagline: "Careers for the skilled trades.",
  description:
    "ZibaHub is a marketplace for skilled-trade jobs, apprenticeships, training, salaries, and employer hiring across the United States, the United Kingdom, Canada, Germany, France, the Netherlands, Ireland, Spain, and Italy.",
  url: process.env.APP_URL || "http://localhost:3000",
  colors: {
    paper: "#ffffff",
    ink: "#101820",
    amber: "#16C65B",
    arc: "#079447",
  },
  countries: [
    "United States",
    "United Kingdom",
    "Canada",
    "Germany",
    "France",
    "Netherlands",
    "Ireland",
    "Spain",
    "Italy",
  ] as const,
};

export type BrandCountry = (typeof brand.countries)[number];
