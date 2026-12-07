import { isIP } from "node:net";
import nodemailer from "nodemailer";

function isValidSmtpHost(host: string) {
  const candidate = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
  if (isIP(candidate) !== 0) return true;

  if (!host || host.length > 253 || /[\s/:?#@]/.test(host)) return false;
  const normalized = host.endsWith(".") ? host.slice(0, -1) : host;
  if (normalized.toLowerCase() === "localhost") return true;

  const labels = normalized.split(".");
  return labels.length >= 2 && labels.every((label) =>
    label.length >= 1 &&
    label.length <= 63 &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label)
  );
}

export function emailConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (!host || !from || !isValidSmtpHost(host) || Boolean(user) !== Boolean(pass)) {
    return { configured: false as const };
  }

  const configuredPort = Number(process.env.SMTP_PORT || 587);
  const port = Number.isInteger(configuredPort) && configuredPort > 0 && configuredPort <= 65535
    ? configuredPort
    : 587;

  return {
    configured: true as const,
    host,
    from,
    port,
    user: user || undefined,
    pass: user ? pass : undefined,
  };
}

export async function sendTransactionalEmail(input: { to: string; subject: string; text: string }) {
  const config = emailConfig();
  if (!config.configured) return { sent: false as const, reason: "not_configured" as const };

  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: config.user ? { user: config.user, pass: config.pass } : undefined,
    connectionTimeout: 5_000,
    greetingTimeout: 5_000,
    socketTimeout: 10_000,
  });

  try {
    await transport.sendMail({
      from: config.from,
      to: input.to,
      subject: input.subject,
      text: input.text,
    });

    return { sent: true as const };
  } catch (error) {
    // Do not expose SMTP hostnames, credentials, recipient addresses, or provider responses.
    const name = error instanceof Error ? error.name : "UnknownError";
    const code =
      error && typeof error === "object" && "code" in error && typeof error.code === "string"
        ? error.code
        : undefined;
    console.error("[email] Transactional delivery failed", {
      errorType: name,
      ...(code ? { errorCode: code } : {}),
    });
    return { sent: false as const, reason: "send_failed" as const };
  } finally {
    transport.close();
  }
}
