import { describe, expect, it } from "vitest";
import { createAicAdapter } from "../../src/modules/art-sources/aic.js";
import { ArtworkNotFoundError } from "../../src/modules/art-sources/types.js";
import { createFakeFetch } from "./fake-fetch.js";

const IIIF_URL = "https://www.artic.edu/iiif/2";
const ARTWORK = {
  id: 27992,
  title: "A Sunday on La Grande Jatte",
  artist_display: "Georges Seurat",
  image_id: "abc-123",
  is_public_domain: true,
};

describe("aic adapter", () => {
  it("searches and filters out artworks without an image", async () => {
    const fetchImpl = createFakeFetch((url) => {
      if (url.includes("/search?")) {
        return {
          status: 200,
          body: {
            data: [ARTWORK, { ...ARTWORK, id: 2, image_id: null }],
            config: { iiif_url: IIIF_URL },
          },
        };
      }
      return undefined;
    });
    const adapter = createAicAdapter(fetchImpl);
    const results = await adapter.search("seurat", 0);
    expect(results).toHaveLength(1);
    expect(results[0].thumbnailUrl).toBe(`${IIIF_URL}/abc-123/full/843,/0/default.jpg`);
  });

  it("returns normalized detail", async () => {
    const fetchImpl = createFakeFetch((url) => {
      if (url.includes("/artworks/27992")) {
        return { status: 200, body: { data: ARTWORK, config: { iiif_url: IIIF_URL } } };
      }
      return undefined;
    });
    const adapter = createAicAdapter(fetchImpl);
    const detail = await adapter.getDetail("27992");
    expect(detail.title).toBe(ARTWORK.title);
    expect(detail.artist).toBe(ARTWORK.artist_display);
    expect(detail.sourceUrl).toBe("https://www.artic.edu/artworks/27992");
  });

  it("throws ArtworkNotFoundError on 404", async () => {
    const fetchImpl = createFakeFetch(() => ({ status: 404, body: {} }));
    const adapter = createAicAdapter(fetchImpl);
    await expect(adapter.getDetail("0")).rejects.toThrow(ArtworkNotFoundError);
  });
});
