import type { FastifyInstance } from "fastify";
import { ArtworkNotFoundError } from "./types.js";
import { UnknownArtSourceError, ArtSourceService } from "./service.js";
import { buildArtSourceRegistry } from "./registry.js";
import { artSourceIdSchema, searchQuerySchema } from "./schemas.js";
import { createLocalDiskObjectStore, type ObjectStore } from "./object-store.js";
import { getOrCacheImage } from "./cache.js";
import path from "node:path";

const defaultObjectStore = createLocalDiskObjectStore(path.resolve(process.cwd(), ".data", "artwork-cache"));

export interface ArtSourceRouteOptions {
  service?: ArtSourceService;
  objectStore?: ObjectStore;
}

export async function artSourceRoutes(app: FastifyInstance, opts: ArtSourceRouteOptions = {}) {
  const service = opts.service ?? new ArtSourceService(buildArtSourceRegistry());
  const objectStore = opts.objectStore ?? defaultObjectStore;

  app.get("/art/search", async (request, reply) => {
    const parsed = searchQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_query", details: parsed.error.flatten() });
    }
    const { q, source, page } = parsed.data;
    try {
      const results = await service.search(source, q, page);
      return reply.send({ results });
    } catch (err) {
      if (err instanceof UnknownArtSourceError) {
        return reply.code(400).send({ error: "unknown_art_source" });
      }
      throw err;
    }
  });

  app.get<{ Params: { source: string; id: string } }>("/art/:source/:id", async (request, reply) => {
    const sourceParsed = artSourceIdSchema.safeParse(request.params.source);
    if (!sourceParsed.success) {
      return reply.code(400).send({ error: "unknown_art_source" });
    }
    try {
      const detail = await service.getDetail(sourceParsed.data, request.params.id);
      return reply.send(detail);
    } catch (err) {
      if (err instanceof ArtworkNotFoundError) {
        return reply.code(404).send({ error: "artwork_not_found" });
      }
      if (err instanceof UnknownArtSourceError) {
        return reply.code(400).send({ error: "unknown_art_source" });
      }
      throw err;
    }
  });

  app.get<{ Params: { source: string; id: string } }>("/art/:source/:id/image", async (request, reply) => {
    const sourceParsed = artSourceIdSchema.safeParse(request.params.source);
    if (!sourceParsed.success) {
      return reply.code(400).send({ error: "unknown_art_source" });
    }
    const source = sourceParsed.data;
    const { id } = request.params;

    try {
      const detail = await service.getDetail(source, id);
      if (!detail.imageUrl) {
        return reply.code(404).send({ error: "no_image_available" });
      }
      const { data } = await getOrCacheImage(objectStore, source, id, detail.imageUrl);
      await service.trackUsage(source, id);
      return reply.type("image/jpeg").send(data);
    } catch (err) {
      if (err instanceof ArtworkNotFoundError) {
        return reply.code(404).send({ error: "artwork_not_found" });
      }
      if (err instanceof UnknownArtSourceError) {
        return reply.code(400).send({ error: "unknown_art_source" });
      }
      throw err;
    }
  });
}
