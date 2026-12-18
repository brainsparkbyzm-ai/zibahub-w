import assert from "node:assert/strict";
import test from "node:test";
import { mapUsajobsJob, matchUsajobsTradeSlug } from "../lib/usajobs";

test("matches only known skilled-trade job titles", () => {
  assert.equal(matchUsajobsTradeSlug("Electrician"), "electrician");
  assert.equal(matchUsajobsTradeSlug("HVAC Mechanic"), "hvac");
  assert.equal(matchUsajobsTradeSlug("Pipefitter"), "plumber");
  assert.equal(matchUsajobsTradeSlug("Heavy Equipment Operator"), "heavy-equipment");
  assert.equal(matchUsajobsTradeSlug("Administrative Officer"), null);
  assert.equal(matchUsajobsTradeSlug("Electrician Maintenance Mechanic"), null);
});

test("maps a full, current, public USAJOBS opening with exact source and application links", () => {
  const now = new Date("2026-12-17T12:00:00.000Z");
  const result = mapUsajobsJob({
    MatchedObjectId: "12345",
    MatchedObjectDescriptor: {
      PositionID: "ABC-123",
      PositionTitle: "Electrician",
      PositionURI: "https://www.usajobs.gov/GetJob/ViewDetails/12345",
      ApplyURI: ["https://apply.agency.gov/jobs/ABC-123"],
      OrganizationName: "Department of Energy",
      PublicationStartDate: "2026-12-10T00:00:00Z",
      ApplicationCloseDate: "2026-12-30T23:59:00Z",
      PositionLocation: [{ CountryCode: "United States", CountrySubDivisionCode: "Colorado", CityName: "Denver, Colorado" }],
      PositionRemuneration: [{ MinimumRange: "55000", MaximumRange: "75000", Description: "Per Year" }],
      PositionSchedule: [{ Name: "Full Time" }],
      QualificationSummary: "Requires electrical experience and a valid license where applicable.",
      UserArea: { Details: { JobSummary: "Maintain and repair electrical systems in federal facilities. " + "Detailed responsibilities and safety procedures. ".repeat(6), MajorDuties: "Inspect and maintain wiring and electrical distribution systems.", Requirements: "Electrical trade qualification." } },
    },
  }, now);
  assert.ok(result);
  assert.equal(result.tradeSlug, "electrician");
  assert.equal(result.country, "United States");
  assert.equal(result.region, "Colorado");
  assert.equal(result.city, "Denver");
  assert.equal(result.salaryType, "ANNUAL");
  assert.equal(result.salaryMin, 5_500_000);
  assert.equal(result.salaryMax, 7_500_000);
  assert.equal(result.applicationTarget, "https://apply.agency.gov/jobs/ABC-123");
  assert.match(result.description, /Original announcement/);
});

test("rejects unrelated, non-US, expired and incomplete postings", () => {
  const base = {
    PositionID: "1", PositionTitle: "Electrician",
    PositionURI: "https://www.usajobs.gov/123", ApplyURI: ["https://www.usajobs.gov/123"],
    OrganizationName: "Federal Agency", PublicationStartDate: "2026-12-10T00:00:00Z",
    PositionLocation: [{ CountryCode: "United States", CountrySubDivisionCode: "Ohio", CityName: "Columbus, Ohio" }],
    UserArea: { Details: { JobSummary: "A detailed role summary. ".repeat(20) } },
  };
  const now = new Date("2026-12-17T12:00:00Z");
  assert.equal(mapUsajobsJob({ MatchedObjectDescriptor: { ...base, PositionTitle: "Office Assistant" } }, now), null);
  assert.equal(mapUsajobsJob({ MatchedObjectDescriptor: { ...base, PositionLocation: [{ CountryCode: "Canada", CountrySubDivisionCode: "Ontario", CityName: "Toronto" }] } }, now), null);
  assert.equal(mapUsajobsJob({ MatchedObjectDescriptor: { ...base, ApplicationCloseDate: "2026-12-01T00:00:00Z" } }, now), null);
  assert.equal(mapUsajobsJob({ MatchedObjectDescriptor: { ...base, PositionURI: "javascript:alert(1)" } }, now), null);
});

test("does not invent a salary pay period when the source does not say one", () => {
  const base = {
    PositionID: "1", PositionTitle: "Welder",
    PositionURI: "https://www.usajobs.gov/123", ApplyURI: ["https://www.usajobs.gov/123"],
    OrganizationName: "Federal Agency", PublicationStartDate: "2026-12-10T00:00:00Z",
    PositionLocation: [{ CountryCode: "US", CountrySubDivisionCode: "Ohio", CityName: "Columbus" }],
    PositionRemuneration: [{ MinimumRange: "40000", MaximumRange: "50000", Description: "Competitive" }],
    UserArea: { Details: { JobSummary: "Detailed welding role. ".repeat(20) } },
  };
  const result = mapUsajobsJob({ MatchedObjectDescriptor: base }, new Date("2026-12-17T12:00:00Z"));
  assert.ok(result);
  assert.equal(result.salaryMin, null);
  assert.equal(result.salaryMax, null);
  assert.equal(result.salaryType, "UNSPECIFIED");
});


test("sanitizes script/style blocks with whitespace before closing tags and decodes entities once", () => {
  const result = mapUsajobsJob({
    MatchedObjectDescriptor: {
      PositionID: "SAFE-1",
      PositionTitle: "Electrician",
      PositionURI: "https://www.usajobs.gov/SAFE-1",
      ApplyURI: ["https://www.usajobs.gov/SAFE-1"],
      OrganizationName: "Federal Agency",
      PublicationStartDate: "2026-12-17T00:00:00Z",
      PositionLocation: [{ CountryCode: "US", CountrySubDivisionCode: "Ohio", CityName: "Columbus" }],
      UserArea: {
        Details: {
          JobSummary: `Maintain and repair electrical systems safely across federal facilities. ${"Inspect wiring and troubleshoot equipment. ".repeat(8)} <script>alert("unsafe")</script \t\n bar> Safe duties continue.`,
          MajorDuties: `&amp;lt;script&amp;gt;literal source text&amp;lt;/script&amp;gt; <style>hidden styling</style \t\n bar>`,
        },
      },
    },
  }, new Date("2026-12-18T12:00:00Z"));

  assert.ok(result);
  assert.doesNotMatch(result.description, /alert\("unsafe"\)|hidden styling/i);
  assert.match(result.description, /&amp;lt;script&amp;gt;literal source text/);
  assert.doesNotMatch(result.description, /<script[\s>]/i);
});
