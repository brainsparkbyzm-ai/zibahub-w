import assert from "node:assert/strict";
import test from "node:test";
import { fetchEmployerDescription, type EmployerPageFetcher } from "../services/yubhub";

test("employer description fetch rejects non-HTTPS and non-allowlisted destinations", async () => {
  let calls = 0;
  const fetchPage: EmployerPageFetcher = async () => {
    calls += 1;
    return new Response("should not be requested");
  };

  assert.equal(await fetchEmployerDescription("http://jobs.smartrecruiters.com/example", fetchPage), null);
  assert.equal(await fetchEmployerDescription("https://attacker.example/job", fetchPage), null);
  assert.equal(await fetchEmployerDescription("https://user:pass@jobs.smartrecruiters.com/job", fetchPage), null);
  assert.equal(await fetchEmployerDescription("https://jobs.smartrecruiters.com:8443/job", fetchPage), null);
  assert.equal(calls, 0);
});

test("employer description fetch blocks redirects to private-network and untrusted hosts", async () => {
  for (const destination of [
    "http://169.254.169.254/latest/meta-data/",
    "https://attacker.example/collect",
    "https://127.0.0.1/admin",
  ]) {
    let calls = 0;
    const fetchPage: EmployerPageFetcher = async () => {
      calls += 1;
      return new Response(null, { status: 302, headers: { location: destination } });
    };
    assert.equal(await fetchEmployerDescription("https://jobs.smartrecruiters.com/example", fetchPage), null);
    assert.equal(calls, 1, `redirect destination was contacted: ${destination}`);
  }
});

test("employer description fetch revalidates allowed redirects and accepts bounded HTML metadata", async () => {
  const descriptions: string[] = [];
  let calls = 0;
  const fetchPage: EmployerPageFetcher = async (url, init) => {
    calls += 1;
    assert.equal(init?.redirect, "manual");
    if (calls === 1) {
      return new Response(null, { status: 302, headers: { location: "https://careers.tekever.com/jobs/engineer" } });
    }
    assert.equal(url.hostname, "careers.tekever.com");
    const description = "A skilled trades opportunity with a detailed role overview, requirements, and responsibilities for experienced applicants.";
    descriptions.push(description);
    return new Response(`<html><head><meta name="description" content="${description}"></head></html>`, {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  };

  const result = await fetchEmployerDescription("https://jobs.smartrecruiters.com/example", fetchPage);
  assert.equal(result, descriptions[0]);
  assert.equal(calls, 2);
});

test("employer description fetch stops after its redirect budget", async () => {
  let calls = 0;
  const fetchPage: EmployerPageFetcher = async () => {
    calls += 1;
    return new Response(null, { status: 302, headers: { location: "/next" } });
  };

  assert.equal(await fetchEmployerDescription("https://jobs.smartrecruiters.com/example", fetchPage), null);
  assert.equal(calls, 3);
});


test("employer description fetch rejects ambiguous content types and oversized pages", async () => {
  const ambiguous: EmployerPageFetcher = async () =>
    new Response("<meta name='description' content='This content must not be accepted by a MIME prefix match.'>", {
      headers: { "content-type": "text/html-malicious" },
    });
  assert.equal(await fetchEmployerDescription("https://jobs.smartrecruiters.com/example", ambiguous), null);

  const oversized: EmployerPageFetcher = async () =>
    new Response(`<html><head><meta name="description" content="${"x".repeat(270_000)}"></head></html>`, {
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  assert.equal(await fetchEmployerDescription("https://jobs.smartrecruiters.com/example", oversized), null);
});
