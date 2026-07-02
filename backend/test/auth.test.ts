import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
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

describe("auth", () => {
  it("signs up a new user and returns a token", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/signup",
      payload: { email: "frame-fan@example.com", password: "hunter22222" },
    });
    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.token).toBeTypeOf("string");
    expect(body.user.email).toBe("frame-fan@example.com");
  });

  it("rejects duplicate signup email", async () => {
    await app.inject({
      method: "POST",
      url: "/api/v1/auth/signup",
      payload: { email: "dup@example.com", password: "hunter22222" },
    });
    const res = await app.inject({
      method: "POST",
      url: "/api/v1/auth/signup",
      payload: { email: "dup@example.com", password: "hunter22222" },
    });
    expect(res.statusCode).toBe(409);
  });

  it("logs in with correct credentials and rejects incorrect ones", async () => {
    await app.inject({
      method: "POST",
      url: "/api/v1/auth/signup",
      payload: { email: "login-test@example.com", password: "correct-horse" },
    });

    const goodLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "login-test@example.com", password: "correct-horse" },
    });
    expect(goodLogin.statusCode).toBe(200);

    const badLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { email: "login-test@example.com", password: "wrong-password" },
    });
    expect(badLogin.statusCode).toBe(401);
  });

  it("requires a valid token for /me", async () => {
    const signup = await app.inject({
      method: "POST",
      url: "/api/v1/auth/signup",
      payload: { email: "me-test@example.com", password: "hunter22222" },
    });
    const { token } = signup.json();

    const unauthed = await app.inject({ method: "GET", url: "/api/v1/me" });
    expect(unauthed.statusCode).toBe(401);

    const authed = await app.inject({
      method: "GET",
      url: "/api/v1/me",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(authed.statusCode).toBe(200);
    expect(authed.json().email).toBe("me-test@example.com");
  });
});
