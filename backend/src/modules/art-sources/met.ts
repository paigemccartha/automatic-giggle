import { ArtworkNotFoundError, type ArtSourceAdapter, type FetchLike, type NormalizedArtworkDetail, type NormalizedArtworkSummary } from "./types.js";

const BASE_URL = "https://collectionapi.metmuseum.org/public/collection/v1";
const PAGE_SIZE = 12;

interface MetObject {
  objectID: number;
  title: string;
  artistDisplayName: string;
  primaryImage: string;
  primaryImageSmall: string;
  objectURL: string;
  isPublicDomain: boolean;
}

function toSummary(obj: MetObject): NormalizedArtworkSummary {
  return {
    provider: "met",
    sourceId: String(obj.objectID),
    title: obj.title || "Untitled",
    artist: obj.artistDisplayName || null,
    thumbnailUrl: obj.primaryImageSmall || obj.primaryImage || null,
  };
}

function toDetail(obj: MetObject): NormalizedArtworkDetail {
  return {
    ...toSummary(obj),
    imageUrl: obj.primaryImage || obj.primaryImageSmall || null,
    attributionText: obj.isPublicDomain
      ? "The Metropolitan Museum of Art, public domain"
      : "The Metropolitan Museum of Art",
    licenseUrl: obj.isPublicDomain ? "https://www.metmuseum.org/policies/open-access" : null,
    sourceUrl: obj.objectURL || null,
  };
}

export function createMetAdapter(fetchImpl: FetchLike = fetch): ArtSourceAdapter {
  async function fetchObject(objectId: number): Promise<MetObject | null> {
    const res = await fetchImpl(`${BASE_URL}/objects/${objectId}`);
    if (!res.ok) return null;
    return (await res.json()) as MetObject;
  }

  return {
    id: "met",

    async search(query, page) {
      const res = await fetchImpl(`${BASE_URL}/search?hasImages=true&q=${encodeURIComponent(query)}`);
      if (!res.ok) {
        throw new Error(`Met search failed with status ${res.status}`);
      }
      const body = (await res.json()) as { objectIDs: number[] | null };
      const ids = body.objectIDs ?? [];
      const pageIds = ids.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

      const objects = await Promise.all(pageIds.map((id) => fetchObject(id)));
      return objects
        .filter((obj): obj is MetObject => obj !== null && Boolean(obj.primaryImage || obj.primaryImageSmall))
        .map(toSummary);
    },

    async getDetail(sourceId) {
      const obj = await fetchObject(Number(sourceId));
      if (!obj) {
        throw new ArtworkNotFoundError(`Met object ${sourceId} not found`);
      }
      return toDetail(obj);
    },

    async trackUsage() {
      // no-op: the Met's Open Access API has no usage-tracking requirement
    },
  };
}
