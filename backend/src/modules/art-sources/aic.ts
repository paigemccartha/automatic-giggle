import { ArtworkNotFoundError, type ArtSourceAdapter, type FetchLike, type NormalizedArtworkDetail, type NormalizedArtworkSummary } from "./types.js";

const BASE_URL = "https://api.artic.edu/api/v1/artworks";
const PAGE_SIZE = 12;
const FIELDS = "id,title,artist_display,image_id,is_public_domain";

interface AicArtwork {
  id: number;
  title: string;
  artist_display: string;
  image_id: string | null;
  is_public_domain: boolean;
}

interface AicResponse<T> {
  data: T;
  config: { iiif_url: string };
}

function imageUrl(iiifUrl: string, imageId: string | null): string | null {
  return imageId ? `${iiifUrl}/${imageId}/full/843,/0/default.jpg` : null;
}

function toSummary(artwork: AicArtwork, iiifUrl: string): NormalizedArtworkSummary {
  return {
    provider: "aic",
    sourceId: String(artwork.id),
    title: artwork.title || "Untitled",
    artist: artwork.artist_display || null,
    thumbnailUrl: imageUrl(iiifUrl, artwork.image_id),
  };
}

function toDetail(artwork: AicArtwork, iiifUrl: string): NormalizedArtworkDetail {
  return {
    ...toSummary(artwork, iiifUrl),
    imageUrl: imageUrl(iiifUrl, artwork.image_id),
    attributionText: artwork.is_public_domain
      ? "Art Institute of Chicago, public domain"
      : "Art Institute of Chicago",
    licenseUrl: artwork.is_public_domain ? "https://www.artic.edu/open-access" : null,
    sourceUrl: `https://www.artic.edu/artworks/${artwork.id}`,
  };
}

export function createAicAdapter(fetchImpl: FetchLike = fetch): ArtSourceAdapter {
  return {
    id: "aic",

    async search(query, page) {
      const apiPage = page + 1;
      const url = `${BASE_URL}/search?q=${encodeURIComponent(query)}&page=${apiPage}&limit=${PAGE_SIZE}&fields=${FIELDS}`;
      const res = await fetchImpl(url);
      if (!res.ok) {
        throw new Error(`AIC search failed with status ${res.status}`);
      }
      const body = (await res.json()) as AicResponse<AicArtwork[]>;
      return body.data
        .filter((artwork) => Boolean(artwork.image_id))
        .map((artwork) => toSummary(artwork, body.config.iiif_url));
    },

    async getDetail(sourceId) {
      const res = await fetchImpl(`${BASE_URL}/${sourceId}?fields=${FIELDS}`);
      if (!res.ok) {
        throw new ArtworkNotFoundError(`AIC artwork ${sourceId} not found`);
      }
      const body = (await res.json()) as AicResponse<AicArtwork>;
      return toDetail(body.data, body.config.iiif_url);
    },

    async trackUsage() {
      // no-op: AIC's API has no usage-tracking requirement
    },
  };
}
