import assert from "node:assert/strict";
import test from "node:test";
import { matchYubHubSectorTitle } from "../lib/yubhub-sector";

test("classifies genuine warehouse roles from the logistics facet", () => {
  assert.equal(matchYubHubSectorTitle("Forklift Operator", "logistics & supply chain"), "warehousing");
  assert.equal(matchYubHubSectorTitle("Warehouse Team Member", "logistics & supply chain"), "warehousing");
});

test("classifies engineering, manufacturing and maintenance job titles", () => {
  assert.equal(matchYubHubSectorTitle("Mechanical Design Engineer", "engineering"), "engineering");
  assert.equal(matchYubHubSectorTitle("CNC Machinist", "manufacturing"), "manufacturing");
  assert.equal(matchYubHubSectorTitle("Facilities Maintenance Technician", "facilities & maintenance"), "maintenance");
});

test("classifies hospitality, retail and operations titles", () => {
  assert.equal(matchYubHubSectorTitle("Hotel Front Desk Receptionist", "hospitality"), "hotels");
  assert.equal(matchYubHubSectorTitle("Grocery Stock Clerk", "retail"), "grocery");
  assert.equal(matchYubHubSectorTitle("Water Treatment Operator", "operations"), "operations");
});

test("rejects vague or unrelated titles and unsupported facets", () => {
  assert.equal(matchYubHubSectorTitle("Account Manager", "engineering"), null);
  assert.equal(matchYubHubSectorTitle("Software Engineer", "engineering"), null);
  assert.equal(matchYubHubSectorTitle("Retail Store Manager", "skilled-trades"), null);
});

test("classifies only supported sectors from the broad country facet", () => {
  assert.equal(matchYubHubSectorTitle("Hotel Front Desk Receptionist", "country"), "hotels");
  assert.equal(matchYubHubSectorTitle("CNC Machinist", "country"), "manufacturing");
  assert.equal(matchYubHubSectorTitle("Warehouse Forklift Operator", "country"), "warehousing");
  assert.equal(matchYubHubSectorTitle("Senior Account Executive", "country"), null);
  assert.equal(matchYubHubSectorTitle("Software Engineer", "country"), null);
});
