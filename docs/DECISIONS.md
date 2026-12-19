# Technical decisions and limits

[README](../README.md) · [Architecture](ARCHITECTURE.md)

## Derive a sample rather than change the deployed application

The game UI, deterministic selection, clue progression and ranking flow come from Mousdle's existing implementation. The sample adapts that code and replaces its assets and integration boundary. This is not a claim that the application was reimplemented from scratch. Development and validation of this sample do not require a change to the deployed product.

The sample has an independent history. Its initial publication date records this packaging and adaptation, not the beginning of the original project.

## Source distribution and technical evaluation

The repository is published as a professional source sample. [LICENSE](../LICENSE) reserves rights while allowing local inspection, building, execution and adaptation for technical evaluation. Product or service use and redistribution beyond the rights provided by GitHub require prior permission. The same policy covers the project-created fictional resources and generator; third-party packages retain their own terms, as recorded in [the notices](../THIRD_PARTY_NOTICES.md).

## Fictional content with reproducible assets

Twelve abstract characters in four invented worlds let all character-based modes run without the original content. Geometric SVG instructions and short synthesized tone sequences are committed with their generator and manifest. They are intentionally simple, distinguishable fixtures rather than replicas of third-party characters or commercial card layouts.

The trade-off is that players must learn the invented content. A catalogue in the UI exposes all characters, illustrations and tone cues. This makes the sample understandable and reviewable; it is not intended to conceal the challenge catalogue or prevent inspection of the bundled answer data.

## Preserve local date semantics

Daily selection follows the browser's local calendar day. Players in different time zones can change day at different instants. The sample retains this choice rather than implying one globally synchronized midnight. A date rollover may require reloading an already-open page; this is not a server-issued challenge or authoritative clock.

## Memory instead of a cloud binding

The ranking handlers use a small injected storage interface. The local wrapper supplies memory so the HTTP and aggregation flow can be run with no cloud account. The frontend calls a relative path, so it has no production API fallback.

The original cloud storage integration is not configured in this sample. The local queue serializes POST writes for a single process only. Memory storage is not a substitute for durable storage, atomic distributed updates or a production database.

## Explicit validation, limited trust

The sample bounds request size, dates, modes, player IDs and scores and suppresses internal error details. These are sample-specific adaptations. They do not prove that the separately maintained application has the same controls.

The browser supplies identity and score. This supports a local demonstration, not authenticated competition. A production design would require a separately defined identity, score-verification and persistence model.

## Verification scope

The automated checks exercise selection and comparison logic, complete fixture references, resource provenance, local ranking behaviour and component interactions described in the test files. The build type-checks application and local tooling. DOM tests simulate browser APIs; they do not prove audio output on physical devices, rendering in every browser or behaviour under public traffic.

No cloud deployment, production ranking request, original asset download or external provider call is part of the local verification procedure.
