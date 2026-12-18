export class AppError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function safeErrorMetadata(error: unknown) {
  if (!(error instanceof Error)) return { errorType: "UnknownError" };
  const code =
    "code" in error && typeof error.code === "string"
      ? error.code.slice(0, 80)
      : undefined;
  return {
    errorType: error.name.slice(0, 80),
    ...(code ? { errorCode: code } : {}),
  };
}

export function jsonError(error: unknown) {
  if (error instanceof AppError) {
    return Response.json(
      { ok: false, error: { code: error.code, message: error.message } },
      { status: error.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  // Production logs deliberately omit raw error messages and stacks because
  // database/provider exceptions can contain user data or infrastructure hints.
  if (process.env.NODE_ENV === "production") {
    console.error("[api] Unhandled request error", safeErrorMetadata(error));
  } else {
    console.error(error);
  }

  return Response.json(
    { ok: false, error: { code: "internal_error", message: "Something went wrong." } },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}

export function isDatabaseUnavailable(error: unknown) {
  const code = error && typeof error === "object" && "code" in error && typeof error.code === "string" ? error.code : "";
  const message = error instanceof Error ? error.message : String(error);
  return (
    code === "P1001" ||
    code === "P1002" ||
    code === "P2024" ||
    message.includes("Can't reach database") ||
    message.includes("ECONNREFUSED") ||
    message.includes("P1001") ||
    message.includes("P1002") ||
    message.includes("P2024") ||
    message.includes("Timed out fetching a new connection") ||
    message.includes("ConnectionReset") ||
    message.includes("Server has closed the connection") ||
    message.includes("Environment variable not found: DATABASE_URL") ||
    message.includes("password authentication failed") ||
    message.includes("does not exist")
  );
}
