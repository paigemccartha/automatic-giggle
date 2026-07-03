export type ArtSourceId = "met" | "aic" | "smithsonian" | "rijksmuseum" | "unsplash";

export interface NormalizedArtworkSummary {
  provider: ArtSourceId;
  sourceId: string;
  title: string;
  artist: string | null;
  thumbnailUrl: string | null;
}

export interface NormalizedArtworkDetail extends NormalizedArtworkSummary {
  imageUrl: string | null;
  attributionText: string;
  licenseUrl: string | null;
  sourceUrl: string | null;
}

export interface ArtSourceAdapter {
  readonly id: ArtSourceId;
  search(query: string, page: number): Promise<NormalizedArtworkSummary[]>;
  getDetail(sourceId: string): Promise<NormalizedArtworkDetail>;
  /**
   * Called whenever an artwork's image is actually displayed (not just
   * searched/browsed). Only Unsplash requires this today, to satisfy their
   * API guidelines' download-tracking requirement; other adapters no-op.
   */
  trackUsage(sourceId: string): Promise<void>;
}

export type FetchLike = typeof fetch;

export class ArtworkNotFoundError extends Error {}
