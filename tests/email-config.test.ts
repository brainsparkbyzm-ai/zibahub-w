import assert from "node:assert/strict";
import test from "node:test";
import { emailConfig } from "../lib/email";

test("Gmail SMTP configuration requires credentials and normalizes App Password spacing", () => {
  const keys = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "EMAIL_FROM"] as const;
  const previous = new Map(keys.map((key) => [key, process.env[key]]));

  try {
    for (const key of keys) delete process.env[key];
    assert.equal(emailConfig().configured, false, "missing SMTP settings must not be reported as ready");

    process.env.SMTP_HOST = "smtp.gmail.com";
    process.env.SMTP_PORT = "587";
    process.env.SMTP_USER = "zibahubofflicial@gmail.com";
    process.env.SMTP_PASS = "abcd efgh ijkl mnop";
    process.env.EMAIL_FROM = "ZibaHub <zibahubofflicial@gmail.com>";

    const configured = emailConfig();
    assert.equal(configured.configured, true);
    assert.equal(configured.configured ? configured.host : "", "smtp.gmail.com");
    assert.equal(configured.configured ? configured.port : 0, 587);
    assert.equal(configured.configured ? configured.pass : "", "abcdefghijklmnop");

    process.env.SMTP_PASS = "";
    assert.equal(emailConfig().configured, false, "an absent App Password must not report SMTP as ready");

    process.env.SMTP_PASS = "abcdefghijklmnop";
    process.env.SMTP_PORT = "invalid";
    assert.equal(emailConfig().configured, false, "an invalid SMTP port must not report SMTP as ready");
  } finally {
    for (const key of keys) {
      const value = previous.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
