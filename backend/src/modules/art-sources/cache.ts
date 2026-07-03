import { and, eq } from "drizzle-orm";
import { db } from "../../db/client.js";
import { artworkCacheEntries } from "../../db/schema.js";
import type { ObjectStore } from "./object-store.js";
import type { ArtSourceId, NormalizedArtworkDetail } from "./types.js";

function storageKeyFor(provider: ArtSourceId, sourceId: string): string {
  return `artwork-cache/${provider}/${sourceId}`;
}

export async function upsertCacheEntryMetadata(detail: NormalizedArtworkDetail) {
  const [existing] = await db
    .select()
    .from(artworkCacheEntries)
    .where(and(eq(artworkCacheEntries.sourceProvider, detail.provider), eq(artworkCacheEntries.sourceId, detail.sourceId)))
    .limit(1);

  if (existing) {
    const [updated] = await db
      .update(artworkCacheEntries)
      .set({
        title: detail.title,
        artist: detail.artist,
        attributionText: detail.attributionText,
        licenseUrl: detail.licenseUrl,
        sourceUrl: detail.sourceUrl,
        lastValidatedAt: new Date(),
      })
      .where(eq(artworkCacheEntries.id, existing.id))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(artworkCacheEntries)
    .values({
      sourceProvider: detail.provider,
      sourceId: detail.sourceId,
      title: detail.title,
      artist: detail.artist,
      attributionText: detail.attributionText,
      licenseUrl: detail.licenseUrl,
      sourceUrl: detail.sourceUrl,
    })
    .returning();
  return created;
}

/**
 * Ensures the artwork's image bytes are cached in object storage, fetching
 * from `imageUrl` on first access. Server-side downsizing for TV resolutions
 * is not implemented yet (no image-processing library installed) — this
 * currently caches the upstream image as-is; add a resize step here before
 * shipping to avoid oversized images on tvOS.
 */
export async function getOrCacheImage(
  objectStore: ObjectStore,
  provider: ArtSourceId,
  sourceId: string,
  imageUrl: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ storageKey: string; data: Buffer }> {
  const storageKey = storageKeyFor(provider, sourceId);

  if (await objectStore.has(storageKey)) {
    return { storageKey, data: await objectStore.get(storageKey) };
  }

  const res = await fetchImpl(imageUrl);
  if (!res.ok) {
    throw new Error(`Failed to fetch image for ${provider}/${sourceId}: ${res.status}`);
  }
  const data = Buffer.from(await res.arrayBuffer());
  await objectStore.put(storageKey, data);

  await db
    .update(artworkCacheEntries)
    .set({ storageKey })
    .where(and(eq(artworkCacheEntries.sourceProvider, provider), eq(artworkCacheEntries.sourceId, sourceId)));

  return { storageKey, data };
}
