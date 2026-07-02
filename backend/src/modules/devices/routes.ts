import type { FastifyInstance } from "fastify";
import { pairCompleteBodySchema, pairStartBodySchema } from "./schemas.js";
import { completePairing, startPairing, InvalidOrExpiredPairingCodeError } from "./service.js";

export async function deviceRoutes(app: FastifyInstance) {
  app.post("/devices/pair/start", async (request, reply) => {
    const parsed = pairStartBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_body", details: parsed.error.flatten() });
    }
    const result = await startPairing(parsed.data.platform);
    return reply.code(201).send(result);
  });

  app.post("/devices/pair/complete", { onRequest: [app.authenticate] }, async (request, reply) => {
    const parsed = pairCompleteBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_body", details: parsed.error.flatten() });
    }
    try {
      const device = await completePairing(request.user.sub, parsed.data.code);
      return reply.send({ deviceId: device.id, platform: device.platform });
    } catch (err) {
      if (err instanceof InvalidOrExpiredPairingCodeError) {
        return reply.code(410).send({ error: "invalid_or_expired_pairing_code" });
      }
      throw err;
    }
  });
}
