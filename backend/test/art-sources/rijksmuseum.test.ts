import { describe, expect, it } from "vitest";
import { createRijksmuseumAdapter } from "../../src/modules/art-sources/rijksmuseum.js";
import { ArtworkNotFoundError } from "../../src/modules/art-sources/types.js";
import { createFakeFetch } from "./fake-fetch.js";

const ART_OBJECT = {
  objectNumber: "SK-C-5",
  title: "The Night Watch",
  principalOrFirstMaker: "Rembrandt van Rijn",
  webImage: { url: "https://lh3.example.com/nightwatch.jpg" },
  links: { web: "https://www.rijksmuseum.nl/en/collection/SK-C-5" },
};

describe("rijksmuseum adapter", () => {
  it("throws if no API key is configured", async () => {
    const adapter = createRijksmuseumAdapter(undefined, createFakeFetch(() => undefined));
    await expect(adapter.search("rembrandt", 0)).rejects.toThrow(/RIJKSMUSEUM_API_KEY/);
  });

  it("searches and filters objects without a web image", async () => {
    const fetchImpl = createFakeFetch((url) => {
      if (url.includes("/collection?")) {
        return {
          status: 200,
          body: { artObjects: [ART_OBJECT, { ...ART_OBJECT, objectNumber: "X-1", webImage: null }], count: 2 },
        };
      }
      return undefined;
    });
    const adapter = createRijksmuseumAdapter("test-key", fetchImpl);
    const results = await adapter.search("rembrandt", 0);
    expect(results).toHaveLength(1);
    expect(results[0].sourceId).toBe("SK-C-5");
  });

  it("returns normalized detail", async () => {
    const fetchImpl = createFakeFetch((url) => {
      if (url.includes("/collection/SK-C-5")) {
        return { status: 200, body: { artObject: ART_OBJECT } };
      }
      return undefined;
    });
    const adapter = createRijksmuseumAdapter("test-key", fetchImpl);
    const detail = await adapter.getDetail("SK-C-5");
    expect(detail.imageUrl).toBe(ART_OBJECT.webImage.url);
    expect(detail.artist).toBe("Rembrandt van Rijn");
  });

  it("throws ArtworkNotFoundError on 404", async () => {
    const fetchImpl = createFakeFetch(() => ({ status: 404, body: {} }));
    const adapter = createRijksmuseumAdapter("test-key", fetchImpl);
    await expect(adapter.getDetail("missing")).rejects.toThrow(ArtworkNotFoundError);
  });
});
