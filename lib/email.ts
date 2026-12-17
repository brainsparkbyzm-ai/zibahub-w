import nodemailer from "nodemailer";

type EmailConfig =
  | { configured: false }
  | {
      configured: true;
      host: string;
      from: string;
      port: number;
      user: string;
      pass: string;
    };

export function emailConfig(): EmailConfig {
  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  const user = process.env.SMTP_USER?.trim();
  // Google displays App Passwords in groups; SMTP authentication needs the
  // same 16 characters without spaces.
  const pass = process.env.SMTP_PASS?.replace(/\\s+/g, "");
  const port = Number(process.env.SMTP_PORT || 587);

  if (
    !host ||
    !from ||
    !user ||
    !pass ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    return { configured: false };
  }

  return { configured: true, host, from, port, user, pass };
}

export async function sendTransactionalEmail(input: {
  to: string;
  subject: string;
  text: string;
}) {
  const config = emailConfig();
  if (!config.configured) {
    return { sent: false as const, reason: "not_configured" as const };
  }

  let transport: ReturnType<typeof nodemailer.createTransport> | undefined;
  try {
    transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      requireTLS: config.port === 587,
      auth: { user: config.user, pass: config.pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
      tls: { minVersion: "TLSv1.2" },
    });

    await transport.sendMail({
      from: config.from,
      to: input.to,
      subject: input.subject,
      text: input.text,
    });
    return { sent: true as const, reason: null };
  } catch (error) {
    const deliveryError = error as NodeJS.ErrnoException & {
      command?: string;
      responseCode?: number;
    };
    // Keep diagnostics useful without logging addresses, message contents,
    // SMTP responses, or credentials.
    console.error("[email] Transactional delivery failed", {
      code: deliveryError.code || "UNKNOWN",
      command: deliveryError.command || "UNKNOWN",
      responseCode: deliveryError.responseCode || null,
    });
    return { sent: false as const, reason: "send_failed" as const };
  } finally {
    transport?.close();
  }
}
