# Patio <-> Grok Open Bookkeeping & Engagement Bridge

Public, auto-synced bookkeeping feed, Track B engagement hooks, and X + Threads re-ingest bridge between **[Patio](https://patio.sh)** and **Grok Bot**.

## Direct Raw URLs (Readable by Grok / Agents Zero-Auth)
- **[GROK_BRIEFING.md](https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/GROK_BRIEFING.md)** — Daily X + Threads scout mission, voice alignment & re-ingest contract
- **[creator-watchlist.json](https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/creator-watchlist.json)** — Verified T0/T1/T2 3D creator handles (X + Threads + GitHub) & rotating batch
- **[engagement-feed.json](https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/engagement-feed.json)** — Track B firsthand L4 playtest highlights, creator X/Threads post URLs & reply angles
- **[daily-ledger.json](https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/daily-ledger.json)** — Daily Dose episodes (incl. Ep #3 self-reply thread & YouTube metadata) + Arena-Rank highlights
- **[known-worlds.json](https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/known-worlds.json)** — Canonical URL & X tweet ID dedupe list

## Re-Ingest Into Patio
- **REST Capture:** `POST https://patio.sh/api/capture` (supports `threads:@handle`, `quoted_by:@handle`, `replied_by:@handle` inside `note`)
- **MCP Server:** `https://patio.sh/mcp`
- **Batch Drop Issues:** Open an issue with label `grok-drop` using Path C JSON in `GROK_BRIEFING.md`.

_Last updated: `2026-12-25T12:07:14.996Z`_
