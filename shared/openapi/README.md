# Shared OpenAPI contract

`openapi.yaml` here is the single source of truth for the backend's REST API surface, generated from the Fastify app (`@fastify/swagger`) or hand-authored to match it. Both the tvOS and iOS Swift clients (see `shared/generated-swift/`) are generated from this spec so the backend stays genuinely platform-agnostic — Roku/Fire TV clients later can generate their own clients from the same file.

Not yet populated — will be added alongside M2/M3 once the tvOS app needs its first generated client.
