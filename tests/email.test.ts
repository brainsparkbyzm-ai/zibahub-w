import assert from "node:assert/strict";
import test from "node:test";
import { emailConfig } from "../lib/email";

const envKeys = ["SMTP_HOST", "EMAIL_FROM", "SMTP_PORT", "SMTP_USER", "SMTP_PASS"] as const;

function withEnv(values: Partial<Record<(typeof envKeys)[number], string | undefined>>, run: () => void) {
  const original = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  for (const key of envKeys) {
    const value = values[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    run();
  } finally {
    for (const key of envKeys) {
      const value = original[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("email is not configured when SMTP host or sender is missing", () => {
  withEnv({ SMTP_HOST: undefined, EMAIL_FROM: "jobs@example.com" }, () => {
    assert.deepEqual(emailConfig(), { configured: false });
  });
});

test("email configuration trims host and sender and defaults to port 587", () => {
  withEnv({ SMTP_HOST: " smtp.example.com ", EMAIL_FROM: " jobs@example.com ", SMTP_PORT: undefined }, () => {
    const config = emailConfig();
    assert.equal(config.configured, true);
    if (!config.configured) return;
    assert.equal(config.host, "smtp.example.com");
    assert.equal(config.from, "jobs@example.com");
    assert.equal(config.port, 587);
  });
});

test("email configuration accepts a valid custom SMTP port", () => {
  withEnv({ SMTP_HOST: "smtp.example.com", EMAIL_FROM: "jobs@example.com", SMTP_PORT: "2525" }, () => {
    const config = emailConfig();
    assert.equal(config.configured, true);
    if (!config.configured) return;
    assert.equal(config.port, 2525);
  });
});

test("invalid SMTP port safely falls back to 587", () => {
  withEnv({ SMTP_HOST: "smtp.example.com", EMAIL_FROM: "jobs@example.com", SMTP_PORT: "not-a-port" }, () => {
    const config = emailConfig();
    assert.equal(config.configured, true);
    if (!config.configured) return;
    assert.equal(config.port, 587);
  });
});

test("email configuration rejects invalid DNS host labels", () => {
  withEnv({ SMTP_HOST: "a".repeat(64), EMAIL_FROM: "jobs@example.com" }, () => {
    assert.deepEqual(emailConfig(), { configured: false });
  });
});

test("email configuration accepts a literal IP address as an SMTP host", () => {
  withEnv({ SMTP_HOST: "127.0.0.1", EMAIL_FROM: "jobs@example.com" }, () => {
    const config = emailConfig();
    assert.equal(config.configured, true);
    if (!config.configured) return;
    assert.equal(config.host, "127.0.0.1");
  });
});


test("email configuration rejects a single-label SMTP host", () => {
  withEnv({ SMTP_HOST: "smtpserver", EMAIL_FROM: "jobs@example.com" }, () => {
    assert.deepEqual(emailConfig(), { configured: false });
  });
});

test("email configuration requires both SMTP username and password when auth is used", () => {
  withEnv({
    SMTP_HOST: "smtp.example.com",
    EMAIL_FROM: "jobs@example.com",
    SMTP_USER: "mailer",
    SMTP_PASS: undefined,
  }, () => {
    assert.deepEqual(emailConfig(), { configured: false });
  });
});
