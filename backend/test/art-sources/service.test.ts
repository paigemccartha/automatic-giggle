import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { ArtSourceService, UnknownArtSourceError } from "../../src/modules/art-sources/service.js";
import { db } from "../../src/db/client.js";
import { artworkCacheEntries } from "../../src/db/schema.js";
import type { ArtSourceAdapter } from "../../src/modules/art-sources/types.js";

function stubAdapter(id: "met" | "aic", summaries: Awaited<ReturnType<ArtSourceAdapter["search"]>>): ArtSourceAdapter {
  return {
    id,
    async search() {
      return summaries;
    },
    async getDetail(sourceId) {
      const summary = summaries.find((s) => s.sourceId === sourceId)!;
      return {
        ...summary,
        imageUrl: "https://example.com/image.jpg",
        attributionText: `${id} attribution`,
        licenseUrl: null,
        sourceUrl: null,
      };
    },
    async trackUsage() {},
  };
}

afterAll(async () => {
  await db.delete(artworkCacheEntries);
});

beforeEach(async () => {
  await db.delete(artworkCacheEntries);
});

describe("ArtSourceService", () => {
  it("aggregates search results across all registered adapters", async () => {
    const met = stubAdapter("met", [{ provider: "met", sourceId: "1", title: "Met Piece", artist: null, thumbnailUrl: null }]);
    const aic = stubAdapter("aic", [{ provider: "aic", sourceId: "2", title: "AIC Piece", artist: null, thumbnailUrl: null }]);
    const service = new ArtSourceService(
      new Map([
        ["met", met],
        ["aic", aic],
      ]),
    );

    const results = await service.search("all", "art", 0);
    expect(results.map((r) => r.sourceId).sort()).toEqual(["1", "2"]);
  });

  it("searches a single named source only", async () => {
    const met = stubAdapter("met", [{ provider: "met", sourceId: "1", title: "Met Piece", artist: null, thumbnailUrl: null }]);
    const service = new ArtSourceService(new Map([["met", met]]));
    const results = await service.search("met", "art", 0);
    expect(results).toHaveLength(1);
  });

  it("throws UnknownArtSourceError for an unregistered source", async () => {
    const service = new ArtSourceService(new Map());
    await expect(service.search("met", "art", 0)).rejects.toThrow(UnknownArtSourceError);
  });

  it("persists a cache entry when fetching detail", async () => {
    const met = stubAdapter("met", [{ provider: "met", sourceId: "1", title: "Met Piece", artist: null, thumbnailUrl: null }]);
    const service = new ArtSourceService(new Map([["met", met]]));
    await service.getDetail("met", "1");

    const rows = await db.select().from(artworkCacheEntries);
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe("Met Piece");
  });
});
