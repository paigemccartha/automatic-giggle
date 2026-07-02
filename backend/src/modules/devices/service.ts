import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../../db/client.js";
import { devices } from "../../db/schema.js";
import { config } from "../../config.js";

export class InvalidOrExpiredPairingCodeError extends Error {}

type DevicePlatform = (typeof devices.$inferInsert)["platform"];

function generatePairingCode(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export async function startPairing(platform: DevicePlatform) {
  const code = generatePairingCode();
  const pairingExpiresAt = new Date(Date.now() + config.pairingCodeTtlSeconds * 1000);
  const [device] = await db
    .insert(devices)
    .values({ platform, pairingCode: code, pairingExpiresAt })
    .returning();
  return { deviceId: device.id, code, expiresAt: pairingExpiresAt };
}

export async function completePairing(userId: string, code: string) {
  const [device] = await db.select().from(devices).where(eq(devices.pairingCode, code)).limit(1);
  if (!device || !device.pairingExpiresAt || device.pairingExpiresAt < new Date()) {
    throw new InvalidOrExpiredPairingCodeError();
  }
  const [updated] = await db
    .update(devices)
    .set({ userId, pairingCode: null, pairingExpiresAt: null, lastSeenAt: new Date() })
    .where(eq(devices.id, device.id))
    .returning();
  return updated;
}
