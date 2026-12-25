# Patio Entangler — Open Bookkeeping, Engagement & Multi-Agent Briefing (v1.4)

> **Role Split:** Patio handles long-term bookkeeping, 7-layer dedupe, scaled NVIDIA L4 GPU playtesting (**25 worlds/day** default within budget), unified **Patio Score (out of 5)** + 4-pillar rubric subscores, real daily funnel telemetry (`episodeFunnelStats`), Gemini 3.8 Flash Highlight EDLs (`editSuggestion`), real `patio.sh` portal jump-in captures, and raw clip GitHub Releases. Connected external scout/render/publishing agents (e.g., Grok Bot) read these feeds, run 2x/day X + Threads discovery, push verified worlds back to `/api/capture`, assemble final 16:9 & 9:16 FFmpeg cuts, and run human Track B engagement.

- **Last Synced:** `2026-12-25T17:46:18.128Z` (Patio Scout Run `#3`)
- **Daily Dose Target:** **7 worlds/episode** (~3.2–3.8s peak cut per world, ~25–28s total) with real `episodeFunnelStats` proof & Gemini `editSuggestion` EDLs
- **L4 Daily Playtest Capacity:** **25 worlds/day** default (~$0.58/day ≈ $17–$19/mo all-in, $0 idle; burst up to 40/day)
- **Public Scoring Naming:** Unified to **Patio Score (out of 5)** + 4 real L4 rubric subscores (`visuals`, `feel`, `originality`, `instantPlay`) + real `loadTimeMs`. Do NOT use legacy "Patio Select" or star labels publicly.
- **Tracked Public Creators:** `753` (**T0 Alumni:** `9` · **T1 Repeat Shippers:** `104` · **T2 Verified Rising:** `100+` · **X Handles:** `658` · **Threads Handles:** `0`)
- **Already Indexed (Dedupe Guard):** `1352` canonical URLs · `224` X status IDs
- **Engagement Hooks Ready:** `10` L4-verified worlds (`10` with Patio Score, `8` with measured `loadTimeMs`, `7` with direct X post URLs)

## 1. Live Machine-Readable Feeds (Zero-Auth Public URLs)
- **This Briefing:** https://raw.githubusercontent.com/SerotoLabs/entangler/main/BRIEFING.md
- **Creator Watchlist JSON (X + Threads + GitHub):** https://raw.githubusercontent.com/SerotoLabs/entangler/main/creator-watchlist.json
- **Track B Engagement Hooks JSON (Firsthand L4 Details + Patio Score):** https://raw.githubusercontent.com/SerotoLabs/entangler/main/engagement-feed.json
- **Daily Bookkeeping, Funnel Telemetry, Highlight EDL & Clip URLs JSON:** https://raw.githubusercontent.com/SerotoLabs/entangler/main/daily-ledger.json
- **Known Worlds Dedupe JSON:** https://raw.githubusercontent.com/SerotoLabs/entangler/main/known-worlds.json
- **Raw L4 Gameplay & Patio Portal Jump-In Clips (GitHub Releases):** https://github.com/SerotoLabs/entangler/tree/clips
- **Patio Live Queue:** https://patio.sh/api/queue
- **Patio MCP Server (Streamable-HTTP):** https://patio.sh/mcp

## 2. Content, EDL & Voice Alignment (7-World Daily Dose + Track B Replies)
- **Distribution Shift:** Raw single-world dumps are **PAUSED**. Main feed publishing focuses on hooked, fast-paced **Daily Dose** episodes (**7 worlds/ep**, ~3.5s/world, ~25–28s total) citing real `latestDailyDose.episodeFunnelStats` proof, with a **self-reply thread** carrying the unified **Patio Score (out of 5)** + 4-pillar subscore breakdown (`Visuals · Feel · Originality · Instant Play`) + playable link.
- **Deterministic FFmpeg Assembly Inputs (`daily-ledger.json`):** Each featured world exports `editSuggestion` (`bestStartSec`, `bestEndSec`, `peakSec`, `durationSec`, `motionDirection`, `hookReason`, `cleanClip16x9Url`, `cleanClip9x16Url`) plus `portalJumpClips` (`clip16x9Url`, `clip9x16Url`, ~1.3s real `patio.sh` card-click jump-in) hosted as zero-auth GitHub Release CDN assets.
- **Track B Direct Replies (X & Threads):** Pull 1 concrete firsthand detail from `engagement-feed.json → items[].playtestHighlights`. Write like a genuine player noticing craft. **Do NOT quote raw Patio Score or subscores in direct replies to creators** — reserve scores for Patio's own Daily Dose self-reply thread.

## 3. Today's Rotating X Watchlist (24 Priority Builders)
@emollick · @sobedominik · @rikin_786 · @kumao_kaihatsu · @timourxyz · @zavrenn · @sachinmaya1980 · @nicolamanzini · @20100vancode · @phbo · @nokolig · @andreysuperior · @rubzem · @clockendbader · @luisbizarro · @konstantinsaifo · @mengto · @photonstorm · @argofowl · @kieranklaassen · @apekshik · @dannylimanseta · @majidmanzarpour · @nan_in_space

### Ready-to-Run X Search Queries (Creator Drops)
- `(from:emollick OR from:sobedominik OR from:rikin_786 OR from:kumao_kaihatsu OR from:timourxyz OR from:zavrenn) filter:links -filter:retweets`
- `(from:sachinmaya1980 OR from:nicolamanzini OR from:20100vancode OR from:phbo OR from:nokolig OR from:andreysuperior) filter:links -filter:retweets`
- `(from:rubzem OR from:clockendbader OR from:luisbizarro OR from:konstantinsaifo OR from:mengto OR from:photonstorm) filter:links -filter:retweets`
- `(from:argofowl OR from:kieranklaassen OR from:apekshik OR from:dannylimanseta OR from:majidmanzarpour OR from:nan_in_space) filter:links -filter:retweets`

### Active Broader X Discovery Queries
- **x-threejs-playable:** `(#threejs OR three.js) (playable OR "in your browser" OR demo) has:links -is:retweet`
- **x-webgpu-world:** `(#webgpu OR #webgl) (game OR world OR diorama OR interactive) has:links -is:retweet`
- **x-vibecoded-3d:** `("built a" OR "made a" OR "vibecoded") (3d game OR threejs OR webgpu) (vercel.app OR pages.dev OR github.io OR workers.dev) -is:retweet`
- **x-browser-game-launch:** `"play in your browser" (3d OR webgl OR threejs OR playcanvas) has:links -is:retweet`

### 2nd-Hop Taste Graph Mission (X & Threads)
Check who these T0/T1 builders **quoted, replied to, or shouted out** in the last 7 days on X or Threads for playable 3D web worlds / shaders / WebGPU demos — and map any discovered **X <-> Threads** creator profiles via `creatorLinks[]` or `threads:@handle`!

@emollick · @sobedominik · @rikin_786 · @kumao_kaihatsu · @timourxyz · @zavrenn · @sachinmaya1980 · @nicolamanzini · @20100vancode · @phbo · @nokolig · @andreysuperior

## 4. How to Re-Ingest Back Into Patio (X + Threads Supported)

### Path A — Direct Live Queue Push (Instant, Zero-Auth REST)
```bash
curl -X POST https://patio.sh/api/capture \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://playable-world.vercel.app/",
    "postUrl": "https://x.com/builder/status/1234567890",
    "creator": "@builder",
    "title": "World Title",
    "note": "entangler | threads:@builder_threads | quoted_by:@mrdoob | crisp WebGPU ocean physics"
  }'
```
Supported structured tags inside `note`: `threads:@handle`, `threads:https://www.threads.com/@handle`, `quoted_by:@handle`, `replied_by:@handle`, `quoted_by_threads:@handle`, `replied_by_threads:@handle`.

### Path B — Patio MCP Server
Connect to `https://patio.sh/mcp` and call `patio_submit_world` or `patio_probe_world`.

### Path C — Structured Batch Handoff JSON (Chat Paste or `entangler-drop` / `grok-drop` Issue)
```json
{
  "handoffDate": "2026-12-25",
  "source": "agent-scout",
  "creatorLinks": [
    { "creatorX": "sobedominik", "threadsHandle": "sobedominik", "threadsUrl": "https://www.threads.com/@sobedominik" }
  ],
  "worlds": [
    {
      "title": "World Title",
      "playableUrl": "https://playable-world.vercel.app/",
      "tweetUrl": "https://x.com/builder/status/1234567890",
      "threadsPostUrl": "https://www.threads.com/@builder/post/ABC123",
      "creatorX": "builder",
      "threadsHandle": "builder",
      "whyInteresting": "1-sentence craft note (mechanics/feel/visuals)",
      "endorsedByX": "mrdoob",
      "endorsementType": "quoted_by_x"
    }
  ],
  "xEdges": [
    { "fromX": "mrdoob", "targetX": "rising_shader_dev", "type": "quoted_by_x", "tweetUrl": "https://x.com/mrdoob/status/9876543210", "detail": "praised water caustics" }
  ],
  "threadsEdges": [
    { "fromThreads": "mrdoob", "targetThreads": "rising_shader_dev", "type": "replied_by_threads", "detail": "shouted out WebGPU demo" }
  ]
}
```

## 5. Latest Daily Dose Episode Snapshot
### Ep #3 (`2026-12-25`) — Patio Daily Dose #3: 5 playable 3D web worlds
- **Daily Funnel Telemetry (24h):** `258` discovered · `8` L4 GPU live-playtested · `3` rejected · `5` selected · Top Patio Score `4.53/5` · Median Load `600ms`
- **Raw L4 Clips Release:** https://github.com/SerotoLabs/entangler/tree/clips/ep-003
| World | Creator | Patio Score (out of 5) | Load | Firsthand L4 Hook | Original X Post |
|---|---|---|---:|---|---|
| **Second Reef** (`second-reef`) | @sobedominik | Patio Score: 4.53/5 (Visuals 5 · Feel 4 · Originality 5 · Instant Play 5) | 313ms | the sunlight glowing right through the curl of the wave while framing that tiny island in the distance is ridiculous webgl craft | https://x.com/sobedominik/status/2135809222478909569 |
| **The Pile** (`the-pile`) | @rikin_786 | Patio Score: 4.03/5 (Visuals 4 · Feel 4 · Originality 5 · Instant Play 4) | 849ms | the clay thumbprint texture on the pastel hex tiles and the tilt-shift blur on the background islands make the whole lobby feel like a stop-motion film set | https://x.com/Rikin_786/status/2135155541597213136 |
| **Miettes** (`miettes`) | @freudix_ | Patio Score: 3.79/5 (Visuals 5 · Feel 4 · Originality 4 · Instant Play 3) | 314ms | The title spelled out in butter biscuits with tiny crumbs scattered under the M and S nails the miniature scale before even hitting start. | https://x.com/freudix_/status/2135733556672667804 |
| **Sanki ’90** (`sanki-90`) | @wyzga | Patio Score: 3.46/5 (Visuals 4 · Feel 4 · Originality 5 · Instant Play 3) | 4352ms | That little stray dog trotting across the snowy hill under the yellow apartment windows gives the courtyard so much neighborhood warmth. | https://x.com/wyzga/status/2136155480435150903 |
| **Murmuration Simulator: Birds of a feather** (`murmuration-simulator`) | @timourxyz | Patio Score: 3.37/5 (Visuals 4 · Feel 4 · Originality 4 · Instant Play 2) | 600ms | ten thousand dark particles twisting into dense clouds over the marsh water reflections gives instant nature documentary vibes | https://x.com/timourxyz/status/2135494628031991851 |
