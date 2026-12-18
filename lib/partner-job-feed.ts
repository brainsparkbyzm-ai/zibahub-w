import { createHash } from "node:crypto";

export function partnerJobExternalId(clientId: string, providerJobId: string) {
  return createHash("sha256").update(`${clientId}|${providerJobId}`).digest("hex");
}

export function isFreshPartnerJobDate(value: Date, now = new Date()) {
  const timestamp = value.getTime();
  return Number.isFinite(timestamp)
    && timestamp <= now.getTime() + 86_400_000
    && now.getTime() - timestamp <= 90 * 86_400_000;
}
