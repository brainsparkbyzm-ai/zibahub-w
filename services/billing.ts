import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { audit } from "@/lib/audit";
import { getStripe, paymentsConfigured } from "@/lib/payments";
import { brand } from "@/config/brand";
import { getEmployerMarketPricing, isSupportedEmployerMarket } from "@/lib/employer-pricing";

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
  successUrl?: string;
  cancelUrl?: string;
}) {
  const stripe = getStripe();
  if (!stripe || !paymentsConfigured()) {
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
      success_url: input.successUrl || `${brand.url}/employer/billing?payment=success`,
      cancel_url: input.cancelUrl || `${brand.url}/employer/billing?payment=cancelled`,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: input.currency.toLowerCase(),
          unit_amount: input.amount,
          product_data: { name: input.productName },
        },
      }],
      metadata: { paymentId: payment.id, ...input.metadata },
    }, { idempotencyKey: `zibahub-payment-${payment.id}` });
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

function requireSupportedBillingMarket(country: string | null | undefined, product: string) {
  if (!isSupportedEmployerMarket(country)) {
    throw new AppError(400, "billing_market_required", `Choose a supported country for this ${product} before checkout.`);
  }
}

export async function requestCompanyListing(userId: string) {
  await requireVerifiedEmployer(userId);
  const company = await db.company.findUnique({ where: { ownerId: userId } });
  if (!company) throw new AppError(400, "company_required", "Complete your company profile before checkout.");
  requireSupportedBillingMarket(company.country, "company listing");
  if (company.status === "PUBLISHED") throw new AppError(409, "company_already_listed", "Your company listing is already active.");
  if (company.status === "REJECTED" || company.status === "ARCHIVED") throw new AppError(403, "company_inactive", "This company profile cannot be listed. Contact support.");
  const stripe = getStripe();
  if (!stripe || !paymentsConfigured()) {
    throw new AppError(503, "payments_not_configured", "Secure online payments are not configured yet. No payment has been taken.");
  }
  const previousPayment = await db.payment.findFirst({
    where: { userId, purpose: "company_listing", referenceId: company.id, status: { in: ["PENDING", "REQUIRES_ACTION"] }, stripeSessionId: { not: null } },
    orderBy: { createdAt: "desc" },
  });
  if (previousPayment?.stripeSessionId) {
    const previousSession = await stripe.checkout.sessions.retrieve(previousPayment.stripeSessionId);
    if (previousSession.status === "open" && previousSession.url) {
      return { configured: true as const, url: previousSession.url, paymentId: previousPayment.id };
    }
    if (previousSession.status === "complete") {
      throw new AppError(409, "company_listing_confirmation_pending", "Stripe has completed this payment. Your company listing is awaiting payment confirmation; refresh this page shortly.");
    }
    await db.payment.updateMany({ where: { id: previousPayment.id, status: { in: ["PENDING", "REQUIRES_ACTION"] } }, data: { status: "CANCELED" } });
  }
  const pricing = getEmployerMarketPricing(company.country);
  return startPayment({
    userId,
    amount: pricing.COMPANY,
    currency: pricing.currency,
    purpose: "company_listing",
    referenceId: company.id,
    productName: "ZibaHub company listing",
    metadata: { purchaseType: "company_listing", companyId: company.id },
    successUrl: `${brand.url}/employer/profile?payment=success`,
    cancelUrl: `${brand.url}/employer/profile?payment=cancelled`,
  });
}

export async function requestJobUpgrade(userId: string, jobId: string, tier: "FEATURED" | "PREMIUM") {
  await requireVerifiedEmployer(userId);
  const job = await db.job.findFirst({
    where: { id: jobId, company: { ownerId: userId, status: "PUBLISHED" }, status: "ACTIVE" },
  });
  if (!job) throw new AppError(404, "not_found", "Choose one of your published jobs to promote.");
  requireSupportedBillingMarket(job.country, "job promotion");
  if (job.tier === tier || job.tier === "PREMIUM") {
    throw new AppError(409, "job_already_promoted", "This vacancy already has the selected or a higher promotion tier.");
  }

  // Recruiter subscribers receive five Featured upgrades in each paid billing month.
  if (tier === "FEATURED") {
    const now = new Date();
    const subscription = await db.subscription.findFirst({
      where: {
        userId,
        plan: "RECRUITER_MONTHLY",
        status: { in: ["active", "trialing"] },
        currentPeriodEnd: { gt: now },
        usedFeaturedPosts: { lt: 5 },
      },
      orderBy: { currentPeriodEnd: "desc" },
    });
    if (subscription) {
      const applied = await db.$transaction(async (tx) => {
        const credit = await tx.subscription.updateMany({
          where: {
            id: subscription.id,
            status: { in: ["active", "trialing"] },
            currentPeriodEnd: { gt: now },
            usedFeaturedPosts: subscription.usedFeaturedPosts,
          },
          data: { usedFeaturedPosts: { increment: 1 } },
        });
        if (credit.count !== 1) return false;
        const promoted = await tx.job.updateMany({
          where: { id: job.id, companyId: job.companyId, status: "ACTIVE", tier: "FREE" },
          data: { tier: "FEATURED" },
        });
        if (promoted.count !== 1) throw new AppError(409, "job_already_promoted", "This vacancy was promoted by another request. No credit was used.");
        return true;
      });
      if (applied) {
        await audit(userId, "billing.recruiter_credit_used", "Job", job.id, { subscriptionId: subscription.id, tier: "FEATURED" });
        return { configured: true as const, creditApplied: true as const, url: null, paymentId: null };
      }
    }
  }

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

export async function requestCompanyPromotion(userId: string) {
  await requireVerifiedEmployer(userId);
  const company = await db.company.findUnique({ where: { ownerId: userId } });
  if (!company || company.status !== "PUBLISHED") {
    throw new AppError(403, "company_not_published", "Publish and verify your company profile before promoting it.");
  }
  requireSupportedBillingMarket(company.country, "employer profile promotion");
  if (company.featuredUntil && company.featuredUntil > new Date()) {
    throw new AppError(409, "company_already_featured", "Your company profile already has an active Featured placement.");
  }
  const pricing = getEmployerMarketPricing(company.country);
  return startPayment({
    userId,
    amount: pricing.SPONSORED_PLACEMENT,
    currency: pricing.currency,
    purpose: "company_featured",
    referenceId: company.id,
    productName: "ZibaHub Featured Employer Profile — 30 days",
    metadata: { purchaseType: "company_featured", companyId: company.id },
  });
}

export async function requestCoursePromotion(userId: string, courseId: string) {
  await requireVerifiedEmployer(userId);
  const course = await db.course.findFirst({
    where: {
      id: courseId,
      status: "PUBLISHED",
      company: { ownerId: userId, status: "PUBLISHED" },
    },
    include: { company: { select: { country: true } } },
  });
  if (!course) throw new AppError(404, "course_not_found", "Choose one of your own published training courses.");
  requireSupportedBillingMarket(course.country || course.company?.country, "training promotion");
  if (course.featuredUntil && course.featuredUntil > new Date()) {
    throw new AppError(409, "course_already_featured", "This course already has an active Featured placement.");
  }
  const pricing = getEmployerMarketPricing(course.company?.country || course.country);
  return startPayment({
    userId,
    amount: pricing.TRAINING_PROMOTION,
    currency: pricing.currency,
    purpose: "course_featured",
    referenceId: course.id,
    productName: `ZibaHub Featured Training Course — ${course.title} — 30 days`,
    metadata: { purchaseType: "course_featured", courseId: course.id, companyId: course.companyId || "" },
  });
}

export async function requestSponsoredGuestPost(userId: string, guestPostId: string) {
  await requireVerifiedEmployer(userId);
  const company = await db.company.findUnique({ where: { ownerId: userId } });
  if (!company || company.status !== "PUBLISHED") {
    throw new AppError(403, "company_not_published", "Publish your company profile before purchasing sponsored editorial placement.");
  }
  requireSupportedBillingMarket(company.country, "sponsored editorial placement");
  const post = await db.guestPost.findFirst({
    where: {
      id: guestPostId,
      submitterId: userId,
      sponsored: true,
      status: { in: ["SUBMITTED", "UNDER_REVIEW"] },
    },
    select: { id: true, title: true, sponsoredPaidAt: true },
  });
  if (!post) throw new AppError(404, "guest_post_not_found", "Choose your own sponsored article submission awaiting editorial review.");
  if (post.sponsoredPaidAt) throw new AppError(409, "guest_post_already_paid", "This sponsored article has already been paid.");

  const stripe = getStripe();
  if (!stripe || !paymentsConfigured()) {
    throw new AppError(503, "payments_not_configured", "Live sponsored placement checkout is not active yet. No charge has been taken.");
  }

  const outstanding = await db.payment.findFirst({
    where: {
      userId,
      purpose: "sponsored_guest_post",
      referenceId: post.id,
      status: { in: ["PENDING", "REQUIRES_ACTION"] },
      stripeSessionId: { not: null },
    },
    orderBy: { createdAt: "desc" },
  });
  if (outstanding?.stripeSessionId) {
    const existingSession = await stripe.checkout.sessions.retrieve(outstanding.stripeSessionId);
    if (existingSession.status === "open" && existingSession.url) {
      return { configured: true as const, url: existingSession.url, paymentId: outstanding.id };
    }
    await db.payment.updateMany({
      where: { id: outstanding.id, status: { in: ["PENDING", "REQUIRES_ACTION"] } },
      data: { status: "CANCELED" },
    });
  }

  const pricing = getEmployerMarketPricing(company.country);
  return startPayment({
    userId,
    amount: pricing.SPONSORED_PLACEMENT,
    currency: pricing.currency,
    purpose: "sponsored_guest_post",
    referenceId: post.id,
    productName: `ZibaHub Sponsored Article Review — ${post.title}`,
    metadata: { purchaseType: "sponsored_guest_post", guestPostId: post.id, companyId: company.id },
  });
}

export async function requestRecruiterSubscription(userId: string) {
  await requireVerifiedEmployer(userId);
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });
  const company = await db.company.findUnique({ where: { ownerId: userId } });
  if (!company) throw new AppError(400, "company_required", "Complete your company profile before subscribing.");
  if (company.status !== "PUBLISHED") {
    throw new AppError(403, "company_not_published", "Publish your company listing before starting a recruiter membership.");
  }
  requireSupportedBillingMarket(company.country, "recruiter membership");

  const stripe = getStripe();
  if (!stripe || !paymentsConfigured()) {
    throw new AppError(503, "payments_not_configured", "Secure online payments are not configured yet. No subscription has been started.");
  }

  const now = new Date();
  const active = await db.subscription.findFirst({
    where: { userId, plan: "RECRUITER_MONTHLY", status: { in: ["active", "trialing"] }, currentPeriodEnd: { gt: now } },
  });
  if (active) throw new AppError(409, "subscription_active", "Your recruiter membership is already active. Manage it from the billing portal.");

  const pricing = getEmployerMarketPricing(company.country);
  let local = await db.subscription.findFirst({
    where: {
      userId,
      plan: "RECRUITER_MONTHLY",
      status: { in: ["incomplete", "pending"] },
      createdAt: { gt: new Date(now.getTime() - 30 * 60 * 1000) },
    },
    orderBy: { createdAt: "desc" },
  });

  if (local?.stripeSessionId) {
    const existingSession = await stripe.checkout.sessions.retrieve(local.stripeSessionId);
    if (existingSession.status === "open" && existingSession.url) {
      return { configured: true as const, url: existingSession.url, subscriptionId: local.id };
    }
    if (existingSession.status === "complete") {
      throw new AppError(409, "subscription_confirmation_pending", "Stripe has completed checkout. Your membership is awaiting webhook confirmation; refresh this page before starting another subscription.");
    }
    if (existingSession.status !== "expired") {
      throw new AppError(409, "subscription_session_state", "Your previous checkout session is being reconciled. Please refresh billing before retrying.");
    }
    await db.subscription.update({ where: { id: local.id }, data: { status: "incomplete_expired" } });
    local = null;
  }

  if (!local) {
    local = await db.subscription.create({
      data: {
        userId,
        plan: "RECRUITER_MONTHLY",
        status: "incomplete",
        amountCents: pricing.RECRUITER_MONTHLY,
        currency: pricing.currency,
        includedFeaturedPosts: 5,
        usedFeaturedPosts: 0,
      },
    });
  }

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer_email: user?.email,
      success_url: `${brand.url}/employer/billing?subscription=success`,
      cancel_url: `${brand.url}/employer/billing?subscription=cancelled`,
      allow_promotion_codes: true,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: pricing.currency.toLowerCase(),
          unit_amount: pricing.RECRUITER_MONTHLY,
          recurring: { interval: "month" },
          product_data: { name: "ZibaHub Recruiter Membership" },
        },
      }],
      metadata: {
        purchaseType: "recruiter_subscription",
        subscriptionId: local.id,
        userId,
        plan: "RECRUITER_MONTHLY",
      },
      subscription_data: {
        metadata: {
          subscriptionId: local.id,
          userId,
          plan: "RECRUITER_MONTHLY",
        },
      },
    }, { idempotencyKey: `zibahub-recruiter-subscription-${local.id}` });

    if (!session.url) throw new AppError(502, "checkout_unavailable", "Stripe did not return a subscription checkout URL.");
    await db.subscription.update({
      where: { id: local.id },
      data: { stripeSessionId: session.id },
    });
    await audit(userId, "billing.recruiter_checkout_created", "Subscription", local.id, { currency: pricing.currency, amount: pricing.RECRUITER_MONTHLY });
    return { configured: true as const, url: session.url, subscriptionId: local.id };
  } catch (error) {
    // Keep the same local identity so a retry can reuse the same Stripe idempotency key.
    throw error;
  }
}

export async function createRecruiterPortalSession(userId: string) {
  await requireVerifiedEmployer(userId);
  const stripe = getStripe();
  if (!stripe || !paymentsConfigured()) throw new AppError(503, "payments_not_configured", "Stripe billing is not activated yet.");
  const subscription = await db.subscription.findFirst({
    where: {
      userId,
      plan: "RECRUITER_MONTHLY",
      status: { in: ["active", "trialing", "past_due", "unpaid"] },
      stripeCustomerId: { not: null },
    },
    orderBy: { updatedAt: "desc" },
  });
  if (!subscription?.stripeCustomerId) {
    throw new AppError(404, "subscription_not_found", "No recruiter billing account is available to manage yet.");
  }
  const session = await stripe.billingPortal.sessions.create({
    customer: subscription.stripeCustomerId,
    return_url: `${brand.url}/employer/billing`,
  });
  return { url: session.url };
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
