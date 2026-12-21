import assert from "node:assert/strict";
import test from "node:test";
import { buildEmployerOutreachDraft } from "../services/employer-crm";

const base = {
  companyName: "Northside Electrical Ltd",
  country: "Canada",
  tradeFocus: "Electrical installation",
  website: "https://northside.example",
  sourceUrl: "https://northside.example/about",
  hiringEvidenceUrl: "https://northside.example/careers/electrician",
  publicContact: "careers@northside.example",
  optOut: false,
  suppressedAt: null,
};

test("builds a contextual, human-review draft from verified public evidence", () => {
  const draft = buildEmployerOutreachDraft(base);
  assert.ok(draft);
  assert.equal(draft.to, "careers@northside.example");
  assert.match(draft.subject, /Northside Electrical Ltd/);
  assert.match(draft.body, /Canada/);
  assert.match(draft.body, /Electrical installation/);
  assert.match(draft.body, /https:\/\/northside\.example\/careers\/electrician/);
  assert.match(draft.body, /no obligation/i);
  assert.match(draft.body, /postal address/i);
  assert.match(draft.body, /No thanks/i);
  assert.doesNotMatch(draft.body, /guaranteed applicants|guaranteed hires/i);
});

test("suppressed or opted-out companies never receive an outreach draft", () => {
  assert.equal(buildEmployerOutreachDraft({ ...base, optOut: true }), null);
  assert.equal(buildEmployerOutreachDraft({ ...base, suppressedAt: new Date() }), null);
});
