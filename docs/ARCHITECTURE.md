# Architecture

[README](../README.md) · [API](API.md) · [Decisions](DECISIONS.md)

## Boundaries

The React application is adapted from Mousdle's game UI and selection logic. The sample replaces its content and integration configuration. It does not import the original repository's Git history, datasets, recordings, artwork, rankings or cloud namespace configuration.

| Layer | Entry points | Responsibility |
| --- | --- | --- |
| UI | `src/App.tsx`, `src/components/` | Mode navigation, clue display, search, guesses and progress |
| Game logic | `src/lib/game.ts`, `src/lib/normalize.ts` | Normalized characters, daily choices and attribute comparison |
| Client ranking adapter | `src/lib/ranking.ts` | Score calculation and same-origin HTTP calls |
| Ranking handlers | `functions/api/rankings.ts` | Validation, per-day best scores and period aggregation |
| Local adapter | `dev/local-rankings.ts`, `vite.config.ts` | Node HTTP bridge and an isolated memory store |
| Fixtures | `src/data/`, `public/`, `scripts/generate-fixtures.mjs` | Fictional data and reproducible graphics/audio |

## From a page load to a result

1. `App` loads the fictional datasets and normalizes character fields. Some raw fields retain the inherited `movies`/`pelicula` schema; the UI presents fictional worlds.
2. The browser's local date determines the challenge. Classic, emoji and silhouette use separate slots in the same character pool. Melody and card use their own selection functions.
3. Per-mode saved guesses are restored for the current date. Invalid or expired guess records fall back to an empty state where the existing loader supports that case.
4. A guess updates the relevant board and persists local progress. Attribute comparison provides exact/miss feedback and a nearby-year hint.
5. A completed mode can submit a score through `/api/rankings`. The API reads/writes only its injected local memory store.

## Two independent kinds of state

Browser storage uses eight keys prefixed `mousdle-showcase-`: four character-mode states, melody state, name, scores and player ID. It is origin-bound and survives a server restart. It is not a trusted identity or authoritative record.

The ranking store is a new `Map` for each dev/preview server. It is shared by requests to that process and disappears at process exit. Nothing is written to a KV namespace, filesystem database or remote endpoint.

## Local HTTP adapter

The adapter intercepts only `/api/rankings`; other requests continue to Vite. Incoming requests become Fetch API `Request` objects, which are passed to the same exported GET/POST handler boundary. The storage contract is only asynchronous `get` and `put`.

POST operations are serialized inside the middleware to prevent lost local read-modify-write updates. This is a process-local guarantee, not a distributed transaction. Independent servers do not share the queue or store. The HTTP wrapper limits JSON bodies to 8 KiB and rejects non-local origins when an Origin header is present.

Vite binds to `127.0.0.1` with strict ports: 5173 for development, 4173 for preview. It is a development environment, not an internet-facing service.

## Content delivery

Images, abstract silhouettes, cards and audio are served from `public/` using relative paths. There are no CDN, font, audio-provider, reporting or donation fallbacks. The SVG namespace URI is format metadata, not a network request. Emoji rendering uses the browser/operating system's installed glyphs.
