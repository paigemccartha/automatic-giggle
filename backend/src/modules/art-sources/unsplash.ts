import { ArtworkNotFoundError, type ArtSourceAdapter, type FetchLike, type NormalizedArtworkDetail, type NormalizedArtworkSummary } from "./types.js";

const BASE_URL = "https://api.unsplash.com";
const PAGE_SIZE = 12;

interface UnsplashPhoto {
  id: string;
  description: string | null;
  alt_description: string | null;
  urls: { regular: string; small: string; full: string };
  user: { name: string };
  links: { html: string; download_location: string };
}

interface UnsplashSearchResponse {
  results: UnsplashPhoto[];
}

function toSummary(photo: UnsplashPhoto): NormalizedArtworkSummary {
  return {
    provider: "unsplash",
    sourceId: photo.id,
    title: photo.description ?? photo.alt_description ?? "Untitled",
    artist: photo.user?.name ?? null,
    thumbnailUrl: photo.urls.small,
  };
}

function toDetail(photo: UnsplashPhoto): NormalizedArtworkDetail {
  return {
    ...toSummary(photo),
    imageUrl: photo.urls.full ?? photo.urls.regular,
    attributionText: `Photo by ${photo.user?.name ?? "Unsplash"} on Unsplash`,
    licenseUrl: "https://unsplash.com/license",
    sourceUrl: photo.links?.html ?? null,
  };
}

export function createUnsplashAdapter(accessKey: string | undefined, fetchImpl: FetchLike = fetch): ArtSourceAdapter {
  function requireKey(): string {
    if (!accessKey) {
      throw new Error("UNSPLASH_ACCESS_KEY is not configured");
    }
    return accessKey;
  }

  function authHeaders(key: string) {
    return { Authorization: `Client-ID ${key}` };
  }

  async function fetchPhoto(id: string, key: string): Promise<UnsplashPhoto | null> {
    const res = await fetchImpl(`${BASE_URL}/photos/${id}`, { headers: authHeaders(key) });
    if (!res.ok) return null;
    return (await res.json()) as UnsplashPhoto;
  }

  return {
    id: "unsplash",

    async search(query, page) {
      const key = requireKey();
      const apiPage = page + 1;
      const url = `${BASE_URL}/search/photos?query=${encodeURIComponent(query)}&page=${apiPage}&per_page=${PAGE_SIZE}`;
      const res = await fetchImpl(url, { headers: authHeaders(key) });
      if (!res.ok) {
        throw new Error(`Unsplash search failed with status ${res.status}`);
      }
      const body = (await res.json()) as UnsplashSearchResponse;
      return body.results.map(toSummary);
    },

    async getDetail(sourceId) {
      const key = requireKey();
      const photo = await fetchPhoto(sourceId, key);
      if (!photo) {
        throw new ArtworkNotFoundError(`Unsplash photo ${sourceId} not found`);
      }
      return toDetail(photo);
    },

    async trackUsage(sourceId) {
      const key = requireKey();
      const photo = await fetchPhoto(sourceId, key);
      if (!photo?.links?.download_location) return;
      // Required by Unsplash's API guidelines whenever a photo is actually
      // displayed to a user, not just returned in search results.
      await fetchImpl(photo.links.download_location, { headers: authHeaders(key) });
    },
  };
}
