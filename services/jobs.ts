import type { Application, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { audit } from "@/lib/audit";
import { notify } from "@/lib/notifications";
import { uniqueSlug } from "@/lib/format";
import { pageNumber } from "@/lib/query";
import { dispatchInstantAlerts } from "@/services/alerts";
import type { z } from "zod";
import { jobSchema } from "@/validation/content";

const jobInclude = { company: true, trade: true, _count: { select: { applications: true } } } satisfies Prisma.JobInclude;

function activeWhere(): Prisma.JobWhereInput {
  return {
    status: "ACTIVE",
    isSeed: false,
    OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    AND: [
      { OR: [{ companyId: null }, { company: { status: "PUBLISHED" } }] },
      { OR: [{ source: null }, { source: { not: "ARBEITNOW" } }] },
    ],
  };
}

export async function listJobs(query: Record<string, string | undefined>) {
  const requestedPage = pageNumber(query.page);
  const take = 12;
  const filters: Prisma.JobWhereInput[] = [activeWhere()];
  if (query.country) filters.push({ country: query.country });
  if (query.region) filters.push({ region: query.region });
  if (query.city) filters.push({ city: { contains: query.city, mode: "insensitive" } });
  if (query.trade) filters.push({ trade: { slug: query.trade } });
  if (query.sector) {
    const sectorTerms: Record<string, string[]> = {
      hotels: ["hotel", "hospitality", "housekeeping", "front desk", "concierge", "guest services", "room attendant", "hotel manager", "resort"],
      grocery: ["grocery", "supermarket", "cashier", "stocker", "produce", "deli", "store associate", "retail grocery"],
      trainers: ["personal trainer", "fitness trainer", "gym instructor", "fitness coach", "strength coach", "sports coach", "trainer"],
    };
    const terms = sectorTerms[query.sector];
    if (terms) filters.push({ OR: terms.flatMap((term) => [
      { title: { contains: term, mode: "insensitive" as const } },
      { description: { contains: term, mode: "insensitive" as const } },
      { externalCompanyName: { contains: term, mode: "insensitive" as const } },
      { company: { name: { contains: term, mode: "insensitive" as const } } },
    ]) });
  }
  if (query.company) filters.push({ company: { slug: query.company } });
  const employmentTypes = new Set(["FULL_TIME", "PART_TIME", "CONTRACT", "APPRENTICESHIP", "TEMPORARY", "SEASONAL"]);
  const locationTypes = new Set(["ON_SITE", "REMOTE", "HYBRID"]);
  if (query.employment && employmentTypes.has(query.employment)) {
    filters.push({ employmentType: query.employment as Prisma.EnumEmploymentTypeFilter["equals"] });
  }
  if (query.location && locationTypes.has(query.location)) {
    filters.push({ locationType: query.location as Prisma.EnumLocationTypeFilter["equals"] });
  }
  if (query.experience?.trim()) filters.push({ experience: query.experience.trim().slice(0, 40) });
  if (query.apprenticeship === "1") filters.push({ isApprenticeship: true });
  if (query.featured === "1") filters.push({ tier: { in: ["FEATURED", "PREMIUM"] } });

  const minimumSalary = query.salary?.trim() ? Number(query.salary) : NaN;
  if (Number.isFinite(minimumSalary) && minimumSalary >= 0 && minimumSalary <= 10_000_000) {
    filters.push({ salaryMin: { gte: Math.round(minimumSalary * 100) } });
  }
  const postedDays = query.posted?.trim() ? Number(query.posted) : NaN;
  if (Number.isFinite(postedDays) && postedDays > 0 && postedDays <= 3650) {
    filters.push({ postedAt: { gte: new Date(Date.now() - postedDays * 86400000) } });
  }
  const searchTerm = query.q?.trim().slice(0, 100);
  if (searchTerm) {
    filters.push({
      OR: [
        { title: { contains: searchTerm, mode: "insensitive" } },
        { city: { contains: searchTerm, mode: "insensitive" } },
        { externalCompanyName: { contains: searchTerm, mode: "insensitive" } },
        { company: { name: { contains: searchTerm, mode: "insensitive" } } },
      ],
    });
  }
  const where = { AND: filters };
  const total = await db.job.count({ where });
  const pages = Math.max(1, Math.ceil(total / take));
  const page = Math.min(requestedPage, pages);
  const jobs = await db.job.findMany({
    where,
    include: jobInclude,
    orderBy: [{ tier: "desc" }, { postedAt: "desc" }],
    skip: (page - 1) * take,
    take,
  });
  return { jobs, total, page, pages };
}

export async function getPublicJob(slug: string) {
  return db.job.findFirst({ where: { slug, ...activeWhere() }, include: jobInclude });
}

export async function getRelatedJobs(jobId: string, tradeId: string) {
  return db.job.findMany({
    where: { ...activeWhere(), id: { not: jobId }, tradeId },
    include: jobInclude,
    orderBy: [{ tier: "desc" }, { postedAt: "desc" }],
    take: 3,
  });
}

export async function recordJobView(id: string) {
  await db.job.update({ where: { id }, data: { viewCount: { increment: 1 } } });
}

export function dollarsToCents(value?: number) {
  if (value == null || Number.isNaN(value)) return undefined;
  return Math.round(value * 100);
}

async function validatePublishedTrade(tradeId?: string) {
  if (!tradeId) return null;
  const trade = await db.trade.findFirst({
    where: { id: tradeId, status: "PUBLISHED" },
    select: { id: true },
  });
  if (!trade) throw new AppError(400, "trade_unavailable", "Choose an available published trade.");
  return trade.id;
}

export async function createEmployerJob(ownerId: string, input: z.infer<typeof jobSchema>) {
  const company = await db.company.findUnique({ where: { ownerId } });
  if (!company) throw new AppError(400, "company_required", "Create a company profile before posting a job.");
  if (company.status === "REJECTED" || company.status === "ARCHIVED") {
    throw new AppError(403, "company_inactive", "This company profile cannot post jobs.");
  }
  const job = await db.job.create({
    data: {
      slug: uniqueSlug(input.title),
      title: input.title,
      description: input.description,
      companyId: company.id,
      tradeId: await validatePublishedTrade(input.tradeId),
      country: input.country,
      region: input.region || null,
      city: input.city || null,
      salaryMin: dollarsToCents(input.salaryMin),
      salaryMax: dollarsToCents(input.salaryMax),
      salaryCurrency: input.salaryCurrency,
      salaryType: input.salaryType,
      employmentType: input.employmentType,
      experience: input.experience || null,
      skills: (input.skills || "").split(",").map((item) => item.trim()).filter(Boolean),
      requirements: input.requirements || null,
      benefits: input.benefits || null,
      locationType: input.locationType,
      applicationMethod: input.applicationMethod,
      applicationTarget: input.applicationTarget || null,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      tier: "FREE",
      isApprenticeship: Boolean(input.isApprenticeship) || input.employmentType === "APPRENTICESHIP",
      status: "PENDING",
    },
  });
  await audit(ownerId, "job.create", "Job", job.id, { tier: job.tier });
  return job;
}

export async function updateEmployerJob(ownerId: string, jobId: string, input: z.infer<typeof jobSchema>) {
  const job = await db.job.findFirst({ where: { id: jobId, company: { ownerId } } });
  if (!job) throw new AppError(404, "not_found", "Job not found.");
  if (job.status === "CLOSED") throw new AppError(400, "closed", "Closed jobs cannot be edited. Post a new listing.");
  const updated = await db.job.update({
    where: { id: job.id },
    data: {
      title: input.title,
      description: input.description,
      tradeId: await validatePublishedTrade(input.tradeId),
      country: input.country,
      region: input.region || null,
      city: input.city || null,
      salaryMin: dollarsToCents(input.salaryMin),
      salaryMax: dollarsToCents(input.salaryMax),
      salaryCurrency: input.salaryCurrency,
      salaryType: input.salaryType,
      employmentType: input.employmentType,
      experience: input.experience || null,
      skills: (input.skills || "").split(",").map((item) => item.trim()).filter(Boolean),
      requirements: input.requirements || null,
      benefits: input.benefits || null,
      locationType: input.locationType,
      applicationMethod: input.applicationMethod,
      applicationTarget: input.applicationTarget || null,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      isApprenticeship: Boolean(input.isApprenticeship) || input.employmentType === "APPRENTICESHIP",
      status: job.status === "REJECTED" ? "PENDING" : job.status,
    },
  });
  await audit(ownerId, "job.update", "Job", updated.id, { previousStatus: job.status, status: updated.status });
  return updated;
}

export async function setEmployerJobStatus(ownerId: string, jobId: string, status: "ACTIVE" | "PAUSED" | "CLOSED") {
  const job = await db.job.findFirst({ where: { id: jobId, company: { ownerId }, companyId: { not: null } }, include: { company: true } });
  if (!job) throw new AppError(404, "not_found", "Job not found.");
  const allowed: Record<string, string[]> = { ACTIVE: ["PAUSED", "CLOSED"], PAUSED: ["ACTIVE", "CLOSED"] };
  if (!(allowed[job.status] || []).includes(status)) {
    throw new AppError(409, "invalid_transition", "This job status change is not allowed. Refresh the jobs page and try again.");
  }
  if (status === "ACTIVE") {
    if (job.company?.status !== "PUBLISHED") throw new AppError(403, "company_not_approved", "Your company profile must be approved before reopening this job.");
    if (job.expiresAt && job.expiresAt <= new Date()) throw new AppError(400, "job_expired", "This job has expired. Edit the expiry date before reopening it.");
  }
  const updated = await db.job.updateMany({ where: { id: job.id, status: job.status, company: { ownerId } }, data: { status, ...(status === "ACTIVE" ? { postedAt: new Date() } : {}) } });
  if (updated.count !== 1) throw new AppError(409, "job_changed", "This job was updated by another request. Refresh and try again.");
  await audit(ownerId, "job.status_changed", "Job", job.id, { from: job.status, to: status });
  return db.job.findUniqueOrThrow({ where: { id: job.id } });
}

export async function publishJob(actorId: string, jobId: string) {
  const job = await db.$transaction(async (tx) => {
    const updated = await tx.job.updateMany({
      where: {
        id: jobId,
        OR: [{ companyId: null }, { company: { status: "PUBLISHED" } }],
      },
      data: { status: "ACTIVE", postedAt: new Date() },
    });
    if (updated.count !== 1) {
      const exists = await tx.job.findUnique({ where: { id: jobId }, select: { id: true } });
      if (!exists) throw new AppError(404, "not_found", "Job not found.");
      throw new AppError(403, "company_not_approved", "The company must be approved before its job can be published.");
    }
    return tx.job.findUniqueOrThrow({ where: { id: jobId } });
  });
  await audit(actorId, "job.publish", "Job", job.id);
  await Promise.allSettled([dispatchInstantAlerts(job.id)]);
  return job;
}

export async function toggleSave(userId: string, slug: string) {
  const job = await db.job.findFirst({ where: { slug, ...activeWhere() } });
  if (!job) throw new AppError(404, "not_found", "This job is not available to save.");
  const existing = await db.savedJob.findUnique({ where: { userId_jobId: { userId, jobId: job.id } } });
  if (existing) {
    await db.savedJob.delete({ where: { id: existing.id } });
    return { saved: false };
  }
  await db.savedJob.create({ data: { userId, jobId: job.id } });
  return { saved: true };
}

export async function applyToJob(userId: string, slug: string, coverLetter?: string) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(401, "unauthenticated", "Sign in to apply.");
  if (user.role !== "USER") throw new AppError(403, "candidate_only", "Only candidate accounts can apply for jobs.");
  if (!user.emailVerifiedAt) throw new AppError(403, "email_unverified", "Verify your email before applying.");
  const job = await db.job.findFirst({ where: { slug, ...activeWhere() }, include: { company: true } });
  if (!job) throw new AppError(404, "not_found", "This job is not open.");
  if (job.applicationMethod !== "ONSITE") throw new AppError(400, "external_apply", "This employer accepts applications outside ZibaHub.");
  if (!job.company) throw new AppError(400, "external_apply", "This job does not accept applications through ZibaHub.");
  if (job.company.ownerId === userId) throw new AppError(400, "own_job", "You cannot apply to your own listing.");
  const existing = await db.application.findUnique({
    where: { jobId_userId: { jobId: job.id, userId } },
  });
  let application: Application;
  if (existing) {
    const updated = await db.application.updateMany({
      where: { id: existing.id, status: "SUBMITTED" },
      data: { coverLetter: coverLetter || null },
    });
    if (updated.count !== 1) {
      throw new AppError(409, "application_processed", "This application has already been processed and cannot be resubmitted.");
    }
    application = await db.application.findUniqueOrThrow({ where: { id: existing.id } });
  } else {
    try {
      application = await db.application.create({
        data: { jobId: job.id, userId, coverLetter: coverLetter || null, resumeUrl: user.resumeUrl },
      });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
        throw new AppError(409, "application_exists", "An application for this job already exists. Refresh your applications.");
      }
      throw error;
    }
  }
  if (!existing) {
    await Promise.allSettled([
      notify({
        userId: job.company.ownerId,
        type: "APPLICATION",
        title: "New application",
        body: `${user.name} applied for ${job.title}.`,
        href: "/employer/applications",
      }),
      notify({
        userId,
        type: "APPLICATION",
        title: "Application submitted",
        body: `Your application for ${job.title} was sent to ${job.company.name}.`,
        href: "/dashboard/applications",
      }),
    ]);
  }
  return application;
}

export async function reportJob(userId: string | null, slug: string, reason: string, details?: string) {
  const job = await db.job.findUnique({ where: { slug } });
  if (!job) throw new AppError(404, "not_found", "Job not found.");
  return db.report.create({
    data: { reporterId: userId, targetType: "job", targetId: job.id, jobId: job.id, reason, details: details || null },
  });
}

export { jobInclude };


