import { ArtworkNotFoundError, type ArtSourceAdapter, type FetchLike, type NormalizedArtworkDetail, type NormalizedArtworkSummary } from "./types.js";

// Response shapes follow the documented Smithsonian Open Access (EDAN) API.
// Not live-verified in this environment: doing so requires a free api.data.gov
// key (SMITHSONIAN_API_KEY) that wasn't available when this adapter was built.
// Covered here by adapter-level tests using fixtures matching the documented schema.
const BASE_URL = "https://api.si.edu/openaccess/api/v1.0";
const PAGE_SIZE = 12;

interface SmithsonianMediaResource {
  url: string;
  label?: string;
}

interface SmithsonianMedia {
  thumbnail?: string;
  content?: string;
  type?: string;
  resources?: SmithsonianMediaResource[];
}

interface SmithsonianRow {
  id: string;
  title: string;
  content: {
    descriptiveNonRepeating?: {
      title?: { content?: string };
      online_media?: { media?: SmithsonianMedia[] };
      guid?: string;
      record_link?: string;
    };
    freetext?: {
      name?: { label?: string; content?: string }[];
    };
    indexedStructured?: {
      unit_code?: string;
    };
  };
}

interface SmithsonianSearchResponse {
  response: { rows: SmithsonianRow[]; rowCount: number };
}

interface SmithsonianDetailResponse {
  response: SmithsonianRow;
}

function extractArtist(row: SmithsonianRow): string | null {
  const names = row.content.freetext?.name ?? [];
  const artistEntry = names.find((n) => n.label?.toLowerCase().includes("artist")) ?? names[0];
  return artistEntry?.content ?? null;
}

function extractImageUrl(row: SmithsonianRow): string | null {
  const media = row.content.descriptiveNonRepeating?.online_media?.media ?? [];
  const image = media.find((m) => m.type === "Images");
  return image?.resources?.[0]?.url ?? image?.content ?? null;
}

function extractThumbnailUrl(row: SmithsonianRow): string | null {
  const media = row.content.descriptiveNonRepeating?.online_media?.media ?? [];
  const image = media.find((m) => m.type === "Images");
  return image?.thumbnail ?? extractImageUrl(row);
}

function toSummary(row: SmithsonianRow): NormalizedArtworkSummary {
  return {
    provider: "smithsonian",
    sourceId: row.id,
    title: row.content.descriptiveNonRepeating?.title?.content || row.title || "Untitled",
    artist: extractArtist(row),
    thumbnailUrl: extractThumbnailUrl(row),
  };
}

function toDetail(row: SmithsonianRow): NormalizedArtworkDetail {
  return {
    ...toSummary(row),
    imageUrl: extractImageUrl(row),
    attributionText: "Smithsonian Open Access",
    licenseUrl: "https://www.si.edu/openaccess",
    sourceUrl: row.content.descriptiveNonRepeating?.record_link ?? null,
  };
}

export function createSmithsonianAdapter(apiKey: string | undefined, fetchImpl: FetchLike = fetch): ArtSourceAdapter {
  function requireKey(): string {
    if (!apiKey) {
      throw new Error("SMITHSONIAN_API_KEY is not configured");
    }
    return apiKey;
  }

  return {
    id: "smithsonian",

    async search(query, page) {
      const key = requireKey();
      const start = page * PAGE_SIZE;
      const url = `${BASE_URL}/search?api_key=${key}&q=${encodeURIComponent(query)}&start=${start}&rows=${PAGE_SIZE}`;
      const res = await fetchImpl(url);
      if (!res.ok) {
        throw new Error(`Smithsonian search failed with status ${res.status}`);
      }
      const body = (await res.json()) as SmithsonianSearchResponse;
      return body.response.rows.filter((row) => Boolean(extractImageUrl(row))).map(toSummary);
    },

    async getDetail(sourceId) {
      const key = requireKey();
      const res = await fetchImpl(`${BASE_URL}/content/${sourceId}?api_key=${key}`);
      if (!res.ok) {
        throw new ArtworkNotFoundError(`Smithsonian object ${sourceId} not found`);
      }
      const body = (await res.json()) as SmithsonianDetailResponse;
      return toDetail(body.response);
    },

    async trackUsage() {
      // no-op: Smithsonian Open Access has no usage-tracking requirement
    },
  };
}
