import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { notify } from "@/lib/notifications";
import { sendTransactionalEmail, emailConfig } from "@/lib/email";
import { brand } from "@/config/brand";

type AlertFilters = { keywords?: string; country?: string; tradeId?: string; salaryMin?: number };

function matches(job: { title: string; country: string; tradeId: string | null; salaryMin: number | null }, filters: AlertFilters) {
  if (filters.country && filters.country !== job.country) return false;
  if (filters.tradeId && filters.tradeId !== job.tradeId) return false;
  if (filters.salaryMin && (job.salaryMin == null || job.salaryMin < filters.salaryMin * 100)) return false;
  if (filters.keywords && !job.title.toLowerCase().includes(filters.keywords.toLowerCase())) return false;
  return true;
}

export async function dispatchInstantAlerts(jobId: string) {
  const now = new Date();
  const job = await db.job.findFirst({
    where: {
      id: jobId,
      status: "ACTIVE",
      isSeed: false,
      AND: [
        { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        { OR: [{ companyId: null }, { company: { status: "PUBLISHED" } }] },
        { OR: [{ source: null }, { source: { not: "ARBEITNOW" } }] },
      ],
    },
    include: { company: true },
  });
  if (!job) return { notified: 0, email: emailConfig() };

  const alerts = await db.jobAlert.findMany({ where: { active: true, frequency: "INSTANT" }, include: { user: true } });
  let notified = 0;
  for (const alert of alerts) {
    const filters = alert.filters as AlertFilters;
    if (!matches(job, filters)) continue;
    const results = await Promise.allSettled([
      notify({
        userId: alert.userId,
        type: "JOB_ALERT",
        title: alert.name,
        body: `${job.title} at ${(job.externalCompanyName || job.company?.name || "Employer")} matches this alert.`,
        href: `/jobs/${job.slug}`,
      }),
      sendTransactionalEmail({
        to: alert.user.email,
        subject: `ZibaHub alert: ${job.title}`,
        text: `${job.title} at ${(job.externalCompanyName || job.company?.name || "Employer")} matches "${alert.name}".\n${brand.url}/jobs/${job.slug}`,
      }),
    ]);
    if (results[0]?.status === "fulfilled" || (results[1]?.status === "fulfilled" && results[1].value.sent)) {
      await db.jobAlert.update({ where: { id: alert.id }, data: { lastSentAt: now } });
      notified += 1;
    }
  }
  return { notified, email: emailConfig() };
}

export async function runDigest(frequency: "DAILY" | "WEEKLY") {
  const now = new Date();
  const alerts = await db.jobAlert.findMany({ where: { active: true, frequency }, include: { user: true } });
  let notified = 0;
  let scanned = 0;

  for (const alert of alerts) {
    const filters = alert.filters as AlertFilters;
    const since = new Date(Math.max(
      now.getTime() - (frequency === "DAILY" ? 1 : 7) * 86400000,
      alert.lastSentAt?.getTime() ?? 0,
    ));
    const where: Prisma.JobWhereInput = {
      status: "ACTIVE",
      isSeed: false,
      postedAt: { gte: since },
      AND: [
        { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        { OR: [{ companyId: null }, { company: { status: "PUBLISHED" } }] },
        { OR: [{ source: null }, { source: { not: "ARBEITNOW" } }] },
      ],
      ...(filters.country ? { country: filters.country } : {}),
      ...(filters.tradeId ? { tradeId: filters.tradeId } : {}),
      ...(filters.salaryMin != null ? { salaryMin: { gte: filters.salaryMin * 100 } } : {}),
      ...(filters.keywords?.trim() ? {
        title: { contains: filters.keywords.trim().slice(0, 80), mode: "insensitive" },
      } : {}),
    };
    const hits = await db.job.findMany({
      where,
      include: { company: true },
      orderBy: { postedAt: "desc" },
      take: 100,
    });
    scanned += hits.length;
    if (!hits.length) continue;

    const results = await Promise.allSettled([
      notify({
        userId: alert.userId,
        type: "JOB_ALERT",
        title: `${hits.length} new match${hits.length === 1 ? "" : "es"}`,
        body: hits.slice(0, 3).map((job) => job.title).join(", "),
        href: "/jobs",
      }),
      sendTransactionalEmail({
        to: alert.user.email,
        subject: `ZibaHub ${frequency.toLowerCase()} job alert`,
        text: hits.map((job) => `${job.title} — ${brand.url}/jobs/${job.slug}`).join("\n"),
      }),
    ]);
    if (results[0]?.status === "fulfilled" || (results[1]?.status === "fulfilled" && results[1].value.sent)) {
      await db.jobAlert.update({ where: { id: alert.id }, data: { lastSentAt: now } });
      notified += 1;
    }
  }
  return { notified, scanned, email: emailConfig() };
}

export type { Prisma };
