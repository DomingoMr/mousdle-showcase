# Mousdle Showcase

A daily guessing game with five modes, browser-saved progress and a local ranking API. Built with **React, TypeScript and Vite**.

This is an independent source sample derived from Mousdle. Its characters, worlds, vector artwork, cards and tone cues were created for this sample. The production application is maintained separately; this repository has no production data, Cloudflare configuration or deployment integration.

[Español](README.es.md) · [Architecture](docs/ARCHITECTURE.md) · [API](docs/API.md) · [Decisions and limits](docs/DECISIONS.md) · [Asset provenance](docs/ASSET_PROVENANCE.md)

## Run locally

Use Node 24, as specified in `.nvmrc`.

```bash
npm ci
npm run dev
```

Open **http://127.0.0.1:5173**. Both the UI and `/api/rankings` run on this local server. No account, API key, Cloudflare CLI or external service is required. The home-page catalogue introduces the fictional characters and plays all four original tone cues.

```bash
npm run check       # isolation checks, behavioural tests and production build
npm run preview     # built UI and local API at http://127.0.0.1:4173
```

The `build` command only creates `dist/` locally. Neither these commands nor the repository contain a deployment step. A static file server alone will not provide the ranking API; use the documented Vite dev or preview command.

## What the sample demonstrates

| Problem | Implementation |
| --- | --- |
| A repeatable daily challenge | Date-based selection with separate slots for the three character modes |
| Different clues over shared data | Attribute comparison, emoji reveal, silhouette, audio snippets and card reveal |
| Progress across page reloads | Per-mode state in a dedicated `mousdle-showcase-` browser storage namespace |
| Local ranking workflow | Relative HTTP API, best score per player/day/mode, weekly and monthly aggregation |
| Safe, reviewable sample content | Reproducible fictional datasets, geometric SVGs and synthesized WAVs with a hash manifest |
| A self-contained development environment | Loopback-only Vite server and ephemeral in-memory storage; no cloud bindings |

## Five modes

- **Classic:** compare attributes and follow the year hint.
- **Emoji:** reveal symbols associated with a fictional character.
- **Silhouette:** identify the character from an abstract portrait.
- **Melody:** recognize a generated tone cue from progressively longer snippets.
- **Card:** identify the character from a cropped original illustration.

Challenges use the browser's local calendar date. The fixture catalogue is part of the sample: users can learn the invented characters and cues before playing.

## Read the implementation

- [Architecture and data flow](docs/ARCHITECTURE.md): UI, daily selection, persistence and HTTP boundaries.
- [Ranking API](docs/API.md): requests, validation and aggregation.
- [Technical decisions and limits](docs/DECISIONS.md): trade-offs, derivation and remaining constraints.
- [Local development and verification](docs/LOCAL_DEVELOPMENT.md): installation, tests, reproducible assets and build.
- [Asset provenance](docs/ASSET_PROVENANCE.md): generator, manifest and content inventory.
- [Third-party notices](THIRD_PARTY_NOTICES.md): dependencies and distribution scope.

The local API is a demonstration, not a trusted competitive leaderboard. A browser-generated player ID is not authentication; scores are client supplied. Rankings disappear when the server restarts, while browser progress remains until reset or expiry. See the [limits](docs/DECISIONS.md) before extending it.

## Rights and scope

No general open-source licence has been granted for the application code. It is published for review; dependencies retain their respective licences. The [provenance record](docs/ASSET_PROVENANCE.md) identifies the newly generated fixtures. Publication of this sample makes no claim about permissions for resources in any separate application.
