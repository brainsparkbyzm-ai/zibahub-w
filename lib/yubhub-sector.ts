export type YubHubSector =
  | "engineering"
  | "manufacturing"
  | "maintenance"
  | "hotels"
  | "grocery"
  | "warehousing"
  | "operations";

type YubHubFacet =
  | "engineering"
  | "manufacturing"
  | "facilities & maintenance"
  | "hospitality"
  | "retail"
  | "logistics & supply chain"
  | "operations";

const RULES: Record<YubHubFacet, { sector: YubHubSector; title: RegExp; exclude?: RegExp }> = {
  engineering: {
    sector: "engineering",
    title: /\b(mechanical|electrical|civil|structural|industrial|manufacturing|process|automation|controls|instrumentation|mechatronics|facilities|maintenance|field service|construction|building services|reliability|quality|project|site)\s+(design\s+)?engineer\b|\b(field service engineer|building services engineer|construction engineer|site engineer|maintenance engineer|facilities engineer)\b/i,
    exclude: /\b(software|data|cloud|network|cyber|ai|machine learning|devops|sales|marketing|account)\b/i,
  },
  manufacturing: {
    sector: "manufacturing",
    title: /\b(cnc|machinist|toolmaker|fabricator|machine operator|machine setter|production operator|production technician|production worker|production supervisor|production planner|assembly technician|assembly operator|assembly worker|quality inspector|quality technician|plant operator|line operator|factory operative|manufacturing technician|manufacturing engineer)\b/i,
  },
  "facilities & maintenance": {
    sector: "maintenance",
    title: /\b(maintenance technician|maintenance mechanic|maintenance engineer|facilities technician|facilities manager|facilities operative|building services technician|property maintenance|electrical maintenance|mechanical maintenance|refrigeration technician|boiler technician|lift engineer|elevator technician|hvac technician|building maintenance)\b/i,
  },
  hospitality: {
    sector: "hotels",
    title: /\b(hotel|hospitality|housekeeping|housekeeper|front desk|concierge|guest services|room attendant|hotel manager|hotel receptionist|hotel porter|resort|chef|cook|server|waiter|waitress|food and beverage|barista|kitchen assistant)\b/i,
  },
  retail: {
    sector: "grocery",
    title: /\b(grocery|supermarket|cashier|stocker|stock clerk|produce clerk|deli clerk|deli associate|butcher|meat cutter|retail grocery|store associate|retail assistant|store assistant|stock replenisher)\b/i,
  },
  "logistics & supply chain": {
    sector: "warehousing",
    title: /\b(warehouse|forklift|material handler|order picker|picker packer|picker|packer|shipping and receiving|shipping clerk|receiving clerk|distribution|delivery driver|truck driver|logistics operative|inventory clerk|dispatch|dispatch operative)\b/i,
  },
  operations: {
    sector: "operations",
    title: /\b(plant operator|process operator|utilities operator|water treatment operator|wastewater operator|operations technician|shift operator|site operative|production operative|industrial operative)\b/i,
  },
};

/**
 * Classify only concrete, title-led roles from the public YubHub facets.
 * Trade-specific roles are matched separately and keep their Trade relation.
 */
export function matchYubHubSectorTitle(title: string, facet: string): YubHubSector | null {
  const normalized = title.normalize("NFKD").replace(/\p{Diacritic}/gu, "").toLowerCase();

  // Country facets contain every job function, not one category. Reuse the
  // same explicit title rules so the wider feed does not import unrelated roles.
  const rule = RULES[facet as YubHubFacet];
  if (rule) {
    if (rule.exclude?.test(normalized)) return null;
    return rule.title.test(normalized) ? rule.sector : null;
  }
  if (facet !== "country") return null;

  for (const countryRule of Object.values(RULES)) {
    if (countryRule.exclude?.test(normalized)) continue;
    if (countryRule.title.test(normalized)) return countryRule.sector;
  }
  return null;
}
