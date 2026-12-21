import Stripe from "stripe";
import { getStripe } from "@/lib/payments";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { readTextBody } from "@/lib/http";
import { extendPlacementWindow } from "@/lib/placement";

async function syncRecruiterSubscription(
  stripe: Stripe,
  stripeSubscriptionId: string,
  localSubscriptionId?: string,
  checkoutSessionId?: string,
) {
  // Always retrieve the owning Stripe subscription so duplicate or late events
  // cannot overwrite the latest billing state with stale event payload data.
  const remote = await stripe.subscriptions.retrieve(stripeSubscriptionId);
  const localId = localSubscriptionId || remote.metadata.subscriptionId;
  if (!localId || remote.metadata.plan !== "RECRUITER_MONTHLY") return false;

  const existing = await db.subscription.findUnique({ where: { id: localId } });
  if (!existing || existing.plan !== "RECRUITER_MONTHLY" || existing.userId !== remote.metadata.userId) return false;
  if (existing.stripeSubId && existing.stripeSubId !== remote.id) return false;
  if (checkoutSessionId && existing.stripeSessionId && existing.stripeSessionId !== checkoutSessionId) return false;

  const customerId = typeof remote.customer === "string" ? remote.customer : remote.customer.id;
  const primaryItem = remote.items.data[0];
  const currentPeriodStart = primaryItem?.current_period_start
    ? new Date(primaryItem.current_period_start * 1000)
    : null;
  const currentPeriodEnd = primaryItem?.current_period_end
    ? new Date(primaryItem.current_period_end * 1000)
    : null;
  const subscribedAmount = primaryItem?.price?.unit_amount ?? existing.amountCents;
  const subscribedCurrency = primaryItem?.price?.currency?.toUpperCase() || existing.currency;
  const newBillingPeriod = Boolean(
    existing.currentPeriodStart &&
    currentPeriodStart &&
    existing.currentPeriodStart.getTime() !== currentPeriodStart.getTime()
  );

  await db.subscription.update({
    where: { id: existing.id },
    data: {
      stripeSubId: remote.id,
      stripeCustomerId: customerId,
      stripeSessionId: checkoutSessionId || existing.stripeSessionId,
      status: remote.status,
      currentPeriodStart,
      currentPeriodEnd,
      amountCents: subscribedAmount,
      currency: subscribedCurrency,
      includedFeaturedPosts: 5,
      ...(newBillingPeriod ? { usedFeaturedPosts: 0 } : {}),
    },
  });
  return true;
}

export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return Response.json({ ok: false, error: { message: "Stripe webhook is not configured." } }, { status: 503 });
  const signature = request.headers.get("stripe-signature");
  if (!signature) return Response.json({ ok: false }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await readTextBody(request), signature, secret);
  } catch {
    return Response.json({ ok: false, error: { message: "Invalid webhook signature." } }, { status: 400 });
  }
  if (event.type === "customer.subscription.created" || event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const subscription = event.data.object as Stripe.Subscription;
    const synced = await syncRecruiterSubscription(stripe, subscription.id);
    if (!synced) return Response.json({ ok: false, error: { message: "Subscription record is not ready for synchronization." } }, { status: 503 });
    return Response.json({ ok: true, subscription: true });
  }

  if (event.type === "checkout.session.expired") {
    const expired = event.data.object as Stripe.Checkout.Session;
    if (expired.mode === "subscription" && expired.metadata?.subscriptionId) {
      await db.subscription.updateMany({
        where: { id: expired.metadata.subscriptionId, stripeSessionId: expired.id, status: "incomplete" },
        data: { status: "incomplete_expired" },
      });
    }
    return Response.json({ ok: true, expired: true });
  }

  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return Response.json({ ok: true, ignored: true });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  if (session.mode === "subscription") {
    const subscriptionId = typeof session.subscription === "string"
      ? session.subscription
      : session.subscription?.id;
    const localSubscriptionId = session.metadata?.subscriptionId;
    if (!subscriptionId || !localSubscriptionId) {
      return Response.json({ ok: false, error: { message: "Subscription checkout is missing its local reference." } }, { status: 503 });
    }
    const synced = await syncRecruiterSubscription(stripe, subscriptionId, localSubscriptionId, session.id);
    if (!synced) return Response.json({ ok: false, error: { message: "Subscription could not be linked to the paying employer." } }, { status: 503 });
    await audit(null, "billing.recruiter_subscription_synced", "Subscription", localSubscriptionId, { stripeSubscriptionId: subscriptionId });
    return Response.json({ ok: true, subscription: true });
  }

  if (session.payment_status !== "paid") return Response.json({ ok: true, pending: true });

  const paymentId = session.metadata?.paymentId;
  const purchaseType = session.metadata?.purchaseType;
  const companyId = session.metadata?.companyId;
  const jobId = session.metadata?.jobId;
  const courseId = session.metadata?.courseId;
  const guestPostId = session.metadata?.guestPostId;
  const tier = session.metadata?.tier;
  const isCompanyListing = purchaseType === "company_listing" && Boolean(companyId);
  const isCompanyPromotion = purchaseType === "company_featured" && Boolean(companyId);
  const isCoursePromotion = purchaseType === "course_featured" && Boolean(companyId) && Boolean(courseId);
  const isSponsoredGuestPost = purchaseType === "sponsored_guest_post" && Boolean(companyId) && Boolean(guestPostId);
  const isJobUpgrade = purchaseType === "job_upgrade" && Boolean(jobId) && (tier === "FEATURED" || tier === "PREMIUM");
  if (!paymentId || (!isCompanyListing && !isCompanyPromotion && !isCoursePromotion && !isSponsoredGuestPost && !isJobUpgrade)) return Response.json({ ok: true, ignored: true });

  const payment = await db.payment.findUnique({ where: { id: paymentId } });
  if (!payment) return Response.json({ ok: false, error: { message: "Payment record not found." } }, { status: 503 });
  const expectedPurpose = isCompanyListing
    ? "company_listing"
    : isCompanyPromotion
      ? "company_featured"
      : isCoursePromotion
        ? "course_featured"
        : isSponsoredGuestPost
          ? "sponsored_guest_post"
          : `job_${tier!.toLowerCase()}`;
  const expectedReference = isCompanyListing || isCompanyPromotion
    ? companyId
    : isCoursePromotion
      ? courseId
      : isSponsoredGuestPost
        ? guestPostId
        : jobId;
  if (!payment.stripeSessionId) return Response.json({ ok: false, error: { message: "Checkout session is still being recorded." } }, { status: 503 });
  if (
    payment.stripeSessionId !== session.id ||
    payment.referenceId !== expectedReference ||
    payment.purpose !== expectedPurpose ||
    session.amount_total !== payment.amountCents ||
    session.currency?.toUpperCase() !== payment.currency.toUpperCase()
  ) {
    await audit(null, "billing.webhook_rejected", "Payment", payment.id, { reason: "session_payment_mismatch" });
    return Response.json({ ok: true, ignored: true });
  }
  if (payment.status === "SUCCEEDED") return Response.json({ ok: true, duplicate: true });
  if (payment.status !== "PENDING" && payment.status !== "REQUIRES_ACTION") {
    await audit(null, "billing.webhook_rejected", "Payment", payment.id, { reason: "payment_not_pending" });
    return Response.json({ ok: true, ignored: true });
  }

  const applied = await db.$transaction(async (tx) => {
    const updatedPayment = await tx.payment.updateMany({
      where: { id: payment.id, stripeSessionId: session.id, status: { in: ["PENDING", "REQUIRES_ACTION"] } },
      data: { status: "SUCCEEDED", stripePaymentId: typeof session.payment_intent === "string" ? session.payment_intent : null },
    });
    if (updatedPayment.count !== 1) return false;

    if (isCompanyListing) {
      const updatedCompany = await tx.company.updateMany({
        where: { id: companyId!, ownerId: payment.userId, status: { in: ["PENDING", "PUBLISHED"] } },
        data: { status: "PUBLISHED" },
      });
      if (updatedCompany.count !== 1) throw new Error("Paid company listing could not be linked to an eligible company.");
      await tx.job.updateMany({
        where: { companyId: companyId!, status: "PENDING" },
        data: { status: "ACTIVE", postedAt: new Date() },
      });
    } else if (isCompanyPromotion) {
      const company = await tx.company.findFirst({
        where: { id: companyId!, ownerId: payment.userId, status: "PUBLISHED" },
        select: { featuredUntil: true },
      });
      if (!company) throw new Error("Paid Featured Employer Profile could not be linked to the paying employer.");
      await tx.company.update({
        where: { id: companyId! },
        data: { featuredUntil: extendPlacementWindow(company.featuredUntil) },
      });
    } else if (isCoursePromotion) {
      const course = await tx.course.findFirst({
        where: {
          id: courseId!,
          companyId: companyId!,
          status: "PUBLISHED",
          company: { ownerId: payment.userId, status: "PUBLISHED" },
        },
        select: { featuredUntil: true },
      });
      if (!course) throw new Error("Paid training promotion could not be linked to the paying employer.");
      await tx.course.update({
        where: { id: courseId! },
        data: { featuredUntil: extendPlacementWindow(course.featuredUntil) },
      });
    } else if (isSponsoredGuestPost) {
      const updatedPost = await tx.guestPost.updateMany({
        where: {
          id: guestPostId!,
          submitterId: payment.userId,
          sponsored: true,
          sponsoredPaidAt: null,
          status: { in: ["SUBMITTED", "UNDER_REVIEW"] },
        },
        data: { sponsoredPaidAt: new Date() },
      });
      if (updatedPost.count !== 1) throw new Error("Paid sponsored guest post could not be linked to the submitting employer.");
    } else {
      const updatedJob = await tx.job.updateMany({
        where: { id: jobId!, status: "ACTIVE", company: { ownerId: payment.userId, status: "PUBLISHED" } },
        data: { tier: tier === "FEATURED" ? "FEATURED" : "PREMIUM" },
      });
      if (updatedJob.count !== 1) throw new Error("Paid promotion could not be linked to an active job owned by the paying employer.");
    }
    return true;
  });

  if (!applied) {
    const latest = await db.payment.findUnique({ where: { id: payment.id } });
    if (latest?.status === "SUCCEEDED" && latest.stripeSessionId === session.id) return Response.json({ ok: true, duplicate: true });
    await audit(null, "billing.webhook_rejected", "Payment", payment.id, { reason: "payment_state_changed" });
    return Response.json({ ok: true, ignored: true });
  }
  await audit(null, "billing.webhook_paid", "Payment", payment.id, {
    purchaseType,
    referenceId: expectedReference,
    ...(tier ? { tier } : {}),
  });
  return Response.json({
    ok: true,
    paymentConfirmed: true,
    entitlementApplied: true,
    editorialReviewRequired: isSponsoredGuestPost,
  });
}
