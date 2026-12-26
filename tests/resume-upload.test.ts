import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { isValidResumeFile, MAX_RESUME_BYTES, safeResumeFileName } from "../lib/resume";

test("accepts valid PDF resumes only and enforces the upload limit", () => {
  assert.equal(isValidResumeFile(new TextEncoder().encode("%PDF-1.7\n%%EOF"), "application/pdf"), true);
  assert.equal(isValidResumeFile(new TextEncoder().encode("not a PDF document"), "application/pdf"), false);
  assert.equal(isValidResumeFile(new TextEncoder().encode("%PDF-1.7"), "image/png"), false);
  assert.equal(isValidResumeFile(new Uint8Array(8), "application/pdf"), false);
  assert.equal(isValidResumeFile(new Uint8Array(MAX_RESUME_BYTES + 1), "application/pdf"), false);
});

test("sanitizes resume filenames and gives missing extensions a PDF suffix", () => {
  assert.equal(safeResumeFileName("../candidate\nresume"), ".._candidate_resume.pdf");
  assert.equal(safeResumeFileName("candidate.pdf"), "candidate.pdf");
});

test("candidate upload is private and employer download checks job-company ownership", () => {
  const upload = readFileSync(join(process.cwd(), "app", "api", "profile", "resume", "route.ts"), "utf8");
  const employer = readFileSync(join(process.cwd(), "app", "api", "employer", "applications", "[id]", "resume", "route.ts"), "utf8");
  assert.match(upload, /requireRole\(\["USER"\]\)/);
  assert.match(upload, /rateLimit\(/);
  assert.match(upload, /isValidResumeFile\(/);
  assert.match(upload, /candidateResume\.upsert/);
  assert.match(employer, /requireRole\(\["EMPLOYER",\s*"ADMIN"\]\)/);
  assert.match(employer, /job:\s*\{\s*company:\s*\{\s*ownerId:\s*user\.id/);
  assert.match(employer, /resumeFile:\s*\{\s*select:\s*\{\s*contentBytes/);
});

test("candidate and employer pages expose controlled resume download links without loading file bytes in the listing", () => {
  const profile = readFileSync(join(process.cwd(), "app", "dashboard", "profile", "page.tsx"), "utf8");
  const applications = readFileSync(join(process.cwd(), "app", "employer", "applications", "page.tsx"), "utf8");
  assert.match(profile, /ResumeUpload/);
  assert.match(applications, /api\/employer\/applications\/\$\{row\.id\}\/resume/);
  assert.match(applications, /resumeFileName/);
  assert.doesNotMatch(applications, /include:\s*\{\s*job:\s*true,\s*user:\s*true\s*\}/);
});

test("authenticated session lookups do not fetch PDF binary data", () => {
  const session = readFileSync(join(process.cwd(), "lib", "session.ts"), "utf8");
  assert.match(session, /resumeFileName:\s*true/);
  assert.doesNotMatch(session, /resumeBytes|contentBytes/);
});
