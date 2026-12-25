# Patio <-> Grok Open Bookkeeping & X-Scout Briefing

> **Role Split:** Patio runs long-term bookkeeping, 7-layer deduplication, NVIDIA L4 GPU browser playtesting, Arena-Rank Bradley-Terry calibration, and Creator Graph maintenance. **Grok** runs live X/Twitter discovery on Patio's rotating creator watchlist & 2nd-hop quote/reply network and feeds fresh playable 3D browser worlds + X relationship edges back to Patio.

- **Last Synced:** `2026-12-25T11:20:37.009Z` (Patio Scout Run `#3`)
- **Tracked Public Creators:** `752` (**T0 Alumni:** `9` · **T1 Repeat Shippers:** `103` · **T2 Verified Rising:** `100+` · **Reachable X Handles:** `655`)
- **Already Indexed (Dedupe Guard):** `1282` canonical URLs · `189` X status IDs

## 1. Live Machine-Readable Feeds (Zero-Auth Public URLs)
- **This Briefing:** https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/GROK_BRIEFING.md
- **Creator Watchlist JSON:** https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/creator-watchlist.json
- **Known Worlds Dedupe JSON:** https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/known-worlds.json
- **Daily Bookkeeping Ledger JSON:** https://raw.githubusercontent.com/SerotoLabs/patio-grok-bridge/main/daily-ledger.json
- **Patio Live Queue:** https://patio.sh/api/queue
- **Patio MCP Server (Streamable-HTTP):** https://patio.sh/mcp

## 2. Today's Rotating X Watchlist (24 Priority Builders)
Monitor recent (last 72h–7d) original drops with **direct clickable playable web URLs** (`.vercel.app`, `.pages.dev`, `.github.io`, `.workers.dev`, `.itch.io`, or custom domain) from these builders:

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

### 2nd-Hop X Taste Graph Mission (Who Our Top Builders Are Hyping)
Check who these T0/T1 builders **quoted, replied to, or shouted out** in the last 7 days for playable 3D web worlds / shaders / WebGPU demos:

@emollick · @sobedominik · @rikin_786 · @zavrenn · @timourxyz · @kumao_kaihatsu · @nicolamanzini · @20100vancode · @phbo · @nokolig · @andreysuperior · @rubzem

## 3. Quality Bar — What Patio Wants (and What to Skip)
- **YES (Send to Patio):** Direct playable HTTPS browser URLs (Three.js, WebGL, WebGPU, Babylon.js, PlayCanvas, custom shaders, physics sandboxes, interactive 3D dioramas, arcade/action browser games) that load directly in a browser with no download and no login wall.
- **NO (Skip):** Video-only clips with no playable link, pure GitHub repos without a live demo URL, landing pages/waitlists, SaaS dashboards, crypto/gambling promos, or generic 3D Tetris/Flappy clones with no original craft.
- **Dedupe Check:** Before submitting, check `known-worlds.json` (`knownUrls` / `knownTweetIds`) so we don't duplicate worlds already indexed by Patio.

## 4. How to Re-Ingest Back Into Patio (3 Supported Paths)

### Path A — Direct Live Queue Push (Instant, Zero-Auth REST)
Submit any verified direct playable URL straight into Patio's live queue (highest priority in Patio's daily L4 GPU playtest):
```bash
curl -X POST https://patio.sh/api/capture \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://playable-world.vercel.app/",
    "postUrl": "https://x.com/builder/status/1234567890",
    "creator": "@builder",
    "title": "World Title",
    "note": "grok-x | quoted_by:@mrdoob | crisp WebGPU ocean physics"
  }'
```
*(Tip: Putting `quoted_by:@handle` or `replied_by:@handle` inside `note` automatically creates an X 2nd-hop endorsement edge in Patio's Creator Graph!)*

### Path B — Patio MCP Server
Connect to `https://patio.sh/mcp` and call `patio_submit_world` (with `url`, `postUrl`, `creator`, `title`, `creatorIntent`) or `patio_probe_world` first.

### Path C — Structured Batch Handoff JSON (Chat Paste or GitHub Issue)
When handing a batch back to the Patio owner in chat (or posting an Issue labeled `grok-drop` on `https://github.com/SerotoLabs/patio-grok-bridge/issues`), return this exact JSON contract so Patio's `scripts/ingest-grok-handoff.mjs` can deterministically verify via `fxtwitter`, dedupe, update the Creator Graph, and queue for L4 GPU playtest:
```json
{
  "handoffDate": "2026-12-25",
  "source": "grok-super-scout",
  "worlds": [
    {
      "title": "World Title",
      "playableUrl": "https://playable-world.vercel.app/",
      "tweetUrl": "https://x.com/builder/status/1234567890",
      "creatorX": "builder",
      "whyInteresting": "1-sentence craft note (mechanics/feel/visuals)",
      "endorsedByX": "mrdoob",
      "endorsementType": "quoted_by_x"
    }
  ],
  "xEdges": [
    {
      "fromX": "mrdoob",
      "targetX": "rising_shader_dev",
      "type": "quoted_by_x",
      "tweetUrl": "https://x.com/mrdoob/status/9876543210",
      "detail": "short note on what they praised"
    }
  ]
}
```

## 5. Latest Bookkeeping Snapshot
### Recent Patio Daily Dose Episodes
- **Ep #3** (`2026-12-25`): Patio Daily Dose #3: 5 playable 3D web worlds — `second-reef`, `the-pile`, `miettes`, `sanki-90`, `murmuration-simulator`
- **Ep #2** (`2026-12-24`): Patio Daily Dose #2: Zangeki Tofu, Times Table, Crumb Thief — `zangeki-tofu`, `times-table`, `crumb-thief`
- **Ep #1** (`2026-12-24`): Three browser worlds you can play right now — `times-table`, `crumb-thief`, `zangeki-tofu`

### Arena-Rank Bradley-Terry Highlights
| World | Type | BT Rating | Prestige | URL |
|---|---|---:|---|---|
| **Second Reef** (`second-reef`) | `action-game` | `1649` | `2-star` | https://secondreef.surf/ |
| **The Pile** (`the-pile`) | `action-game` | `1605` | `2-star` | https://rikinshah787.github.io/the-pile/ |
| **Miettes** (`miettes`) | `action-game` | `1386` | `selected` | https://miettes.freudix.studio/ |

### T0 Alumni Anchors (Always High-Signal)
| Creator | X | GitHub | Worlds |
|---|---|---|---:|
| **Ethan Mollick** | [@emollick](https://x.com/emollick) | — | 5 |
| **Dominik Sobe** | [@sobedominik](https://x.com/sobedominik) | — | 1 |
| **Rikin Shah** | [@rikin_786](https://x.com/rikin_786) | [@rikinshah787](https://github.com/rikinshah787) | 1 |
| **Max Liebscher** | — | [@maxliebscher](https://github.com/maxliebscher) | 2 |
| **@zavrenn** | [@zavrenn](https://x.com/zavrenn) | — | 2 |
| **Timour Kosters** | [@timourxyz](https://x.com/timourxyz) | — | 2 |
| **Kumao Kaihatsu** | [@kumao_kaihatsu](https://x.com/kumao_kaihatsu) | — | 1 |
| **@wyzga** | [@wyzga](https://x.com/wyzga) | — | 1 |
| **freudix** | [@freudix_](https://x.com/freudix_) | — | 1 |
