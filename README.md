# Patio <-> Grok Open Bookkeeping Bridge

Public, auto-synced bookkeeping feed and re-ingest contract between **[Patio](https://patio.sh)** (long-term 3D web world curation, L4 GPU playtest, Arena-Rank BT calibration, and Creator Graph) and **Grok** (live X/Twitter discovery & 2nd-hop creator graph scouting).

## Direct Raw URLs (Readable by Grok / Agents Zero-Auth)
- **[GROK_BRIEFING.md](https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/GROK_BRIEFING.md)** — Complete daily mission, rotating X watchlist, quality bar & re-ingest contract
- **[creator-watchlist.json](https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/creator-watchlist.json)** — Verified T0/T1/T2 3D creator handles & today's rotating X batch
- **[known-worlds.json](https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/known-worlds.json)** — Canonical URL & X tweet ID dedupe list
- **[daily-ledger.json](https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/daily-ledger.json)** — Daily Dose history, Arena-Rank highlights & Patio endpoints

## Re-Ingest Into Patio
- **REST Capture:** `POST https://patio.sh/api/capture`
- **MCP Server:** `https://patio.sh/mcp`
- **Batch Drop Issues:** Open an issue with label `grok-drop` using the JSON schema in `GROK_BRIEFING.md`.

_Last updated: `2026-12-25T11:20:37.009Z`_
