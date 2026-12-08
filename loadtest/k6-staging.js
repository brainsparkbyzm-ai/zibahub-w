import http from "k6/http";
import { check, sleep } from "k6";

const baseUrl = (__ENV.BASE_URL || "").replace(/\/$/, "");
const approved = __ENV.LOAD_TEST_APPROVED === "YES";

if (!approved) {
  throw new Error("Set LOAD_TEST_APPROVED=YES only after approving a dedicated staging load test.");
}
if (!baseUrl) {
  throw new Error("Set BASE_URL to the dedicated staging URL.");
}
const host = new URL(baseUrl).hostname;
const isApprovedZibaPreview = host.startsWith("zibahub-") && host.endsWith(".vercel.app");
const isLocalStaging = host === "localhost" || host === "127.0.0.1";
if (host === "zibahub.vercel.app" || (!isApprovedZibaPreview && !isLocalStaging)) {
  throw new Error("Load tests must target a ZibaHub Preview deployment or local staging, never production or an unrelated host.");
}

export const options = {
  stages: [
    { duration: "1m", target: 25 },
    { duration: "2m", target: 100 },
    { duration: "3m", target: 250 },
    { duration: "3m", target: 500 },
    { duration: "2m", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<1500", "p(99)<3000"],
  },
  discardResponseBodies: true,
};

export default function stagingLoadTest() {
  const headers = { "User-Agent": "ZibaHub-Staging-LoadTest/1.0" };
  const health = http.get(`${baseUrl}/api/health`, { headers, tags: { route: "health" } });
  check(health, {
    "health responds successfully": (r) => r.status === 200,
  });

  const jobs = http.get(`${baseUrl}/api/jobs?page=1`, { headers, tags: { route: "jobs-list" } });
  check(jobs, {
    "jobs API responds successfully": (r) => r.status === 200,
  });

  const search = http.get(`${baseUrl}/api/search?q=welder`, { headers, tags: { route: "search" } });
  check(search, {
    "search API responds successfully": (r) => r.status === 200,
  });

  sleep(1);
}
