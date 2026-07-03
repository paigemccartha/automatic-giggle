import { describe, expect, it } from "vitest";
import { createMetAdapter } from "../../src/modules/art-sources/met.js";
import { ArtworkNotFoundError } from "../../src/modules/art-sources/types.js";
import { createFakeFetch } from "./fake-fetch.js";

const OBJECT_436535 = {
  objectID: 436535,
  title: "Wheat Field with Cypresses",
  artistDisplayName: "Vincent van Gogh",
  primaryImage: "https://images.metmuseum.org/full.jpg",
  primaryImageSmall: "https://images.metmuseum.org/small.jpg",
  objectURL: "https://www.metmuseum.org/art/collection/search/436535",
  isPublicDomain: true,
};

describe("met adapter", () => {
  it("searches and returns only objects with images", () => {
    const fetchImpl = createFakeFetch((url) => {
      if (url.includes("/search?")) {
        return { status: 200, body: { objectIDs: [436535, 999999] } };
      }
      if (url.includes("/objects/436535")) {
        return { status: 200, body: OBJECT_436535 };
      }
      if (url.includes("/objects/999999")) {
        return { status: 200, body: { objectID: 999999, title: "No Image", primaryImage: "", primaryImageSmall: "" } };
      }
      return undefined;
    });

    const adapter = createMetAdapter(fetchImpl);
    return adapter.search("van gogh", 0).then((results) => {
      expect(results).toHaveLength(1);
      expect(results[0]).toMatchObject({
        provider: "met",
        sourceId: "436535",
        title: "Wheat Field with Cypresses",
        artist: "Vincent van Gogh",
      });
    });
  });

  it("returns normalized detail with public-domain attribution", async () => {
    const fetchImpl = createFakeFetch((url) => {
      if (url.includes("/objects/436535")) {
        return { status: 200, body: OBJECT_436535 };
      }
      return undefined;
    });
    const adapter = createMetAdapter(fetchImpl);
    const detail = await adapter.getDetail("436535");
    expect(detail.imageUrl).toBe(OBJECT_436535.primaryImage);
    expect(detail.attributionText).toContain("public domain");
    expect(detail.licenseUrl).not.toBeNull();
  });

  it("throws ArtworkNotFoundError for a missing object", async () => {
    const fetchImpl = createFakeFetch(() => ({ status: 404, body: {} }));
    const adapter = createMetAdapter(fetchImpl);
    await expect(adapter.getDetail("0")).rejects.toThrow(ArtworkNotFoundError);
  });
});
