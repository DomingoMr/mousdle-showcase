# Local ranking API

[README](../README.md) · [Architecture](ARCHITECTURE.md)

Base URL in development: `http://127.0.0.1:5173`. Preview uses port 4173. Responses use `Cache-Control: no-store`.

## GET /api/rankings

Parameters: `mode` (`classic`, `emoji`, `silhouette`, `song`, `card`), `date` (`YYYY-MM-DD`), `period` (`daily`, `weekly`, `monthly`). Inspect the handler for defaults; callers should supply explicit values when verifying an example.

```bash
curl 'http://127.0.0.1:5173/api/rankings?mode=classic&date=2026-12-19&period=daily'
```

A fresh server returns `[]`. Each entry has `name`, `score` and `playerId`. Daily results retain each player's highest submitted score, descending, at most 100 entries. Weekly totals cover Monday through the requested day; monthly totals cover the first of the month through that day. Both aggregate by player ID and return the top 100 totals.

## POST /api/rankings

```bash
curl -X POST http://127.0.0.1:5173/api/rankings \
  -H 'Content-Type: application/json' \
  -d '{"name":"Demo One","playerId":"demo-one","mode":"classic","score":850,"date":"2026-12-19"}'
```

| Field | Accepted input |
| --- | --- |
| `name` | Non-empty text, at most 40 characters, no control characters |
| `playerId` | At most 80 characters; letters, digits, underscore and hyphen |
| `mode` | One of the five modes |
| `date` | Real calendar date, year 2000–2100 |
| `score` | Integer from 0 to 1000 |

A lower score does not replace a higher score for the same player/day/mode. Repeated submissions do not create duplicate player rows. The display name can be updated by a later submission for that player.

## Errors and boundary conditions

Malformed or invalid input returns 400. The local wrapper returns 413 for a body above 8 KiB, 415 for an unsupported POST content type, 405 for unsupported methods and 403 for a non-local Origin header. Internal errors return a generic message, without a stack trace or submitted personal data.

Use fictional names and IDs in this environment. Validation bounds do not authenticate a player, prove a score or prevent deliberate cheating. There is no production SLA, durable storage, rate-limit service or distributed concurrency guarantee.
