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
      emailVerifiedAt: role === "USER" ? new Date() : null,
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

  const candidateEdit = await post(`/api/employer/jobs/${job.id}`, editPayload, candidate.token);
  assert.equal(candidateEdit.status, 403, "candidate role must not edit employer jobs");
  await candidateEdit.arrayBuffer();

  const otherEmployerEdit = await post(`/api/employer/jobs/${job.id}`, editPayload, ownerB.token);
  assert.equal(otherEmployerEdit.status, 404, "another employer must not discover or edit this job");
  await otherEmployerEdit.arrayBuffer();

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

  const persistedJob = await prisma.job.findUniqueOrThrow({ where: { id: job.id } });
  const persistedApplication = await prisma.application.findUniqueOrThrow({ where: { id: application.id } });
  assert.equal(persistedJob.title, editPayload.title);
  assert.equal(persistedApplication.status, "REVIEWING");

  const missingCronSecret = await fetch(new URL("/api/cron/cleanup", baseUrl), { method: "POST" });
  assert.ok([401, 403].includes(missingCronSecret.status), "cron route must reject requests without its secret");
  await missingCronSecret.arrayBuffer();

  process.stdout.write("Authenticated API security smoke checks passed: role denial, cross-employer job/application IDOR, owner access, and cron authentication.\n");
} finally {
  if (userIds.length) await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  await prisma.$disconnect();
}
