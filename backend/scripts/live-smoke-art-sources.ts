/**
 * Manual/nightly live smoke test against real upstream art APIs — not part
 * of `npm test` (which must stay hermetic and offline). Run with:
 *   npx tsx scripts/live-smoke-art-sources.ts
 *
 * Only exercises Met and AIC for real, since those are keyless. Smithsonian,
 * Rijksmuseum, and Unsplash are included only if their API key env vars are
 * set, since this script has no keys of its own to fall back on.
 *
 * NOTE: this script cannot run in the sandbox this backend was originally
 * built in — its egress proxy returns a policy-level 403 for
 * collectionapi.metmuseum.org and api.artic.edu (confirmed via the proxy's
 * own status endpoint, not an API-side rejection). Run this from an
 * environment with normal internet access (a dev machine or CI) instead.
 */
import { createAicAdapter } from "../src/modules/art-sources/aic.js";
import { createMetAdapter } from "../src/modules/art-sources/met.js";
import { createRijksmuseumAdapter } from "../src/modules/art-sources/rijksmuseum.js";
import { createSmithsonianAdapter } from "../src/modules/art-sources/smithsonian.js";
import { createUnsplashAdapter } from "../src/modules/art-sources/unsplash.js";
import type { ArtSourceAdapter } from "../src/modules/art-sources/types.js";

async function checkAdapter(name: string, adapter: ArtSourceAdapter, query: string) {
  process.stdout.write(`\n=== ${name} ===\n`);
  const results = await adapter.search(query, 0);
  console.log(`search("${query}") -> ${results.length} result(s)`);
  if (results.length === 0) {
    console.log("  (no results — nothing further to check)");
    return;
  }
  const first = results[0];
  console.log(`  first result: "${first.title}" by ${first.artist ?? "unknown"}`);
  const detail = await adapter.getDetail(first.sourceId);
  console.log(`  detail imageUrl: ${detail.imageUrl}`);
  console.log(`  attribution: ${detail.attributionText}`);
}

async function main() {
  await checkAdapter("Met", createMetAdapter(), "van gogh");
  await checkAdapter("AIC", createAicAdapter(), "monet");

  if (process.env.SMITHSONIAN_API_KEY) {
    await checkAdapter("Smithsonian", createSmithsonianAdapter(process.env.SMITHSONIAN_API_KEY), "ruby slippers");
  } else {
    console.log("\n=== Smithsonian === skipped (no SMITHSONIAN_API_KEY)");
  }

  if (process.env.RIJKSMUSEUM_API_KEY) {
    await checkAdapter("Rijksmuseum", createRijksmuseumAdapter(process.env.RIJKSMUSEUM_API_KEY), "rembrandt");
  } else {
    console.log("=== Rijksmuseum === skipped (no RIJKSMUSEUM_API_KEY)");
  }

  if (process.env.UNSPLASH_ACCESS_KEY) {
    await checkAdapter("Unsplash", createUnsplashAdapter(process.env.UNSPLASH_ACCESS_KEY), "autumn forest");
  } else {
    console.log("=== Unsplash === skipped (no UNSPLASH_ACCESS_KEY)");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
