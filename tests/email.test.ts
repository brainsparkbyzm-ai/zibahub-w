import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:net";
import { emailConfig, sendTransactionalEmail } from "../lib/email";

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


test("transactional email completes SMTP delivery handshake and submits the message", async () => {
  const receivedMessages: string[] = [];
  const server = createServer((socket) => {
    let buffer = "";
    let messageData = "";
    let readingMessage = false;
    socket.write("220 localhost ESMTP test server\\r\\n");

    socket.on("data", (chunk) => {
      buffer += chunk.toString("utf8");

      while (true) {
        if (readingMessage) {
          const terminator = buffer.indexOf("\\r\\n.\\r\\n");
          if (terminator < 0) {
            messageData += buffer;
            buffer = "";
            return;
          }
          messageData += buffer.slice(0, terminator + 2);
          receivedMessages.push(messageData);
          messageData = "";
          buffer = buffer.slice(terminator + 5);
          readingMessage = false;
          socket.write("250 2.0.0 Message accepted for delivery\\r\\n");
          continue;
        }

        const boundary = buffer.indexOf("\\r\\n");
        if (boundary < 0) return;
        const line = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const command = line.toUpperCase();

        if (command.startsWith("EHLO") || command.startsWith("HELO")) {
          socket.write("250-localhost\\r\\n250 PIPELINING\\r\\n");
        } else if (command.startsWith("MAIL FROM") || command.startsWith("RCPT TO")) {
          socket.write("250 2.1.0 OK\\r\\n");
        } else if (command === "DATA") {
          readingMessage = true;
          socket.write("354 End data with <CR><LF>.<CR><LF>\\r\\n");
        } else if (command === "QUIT") {
          socket.write("221 2.0.0 Bye\\r\\n");
        } else {
          socket.write("250 2.0.0 OK\\r\\n");
        }
      }
    });
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = server.address();
  assert.ok(address && typeof address !== "string", "mock SMTP server should bind to a TCP port");

  const keys = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "EMAIL_FROM"] as const;
  const original = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) {
    const value: Record<(typeof keys)[number], string | undefined> = {
      SMTP_HOST: "127.0.0.1",
      SMTP_PORT: String(address.port),
      SMTP_USER: undefined,
      SMTP_PASS: undefined,
      EMAIL_FROM: "jobs@example.com",
    };
    if (value[key] === undefined) delete process.env[key];
    else process.env[key] = value[key];
  }

  try {
    const result = await sendTransactionalEmail({
      to: "candidate@example.com",
      subject: "ZibaHub SMTP integration test",
      text: "Transactional delivery smoke test.",
    });
    assert.deepEqual(result, { sent: true });
    assert.equal(receivedMessages.length, 1, "SMTP server should receive exactly one message");
    assert.match(receivedMessages[0], /To: candidate@example\\.com/i);
    assert.match(receivedMessages[0], /Subject: ZibaHub SMTP integration test/i);
    assert.match(receivedMessages[0], /Transactional delivery smoke test\\./);
  } finally {
    for (const key of keys) {
      const value = original[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
});
