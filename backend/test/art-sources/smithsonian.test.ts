import { describe, expect, it } from "vitest";
import { createSmithsonianAdapter } from "../../src/modules/art-sources/smithsonian.js";
import { ArtworkNotFoundError } from "../../src/modules/art-sources/types.js";
import { createFakeFetch } from "./fake-fetch.js";

const ROW = {
  id: "edanmdm-nmah_123",
  title: "Fallback Title",
  content: {
    descriptiveNonRepeating: {
      title: { content: "Ruby Slippers" },
      online_media: {
        media: [
          {
            type: "Images",
            thumbnail: "https://example.si.edu/thumb.jpg",
            content: "https://example.si.edu/full.jpg",
            resources: [{ url: "https://example.si.edu/full.jpg", label: "High-resolution JPEG" }],
          },
        ],
      },
      guid: "http://n2t.net/ark:/1",
      record_link: "https://americanhistory.si.edu/object/1",
    },
    freetext: {
      name: [{ label: "Artist", content: "Unknown" }],
    },
  },
};

describe("smithsonian adapter", () => {
  it("throws if no API key is configured", async () => {
    const adapter = createSmithsonianAdapter(undefined, createFakeFetch(() => undefined));
    await expect(adapter.search("ruby slippers", 0)).rejects.toThrow(/SMITHSONIAN_API_KEY/);
  });

  it("searches and normalizes rows with images", async () => {
    const fetchImpl = createFakeFetch((url) => {
      if (url.includes("/search?")) {
        return { status: 200, body: { response: { rows: [ROW], rowCount: 1 } } };
      }
      return undefined;
    });
    const adapter = createSmithsonianAdapter("test-key", fetchImpl);
    const results = await adapter.search("ruby slippers", 0);
    expect(results).toHaveLength(1);
    expect(results[0].title).toBe("Ruby Slippers");
    expect(results[0].thumbnailUrl).toBe("https://example.si.edu/thumb.jpg");
  });

  it("returns normalized detail", async () => {
    const fetchImpl = createFakeFetch((url) => {
      if (url.includes("/content/edanmdm-nmah_123")) {
        return { status: 200, body: { response: ROW } };
      }
      return undefined;
    });
    const adapter = createSmithsonianAdapter("test-key", fetchImpl);
    const detail = await adapter.getDetail("edanmdm-nmah_123");
    expect(detail.imageUrl).toBe("https://example.si.edu/full.jpg");
    expect(detail.sourceUrl).toBe("https://americanhistory.si.edu/object/1");
  });

  it("throws ArtworkNotFoundError on 404", async () => {
    const fetchImpl = createFakeFetch(() => ({ status: 404, body: {} }));
    const adapter = createSmithsonianAdapter("test-key", fetchImpl);
    await expect(adapter.getDetail("missing")).rejects.toThrow(ArtworkNotFoundError);
  });
});
