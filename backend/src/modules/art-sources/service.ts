import { upsertCacheEntryMetadata } from "./cache.js";
import type { ArtSourceAdapter, ArtSourceId, NormalizedArtworkSummary } from "./types.js";

export class UnknownArtSourceError extends Error {}

export class ArtSourceService {
  constructor(private readonly registry: Map<ArtSourceId, ArtSourceAdapter>) {}

  private getAdapter(source: ArtSourceId): ArtSourceAdapter {
    const adapter = this.registry.get(source);
    if (!adapter) {
      throw new UnknownArtSourceError(`Art source "${source}" is not available`);
    }
    return adapter;
  }

  availableSources(): ArtSourceId[] {
    return [...this.registry.keys()];
  }

  async search(source: ArtSourceId | "all", query: string, page: number): Promise<NormalizedArtworkSummary[]> {
    if (source !== "all") {
      return this.getAdapter(source).search(query, page);
    }

    const results = await Promise.allSettled(
      this.availableSources().map((id) => this.getAdapter(id).search(query, page)),
    );
    return results.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
  }

  async getDetail(source: ArtSourceId, sourceId: string) {
    const detail = await this.getAdapter(source).getDetail(sourceId);
    await upsertCacheEntryMetadata(detail);
    return detail;
  }

  async trackUsage(source: ArtSourceId, sourceId: string): Promise<void> {
    await this.getAdapter(source).trackUsage(sourceId);
  }
}
