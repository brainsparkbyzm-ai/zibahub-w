import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { SignJWT } from "jose";
import { PrismaClient } from "@prisma/client";

const baseUrl = (process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const secret = process.env.AUTH_SECRET;
if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be set for authenticated API smoke tests.");

const prisma = new PrismaClient();
const userIds = [];

async function createAccount(role, marker, suffix) {
  const user = await prisma.user.create({
    data: {
      email: `api-security-${role.toLowerCase()}-${suffix}-${marker}@example.test`,
      passwordHash: "ci-only-not-a-real-password",
      name: `CI ${role} ${suffix}`,
      role,
      emailVerifiedAt: role === "USER" || role === "EMPLOYER" ? new Date() : null,
    },
  });
  userIds.push(user.id);
  const session = await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash: randomUUID(),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      userAgent: "ZibaHub CI security smoke",
    },
  });
  const token = await new SignJWT({ sid: session.id, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(secret));
  return { user, token };
}

async function post(path, body, token) {
  return fetch(new URL(path, baseUrl), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: baseUrl,
      cookie: `__Host-zibahub_session=${token}`,
    },
    body: JSON.stringify(body),
  });
}

try {
  const marker = randomUUID();
  const ownerA = await createAccount("EMPLOYER", marker, "owner-a");
  const ownerB = await createAccount("EMPLOYER", marker, "owner-b");
  const candidate = await createAccount("USER", marker, "candidate");
  const candidateB = await createAccount("USER", marker, "candidate-b");

  const admin = await createAccount("ADMIN", marker, "admin");
  const suspendedCandidate = await prisma.user.create({
    data: {
      email: `api-security-suspended-${marker}@example.test`,
      passwordHash: "ci-only-not-a-real-password",
      name: "CI Suspended Candidate",
      role: "USER",
      status: "SUSPENDED",
    },
  });
  userIds.push(suspendedCandidate.id);

  const company = await prisma.company.create({
    data: {
      ownerId: ownerA.user.id,
      name: `CI security employer ${marker}`,
      slug: `ci-security-employer-${marker}`,
      status: "PUBLISHED",
    },
  });
  const job = await prisma.job.create({
    data: {
      slug: `ci-security-job-${marker}`,
      title: "Security test electrician",
      description: "A complete electrician job description for authenticated API security testing.",
      companyId: company.id,
      country: "Canada",
      employmentType: "FULL_TIME",
      locationType: "ON_SITE",
      applicationMethod: "ONSITE",
      status: "ACTIVE",
    },
  });
  const application = await prisma.application.create({
    data: {
      jobId: job.id,
      userId: candidate.user.id,
      coverLetter: "A CI-only application used for owner authorization testing.",
    },
  });

  const editPayload = {
    title: "Updated security test electrician",
    description: "Updated detailed role description submitted by the owning employer account.",
    country: "Canada",
    employmentType: "FULL_TIME",
    locationType: "ON_SITE",
    applicationMethod: "ONSITE",
  };

  const adminCheck = await fetch(new URL("/api/admin/system-check", baseUrl), { headers: { cookie: `__Host-zibahub_session=${candidateB.token}` } });
  assert.equal(adminCheck.status, 403, "candidate role must not access admin system checks");
  await adminCheck.arrayBuffer();

  const adminWrite = await post("/api/admin", { action: "job-status", id: job.id, status: "CLOSED" }, candidateB.token);
  assert.equal(adminWrite.status, 403, "candidate role must not invoke admin writes");
  await adminWrite.arrayBuffer();

  const candidateBilling = await post("/api/billing/checkout", { jobId: job.id, tier: "FEATURED" }, candidateB.token);
  assert.equal(candidateBilling.status, 403, "candidate role must not create employer checkout sessions");
  await candidateBilling.arrayBuffer();

  const candidateManagement = await post("/api/employer/candidates", { candidateId: candidate.user.id }, candidateB.token);
  assert.equal(candidateManagement.status, 403, "candidate role must not access employer candidate management");
  await candidateManagement.arrayBuffer();

  const adminAsCandidate = await post("/api/employer/candidates", { candidateId: candidate.user.id }, admin.token);
  assert.equal(adminAsCandidate.status, 403, "admin role must not bypass the employer-only candidate-save route");
  await adminAsCandidate.arrayBuffer();

  const suspendedCandidateLookup = await post("/api/employer/candidates", { candidateId: suspendedCandidate.id }, ownerA.token);
  assert.equal(suspendedCandidateLookup.status, 404, "employers must not save suspended candidate accounts");
  await suspendedCandidateLookup.arrayBuffer();

  const adminCandidateLookup = await post("/api/employer/candidates", { candidateId: admin.user.id }, ownerA.token);
  assert.equal(adminCandidateLookup.status, 404, "employers must not save administrator accounts as candidates");
  await adminCandidateLookup.arrayBuffer();

  const candidateEdit = await post(`/api/employer/jobs/${job.id}`, editPayload, candidate.token);
  assert.equal(candidateEdit.status, 403, "candidate role must not edit employer jobs");
  await candidateEdit.arrayBuffer();

  const otherEmployerEdit = await post(`/api/employer/jobs/${job.id}`, editPayload, ownerB.token);
  assert.equal(otherEmployerEdit.status, 404, "another employer must not discover or edit this job");
  await otherEmployerEdit.arrayBuffer();

  const otherEmployerStatus = await post(`/api/employer/jobs/${job.id}/status`, { status: "CLOSED" }, ownerB.token);
  assert.equal(otherEmployerStatus.status, 404, "another employer must not change this job status");
  await otherEmployerStatus.arrayBuffer();

  const otherEmployerBilling = await post("/api/billing/checkout", { jobId: job.id, tier: "FEATURED" }, ownerB.token);
  assert.equal(otherEmployerBilling.status, 404, "another employer must not create a payment for this job");
  await otherEmployerBilling.arrayBuffer();

  const ownerEdit = await post(`/api/employer/jobs/${job.id}`, editPayload, ownerA.token);
  assert.equal(ownerEdit.status, 200, "the owning employer can edit its own job");
  await ownerEdit.arrayBuffer();

  const otherEmployerApplication = await post(
    `/api/employer/applications/${application.id}`,
    { status: "REVIEWING" },
    ownerB.token,
  );
  assert.equal(otherEmployerApplication.status, 404, "another employer must not discover or update this application");
  await otherEmployerApplication.arrayBuffer();

  const ownerApplication = await post(
    `/api/employer/applications/${application.id}`,
    { status: "REVIEWING" },
    ownerA.token,
  );
  assert.equal(ownerApplication.status, 200, "the owning employer can update an application for its job");
  await ownerApplication.arrayBuffer();

  const profileUpdate = await post("/api/profile", {
    name: "Updated CI Candidate B",
    role: "ADMIN",
    status: "SUSPENDED",
    email: "attacker@example.test",
  }, candidateB.token);
  assert.equal(profileUpdate.status, 200, "candidate can update its own profile");
  await profileUpdate.arrayBuffer();

  const candidateBRecord = await prisma.user.findUniqueOrThrow({ where: { id: candidateB.user.id } });
  assert.equal(candidateBRecord.name, "Updated CI Candidate B");
  assert.equal(candidateBRecord.role, "USER", "profile update must not change account role");
  assert.equal(candidateBRecord.status, "ACTIVE", "profile update must not change account status");

  const companyUpdate = await post("/api/employer/company", {
    name: "CI Owner A Updated Company",
    website: "https://owner-a.example.test",
    country: "Canada",
    ownerId: ownerB.user.id,
    status: "REJECTED",
  }, ownerA.token);
  assert.equal(companyUpdate.status, 200, "employer can update its own company profile");
  await companyUpdate.arrayBuffer();
  const persistedCompany = await prisma.company.findUniqueOrThrow({ where: { id: company.id } });
  assert.equal(persistedCompany.ownerId, ownerA.user.id, "company profile update must not change ownership");
  assert.equal(persistedCompany.status, "PUBLISHED", "company profile update must not change moderation status");
  assert.equal(await prisma.company.count({ where: { ownerId: ownerB.user.id } }), 0, "company update must not create or mutate another employer's company");

  const createAlert = await post("/api/alerts", { name: "CI private alert" }, candidateB.token);
  assert.equal(createAlert.status, 200, "candidate can create its own alert");
  await createAlert.arrayBuffer();
  assert.equal(await prisma.jobAlert.count({ where: { userId: candidateB.user.id } }), 1);
  assert.equal(await prisma.jobAlert.count({ where: { userId: candidate.user.id } }), 0, "candidate alerts must remain isolated by user ID");

  await prisma.notification.create({
    data: { userId: candidate.user.id, type: "SYSTEM", title: "Private test", body: "Unread notification for candidate A." },
  });
  const readOtherUserNotifications = await post("/api/notifications/read", {}, candidateB.token);
  assert.equal(readOtherUserNotifications.status, 200, "candidate can mark its own notifications read");
  await readOtherUserNotifications.arrayBuffer();
  const privateNotification = await prisma.notification.findFirstOrThrow({ where: { userId: candidate.user.id } });
  assert.equal(privateNotification.readAt, null, "one candidate must not mark another candidate's notifications read");

  const savedJob = await post(`/api/jobs/${job.slug}/save`, {}, candidateB.token);
  assert.equal(savedJob.status, 200, "candidate can save an available job");
  await savedJob.arrayBuffer();
  assert.ok(await prisma.savedJob.findUnique({ where: { userId_jobId: { userId: candidateB.user.id, jobId: job.id } } }));
  assert.equal(await prisma.savedJob.count({ where: { userId: candidate.user.id, jobId: job.id } }), 0, "saved jobs must remain isolated by user ID");

  const candidateBApply = await post(`/api/jobs/${job.slug}/apply`, {
    coverLetter: "A second candidate applies using their own authenticated account.",
    userId: candidate.user.id,
    status: "HIRED",
  }, candidateB.token);
  assert.equal(candidateBApply.status, 200, "candidate can apply to an available job");
  await candidateBApply.arrayBuffer();
  assert.ok(await prisma.application.findFirst({
    where: { jobId: job.id, userId: candidateB.user.id },
  }), "application must be associated with the authenticated candidate, not a client-supplied user ID");
  assert.equal(await prisma.application.count({
    where: { jobId: job.id, userId: candidate.user.id },
  }), 1, "a forged application userId must not mutate another candidate's application");

  const persistedJob = await prisma.job.findUniqueOrThrow({ where: { id: job.id } });
  const persistedApplication = await prisma.application.findUniqueOrThrow({ where: { id: application.id } });
  assert.equal(persistedJob.title, editPayload.title);
  assert.equal(persistedApplication.status, "REVIEWING");

  const missingCronSecret = await fetch(new URL("/api/cron/cleanup", baseUrl), { method: "GET" });
  assert.ok([401, 403].includes(missingCronSecret.status), "cron route must reject requests without its secret");
  await missingCronSecret.arrayBuffer();

  const incorrectCronSecret = await fetch(new URL("/api/cron/cleanup", baseUrl), {
    method: "GET",
    headers: { authorization: `Bearer ${"x".repeat(48)}` },
  });
  assert.ok([401, 403].includes(incorrectCronSecret.status), "cron route must reject an incorrect secret");
  await incorrectCronSecret.arrayBuffer();

  process.stdout.write("Authenticated API security smoke checks passed: role denial, cross-employer job/application IDOR, company ownership/property protection, candidate eligibility, per-user application/save/alert/notification isolation, and cron authentication.\n");
} finally {
  if (userIds.length) await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
}
