import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { eq } from "drizzle-orm";
import { buildApp } from "../src/app.js";
import { db } from "../src/db/client.js";
import { devices, users } from "../src/db/schema.js";

let app: FastifyInstance;

beforeAll(async () => {
  app = buildApp();
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  await db.delete(devices);
  await db.delete(users);
});

async function signupAndGetToken(email: string) {
  const res = await app.inject({
    method: "POST",
    url: "/api/v1/auth/signup",
    payload: { email, password: "hunter22222" },
  });
  return res.json().token as string;
}

describe("device pairing", () => {
  it("pairs a tvOS device using a code submitted from a logged-in companion", async () => {
    const start = await app.inject({
      method: "POST",
      url: "/api/v1/devices/pair/start",
      payload: { platform: "appletv" },
    });
    expect(start.statusCode).toBe(201);
    const { code, deviceId } = start.json();
    expect(code).toMatch(/^\d{6}$/);

    const token = await signupAndGetToken("companion-user@example.com");

    const complete = await app.inject({
      method: "POST",
      url: "/api/v1/devices/pair/complete",
      headers: { authorization: `Bearer ${token}` },
      payload: { code },
    });
    expect(complete.statusCode).toBe(200);
    expect(complete.json().deviceId).toBe(deviceId);

    const [device] = await db.select().from(devices).where(eq(devices.id, deviceId)).limit(1);
    expect(device?.userId).not.toBeNull();
    expect(device?.pairingCode).toBeNull();
  });

  it("rejects an invalid pairing code", async () => {
    const token = await signupAndGetToken("bad-code-user@example.com");
    const complete = await app.inject({
      method: "POST",
      url: "/api/v1/devices/pair/complete",
      headers: { authorization: `Bearer ${token}` },
      payload: { code: "000000" },
    });
    expect(complete.statusCode).toBe(410);
  });

  it("requires auth to complete pairing", async () => {
    const start = await app.inject({
      method: "POST",
      url: "/api/v1/devices/pair/start",
      payload: { platform: "ios" },
    });
    const { code } = start.json();

    const complete = await app.inject({
      method: "POST",
      url: "/api/v1/devices/pair/complete",
      payload: { code },
    });
    expect(complete.statusCode).toBe(401);
  });
});
