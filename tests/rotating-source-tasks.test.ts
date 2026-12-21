import assert from "node:assert/strict";
import test from "node:test";
import { selectRotatingSourceTasks } from "../lib/rotating-source-tasks";

test("rotates every country/facet task across scheduled feed batches", () => {
  const markets = ["US", "CA", "UK", "DE", "FR", "AU", "NZ"];
  const facets = ["country", "electrician", "welder", "hvac", "plumber", "maintenance", "construction", "manufacturing", "engineering"];
  const tasks = facets.flatMap((facet) => markets.map((market) => `${market}:${facet}`));
  const visited = new Set<string>();

  for (let offset = 0; offset < 10; offset++) {
    const batch = selectRotatingSourceTasks(tasks, offset, 15);
    assert.equal(batch.length, 15);
    assert.equal(new Set(batch).size, batch.length);
    for (const task of batch) visited.add(task);
  }

  assert.equal(visited.size, tasks.length);
});

test("handles empty queues and invalid limits without throwing", () => {
  assert.deepEqual(selectRotatingSourceTasks([], 0, 15), []);
  assert.deepEqual(selectRotatingSourceTasks(["a", "b"], 0, 0), []);
  assert.deepEqual(selectRotatingSourceTasks(["a", "b", "c"], 1, 2), ["c", "a"]);
});
