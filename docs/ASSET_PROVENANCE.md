# Asset provenance

[README](../README.md) · [Generator](../scripts/generate-fixtures.mjs) · [Manifest](../src/data/asset-manifest.json)

The fixtures were created specifically for this independent sample. No original application artwork, card catalogue, character dataset or recorded music is included.

| Content | Inventory | Construction |
| --- | --- | --- |
| Character data | 12 characters across 4 fictional worlds | Invented names and attributes |
| Portraits | 12 SVGs | Geometric paths, polygons and circles |
| Silhouette sources | 12 SVGs | Corresponding original vector forms |
| Cards | 12 SVGs | Abstract original layouts and artwork |
| Wordmark and icon | 2 SVGs | Local vector instructions and system-font wordmark |
| Tone cues | 4 WAVs of 6 seconds | Procedural triangle-wave pulses, no sampled recording |
| Datasets | 3 JSON files | Characters, melodies and card pool |

The manifest records 45 files: 42 visual/audio assets and three datasets. It includes SHA-256, byte length, generator path/hash and audio format. The generator is deterministic and performs no network request. Unicode emoji are rendered by system fonts; no external emoji artwork or font file is bundled.

This is a provenance record, not a statement that all possible rights in every related application have been resolved. It covers the contents of this sample. Application-code licensing and third-party package licences are described separately in [the README](../README.md#rights-and-scope) and [notices](../THIRD_PARTY_NOTICES.md).
