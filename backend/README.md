# Picture Frame — Backend

Fastify + TypeScript API server backing the tvOS app, iOS companion app, and admin dashboard.

## Stack

- **Fastify** for HTTP + `@fastify/jwt` for auth tokens
- **Drizzle ORM** (`drizzle-orm` + `pg`) over PostgreSQL — chosen over Prisma for this project because it's pure TypeScript with no native binary/engine download step, which also means simpler, more portable deploy images
- **Zod** for request validation
- **Vitest** for tests, running directly against a real Postgres instance via Fastify's `.inject()`

## Local setup

1. Start Postgres (either is fine):
   - `docker compose up -d`, or
   - a local Postgres 16 install (`service postgresql start`)
2. Create the database: `createdb picture_frame` (or `psql -c "CREATE DATABASE picture_frame;"`)
3. `cp .env.example .env` and adjust if your Postgres credentials differ
4. `npm install`
5. `npm run db:generate && npm run db:migrate` — generates and applies Drizzle migrations from `src/db/schema.ts`
6. `npm run dev` — starts the API on `:3000` with hot reload

## Scripts

- `npm run dev` — local dev server (tsx watch)
- `npm run build` / `npm start` — production build + run
- `npm run typecheck` — `tsc --noEmit`
- `npm test` — Vitest test suite (requires a running Postgres, see above)
- `npm run db:generate` — generate a new SQL migration from schema changes
- `npm run db:migrate` — apply pending migrations

## Layout

```
src/
  config.ts          # env-driven config
  app.ts              # Fastify app builder (used by both server.ts and tests)
  server.ts           # process entrypoint
  db/
    schema.ts          # Drizzle table/enum definitions — source of truth for the data model
    client.ts           # Drizzle client (node-postgres pool)
    migrate.ts           # migration runner (npm run db:migrate)
  plugins/
    authenticate.ts     # request.jwtVerify() wrapper, decorates app.authenticate
  modules/
    auth/                # signup/login/me, scrypt password hashing
    devices/              # pairing-code device linking (tvOS <-> iOS companion)
    art-sources/           # unified Met/AIC/Smithsonian/Rijksmuseum/Unsplash search + image cache
drizzle/               # generated SQL migrations (checked in)
scripts/               # one-off scripts not part of the app or test suite
test/                  # Vitest integration tests (via app.inject())
```

## Notes

- Device pairing avoids typing credentials on a tvOS remote: the Apple TV app calls `POST /devices/pair/start` to get a short-lived 6-digit code, the already-logged-in iOS companion submits it via `POST /devices/pair/complete` to link the device to the account.
- Password hashing uses Node's built-in `crypto.scrypt` (no extra dependency, no native binary).
- Auth uses per-user JWTs (`JWT_SECRET`); the admin dashboard will use a separate `ADMIN_JWT_SECRET`/audience once `admin-dashboard` is built out (M6).
- Art sources: `GET /api/v1/art/search?q=&source=&page=`, `GET /api/v1/art/:source/:id`, `GET /api/v1/art/:source/:id/image` — see `src/modules/art-sources/README.md` for adapter details, API key env vars, and image-caching notes.
