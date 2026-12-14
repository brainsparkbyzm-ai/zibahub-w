import assert from "node:assert/strict";

const baseUrlValue = process.env.LOAD_TEST_BASE_URL;
const approval = process.env.CONFIRM_STAGING_LOAD_TEST;
const durationSeconds = Number(process.env.LOAD_TEST_DURATION_SECONDS || "15");

if (approval !== "YES") {
  throw new Error("Set CONFIRM_STAGING_LOAD_TEST=YES only after approving a load test against an isolated staging environment.");
}
if (!baseUrlValue) throw new Error("Set LOAD_TEST_BASE_URL to the dedicated staging host.");
if (!Number.isInteger(durationSeconds) || durationSeconds < 5 || durationSeconds > 30) {
  throw new Error("LOAD_TEST_DURATION_SECONDS must be an integer from 5 to 30.");
}

const baseUrl = new URL(baseUrlValue);
assert.equal(baseUrl.protocol, "https:", "Load tests require HTTPS.");
assert.ok(!baseUrl.username && !baseUrl.password, "Credentials must not be embedded in the staging URL.");
const host = baseUrl.hostname.toLowerCase();
const productionHosts = new Set(["zibahub.vercel.app", "zibahub.com", "www.zibahub.com"]);
assert.ok(!productionHosts.has(host), "Production hosts are not permitted for this load test.");
assert.ok(host.startsWith("staging.") || host.startsWith("stage."), "The host must be clearly labelled staging.* or stage.*.");
assert.ok(!host.endsWith(".vercel.app"), "Use a dedicated staging custom domain, not a shared Production/Preview Vercel hostname.");

const target = new URL("/api/health", baseUrl);
const timeoutMs = 12_000;
const phases = [100, 500, 1000];

function percentile(sorted, fraction) {
  if (!sorted.length) return null;
  return Number(sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * fraction) - 1)].toFixed(1));
}

async function runPhase(concurrency) {
  const deadline = Date.now() + durationSeconds * 1000;
  const latencySamples = [];
  const statusCounts = new Map();
  let requests = 0;
  let failures = 0;
  let active = 0;
  let halt = false;
  const maxRequestsPerPhase = 100_000;
  let maxActive = 0;

  async function virtualUser() {
    while (!halt && Date.now() < deadline && requests < maxRequestsPerPhase) {
      active += 1;
      maxActive = Math.max(maxActive, active);
      const started = performance.now();
      try {
        const response = await fetch(target, {
          method: "GET",
          cache: "no-store",
          redirect: "manual",
          signal: AbortSignal.timeout(timeoutMs),
        });
        await response.body?.cancel();
        requests += 1;
        statusCounts.set(response.status, (statusCounts.get(response.status) || 0) + 1);
        if (!response.ok) {
          failures += 1;
          if (failures >= 5) halt = true;
        }
        if (latencySamples.length < 250_000) latencySamples.push(performance.now() - started);
      } catch {
        failures += 1;
        if (failures >= 5) halt = true;
        requests += 1;
        statusCounts.set("NETWORK_ERROR", (statusCounts.get("NETWORK_ERROR") || 0) + 1);
        if (latencySamples.length < 250_000) latencySamples.push(performance.now() - started);
      } finally {
        active -= 1;
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => virtualUser()));
  latencySamples.sort((a, b) => a - b);
  const result = {
    virtualUsers: concurrency,
    durationSeconds,
    requests,
    failedResponses: failures,
    maxInFlight: maxActive,
    requestsPerSecond: Number((requests / durationSeconds).toFixed(1)),
    maxRequestsPerPhase,
    latencyMs: {
      p50: percentile(latencySamples, 0.50),
      p95: percentile(latencySamples, 0.95),
      p99: percentile(latencySamples, 0.99),
      max: latencySamples.length ? Number(latencySamples[latencySamples.length - 1].toFixed(1)) : null,
    },
    statusCounts: Object.fromEntries(statusCounts),
  };
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  return result;
}

const results = [];
for (const concurrency of phases) {
  const result = await runPhase(concurrency);
  results.push(result);
  // Do not intensify the next phase when the current staging service is already failing.
  if (result.failedResponses > 0) {
    process.stderr.write("Stopping ramp: the current stage produced non-2xx responses or network errors.\n");
    process.exitCode = 1;
    break;
  }
}

if (results.length !== phases.length) {
  process.stderr.write("Load test incomplete; remaining concurrency stages were not started.\n");
}
