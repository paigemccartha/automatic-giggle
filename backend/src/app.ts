import Fastify from "fastify";
import jwt from "@fastify/jwt";
import { config } from "./config.js";
import authenticatePlugin from "./plugins/authenticate.js";
import { authRoutes } from "./modules/auth/routes.js";
import { deviceRoutes } from "./modules/devices/routes.js";
import { artSourceRoutes, type ArtSourceRouteOptions } from "./modules/art-sources/routes.js";

export interface BuildAppOptions {
  artSources?: ArtSourceRouteOptions;
}

export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({ logger: true });

  app.register(jwt, { secret: config.jwtSecret });
  app.register(authenticatePlugin);

  app.register(authRoutes, { prefix: "/api/v1" });
  app.register(deviceRoutes, { prefix: "/api/v1" });
  app.register(artSourceRoutes, { prefix: "/api/v1", ...options.artSources });

  app.get("/health", async () => ({ status: "ok" }));

  return app;
}
