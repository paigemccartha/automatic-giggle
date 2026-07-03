import { ArtworkNotFoundError, type ArtSourceAdapter, type FetchLike, type NormalizedArtworkDetail, type NormalizedArtworkSummary } from "./types.js";

// Response shapes follow the documented Rijksmuseum API. Not live-verified in
// this environment: doing so requires a free key (RIJKSMUSEUM_API_KEY) that
// wasn't available when this adapter was built. Covered here by adapter-level
// tests using fixtures matching the documented schema.
const BASE_URL = "https://www.rijksmuseum.nl/api/en/collection";
const PAGE_SIZE = 12;

interface RijksArtObject {
  objectNumber: string;
  title: string;
  principalOrFirstMaker: string;
  webImage: { url: string } | null;
  links?: { web?: string };
}

interface RijksSearchResponse {
  artObjects: RijksArtObject[];
  count: number;
}

interface RijksDetailResponse {
  artObject: RijksArtObject;
}

function toSummary(obj: RijksArtObject): NormalizedArtworkSummary {
  return {
    provider: "rijksmuseum",
    sourceId: obj.objectNumber,
    title: obj.title || "Untitled",
    artist: obj.principalOrFirstMaker || null,
    thumbnailUrl: obj.webImage?.url ?? null,
  };
}

function toDetail(obj: RijksArtObject): NormalizedArtworkDetail {
  return {
    ...toSummary(obj),
    imageUrl: obj.webImage?.url ?? null,
    attributionText: "Rijksmuseum, Amsterdam",
    licenseUrl: "https://www.rijksmuseum.nl/en/api/rijksdata",
    sourceUrl: obj.links?.web ?? null,
  };
}

export function createRijksmuseumAdapter(apiKey: string | undefined, fetchImpl: FetchLike = fetch): ArtSourceAdapter {
  function requireKey(): string {
    if (!apiKey) {
      throw new Error("RIJKSMUSEUM_API_KEY is not configured");
    }
    return apiKey;
  }

  return {
    id: "rijksmuseum",

    async search(query, page) {
      const key = requireKey();
      const url = `${BASE_URL}?key=${key}&format=json&q=${encodeURIComponent(query)}&p=${page}&ps=${PAGE_SIZE}`;
      const res = await fetchImpl(url);
      if (!res.ok) {
        throw new Error(`Rijksmuseum search failed with status ${res.status}`);
      }
      const body = (await res.json()) as RijksSearchResponse;
      return body.artObjects.filter((obj) => Boolean(obj.webImage?.url)).map(toSummary);
    },

    async getDetail(sourceId) {
      const key = requireKey();
      const res = await fetchImpl(`${BASE_URL}/${sourceId}?key=${key}&format=json`);
      if (!res.ok) {
        throw new ArtworkNotFoundError(`Rijksmuseum object ${sourceId} not found`);
      }
      const body = (await res.json()) as RijksDetailResponse;
      return toDetail(body.artObject);
    },

    async trackUsage() {
      // no-op: Rijksmuseum's API has no usage-tracking requirement
    },
  };
}
