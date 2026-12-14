import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { db } from "../lib/db";
import { AppError } from "../lib/errors";
import { clearRateLimit, rateLimit } from "../lib/rate-limit";
import { setEmployerJobStatus, updateEmployerJob } from "../services/jobs";
import { findEmployerApplication } from "../services/employer-applications";
import { jobSchema } from "../validation/content";
import { issuePasswordResetToken, resetPassword } from "../services/auth";
import { hashToken } from "../lib/password";

const databaseReady = Boolean(process.env.DATABASE_URL);

test("employer object access is scoped to the owning company", { skip: !databaseReady }, async () => {
  const marker = randomUUID();
  const userIds: string[] = [];

  try {
    const employerA = await db.user.create({
      data: { email: `security-owner-a-${marker}@example.test`, passwordHash: "test-only", name: "Employer A", role: "EMPLOYER" },
    });
    userIds.push(employerA.id);
    const employerB = await db.user.create({
      data: { email: `security-owner-b-${marker}@example.test`, passwordHash: "test-only", name: "Employer B", role: "EMPLOYER" },
    });
    userIds.push(employerB.id);
    const candidate = await db.user.create({
      data: { email: `security-candidate-${marker}@example.test`, passwordHash: "test-only", name: "Candidate", role: "USER" },
    });
    userIds.push(candidate.id);

    const companyA = await db.company.create({
      data: { ownerId: employerA.id, name: `Owner A ${marker}`, slug: `owner-a-${marker}`, status: "PUBLISHED" },
    });
    const job = await db.job.create({
      data: {
        slug: `security-job-${marker}`,
        title: "Senior electrician",
        description: "A detailed electrician position for authorization regression testing.",
        companyId: companyA.id,
        country: "Canada",
        employmentType: "FULL_TIME",
        locationType: "ON_SITE",
        applicationMethod: "ONSITE",
        status: "ACTIVE",
      },
    });
    const application = await db.application.create({
      data: { jobId: job.id, userId: candidate.id, coverLetter: "Authorization test application." },
    });

    await assert.rejects(
      () => setEmployerJobStatus(employerB.id, job.id, "CLOSED"),
      (error: unknown) => error instanceof AppError && error.status === 404,
    );
    await assert.rejects(
      () => updateEmployerJob(employerB.id, job.id, jobSchema.parse({
        title: "Unauthorized title",
        description: "A replacement description that should never be applied by a different employer.",
        country: "Canada",
        employmentType: "FULL_TIME",
        locationType: "ON_SITE",
        applicationMethod: "ONSITE",
      })),
      (error: unknown) => error instanceof AppError && error.status === 404,
    );
    assert.equal(await findEmployerApplication(employerB.id, application.id), null);
    assert.ok(await findEmployerApplication(employerA.id, application.id));

    const unchanged = await db.job.findUniqueOrThrow({ where: { id: job.id } });
    assert.equal(unchanged.title, "Senior electrician");
    assert.equal(unchanged.status, "ACTIVE");

    await setEmployerJobStatus(employerA.id, job.id, "PAUSED");
    await updateEmployerJob(employerA.id, job.id, jobSchema.parse({
      title: "Updated electrician",
      description: "A replacement description submitted by the company that owns this particular job record.",
      country: "Canada",
      employmentType: "FULL_TIME",
      locationType: "ON_SITE",
      applicationMethod: "ONSITE",
    }));
    const updated = await db.job.findUniqueOrThrow({ where: { id: job.id } });
    assert.equal(updated.title, "Updated electrician");
    assert.equal(updated.status, "PAUSED");

    const rejectedJob = await db.job.create({
      data: {
        slug: `security-rejected-job-${marker}`,
        title: "Rejected electrician",
        description: "A rejected job is resubmitted for review when its owning employer edits it.",
        companyId: companyA.id,
        country: "Canada",
        employmentType: "FULL_TIME",
        locationType: "ON_SITE",
        applicationMethod: "ONSITE",
        status: "REJECTED",
      },
    });
    await updateEmployerJob(employerA.id, rejectedJob.id, jobSchema.parse({
      title: "Resubmitted electrician",
      description: "The owning employer has corrected the job details and is resubmitting this listing for review.",
      country: "Canada",
      employmentType: "FULL_TIME",
      locationType: "ON_SITE",
      applicationMethod: "ONSITE",
    }));
    const resubmittedJob = await db.job.findUniqueOrThrow({ where: { id: rejectedJob.id } });
    assert.equal(resubmittedJob.status, "PENDING", "editing a rejected job must require renewed moderation");
  } finally {
    if (userIds.length) await db.user.deleteMany({ where: { id: { in: userIds } } });
  }
});

test("PostgreSQL fallback rate limiter atomically enforces concurrent requests", { skip: !databaseReady }, async () => {
  const key = `security-rate-limit-${randomUUID()}`;
  try {
    const attempts = await Promise.all(Array.from({ length: 12 }, async () => {
      try {
        await rateLimit(key, 5, 60_000);
        return "allowed";
      } catch (error) {
        if (error instanceof AppError && error.status === 429) return "limited";
        throw error;
      }
    }));
    assert.equal(attempts.filter((item) => item === "allowed").length, 5);
    assert.equal(attempts.filter((item) => item === "limited").length, 7);
  } finally {
    await clearRateLimit(key);
  }
});


test("password reset issuance serializes concurrent links and password changes revoke every outstanding link", { skip: !databaseReady }, async () => {
  const marker = randomUUID();
  let userId: string | null = null;
  try {
    const user = await db.user.create({
      data: {
        email: `security-reset-${marker}@example.test`,
        passwordHash: "test-only",
        name: "Password Reset Test",
        role: "USER",
      },
    });
    userId = user.id;

    const rawTokens = [randomUUID(), randomUUID()];
    await Promise.all(rawTokens.map((token) =>
      issuePasswordResetToken(user.id, hashToken(token), new Date(Date.now() + 30 * 60 * 1000))
    ));

    let tokenRows = await db.passwordResetToken.findMany({
      where: { userId: user.id },
    });
    assert.equal(tokenRows.length, 2);
    assert.equal(tokenRows.filter((row) => row.usedAt === null).length, 1,
      "concurrent reset requests must leave only one active reset link");

    const activeTokenRow = tokenRows.find((row) => row.usedAt === null);
    assert.ok(activeTokenRow);
    const activeToken = rawTokens.find((token) => hashToken(token) === activeTokenRow.tokenHash);
    assert.ok(activeToken);

    await resetPassword({ token: activeToken, password: "A-secure-test-password-2026!" });
    tokenRows = await db.passwordResetToken.findMany({
      where: { userId: user.id },
    });
    assert.ok(tokenRows.every((row) => row.usedAt !== null),
      "successfully changing a password must revoke every outstanding reset link");

    await assert.rejects(
      () => resetPassword({ token: activeToken, password: "Another-secure-test-password-2026!" }),
      (error: unknown) => error instanceof AppError && error.status === 400,
      "a consumed reset link cannot be reused",
    );
  } finally {
    if (userId) await db.user.delete({ where: { id: userId } });
  }
});
