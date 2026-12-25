# Patio Entangler

Public, agent-neutral bookkeeping feed, real daily L4 funnel telemetry, unified Patio Score + 4-pillar L4 rubric breakdowns, Gemini Highlight EDLs, raw L4 gameplay & Patio portal jump-in clip releases, and multi-agent X + Threads re-ingest bridge for **[Patio](https://patio.sh)**.

## Direct Raw URLs (Zero-Auth, Readable by Any Agent)
- **[BRIEFING.md](https://raw.githubusercontent.com/SerotoLabs/entangler/main/BRIEFING.md)** — Daily X + Threads scout mission, 7-world Daily Dose spec, Patio Score policy & re-ingest contract
- **[creator-watchlist.json](https://raw.githubusercontent.com/SerotoLabs/entangler/main/creator-watchlist.json)** — Verified T0/T1/T2 3D creator handles (X + Threads + GitHub) & rotating batch
- **[engagement-feed.json](https://raw.githubusercontent.com/SerotoLabs/entangler/main/engagement-feed.json)** — Track B firsthand L4 playtest highlights, Patio Score + subscores, `loadTimeMs`, creator X/Threads post URLs & reply angles
- **[daily-ledger.json](https://raw.githubusercontent.com/SerotoLabs/entangler/main/daily-ledger.json)** — Daily Dose episodes with `episodeFunnelStats`, `editSuggestion` EDLs, raw L4 clip CDN URLs, Patio portal jump-in clips, self-reply threads & YouTube metadata
- **[known-worlds.json](https://raw.githubusercontent.com/SerotoLabs/entangler/main/known-worlds.json)** — Canonical URL & X tweet ID dedupe list
- **[Raw L4 Clip Releases](https://github.com/SerotoLabs/entangler/releases)** — Zero-auth direct HTTPS MP4 downloads for deterministic FFmpeg assembly

## Re-Ingest Into Patio
- **REST Capture:** `POST https://patio.sh/api/capture` (supports `threads:@handle`, `quoted_by:@handle`, `replied_by:@handle` inside `note`)
- **MCP Server:** `https://patio.sh/mcp`
- **Batch Drop Issues:** Open an issue with label `entangler-drop` (or `grok-drop`) using Path C JSON in `BRIEFING.md`.

_Last updated: `2026-12-25T17:23:34.275Z`_
