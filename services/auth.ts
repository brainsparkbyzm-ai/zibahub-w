import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { audit } from "@/lib/audit";
import { sendTransactionalEmail, emailConfig } from "@/lib/email";
import { hashPassword, hashToken, randomToken, verifyPassword } from "@/lib/password";
import { clearRateLimit, rateLimit } from "@/lib/rate-limit";
import { clearSession, createSession } from "@/lib/session";
import { uniqueSlug } from "@/lib/format";
import { brand } from "@/config/brand";
import type { z } from "zod";
import { loginSchema, registerSchema, resetSchema } from "@/validation/auth";

async function alertAdminsOfRepeatedLoginFailures() {
  try {
    const admins = await db.user.findMany({
      where: { role: "ADMIN", status: "ACTIVE" },
      select: { email: true },
      take: 5,
    });
    await Promise.all(admins.map((admin) =>
      sendTransactionalEmail({
        to: admin.email,
        subject: "ZibaHub security alert: repeated failed sign-ins",
        text: "Five failed sign-in attempts against one account were recorded within a 15-minute window. The account email and source IP are not included in this alert. Review the Admin audit log. This alert alone does not establish account compromise.",
      }).catch(() => ({ sent: false as const, reason: "send_failed" as const }))
    ));
  } catch {
    // Sign-in protection must continue even if security-alert email delivery is unavailable.
  }
}

export async function registerUser(input: z.infer<typeof registerSchema>, meta: { ip: string; userAgent: string | null }) {
  await rateLimit(`register:${meta.ip}`, 8, 60 * 60 * 1000);
  if (input.role !== "USER" && input.role !== "EMPLOYER") {
    throw new AppError(400, "invalid_role", "Choose a valid account type.");
  }
  const email = input.email.trim().toLowerCase();
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) throw new AppError(409, "email_taken", "An account with that email already exists.");
  const passwordHash = await hashPassword(input.password);
  const user = await db.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: { email, name: input.name, role: input.role, passwordHash },
    });
    if (input.role === "EMPLOYER") {
      const name = input.companyName?.trim() || `${input.name} Hiring`;
      await tx.company.create({
        data: { ownerId: created.id, name, slug: uniqueSlug(name), status: "PENDING", description: "Company profile is waiting for details." },
      });
    }
    return created;
  });
  await audit(user.id, "user.register", "User", user.id, { role: user.role });
  const verification = await issueVerification(user.id, user.email);
  await createSession(user, meta);
  return { userId: user.id, email: verification };
}

export async function loginUser(input: z.infer<typeof loginSchema>, meta: { ip: string; userAgent: string | null }) {
  const email = input.email.trim().toLowerCase();
  const accountRateKey = `login-account:${hashToken(email)}`;
  await rateLimit(`login:${meta.ip}`, 12, 15 * 60 * 1000);
  const accountAttempts = await rateLimit(accountRateKey, 8, 15 * 60 * 1000);
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    await audit(null, "auth.login_failed", "Auth", null, { attempt: accountAttempts });
    if (accountAttempts === 5) await alertAdminsOfRepeatedLoginFailures();
    throw new AppError(401, "invalid_credentials", "Email or password is incorrect.");
  }
  if (user.status !== "ACTIVE") throw new AppError(403, "suspended", "This account is suspended.");
  // The stored bucket key is hashed (and may live in Redis), so clear it through the shared limiter adapter.
  await clearRateLimit(accountRateKey).catch(() => undefined);
  // Revoke any previous browser session before issuing a fresh identifier.
  await clearSession();
  await createSession(user, meta);
  await audit(user.id, "user.login", "User", user.id);
  return { id: user.id, role: user.role };
}

export async function logoutUser() {
  await clearSession();
}

async function issueVerification(userId: string, email: string) {
  const token = randomToken();
  await db.emailVerificationToken.create({
    data: { userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24) },
  });
  const link = `${brand.url}/verify-email?token=${token}`;
  const mail = await sendTransactionalEmail({
    to: email,
    subject: "Verify your ZibaHub email",
    text: `Confirm your email: ${link}\nThis link expires in 24 hours.`,
  });
  return { sent: mail.sent, configured: emailConfig().configured, devLink: mail.sent ? null : link };
}

export async function issuePasswordResetToken(userId: string, tokenHash: string, expiresAt: Date) {
  // Serialize reset-link issuance per account so concurrent requests cannot
  // leave multiple unconsumed reset links active at the same time.
  return db.$transaction(async (tx) => {
    const lockedUsers = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE
    `;
    if (lockedUsers.length !== 1) {
      throw new AppError(404, "not_found", "Account not found.");
    }
    const now = new Date();
    await tx.passwordResetToken.updateMany({
      where: { userId, usedAt: null },
      data: { usedAt: now },
    });
    return tx.passwordResetToken.create({
      data: { userId, tokenHash, expiresAt },
    });
  });
}

export async function requestPasswordReset(email: string, ip: string) {
  const normalizedEmail = email.trim().toLowerCase();
  await rateLimit(`reset:${ip}`, 6, 60 * 60 * 1000);
  await rateLimit(`reset-account:${hashToken(normalizedEmail)}`, 4, 60 * 60 * 1000);
  const user = await db.user.findUnique({ where: { email: normalizedEmail } });
  if (!user) return { sent: false, configured: emailConfig().configured, neutral: true };
  const token = randomToken();
  await issuePasswordResetToken(user.id, hashToken(token), new Date(Date.now() + 1000 * 60 * 30));
  const link = `${brand.url}/reset-password?token=${token}`;
  const mail = await sendTransactionalEmail({
    to: user.email,
    subject: "Reset your ZibaHub password",
    text: `Reset your password: ${link}\nThis link expires in 30 minutes. If you did not ask for this, ignore it.`,
  });
  await audit(user.id, "user.password_reset_requested", "User", user.id);
  return { sent: mail.sent, configured: emailConfig().configured, neutral: true, devLink: mail.sent ? null : link };
}

export async function resetPassword(input: z.infer<typeof resetSchema>) {
  const now = new Date();
  const row = await db.passwordResetToken.findUnique({ where: { tokenHash: hashToken(input.token) } });
  if (!row || row.usedAt || row.expiresAt <= now) throw new AppError(400, "invalid_token", "This reset link is invalid or expired.");
  const passwordHash = await hashPassword(input.password);
  await db.$transaction(async (tx) => {
    const consumed = await tx.passwordResetToken.updateMany({
      where: { id: row.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (consumed.count !== 1) throw new AppError(400, "invalid_token", "This reset link is invalid or expired.");
    await tx.passwordResetToken.updateMany({
      where: { userId: row.userId, id: { not: row.id }, usedAt: null },
      data: { usedAt: now },
    });
    await tx.user.update({ where: { id: row.userId }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: row.userId } });
  });
  await audit(row.userId, "user.password_reset", "User", row.userId);
}

export async function verifyEmail(token: string) {
  const now = new Date();
  const row = await db.emailVerificationToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.usedAt || row.expiresAt <= now) throw new AppError(400, "invalid_token", "This verification link is invalid or expired.");
  await db.$transaction(async (tx) => {
    const consumed = await tx.emailVerificationToken.updateMany({
      where: { id: row.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (consumed.count !== 1) throw new AppError(400, "invalid_token", "This verification link is invalid or expired.");
    await tx.user.update({ where: { id: row.userId }, data: { emailVerifiedAt: now } });
  });
  await audit(row.userId, "user.email_verified", "User", row.userId);
}

export async function resendVerification(userId: string) {
  await rateLimit(`verify-resend:${hashToken(userId)}`, 4, 60 * 60 * 1000);
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(404, "not_found", "Account not found.");
  if (user.emailVerifiedAt) return { alreadyVerified: true, sent: false, configured: emailConfig().configured, devLink: null };
  const result = await issueVerification(user.id, user.email);
  return { alreadyVerified: false, ...result };
}
