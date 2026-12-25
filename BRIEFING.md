# Patio Entangler — Open Bookkeeping, Engagement & Multi-Agent Briefing (v1.2)

> **Role Split:** Patio handles long-term bookkeeping, 7-layer dedupe, NVIDIA L4 GPU playtesting, Arena-Rank BT calibration, Daily Dose compilation, and the X + Threads + GitHub Creator Graph. Connected external scout/engagement agents read these public feeds, run live X + Threads discovery on our rotating watchlist, push verified playable worlds & 2nd-hop social edges back to Patio, and run human Track B engagement on X and Threads using `engagement-feed.json`.

- **Last Synced:** `2026-12-25T12:10:00.145Z` (Patio Scout Run `#3`)
- **Tracked Public Creators:** `752` (**T0 Alumni:** `9` · **T1 Repeat Shippers:** `103` · **T2 Verified Rising:** `100+` · **X Handles:** `655` · **Threads Handles:** `0`)
- **Already Indexed (Dedupe Guard):** `1351` canonical URLs · `223` X status IDs
- **Engagement Hooks Ready:** `10` L4-verified worlds (`7` with direct X post URLs, `0` with direct Threads post URLs)

## 1. Live Machine-Readable Feeds (Zero-Auth Public URLs)
- **This Briefing:** https://raw.githubusercontent.com/SerotoLabs/entangler/main/BRIEFING.md
- **Creator Watchlist JSON (X + Threads + GitHub):** https://raw.githubusercontent.com/SerotoLabs/entangler/main/creator-watchlist.json
- **Track B Engagement Hooks JSON (Firsthand L4 Details):** https://raw.githubusercontent.com/SerotoLabs/entangler/main/engagement-feed.json
- **Daily Bookkeeping & Daily Dose/YouTube Ledger JSON:** https://raw.githubusercontent.com/SerotoLabs/entangler/main/daily-ledger.json
- **Known Worlds Dedupe JSON:** https://raw.githubusercontent.com/SerotoLabs/entangler/main/known-worlds.json
- **Patio Live Queue:** https://patio.sh/api/queue
- **Patio MCP Server (Streamable-HTTP):** https://patio.sh/mcp

## 2. Content & Voice Alignment (Daily Dose + YouTube + Track B Replies)
- **Distribution Shift:** Raw single-world dumps are **PAUSED**. Main feed publishing focuses on hooked, edited **Daily Dose** episodes (5 worlds/ep) with a **self-reply thread** carrying concrete playtest evaluations + Patio ratings + links, plus **YouTube Shorts (9:16)** and **YouTube Daily Dose (16:9)** (see `latestDailyDose.xSelfReplyThread` & `latestDailyDose.youtubeMetadata` in `daily-ledger.json`).
- **Track B Direct Replies (X & Threads):** Pull 1 concrete firsthand detail from `engagement-feed.json → items[].playtestHighlights`. Write like a genuine player noticing craft. **Do NOT quote raw scores/grades in direct replies to creators** — reserve ratings/BT scores for Patio's own Daily Dose self-reply thread.

## 3. Today's Rotating X Watchlist (24 Priority Builders)
@emollick · @sobedominik · @rikin_786 · @zavrenn · @timourxyz · @kumao_kaihatsu · @nicolamanzini · @20100vancode · @phbo · @nokolig · @andreysuperior · @rubzem · @clockendbader · @luisbizarro · @konstantinsaifo · @mengto · @photonstorm · @argofowl · @kieranklaassen · @apekshik · @dannylimanseta · @majidmanzarpour · @nan_in_space · @crtvteknologist

### Ready-to-Run X Search Queries (Creator Drops)
- `(from:emollick OR from:sobedominik OR from:rikin_786 OR from:zavrenn OR from:timourxyz OR from:kumao_kaihatsu) filter:links -filter:retweets`
- `(from:nicolamanzini OR from:20100vancode OR from:phbo OR from:nokolig OR from:andreysuperior OR from:rubzem) filter:links -filter:retweets`
- `(from:clockendbader OR from:luisbizarro OR from:konstantinsaifo OR from:mengto OR from:photonstorm OR from:argofowl) filter:links -filter:retweets`
- `(from:kieranklaassen OR from:apekshik OR from:dannylimanseta OR from:majidmanzarpour OR from:nan_in_space OR from:crtvteknologist) filter:links -filter:retweets`

### Active Broader X Discovery Queries
- **x-threejs-playable:** `(#threejs OR three.js) (playable OR "in your browser" OR demo) has:links -is:retweet`
- **x-webgpu-world:** `(#webgpu OR #webgl) (game OR world OR diorama OR interactive) has:links -is:retweet`
- **x-vibecoded-3d:** `("built a" OR "made a" OR "vibecoded") (3d game OR threejs OR webgpu) (vercel.app OR pages.dev OR github.io OR workers.dev) -is:retweet`
- **x-browser-game-launch:** `"play in your browser" (3d OR webgl OR threejs OR playcanvas) has:links -is:retweet`

### 2nd-Hop Taste Graph Mission (X & Threads)
Check who these T0/T1 builders **quoted, replied to, or shouted out** in the last 7 days on X or Threads for playable 3D web worlds / shaders / WebGPU demos — and map any discovered **X <-> Threads** creator profiles via `creatorLinks[]` or `threads:@handle`!

@emollick · @sobedominik · @rikin_786 · @zavrenn · @timourxyz · @kumao_kaihatsu · @nicolamanzini · @20100vancode · @phbo · @nokolig · @andreysuperior · @rubzem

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
| World | Creator | Rating | Firsthand L4 Hook | Original X Post |
|---|---|---|---|---|
| **Second Reef** (`second-reef`) | @sobedominik | Patio 2-star · BT 1649 | the sunlight glowing right through the curl of the wave while framing that tiny island in the distance is ridiculous webgl craft | https://x.com/sobedominik/status/2135809222478909569 |
| **The Pile** (`the-pile`) | @rikin_786 | Patio 2-star · BT 1605 | the clay thumbprint texture on the pastel hex tiles and the tilt-shift blur on the background islands make the whole lobby feel like a stop-motion film set | https://x.com/Rikin_786/status/2135155541597213136 |
| **Miettes** (`miettes`) | @freudix_ | Patio selected · BT 1386 | The title spelled out in butter biscuits with tiny crumbs scattered under the M and S nails the miniature scale before even hitting start. | https://x.com/freudix_/status/2135733556672667804 |
| **Sanki ’90** (`sanki-90`) | @wyzga | Patio Grade B | That little stray dog trotting across the snowy hill under the yellow apartment windows gives the courtyard so much neighborhood warmth. | https://x.com/wyzga/status/2136155480435150903 |
| **Murmuration Simulator: Birds of a feather** (`murmuration-simulator`) | @timourxyz | Patio Grade B | ten thousand dark particles twisting into dense clouds over the marsh water reflections gives instant nature documentary vibes | https://x.com/timourxyz/status/2135494628031991851 |
