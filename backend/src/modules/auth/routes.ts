import type { FastifyInstance } from "fastify";
import {
  createUser,
  verifyUserCredentials,
  EmailAlreadyRegisteredError,
  InvalidCredentialsError,
} from "./service.js";
import { loginBodySchema, signupBodySchema } from "./schemas.js";

export async function authRoutes(app: FastifyInstance) {
  app.post("/auth/signup", async (request, reply) => {
    const parsed = signupBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_body", details: parsed.error.flatten() });
    }
    try {
      const user = await createUser(parsed.data.email, parsed.data.password);
      const token = app.jwt.sign({ sub: user.id, email: user.email });
      return reply.code(201).send({ token, user: { id: user.id, email: user.email } });
    } catch (err) {
      if (err instanceof EmailAlreadyRegisteredError) {
        return reply.code(409).send({ error: "email_already_registered" });
      }
      throw err;
    }
  });

  app.post("/auth/login", async (request, reply) => {
    const parsed = loginBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_body", details: parsed.error.flatten() });
    }
    try {
      const user = await verifyUserCredentials(parsed.data.email, parsed.data.password);
      const token = app.jwt.sign({ sub: user.id, email: user.email });
      return reply.send({ token, user: { id: user.id, email: user.email } });
    } catch (err) {
      if (err instanceof InvalidCredentialsError) {
        return reply.code(401).send({ error: "invalid_credentials" });
      }
      throw err;
    }
  });

  app.get("/me", { onRequest: [app.authenticate] }, async (request, reply) => {
    return reply.send({ id: request.user.sub, email: request.user.email });
  });
}
