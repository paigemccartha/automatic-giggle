import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../../src/app.js";
import { ArtSourceService } from "../../src/modules/art-sources/service.js";
import { db } from "../../src/db/client.js";
import { artworkCacheEntries } from "../../src/db/schema.js";
import { ArtworkNotFoundError, type ArtSourceAdapter } from "../../src/modules/art-sources/types.js";
import type { ObjectStore } from "../../src/modules/art-sources/object-store.js";

const trackUsage = vi.fn(async () => {});

const metStub: ArtSourceAdapter = {
  id: "met",
  async search() {
    return [{ provider: "met", sourceId: "1", title: "Starry Night", artist: "Van Gogh", thumbnailUrl: "https://example.com/thumb.jpg" }];
  },
  async getDetail(sourceId) {
    if (sourceId !== "1") {
      throw new ArtworkNotFoundError("not found");
    }
    return {
      provider: "met",
      sourceId: "1",
      title: "Starry Night",
      artist: "Van Gogh",
      thumbnailUrl: "https://example.com/thumb.jpg",
      imageUrl: "https://example.com/full.jpg",
      attributionText: "The Met, public domain",
      licenseUrl: "https://www.metmuseum.org/policies/open-access",
      sourceUrl: "https://www.metmuseum.org/art/collection/search/1",
    };
  },
  trackUsage,
};

function createInMemoryObjectStore(): ObjectStore {
  const store = new Map<string, Buffer>();
  return {
    async put(key, data) {
      store.set(key, data);
    },
    async get(key) {
      const data = store.get(key);
      if (!data) throw new Error(`not found: ${key}`);
      return data;
    },
    async has(key) {
      return store.has(key);
    },
  };
}

let app: FastifyInstance;

beforeAll(async () => {
  app = buildApp({
    artSources: {
      service: new ArtSourceService(new Map([["met", metStub]])),
      objectStore: createInMemoryObjectStore(),
    },
  });
  await app.ready();
  global.fetch = vi.fn(async () => new Response(Buffer.from("fake-image-bytes"), { status: 200 })) as typeof fetch;
});

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  await db.delete(artworkCacheEntries);
  trackUsage.mockClear();
});

describe("art source routes", () => {
  it("searches across sources", async () => {
    const res = await app.inject({ method: "GET", url: "/api/v1/art/search?q=van+gogh" });
    expect(res.statusCode).toBe(200);
    expect(res.json().results).toHaveLength(1);
  });

  it("rejects an unknown source in the query", async () => {
    const res = await app.inject({ method: "GET", url: "/api/v1/art/search?q=x&source=louvre" });
    expect(res.statusCode).toBe(400);
  });

  it("returns normalized detail for a known artwork", async () => {
    const res = await app.inject({ method: "GET", url: "/api/v1/art/met/1" });
    expect(res.statusCode).toBe(200);
    expect(res.json().attributionText).toContain("public domain");
  });

  it("404s for an unknown artwork id", async () => {
    const res = await app.inject({ method: "GET", url: "/api/v1/art/met/999" });
    expect(res.statusCode).toBe(404);
  });

  it("serves the cached image and tracks usage", async () => {
    const res = await app.inject({ method: "GET", url: "/api/v1/art/met/1/image" });
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-type"]).toBe("image/jpeg");
    expect(trackUsage).toHaveBeenCalledWith("1");
  });
});
