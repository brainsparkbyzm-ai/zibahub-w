import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { audit } from "@/lib/audit";
import { getJobPricing, getStripe } from "@/lib/payments";
import { brand } from "@/config/brand";
import { getEmployerMarketPricing } from "@/lib/employer-pricing";

async function requireVerifiedEmployer(userId: string) {
  const user = await db.user.findUnique({ where: { id: userId }, select: { role: true, emailVerifiedAt: true } });
  if (!user || (user.role !== "EMPLOYER" && user.role !== "ADMIN")) throw new AppError(403, "employer_only", "An employer account is required.");
  if (!user.emailVerifiedAt) throw new AppError(403, "email_unverified", "Verify your email before purchasing a company listing or job promotion.");
}

async function startPayment(input: {
  userId: string;
  amount: number;
  currency: string;
  purpose: string;
  referenceId: string;
  productName: string;
  metadata: Record<string, string>;
}) {
  const stripe = getStripe();
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
    throw new AppError(503, "payments_not_configured", "Secure online payments are not configured yet. No payment has been taken.");
  }
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0 || !/^[A-Z]{3}$/.test(input.currency)) {
    throw new AppError(503, "pricing_unavailable", "The current listing price is not configured correctly.");
  }
  const payment = await db.payment.create({
    data: {
      userId: input.userId,
      amountCents: input.amount,
      currency: input.currency,
      purpose: input.purpose,
      referenceId: input.referenceId,
      status: "PENDING",
    },
  });
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      success_url: `${brand.url}/employer/billing?payment=success`,
      cancel_url: `${brand.url}/employer/billing?payment=cancelled`,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: input.currency.toLowerCase(),
          unit_amount: input.amount,
          product_data: { name: input.productName },
        },
      }],
      metadata: { paymentId: payment.id, ...input.metadata },
    });
    if (!session.url) throw new AppError(502, "checkout_unavailable", "The payment provider did not return a checkout URL.");
    await db.payment.update({
      where: { id: payment.id },
      data: { stripeSessionId: session.id, status: "REQUIRES_ACTION" },
    });
    await audit(input.userId, "billing.checkout_created", "Payment", payment.id, { purpose: input.purpose, referenceId: input.referenceId });
    return { configured: true as const, url: session.url, paymentId: payment.id };
  } catch (error) {
    await db.payment.updateMany({
      where: { id: payment.id, status: "PENDING" },
      data: { status: "FAILED" },
    });
    throw error;
  }
}

export async function requestCompanyListing(userId: string) {
  await requireVerifiedEmployer(userId);
  const company = await db.company.findUnique({ where: { ownerId: userId } });
  if (!company) throw new AppError(400, "company_required", "Complete your company profile before checkout.");
  if (company.status === "PUBLISHED") throw new AppError(409, "company_already_listed", "Your company listing is already active.");
  if (company.status === "REJECTED" || company.status === "ARCHIVED") throw new AppError(403, "company_inactive", "This company profile cannot be listed. Contact support.");
  const pricing = getEmployerMarketPricing(company.country);
  return startPayment({
    userId,
    amount: pricing.COMPANY,
    currency: pricing.currency,
    purpose: "company_listing",
    referenceId: company.id,
    productName: "ZibaHub company listing",
    metadata: { purchaseType: "company_listing", companyId: company.id },
  });
}

export async function requestJobUpgrade(userId: string, jobId: string, tier: "FEATURED" | "PREMIUM") {
  await requireVerifiedEmployer(userId);
  const job = await db.job.findFirst({
    where: { id: jobId, company: { ownerId: userId, status: "PUBLISHED" }, status: "ACTIVE" },
  });
  if (!job) throw new AppError(404, "not_found", "Choose one of your published jobs to promote.");
  const pricing = getEmployerMarketPricing(job.country);
  return startPayment({
    userId,
    amount: pricing[tier],
    currency: pricing.currency,
    purpose: `job_${tier.toLowerCase()}`,
    referenceId: job.id,
    productName: `ZibaHub ${tier} job promotion`,
    metadata: { purchaseType: "job_upgrade", jobId: job.id, tier },
  });
}

export async function markPayment(actorId: string, paymentId: string, status: "SUCCEEDED" | "CANCELED" | "FAILED") {
  const existing = await db.payment.findUnique({ where: { id: paymentId } });
  if (!existing) throw new AppError(404, "not_found", "Payment not found.");
  if (existing.status === "SUCCEEDED") {
    if (status === "SUCCEEDED") return existing;
    throw new AppError(409, "payment_final", "A successful payment cannot be downgraded.");
  }

  const payment = await db.$transaction(async (tx) => {
    const changed = await tx.payment.updateMany({
      where: { id: paymentId, status: { in: ["PENDING", "REQUIRES_ACTION"] } },
      data: { status },
    });
    if (changed.count !== 1) throw new AppError(409, "payment_state", "Payment status has already changed.");

    if (status === "SUCCEEDED" && existing.purpose === "company_listing") {
      if (!existing.referenceId) throw new AppError(409, "payment_reference", "The payment is missing its company reference.");
      const changedCompany = await tx.company.updateMany({
        where: { id: existing.referenceId, ownerId: existing.userId, status: { in: ["PENDING", "PUBLISHED"] } },
        data: { status: "PUBLISHED" },
      });
      if (changedCompany.count !== 1) throw new AppError(409, "company_not_eligible", "The company listing could not be verified.");
      await tx.job.updateMany({ where: { companyId: existing.referenceId, status: "PENDING" }, data: { status: "ACTIVE", postedAt: new Date() } });
    }

    if (status === "SUCCEEDED" && (existing.purpose === "job_featured" || existing.purpose === "job_premium")) {
      if (!existing.referenceId) throw new AppError(409, "payment_reference", "The payment is missing its job reference.");
      const job = await tx.job.findFirst({
        where: {
          id: existing.referenceId,
          status: "ACTIVE",
          company: { ownerId: existing.userId, status: "PUBLISHED" },
        },
      });
      if (!job) throw new AppError(409, "job_not_eligible", "The job or published company could not be verified.");
      await tx.job.update({ where: { id: job.id }, data: { tier: existing.purpose === "job_featured" ? "FEATURED" : "PREMIUM" } });
    }

    return tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
  });

  await audit(actorId, "billing.mark", "Payment", payment.id, { status });
  return payment;
}
