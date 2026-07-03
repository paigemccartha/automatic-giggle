# Picture Frame

A customizable full-screen digital art picture frame app for TVs. Users pick a frame style/color, an optional matte (color/size), and fill it with their own photos, curated open-access art (Met, Art Institute of Chicago, Smithsonian, Rijksmuseum, Unsplash), or admin-curated presets — with a slideshow timer, an AirPlay/Cast-aware background audio mode, and a software brightness/warmth overlay so the TV reads as art rather than a screen.

Phase 1 targets **Apple TV** first; the backend is platform-agnostic so Roku and Fire TV can follow later as additional native clients.

## Layout

- `backend/` — Fastify + TypeScript + Drizzle/PostgreSQL API (auth, device pairing, photo sync, unified art-source search, presets, subscriptions/entitlements). See `backend/README.md`.
- `tvos-app/` — Apple TV app (SwiftUI). Not yet started (M2).
- `ios-companion/` — iOS companion app for photo picking + device pairing. Not yet started (M4).
- `admin-dashboard/` — internal tool for customer management and preset curation. Not yet started (M6).
- `shared/` — `openapi/openapi.yaml` (the platform-agnostic API contract) and a generated Swift client consumed by both Swift apps.
- `infra/` — deploy config (Fly.io, Dockerfiles).

## Status

- [x] M1 — Backend skeleton: auth, device pairing, schema, tests, CI
- [ ] M2 — tvOS static frame rendering (needs a macOS/Xcode session)
- [x] M3 — Art API integration: Met/AIC/Smithsonian/Rijksmuseum/Unsplash adapters, unified search/detail/image routes, image caching (server-side resizing still TODO)
- [ ] M4 — iOS companion app + photo sync (needs a macOS/Xcode session)
- [ ] M5 — StoreKit2 subscriptions + entitlements
- [ ] M6 — Admin dashboard + presets
