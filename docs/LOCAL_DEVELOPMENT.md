# Local development and verification

[README](../README.md) · [Asset provenance](ASSET_PROVENANCE.md)

## Install and start

Use Node 24 and the committed npm lockfile:

```bash
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. The strict port prevents silently switching to a different address when the port is occupied; stop your own earlier instance or choose a separate local test environment. Do not change cloud projects or credentials to run this sample.

After `npm run build`, `npm run preview` serves the compiled UI and a fresh local API at `http://127.0.0.1:4173`. Serving `dist/` with an unrelated static server does not install the API middleware.

## Check the sample

```bash
npm run check:isolation
npm test
npm run build
```

The isolation guard checks runtime/source files for excluded references, external runtime URLs and unreviewed deployment/environment files. It is a focused guard, not a general secret scanner or legal audit. Review changes manually as well.

Tests use Node's test runner through `tsx`. Component tests use a DOM simulation. The local ranking suite also exercises an actual loopback HTTP server. The build checks both app and tooling TypeScript configurations before bundling.

## Reproduce the fixtures

```bash
npm run fixtures
```

The generator uses only local Node built-ins. It rewrites the three fictional datasets, 38 SVGs, four WAVs and asset manifest. With the same generator, the output is byte-identical. Inspect `src/data/asset-manifest.json` and the fixture tests before committing a content change.

## Reset the two stores

Restarting Vite empties its rankings. Browser progress is independent and uses only `mousdle-showcase-` keys. To restart a local demonstration on the same day, remove only that prefix in the browser's site storage. Do not clear unrelated site data or use production rankings to seed this sample.

## Repository contents

Keep `node_modules/`, `dist/`, `.env`, `.wrangler/`, logs and validation output outside Git. There is no Cloudflare CLI, account binding, deployment script or deployment workflow in this project. Any future hosting would be a separate action requiring its own configuration and review.
