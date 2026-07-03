import { describe, expect, it, vi } from "vitest";
import { createUnsplashAdapter } from "../../src/modules/art-sources/unsplash.js";
import { createFakeFetch } from "./fake-fetch.js";

const PHOTO = {
  id: "abc123",
  description: "Autumn leaves",
  alt_description: null,
  urls: { regular: "https://images.unsplash.com/regular.jpg", small: "https://images.unsplash.com/small.jpg", full: "https://images.unsplash.com/full.jpg" },
  user: { name: "Jane Doe" },
  links: { html: "https://unsplash.com/photos/abc123", download_location: "https://api.unsplash.com/photos/abc123/download" },
};

describe("unsplash adapter", () => {
  it("throws if no access key is configured", async () => {
    const adapter = createUnsplashAdapter(undefined, createFakeFetch(() => undefined));
    await expect(adapter.search("autumn", 0)).rejects.toThrow(/UNSPLASH_ACCESS_KEY/);
  });

  it("searches and normalizes photos", async () => {
    const fetchImpl = createFakeFetch((url) => {
      if (url.includes("/search/photos")) {
        return { status: 200, body: { results: [PHOTO] } };
      }
      return undefined;
    });
    const adapter = createUnsplashAdapter("test-key", fetchImpl);
    const results = await adapter.search("autumn", 0);
    expect(results).toHaveLength(1);
    expect(results[0].artist).toBe("Jane Doe");
  });

  it("fires the required download-tracking call when usage is tracked", async () => {
    const calledUrls: string[] = [];
    const fetchImpl = createFakeFetch((url) => {
      calledUrls.push(url);
      if (url.includes("/photos/abc123")) {
        return { status: 200, body: PHOTO };
      }
      if (url.includes("/photos/abc123/download")) {
        return { status: 200, body: { url: "https://images.unsplash.com/full.jpg" } };
      }
      return undefined;
    });
    const adapter = createUnsplashAdapter("test-key", fetchImpl);
    await adapter.trackUsage("abc123");
    expect(calledUrls).toContain(PHOTO.links.download_location);
  });
});
