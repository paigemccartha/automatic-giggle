# Art sources

Unified search/detail/image access across five open-access art & photography APIs, so tvOS never talks to any upstream museum API directly and never needs to know which one served a given artwork.

## Adapters

| Provider      | File               | Auth                         | Notes |
|---------------|--------------------|-------------------------------|-------|
| Met Museum    | `met.ts`           | none                           | Keyless, live-tested against fixtures matching the real API. |
| Art Institute of Chicago | `aic.ts` | none                           | Keyless, images served via their IIIF endpoint. |
| Smithsonian   | `smithsonian.ts`   | `SMITHSONIAN_API_KEY`          | Free key from api.data.gov. Adapter built against the documented EDAN response schema; **not live-verified** — see "Live verification" below. |
| Rijksmuseum   | `rijksmuseum.ts`   | `RIJKSMUSEUM_API_KEY`          | Free key from the Rijksmuseum. Same caveat as Smithsonian. |
| Unsplash      | `unsplash.ts`      | `UNSPLASH_ACCESS_KEY`          | Free key. Fires Unsplash's required download-tracking endpoint (`trackUsage`) whenever an image is actually displayed, per their API guidelines — not just on search. |

Each adapter implements `ArtSourceAdapter` (`types.ts`): `search(query, page)`, `getDetail(sourceId)`, `trackUsage(sourceId)`. Adapters take an injectable `fetch` so they're unit-testable without real network calls (see `test/art-sources/fake-fetch.ts`).

`registry.ts` only registers an adapter if its API key env var is set (Met/AIC are always registered, being keyless), so a missing key degrades that source out of `/art/search?source=all` results rather than crashing the app.

## Routes

- `GET /art/search?q=&source=met|aic|smithsonian|rijksmuseum|unsplash|all&page=` — normalized summaries.
- `GET /art/:source/:id` — normalized detail; also upserts an `ArtworkCacheEntry` row with title/artist/attribution/license metadata.
- `GET /art/:source/:id/image` — serves the actual image bytes, caching them in object storage on first access, and fires `trackUsage` (matters for Unsplash's ToS).

## Image caching

`object-store.ts` defines a small `ObjectStore` interface with a local-disk implementation (`.data/artwork-cache/` in dev, gitignored) — swap in an S3/R2-backed implementation of the same interface for production without touching the rest of this module. `cache.ts` wires that store to the `ArtworkCacheEntry` table.

**Not yet implemented**: server-side image downsizing for TV resolutions. This environment has no image-processing library installed (avoided `sharp` since it needs a native binary, similar to the reason Prisma was dropped in favor of Drizzle — see the backend README). Add a resize step in `cache.ts`'s `getOrCacheImage` before shipping, using either a pure-JS resizer or an environment where native binary installs aren't blocked.

## Live verification

Unit tests (`test/art-sources/*.test.ts`) cover all 5 adapters against fixtures matching each provider's documented response schema — these are the tests that run in CI and don't need network access or API keys.

A separate script, `scripts/live-smoke-art-sources.ts`, hits the real APIs (Met/AIC always; Smithsonian/Rijksmuseum/Unsplash only if their key env vars are set) to catch upstream schema drift. **It could not be run in the sandbox this module was built in**: the sandbox's egress proxy returned a policy-level 403 for both `collectionapi.metmuseum.org` and `api.artic.edu` (confirmed via the proxy's status endpoint as a `connect_rejected` policy denial, not an API-side rejection). Run it from an environment with normal internet access before relying on these adapters against real traffic for the first time.
