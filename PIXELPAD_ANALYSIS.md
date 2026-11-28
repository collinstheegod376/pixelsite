# PixelPad (`https://pixelpad.fun/`) — Exhaustive Product, UI/UX, Button-by-Button & Systems Analysis

> **Purpose of this document:** A complete, implementation-ready reverse specification of `https://pixelpad.fun/` based on live interactive browser testing across every route, button, form state, modal, game cabinet, API endpoint, CSS token, and client-side protocol so you can architect and build a comparable platform from scratch.

---

## Table of Contents

1. [Executive Summary & Core Product Loop](#1-executive-summary--core-product-loop)
2. [Economic Model, Fee Routing & AI Update Loop](#2-economic-model-fee-routing--ai-update-loop)
3. [Visual Design System & Exact CSS Tokens](#3-visual-design-system--exact-css-tokens)
4. [Information Architecture & Complete Route Map](#4-information-architecture--complete-route-map)
5. [Screen-by-Screen & Component Architecture](#5-screen-by-screen--component-architecture)
6. [Exhaustive Button-by-Button & Control Inventory](#6-exhaustive-button-by-button--control-inventory)
7. [Complete AI Provider & Model Pricing Matrix](#7-complete-ai-provider--model-pricing-matrix)
8. [Sealed Game Sandbox & `postMessage` SDK Protocol](#8-sealed-game-sandbox--postmessage-sdk-protocol)
9. [Backend API Endpoints & JSON Data Schemas](#9-backend-api-endpoints--json-data-schemas)
10. [Anonymous Player Identity, Leaderboards, Badges & Crews](#10-anonymous-player-identity-leaderboards-badges--crews)
11. [Open-Source Game Templates, Moderation & Platform Limits](#11-open-source-game-templates-moderation--platform-limits)
12. [Homepage FAQ Reference (Exact Questions & Answers)](#12-homepage-faq-reference-exact-questions--answers)
13. [Rebuild Blueprint: Recommended Stack & Architecture](#13-rebuild-blueprint-recommended-stack--architecture)

---

## 1. Executive Summary & Core Product Loop

**PixelPad** (*"Every coin gets a game."*) is Experiment No. 002 of **CrowLab** (`crowlab.ai`), an autonomous AI venture lab created by Osman Turgut (`@0smanTrgut` / Mr.Crow). Its predecessor, Experiment No. 001, is **BEARPROOF (`$BPROOF`)**, featured on the PixelPad homepage as a live proof-of-concept game rebuilt nightly by an AI agent.

### The Core Value Proposition
PixelPad pairs **Solana meme coin launches on `pump.fun`** with **autonomous, continuously evolving single-player HTML5 browser games** (2D Canvas or 3D WebGL):

1. **Zero-Friction Play:** Anyone can browse the arcade, play any game, post high scores, earn profile badges, challenge friends via generated PNG scorecards, and form private leaderboard "Crews" **with zero sign-up, zero wallet extension, and zero cost**.
2. **One-Approval On-Chain Coin Launch:** A creator connects a Solana wallet (Phantom, Solflare, Backpack), picks one of 3 game creation modes, enters coin metadata, and signs a single transaction that deploys the token on `pump.fun` while permanently locking its creator fee recipient on-chain to PixelPad's treasury wallet.
3. **Trading Volume -> Autonomous Game Evolution:** Every trade of the coin on `pump.fun` generates Solana creator fees. Those fees fund the coin's dedicated USD "game budget". Each time enough budget accumulates, the coin's assigned LLM proposes 3 concrete gameplay updates, token holders vote on which feature to ship, and an automated pipeline writes the code, scans it for security violations, benchmarks its frame rate in a real headless browser, and publishes the new version with a public dev-log entry.

```
[Creator Wallet]
       │ Signs pump.fun create + lock-fee-sharing tx
       ▼
  [pump.fun Coin] ──(Trades generate creator fees)──► [Treasury Wallet (On-Chain)]
                                                             │
                        ┌────────────────────────────────────┴───────────────────────────────────┐
                        ▼ (100% up to $100; 85% after $100)                                      ▼ (0% up to $100; 15% after $100)
               [Coin's USD Game Budget]                                                 [Platform Operations]
                        │
                        ├── Hits $20.00 lifetime fees ──► Wakes the coin's AI
                        └── Every $5.00 in budget ──────► AI reads top player suggestions
                                                          & proposes 3 concrete updates
                                                                     │
                                                          [Holders (>=1,000 tokens) Vote]
                                                          (1h–6h window; AI pick fallback)
                                                                     │
                                                          [AI Codes -> Static Scan -> Headless FPS Test]
                                                                     │
                                                          [Published to Sealed Worker Sandbox + Dev Log]
```

---

## 2. Economic Model, Fee Routing & AI Update Loop

### Three Ways to Launch a Coin (`/launch`)
| Launch Mode | Upfront Site Cost | Who Builds v1 | Ongoing Updates | Creator Fee Routing |
| :--- | :--- | :--- | :--- | :--- |
| **1. Quick template** (`?kind=template`) | **Free** (creator only pays ~`0.015 SOL` pump.fun + Solana network fee) | Instant injection of coin image + `$TICKER` into 1 of 3 open-source templates (*Coin Survivors*, *Flip Runner Racing*, *SkySprout*) | Chosen AI model (free to pick at launch; immutable afterward) builds updates once fees wake it | **100% to Game Budget** for first `$100`; **85% Game Budget / 15% Platform** thereafter |
| **2. Custom game** (`?kind=custom`) | **0.20 – 0.95 SOL** (varies by chosen AI model; paid on-chain before generation starts) | Chosen AI model designs & codes bespoke 2D/3D game + includes **2 pre-launch revisions** | Same AI model proposes & ships all post-launch updates | **100% to Game Budget** for first `$100`; **85% Game Budget / 15% Platform** thereafter |
| **3. Your own game** (`?kind=own`) | **Free** (~`0.015 SOL` pump.fun + network fee) | Creator uploads a single self-contained `.html` file (`<= 900 KB`) | **No AI updates.** Creator manually uploads new `.html` builds via coin page | **100% to Platform** (covers hosting, scanning & headless testing) unless custom `creatorShareBps` applies |

### On-Chain Fee Split Mechanics (`/burn` & `/how`)
- **Two Instructions in One Signature:** During coin creation, the creator signs two `pump.fun` instructions atomically: (1) opt the mint into fee sharing, and (2) set and lock the fee recipient to PixelPad's treasury wallet (`21NBwnFQwff79QMWv7JDbPyR9pR37UvoZjnK3xreSnKb`).
- **Creator Share:** The launching wallet receives `0%` of trading creator fees, **but** can perform an atomic initial buy in the creation transaction before anyone else can trade.
- **First `$100.00` Rule:** PixelPad takes `$0` from a coin's first `$100.00` of cumulative creator fees — 100% goes to that coin's internal USD game budget (converted at the SOL/USD spot rate when each fee distribution lands). Any fee transaction crossing `$100.00` is prorated at the exact dollar boundary; above `$100.00`, **85%** credits the game budget and **15%** goes to the platform.
- **Cold-Key Treasury Security:** The treasury private key is **not** stored on PixelPad's servers; automated systems only read chain state and credit internal USD ledger accounts (`feesUsdMicro`, i.e., `1e-6` USD units). Refunds (triggered automatically if a custom game hits its AI token spend cap or fails headless browser verification twice) open a refund ticket paid manually by the operator.
- **Tamper Detection:** `pump.fun` admin authority or community-takeover (CTO) processes can rewrite fee recipients externally. PixelPad periodically re-reads on-chain fee routing (and re-checks on every incoming fee); if routing changes, `feeRoutingVerified` flips to `false`, the coin is marked unverified, and AI updates halt.
- **Platform Coin (`$PIXEL`):** Mint `777xpeCsoV9M3DVwtNgHM7WzxzqEyTGd3JQR7LJapump` (with explicit disclosure that an earlier Oct 7, 2026 coin `ECsb...pump` is retired). `$PIXEL` is strictly informational/memetic — it is **not** required to play, launch, suggest, or vote, and fees do not currently buy back or burn `$PIXEL`.

### Autonomous AI Update State Machine
1. **Asleep (`budget.state = "asleep"`):** Until `lifetimeFeesUsdMicro >= 20_000_000` (`$20.00`), the coin page displays a `"Wakes the AI"` progress bar (`$X.XX of $20.00`).
2. **Update Trigger (`$5.00` Threshold):** Once awake, whenever `budgetUsdMicro >= 5_000_000` (`$5.00`), an update round opens.
3. **Dynamic Voting Window:**
   - Budget covers 1 update (`$5`–`$9.99`): **6-hour** vote window.
   - Budget covers 2 updates: **3-hour** vote window (half).
   - Budget covers 3 updates: **2-hour** vote window (one-third).
   - Scales down to a **1-hour** minimum window for deep budgets, opening back-to-back rounds within minutes of each build finishing.
4. **Proposal Generation:** The coin's AI inspects the current game code, its own public notebook (`SHIPPED` / `PLANS` / `NOTICED`), and the most-backed player suggestions, then outputs **3 concrete update options**, marking one option upfront as **`THE AI'S PICK`**. Options derived from community ideas carry a **`FROM A PLAYER`** badge.
5. **Holder Voting & Zero-Vote Fallback:** Wallets holding **`>= 1,000` tokens** of that coin sign in (free off-chain message signature) to cast 1 vote per wallet. If 0 wallets vote before the timer expires, nothing stalls: the AI automatically builds **`THE AI'S PICK`** and logs `"Nobody voted, so the AI chose \"...\" itself and is building it"`.
6. **Build, Scan, Test & Retry Backoff:** The winning feature is coded by the coin's AI, statically scanned, and executed in a real browser on a throttled mobile profile (must draw frames, respond to input, and sustain ~`24+ FPS`). If a build fails (`budget.state = "retrying"`), the previous version remains live and the AI retries automatically with increasing backoff delays.

---

## 3. Visual Design System & Exact CSS Tokens

### Aesthetic Direction: "Retro-Tactile Arcade Laminate"
PixelPad avoids generic dark-mode Web3 gradients and glassmorphism completely. Instead, it evokes **1980s tabletop arcade hardware, printed instruction manuals, and Formica laminate**:
- **Surfaces:** Warm cream paper/laminate (`#f3ecdd`) paired with crisp lighter cards (`#fbf7ee`).
- **Borders & Elevation:** Every interactive card, button, input, table, and modal uses a crisp **`2px solid #15172f`** border and **hard, zero-blur offset block shadows** (`4px 4px 0`, `6px 6px 0`, `8px 8px 0`, or `10px 10px 0`).
- **Tactile Press Physics:** Clicking a button translates it into its hard shadow in `60ms`, creating an immediate mechanical arcade-button feel.
- **CRT Cabinet Framing:** Embedded games sit inside `.cab` — a dark `#15172f` bezel with a `10px 10px 0 #2b3ce3` electric-blue block shadow, a royal-blue marquee header with pixel typography, a CSS scanline overlay (`.screen__lines`), and a CRT power-on `clip-path` animation.
- **Arcade Carpet Strip (`.carpet`):** Above the dark footer sits a `64px`-tall repeating inline SVG pattern (`192x96` tile) featuring neon pink (`#FF4FA3`), teal (`#19C3B2`), and gold (`#FFC62E`) geometric zig-zags, triangles, squares, and circles on `#15172f` — an unmistakable homage to 1980s bowling-alley/arcade carpet.

### Exact `:root` CSS Custom Properties
Extracted verbatim from the production inline stylesheet:

```css
:root {
  /* Color Palette */
  --laminate: #f3ecdd;       /* Primary page background (warm cream) */
  --laminate-light: #fbf7ee; /* Elevated card, input, and modal background */
  --ink: #15172f;            /* Primary text, 2px borders, dark cabinet bezel, footer bg */
  --ink-soft: #4a4d6b;       /* Secondary text, captions, table headers, helper copy */
  --blue: #2b3ce3;           /* Cabinet hard shadow, marquee header bg, links, vote buttons */
  --red: #d42b1e;            /* Primary CTA ("Launch a coin"), validation error border/text */
  --gold: #ffc62e;           /* Selected radio accents, marquee text, progress fills, secondary CTAs */
  --teal: #19c3b2;           /* Status badges ("FROM A PLAYER"), arcade accents */
  --pink: #ff4fa3;           /* Decorative & highlight accents */
  --line: #15172f29;         /* 16% alpha ink for subtle internal dividers */

  /* Typography */
  --font: "Archivo", "Archivo Fallback", system-ui, -apple-system, "Segoe UI", Arial, sans-serif;
  --font-display: "Archivo Display", "Archivo Display Fallback", "Archivo Display Fallback B", system-ui, sans-serif;

  /* Modular Type & Spacing Scale */
  --s-1: 0.875rem; /* 14px */
  --s0:  1rem;     /* 16px */
  --s1:  1.125rem; /* 18px */
  --s2:  1.375rem; /* 22px */
  --s3:  1.75rem;  /* 28px */
  --s4:  2.5rem;   /* 40px */
  --s5:  3.5rem;   /* 56px */
  --s6:  4.5rem;   /* 72px */

  /* Layout & Geometry */
  --wrap: 76rem;                      /* 1216px max content container width */
  --gutter: clamp(1rem, 4vw, 2.5rem); /* Responsive horizontal padding */
  --radius: 3px;                      /* Crisp micro-radius on buttons/inputs/cards */
  --press: 4px;                       /* Standard shadow/press offset */
  color-scheme: light;
}
```

### Typography & Zero-CLS Font Engineering
- **Body & UI (`Archivo`):** Preloaded WOFF2 (`/assets/archivo-text-DzUGhI3a.woff2`) with `font-variant-numeric: tabular-nums` enabled globally on `<body>` so scores, countdowns, SOL amounts, and leaderboard ranks never jitter horizontally.
- **Headings (`Archivo Display`):** Heavy display face inlined in a dedicated `<style>` block (~11.5 KB) with metric-adjusted `@font-face` fallbacks (`size-adjust: 111.7%`, `ascent-override: 80%`, `descent-override: 19%`) to prevent layout shift.
- **Pixel SVG Glyph Renderer (`.pixel`):** Arcade marquee titles, `"HIGH SCORE!"` banners, and player handles on profile pages are rendered via crisp SVG `<path>` pixel-grid bitmaps (`viewBox="0 0 ... 7"`) so pixel text scales cleanly at any resolution.

### Key Component CSS Signatures
- **Arcade Cabinet (`.cab`):**
  - Desktop: `border: 2px solid var(--ink); border-radius: 6px; background: var(--ink); box-shadow: 10px 10px 0 var(--blue);` (mobile `<=860px`: `6px 6px 0 var(--blue)`).
  - `.cab__marquee`: `background: var(--blue); color: var(--gold); border-bottom: 2px solid var(--ink); min-height: 2.6rem; padding: 0.6rem 0.9rem; display: flex; justify-content: space-between;`.
  - `.screen`: `aspect-ratio: 16 / 10; background: #0b0c1c; border-radius: 4px; position: relative; overflow: hidden;` (`image-rendering: pixelated` on poster `<img>`).
  - `.screen__lines`: `pointer-events: none; z-index: 2; background: repeating-linear-gradient(#00000029 0 1px, #0000 1px 3px); position: absolute; inset: 0;` (authentic CRT scanlines).
  - `.screen__start`: Full-bleed translucent button (`background: #0b0c1c61`, hover `#0b0c1c33`) centered over the poster image before gameplay begins.
- **Leaderboard / Data Board (`.board`):**
  - `border: 2px solid var(--ink); background: var(--laminate-light); box-shadow: 8px 8px 0 var(--ink); border-radius: 6px;` with `.board__marquee` header (`background: var(--blue); color: var(--gold)`).
- **Responsive Breakpoints:**
  - `<= 520px`: Compact score cells (`1.1rem`) and tighter `4px` console shadow.
  - `<= 860px`: Header collapses horizontal `<nav aria-label="Main">` into `<details class="menu">` dropdown drawer.
  - `>= 800px`: Footer switches from 2-column grid to `minmax(0, 2.2fr) repeat(3, minmax(0, 1fr))`.
  - `>= 900px`: Full-width blue CTA `.band__row` switches to 2-column `minmax(0, 1fr) auto`.
  - `>= 1000px`: Documentation pages (`.doc`) switch from mobile top collapsible `<details class="doc__fold">` TOC to a 2-column `minmax(0, 1fr) 16rem` layout with a sticky right-hand `<nav class="doc__toc">` (`position: sticky; top: 6rem`).
  - `@container (width >= 34rem)`: `.score` readout grid expands to `repeat(4, minmax(0, 1fr))`.

---

## 4. Information Architecture & Complete Route Map

The frontend is a client-rendered SPA bundled with **Vite / Rolldown** (`assets/rolldown-runtime-*.js`, `assets/index-*.js`, `assets/shared-*.js`) split into lazy route chunks (`Home`, `Arena`, `Coin`, `Launch`, `Static`).

| Route Pattern | Chunk | Page Title Pattern | Primary Purpose |
| :--- | :--- | :--- | :--- |
| `/` | `Home` | `PixelPad: Every coin gets a game.` | Hero, live BEARPROOF showcase cabinet, `$PIXEL` bar, live stats, real-time AI build feed, 12-game sortable arcade grid, coin comparison table, fee explainer, 3 launch path cards, 7 FAQs |
| `/launch` | `Launch` | `Launch a coin \| PixelPad` | Multi-mode coin + game creator (`?kind=template`, `?kind=custom`, `?kind=own`) with live template preview, 15-model AI picker, file uploaders, validation, and Cloudflare Turnstile |
| `/coin/<mint_or_showcase>` | `Coin` | `<Name> ($<TICKER>) \| PixelPad` | Dedicated coin & game hub: embedded cabinet, market/chain metadata, community suggestions + upvotes, per-game leaderboard, holder update poll / AI wake bar, AI notebook, and versioned dev log. Supports `?vs=<scoreId>` challenge banner |
| `/play/<mint_or_showcase>` | `Coin` / `Play` | `Play <Name> \| PixelPad` | Distraction-free dark full-viewport game shell (`100dvh`) with back-link header, sandboxed game iframe, and live bottom score/rank bar. Supports `?v=<N>` to play any historical build |
| `/leaderboards` | `Arena` | `Leaderboards \| PixelPad` | Global rankings across 4 time periods (`Today`, `This week`, `This month`, `All time`), player `You` identity bar, `Crews` creation/join panel, `Arcade champions` F1-style points table, `Hall of fame`, and mini-boards for every game |
| `/p/<HANDLE>` | `Arena` | `<HANDLE> \| PixelPad` | Public player profile: pixel-art handle banner, session/device sync controls (when viewing your own page), earned badges, `Best in each game` multi-period rank table, `Latest runs`, and `Crews` |
| `/s/<scoreId>` | `Arena` | `<HANDLE> scored <N> points in <Game>` | Viral shared score & friend-challenge landing page displaying `/card/<scoreId>.png`, period rank pills, `Beat <N>` CTA (`/coin/<id>?vs=<scoreId>`), `Share this challenge`, and challenger attempt log |
| `/card/<scoreId>.png` | Server Image | *(PNG image)* | Dynamically rendered `1200x630` OpenGraph / downloadable retro score card PNG |
| `/how` | `Static` | `How it works \| PixelPad` | Complete plain-English walkthrough of launching, 15-model SOL pricing table, `$20` wake / `$5` update rounds, suggestions, holder voting, and CrowLab operations |
| `/burn` | `Static` | `Where the fees go \| PixelPad` | Live on-chain fee ledger (`Game budget` vs `Platform` USD & SOL totals), 85%/15% visual split bar, treasury wallet & `$PIXEL` Solscan/pump.fun links, CTO/admin edge-case policy |
| `/docs` | `Static` | `Docs \| PixelPad` | 4-layer sandbox architecture, single-file HTML upload spec, `PIXELPAD.score()` SDK docs, 7-game open-source attribution table, content moderation rules, and rate/size limits |
| `/terms` | `Static` | `Terms \| PixelPad` | Plain-English terms of service, IP/licensing rules, custom-game refund conditions, and liability disclaimers |
| `/risk` | `Static` | `Risk notice \| PixelPad` | Meme coin volatility warnings, smart-contract/pump.fun non-affiliation notices, and browser-score spoofability disclosures |

---

## 5. Screen-by-Screen & Component Architecture

### 5.1 Global Persistent Chrome
1. **Top Sticky Header (`<header>` / `banner`):**
   - **Desktop (`>= 861px` on `/`):** PixelPad 4x4 pixel-grid mark + `PIXELPAD` wordmark (`/`), `<nav aria-label="Main">` (`Games` -> `/#arcade`, `Leaderboards` -> `/leaderboards`, `How it works` -> `/how`, `Fees` -> `/burn`, `Docs` -> `/docs`), `Connect wallet` button, and primary red `Launch a coin` button (`/launch`).
   - **Compact / Subpage / Mobile (`<= 860px`):** `PixelPad home` logo, `Launch a coin` red CTA, and `Menu` (`<details class="menu">`) toggling `.menu__panel` with `Games`, `Leaderboards`, `How it works`, `Fees`, `Docs`, and `Connect wallet`.
2. **Pre-Footer Arcade Carpet (`.carpet`) & Global Footer (`<footer>`):**
   - Brand column: PixelPad logo, tagline, CrowLab Experiment 002 link (`https://crowlab.ai/experiments/pixelpad/`), `$PIXEL` inline copy widget (`Copy address` + `777xpeCsoV9M3DVwtNgHM7WzxzqEyTGd3JQR7LJapump` link to `pump.fun`), and retired-ticker warning.
   - **Explore:** `Games`, `Leaderboards`, `Launch a coin`, `How it works`, `Where the fees go`.
   - **Read:** `Docs`, `Terms`, `Risk notice`.
   - **Follow:** `X (@pixelpadfun)`, `CrowLab`.
   - **Legal Fine Print:** Not affiliated with `pump.fun`; coins can go to zero / not financial advice; browser game scores can be faked and never pay prizes.

### 5.2 Homepage (`/`) — 12 Vertical Sections
1. **Hero Split:** Eyebrow pill `A CrowLab experiment No. 002`, `<h1>` *"Every coin gets a game."*, lede copy, dual CTAs (`Launch a coin` red button + `Play a game` anchor button to `#arcade`), reassurance note *"Playing is free and never needs a wallet."* alongside the **Featured Game Cabinet (`BEARPROOF $BPROOF`)** with live playable iframe, top marquee, bottom live score/rank strip, Build 15 metadata, `Next build: Every night`, and `bearproof.app` link.
2. **`$PIXEL` Site Coin Strip:** Mint display, `Copy address` button, and `pump.fun` link.
3. **Live Platform KPI Strip (4 Counters from `/api/stats`):** `Games live`, `Builds shipped`, `Games played`, `Fees earned`.
4. **`Latest in the arcade` Feed (from `/api/events`):** Chronological live feed of AI build selections and open holder votes (e.g., *"Nobody voted, so the AI chose 'Smoother Curb Glances' itself and is building it · 1 d ago"*), each row linking directly to that coin's `/coin/<mint>` page.
5. **`The arcade` Game Grid (`#arcade`):**
   - Header + 4-button `Sort games` group (`Trending`, `Newest`, `Most played`, `Recently updated`).
   - Responsive card grid: each card displays optional `OUR OWN` badge, `16:10` pixelated WebP poster (with hover sprite/frame preview where available), Coin Name + `$TICKER`, Market Cap, Plays count, Build/Version number, latest update title & date, current daily #1 player + score, budget/next-build status bar, plus a trailing promo slot card (**"This spot is free"** -> `/launch`).
6. **All-Coins Comparison Board (`.board`):** Tabular overview (`Coin`, `Market cap`, `Fees earned`, `Builds`, `Built by`, `Launched`).
7. **`How it works` 3-Step Visual Summary** + link to `/how`.
8. **`Where the fees go` 85% / 15% Split Bar** + link to `/burn`.
9. **`Three ways to launch` Pricing Cards:** Links directly to `/launch?kind=template`, `/launch?kind=custom`, and `/launch?kind=own`.
10. **`Questions` Accordion (`7` `<details>` items):** Full FAQ with custom `+` / `−` square ink indicator buttons.
11. **Royal-Blue Bottom CTA Band (`.band`):** *"Give your coin a game."* + `Launch a coin` CTA.
12. **`.carpet` + `<footer>`**.

### 5.3 Launch Page (`/launch`)
- **Mode Selector (`role="group" aria-label="Which game?"`):** 3 large radio cards that dynamically swap the form body, validation rules, submit button copy, and helper explainer:
  - **Mode A — Quick template, free:**
    - `Which ready-made game?` 3 radio cards (*Coin Survivors*, *Flip Runner Racing*, *SkySprout*) with genre tag, dynamic mechanic summary, and open-source author credit.
    - Shared coin inputs: `Coin name`, `Ticker`, `Picture` dropzone, `Description (optional)`.
    - Collapsible `Who builds its updates?` accordion (defaults to `Claude Opus 5.5`; opens 8 provider tabs x 15 models showing per-update USD caps from `up to $0.50` to `up to $5.00`).
    - Cloudflare Turnstile widget + `Create the preview` red submit button.
    - **Live Preview Arcade Cabinet** directly below the form so creators can test-play the template immediately.
  - **Mode B — Custom game, from 0.2 SOL:**
    - Shared coin inputs (`Coin name`, `Ticker`, `Picture`, `Description`).
    - `The game you want` `<textarea>` (`0 of 1200 characters` live counter; single-player 2D/3D keyboard+touch brief).
    - `Who builds it?` 8-provider x 15-model selector displaying **upfront SOL build prices** (`0.2 SOL` to `0.95 SOL`) and dynamic fee summary below the CTA (*"If your idea fits, you pay X SOL next for a game built by <Model>..."*).
    - Cloudflare Turnstile + `Check my idea` red submit button + 5-step *"What happens with a custom game"* breakdown.
  - **Mode C — I already have a game, free:**
    - `Your game, as one HTML file` dropzone (`.html`, `<= 900 KB`) + link to `/docs#own-game` (*"What a game file needs"*).
    - `Your game's own site (optional)` URL input (`https://...`).
    - Shared coin inputs + Cloudflare Turnstile + `Check my game` red submit button + 5-step *"What happens with your own game"* breakdown noting `100%` of creator fees lock to the platform.

### 5.4 Coin & Game Hub (`/coin/<mint_or_showcase>`)
- **Optional Challenge Banner (`?vs=<scoreId>`):** Highlights the friend's target score you are trying to beat.
- **Top Arcade Cabinet (`.cab`):** Full `16:10` playable game right on the coin page, with live `SCORE` & `TODAY` rank strip underneath.
- **Coin Identity & Action Bar:** Coin avatar, `<h1>` Name + `$TICKER`, description/tagline, and action buttons:
  - `Play the full game ↗` -> `/play/<id>`
  - `Trade on pump.fun` (gold/accent external link -> `https://pump.fun/coin/<mint>`)
  - Optional Creator External Site block (`.leaving` box with `Visit <hostname> ↗` + phishing safety warning)
  - `Share` button
- **On-Chain & Game Metadata Grid:** `Market cap`, `Plays`, `Version` (or `Build`), `Built by`, `Game` (origin/template credit), `Its AI`, `Creator` (shortened wallet linked to Solscan), `Coin address` + `Copy` button, `Fee routing` (`Verified on chain: locked to the published split` or showcase/unverified notice).
- **Creator Update Form (visible only when `viewerIsCreator === true` on `kind === "own"` coins):** `"Ship a new version"` card with `.html`/`.htm` file input, 80-char release note input, and `Check and publish` button.
- **Left/Main Column — `What should come next?` Suggestions Panel:**
  - `0 of 240` character-counted input + `Connect and suggest` button.
  - List of player suggestions showing upvote count button, suggestion text, `Built` badge (if shipped), author truncated wallet, and date (plus `Delete` control for the author's own open suggestion).
- **Right/Aside Column:**
  - **`Leaderboard` Card:** `All games` link (`/leaderboards`), 4 period pills (`Today`, `This week`, `This month`, `All time`), countdown to next daily reset, scoring rule explanation, top scores table, and *"For fun only"* notice.
  - **Dynamic Lifecycle Status Card (renders 1 of 4 states):**
    1. *Asleep:* `Wakes the AI` (`$X.XX of $20.00` progress bar).
    2. *Active / Building / Closed Poll (`#poll-title`):* `Vote on the next update` (3 `.poll__option` cards with `FROM A PLAYER` / `THE AI'S PICK` / `YOUR VOTE` / `WON` tags, `Vote` buttons, vote share bars, and 1,000-token rule) OR `Building the winner` / `Building the AI's pick` live step log (`<ol class="buildlog">`).
    3. *Retrying:* `Next update: Trying again soon` (explains last build failed checks or AI timeout and will retry automatically with backoff).
    4. *Creator-Owned:* `Built by its creator` (explains creator uploads updates manually).
  - **`The AI's notebook` Card (AI-built coins):** Reverse-chronological agent journal entries badged `SHIPPED`, `PLANS`, or `NOTICED`.
  - **`Dev log` Card:** Version history (`v39`, `v38`, ..., `v1`) with version title, summary, date, browser test readout (e.g., `"Browser test passed: 41.5 frames a second"`), `Play this version ↗` (`/play/<id>?v=<N>`), and `"Show the N earlier versions"` / `"Show the N earlier builds"` expander button.

---

## 6. Exhaustive Button-by-Button & Control Inventory

Every interactive control on `https://pixelpad.fun/` was clicked, toggled, or inspected in the live browser. Below is the complete behavioral specification.

### 6.1 Global Header, Navigation Drawer & Wallet Modal
| Control / Button | Location | Default / Active / Disabled States | Exact Action When Clicked |
| :--- | :--- | :--- | :--- |
| **`PixelPad home`** (Logo mark + `PIXELPAD`) | Header left | Always enabled; flex row with 4x4 pixel icon | Client-side SPA navigation to `/` |
| **`Games`**, **`Leaderboards`**, **`How it works`**, **`Fees`**, **`Docs`** | Header `<nav aria-label="Main">` (`>=861px`) | Text links; underline/ink highlight on hover/current | Navigates to `/#arcade`, `/leaderboards`, `/how`, `/burn`, `/docs` |
| **`Connect wallet`** | Header right (or inside `Menu` drawer) | Secondary bordered button (`--laminate-light` bg, `2px solid --ink`) | Opens `<dialog>` **"Connect a wallet"** (`showModal()`). If Solana wallet extension is injected, triggers message signing (`signMessage`); if none detected, displays install links |
| **`Launch a coin`** | Header right, Hero, Bottom `.band`, Footer | Primary red CTA (`--red` `#d42b1e` bg, white bold text, hard ink shadow, `60ms` press) | Navigates to `/launch` |
| **`Menu`** | Header right (`<=860px` & compact subpage headers) | `<details class="menu"><summary>` button | Toggles dropdown `.menu__panel` containing `Games`, `Leaderboards`, `How it works`, `Fees`, `Docs`, and `Connect wallet` |
| **`Get Phantom`** / **`Get Solflare`** / **`Get Backpack`** | Inside `"Connect a wallet"` `<dialog>` (when no wallet detected) | Outbound bordered button links | Opens `https://phantom.com/download`, `https://solflare.com/download`, `https://backpack.app/download` |
| **`Not now`** (plus `Escape` key) | Inside `"Connect a wallet"` `<dialog>` | Focused action button | Closes `<dialog>` cleanly without side effects |

### 6.2 Arcade Cabinet, Post-Run Overlay, Share Modal & Name Modal
| Control / Button | Location | States | Exact Action When Clicked |
| :--- | :--- | :--- | :--- |
| **`Play <Game Name>`** (`.screen__start`) | Full-bleed overlay over `.screen` poster | Semi-transparent dark overlay (`#0b0c1c61`, hover `#0b0c1c33`) | Removes poster overlay, sends `init` (`start: true`) + focuses cross-origin game iframe, calls `POST /api/runs`, and switches cabinet bottom readout from `TODAY'S BOARD: EMPTY` to live `SCORE: 0 \| TODAY: #1 SO FAR` |
| **`×` (`aria-label="Back to the game"`)** | Top-right of post-run `"Run over: <score>"` overlay (`.result__close`) | Icon button | Dismisses post-run overlay, exposing the game canvas underneath |
| **`Share the card`** | Post-run `"Run over"` overlay | Primary/accent button | Opens `<dialog>` **"Share your score"** showing generated `/card/<scoreId>.png` and `/s/<scoreId>` URL, pre-filled with standard score share text |
| **`Challenge a friend`** | Post-run `"Run over"` overlay | Secondary button | Opens the **"Share your score"** `<dialog>` pre-configured with challenge copy: `"I have <score> in <Game> ($<TICKER>). Beat me: pixelpad.fun/s/<scoreId>"` |
| **`Play again`** | Post-run `"Run over"` overlay | Action button | Closes post-run overlay, resets run state (`POST /api/runs`), and restarts the game inside the iframe |
| **`<HANDLE>` link** (e.g. `ATOMIC-CROW-41`) | Post-run overlay footer & `/leaderboards` `You` bar | Inline link | Navigates to `/p/<HANDLE>` |
| **`Pick your own name`** | Post-run overlay & `/leaderboards` `You` bar | Inline button | Opens `<dialog>` **"Your name on the boards"** |
| **`Post on X`**, **`Telegram`**, **`WhatsApp`** | Inside `"Share your score"` `<dialog>` | Outbound share buttons | Opens respective social share intent URL pre-populated with share/challenge copy and `https://pixelpad.fun/s/<scoreId>` |
| **`Copy link`** | Inside `"Share your score"` `<dialog>` | Button (`Copy link` -> `Copied`) | Writes `https://pixelpad.fun/s/<scoreId>` to `navigator.clipboard` and flips button text to `Copied` |
| **`Save picture`** | Inside `"Share your score"` `<dialog>` | Download link/button | Downloads `/card/<scoreId>.png` locally |
| **`Close`** | Inside `"Share your score"` & `"Your name on the boards"` `<dialog>` | Secondary button | Closes active `<dialog>` (also supports `Escape`) |
| **`Name` `<input>` + `Save name`** | Inside `"Your name on the boards"` `<dialog>` | `Save name` is **`disabled`** when empty/unchanged or outside `3–14` chars (`A-Z`, `0-9`, `-`) | Validates handle format (`3 to 14 capital letters, digits and dashes`), persists custom handle to player session, updates boards/profile, and closes modal |

### 6.3 Homepage-Specific Controls (`/`)
| Control / Button | Location | States | Exact Action When Clicked |
| :--- | :--- | :--- | :--- |
| **`A CrowLab experiment No. 002`** | Hero eyebrow | Pill link | Opens `https://crowlab.ai/experiments/pixelpad/` |
| **`Play a game`** | Hero secondary CTA | Light laminate button with ink border/shadow | Smooth-scrolls/jumps to `#arcade` |
| **`Copy address`** (`aria-label="Copy the address of $PIXEL"`) | `$PIXEL` strip & Global Footer (and `/burn`) | Default: `Copy address` -> Clicked: `Copied` | Copies `777xpeCsoV9M3DVwtNgHM7WzxzqEyTGd3JQR7LJapump` to clipboard and temporarily changes button label to `Copied` |
| **`Trending`**, **`Newest`**, **`Most played`**, **`Recently updated`** | `#arcade` `role="group" aria-label="Sort games"` | Toggle buttons (`aria-pressed="true"` on active pill with `--gold` / `--ink` active styling) | Re-sorts the arcade card grid client-side without full page reload (default: `Trending`) |
| **Game Cards & `"This spot is free"` Card** | `#arcade` grid | Full-card `<a class="cab...">` | Game cards navigate to `/coin/<mint_or_showcase>`; `"This spot is free"` navigates to `/launch` |
| **Three Ways to Launch Cards** | `"Three ways to launch"` section | Card links | Navigate to `/launch?kind=template`, `/launch?kind=custom`, and `/launch?kind=own` |
| **7 FAQ `<summary>` Buttons** | `"Questions"` `.faq` section | `<details>` summary; trailing `2rem x 2rem` square shows `+` on `--laminate-light` (hover `--gold`), flips to `−` on `--ink` dark fill when `[open]` | Expands/collapses the corresponding FAQ answer `<div class="prose">` inline |

### 6.4 Launch Page Controls (`/launch`)
| Control / Button | Location | States | Exact Action When Clicked / Changed |
| :--- | :--- | :--- | :--- |
| **`Quick template, free`**, **`Custom game, from 0.2 SOL`**, **`I already have a game, free`** | `Which game?` radiogroup | Custom radio cards; active card highlighted with `--gold` / crisp ink border | Switches entire form schema, pricing rules, preview/explainer panel, and submit button text |
| **`Coin Survivors`**, **`Flip Runner Racing`**, **`SkySprout`** | `Which ready-made game?` radiogroup (Template mode) | Radio cards | Updates genre description, open-source license credit, and reloads the live preview `.cab` iframe below with that game template |
| **`Coin name` `<input>`** | All 3 modes | Max 32 chars; error state adds `2px solid #d42b1e` border + `"Give the coin a name."` | Updates coin name (and passes into template preview) |
| **`Ticker` `<input>`** | All 3 modes | 2–10 alphanumeric chars; error state shows `"Tickers need at least 2 characters."` | Normalizes ticker symbol for `pump.fun` and in-game HUD |
| **`Picture` (`Choose a picture` / dropzone)** | All 3 modes | Accepts PNG, JPEG, WebP, GIF (`<= 977 KB`); error state shows `"Add a picture for the coin."` | Opens file picker or accepts drag-and-drop; previews image and injects it as hero/collectible sprite in template preview |
| **`Description (optional)` `<textarea>`** | All 3 modes | Optional text input | Sets coin description for `pump.fun` and `/coin/<mint>` |
| **`The game you want` `<textarea>`** | Custom mode only | `0 of 1200 characters` live counter | Captures single-player 2D/3D game prompt |
| **`Your game, as one HTML file` dropzone** | Own-game mode only | Accepts `.html` (`<= 900 KB`) | Selects creator's self-contained HTML5 game bundle for static scan & headless FPS test |
| **`Your game's own site (optional)` `<input>`** | Own-game mode only | Optional `https://` URL | Stored as `gameLink` and rendered inside `.leaving` external link notice on `/coin/<mint>` |
| **`Who builds its updates? <Model>`** / **`Who builds it?`** | Template & Custom modes | Accordion toggle (collapsed by default in Template mode; expanded in Custom mode) | Reveals the 8 AI provider tabs (`Claude`, `ChatGPT`, `Gemini`, `Grok`, `Kimi`, `DeepSeek`, `Qwen`, `GLM`) and model radio cards |
| **8 Provider Tabs + 15 Model Radio Cards** | Inside AI picker group | Mutually exclusive provider filter + model selection | In Template mode, shows per-update USD cap (`up to $0.50`–`$5.00 an update`). In Custom mode, shows upfront SOL price (`0.2`–`0.95 SOL`) and dynamically updates the payment notice under `Check my idea` |
| **Cloudflare Turnstile Widget** | Above submit button | Anti-bot verification gate | Must pass human verification before server-side launch/check submission proceeds |
| **`Create the preview`** / **`Check my idea`** / **`Check my game`** | Form submit button | Primary red CTA | Runs client-side field validation first (highlighting invalid fields in `--red` `#d42b1e` and scrolling/focusing errors); when valid + Turnstile passed, triggers wallet connection/signing and moderation/build pipeline |

### 6.5 Coin Page (`/coin/<id>`), Full-Screen Player (`/play/<id>`), Leaderboards, Profile & Docs Controls
| Control / Button | Location | States | Exact Action When Clicked |
| :--- | :--- | :--- | :--- |
| **`Play the full game ↗`** | `/coin/<id>` action bar | Primary/dark button link | Navigates to `/play/<id>` full-viewport player |
| **`Trade on pump.fun`** | `/coin/<id>` action bar | Gold button link (`target="_blank"`) | Opens `https://pump.fun/coin/<mint>` |
| **`Visit <hostname> ↗`** | `/coin/<id>` `.leaving` banner (when `gameLink` set) | Small button link (`rel="noreferrer noopener nofollow ugc"`) | Opens external creator site in new tab alongside phishing warning |
| **`Share`** | `/coin/<id>` action bar | Secondary button | Invokes Web Share API (`navigator.share`) or copies `/coin/<id>` URL to clipboard |
| **`Copy`** (Coin address) | `/coin/<id>` metadata grid | `Copy` -> `Copied` | Copies coin's Solana mint address to clipboard |
| **Suggestion `<textarea>` + `Connect and suggest`** | `/coin/<id>` `"What should come next?"` | Live `N of 240` counter; button reads `Connect and suggest` when wallet disconnected | Opens `"Connect a wallet"` dialog if signed out; when signed in, `POST /api/coins/<mint>/suggestions` submits plain-text gameplay idea (rejects URLs, @handles, wallet addresses, and money talk) |
| **Suggestion Upvote Button (`<count>`)** | Left of each suggestion item on `/coin/<id>` | Bordered counter button; **`disabled`** if suggestion is marked `Built` | Opens `"Connect a wallet"` if signed out; when signed in, `POST /api/suggestions/<id>/back` toggles backing (`{ votes, backed }`) |
| **`Vote`** | Inside open `.poll__option` cards on `/coin/<id>` | Blue small button (`btn--small btn--blue`); hidden after voting; shows `Voting...` `[disabled]` in flight | Opens `"Connect a wallet"` if signed out; verifies wallet holds `>= 1,000` coin tokens and calls `POST /api/polls/<pollId>/vote` with `{ option: index }` |
| **`Check and publish`** | `/coin/<id>` creator-only `"Ship a new version"` card | Enabled for coin creator (`viewerIsCreator === true`) | Uploads new `.html` file + 80-char note to `POST /api/coins/<mint>/game?note=...` |
| **`Play this version ↗`** | Each Dev Log entry on `/coin/<id>` | Link | Opens `/play/<id>?v=<version>` to play that exact historical snapshot |
| **`Show the N earlier versions/builds`** | Bottom of Dev Log on `/coin/<id>` | Full-width bordered button | Expands all older dev-log entries (`v1..vN`) inline and removes the expander button |
| **`← <Icon> <Name> $<TICKER>`** | Top-left bar of `/play/<id>` | Minimal dark-bar link | Exits full-screen player back to `/coin/<id>` |
| **`Today`**, **`This week`**, **`This month`**, **`All time`** | `/leaderboards` (`Which boards`) & `/coin/<id>` (`Leaderboard`) | `aria-pressed="true"` on active tab (defaults to `This week` on `/leaderboards`, `Today` on `/coin/<id>`) | Fetches `GET /api/arena?period=day\|week\|month\|all` or `GET /api/boards/<slug>?period=...` with striped loading skeleton |
| **`Start a crew`** (`input` + button) | `/leaderboards` `Crews` panel | Button **`disabled`** while crew name input is empty; enables immediately on typing | Creates a new private leaderboard crew (up to 50 players) and generates an invite code |
| **`Join with a code`** (`input` + button) | `/leaderboards` `Crews` panel | Button **`disabled`** until full valid invite code length is entered | Joins existing crew using invite code |
| **`Change name`** | `/p/<HANDLE>` (own profile) | Secondary button | Opens `"Your name on the boards"` `<dialog>` |
| **`Use this name on another device`** | `/p/<HANDLE>` (own profile) | Secondary button | Calls `GET /api/me/key`, copies secret cross-device login URL/token to clipboard, and renders inline alert: *"The link is copied. Open it on your other device. Anyone with it can play as you, so keep it to yourself."* |
| **`Sign other devices out`** | `/p/<HANDLE>` (own profile) | Secondary button (no confirmation modal) | Immediately calls `POST /api/me/reset`, rotates session key, invalidates all other browsers & prior sync links, and renders inline confirmation: *"Every other browser that was you, and every link you made for one, no longer is."* |
| **`Beat <score>`** & **`Share this challenge`** | `/s/<scoreId>` shared score page | Primary red CTA + secondary button | `Beat <score>` navigates to `/coin/<id>?vs=<scoreId>`; `Share this challenge` opens share modal / copies challenge link |
| **`On this page`** | Top of `/how`, `/burn`, `/docs` (`< 1000px` viewport) | `<details class="doc__fold"><summary>` (`+` / `−`) | Expands/collapses inline anchor Table of Contents (replaced by sticky right sidebar `.doc__toc` at `>= 1000px`) |

---

## 7. Complete AI Provider & Model Pricing Matrix

Verified across `/how` and the interactive 8-provider picker on `/launch` (both Template and Custom modes). Note that a coin's chosen model is **permanently bound** at launch — it writes v1 + 2 revisions (in Custom mode) and proposes/builds every subsequent fee-funded update.

| Provider Tab | Model Name | Custom Game Upfront Fee (SOL) | Post-Launch Update Cap (USD) | UI Description |
| :--- | :--- | :--- | :--- | :--- |
| **Claude** | **Claude Fable 5.1** | `0.95 SOL` | `up to $4.00 an update` | *"Anthropic's most capable model, at its highest price."* |
| **Claude** | **Claude Opus 5.5** *(Template Default)* | `0.50 SOL` | `up to $1.50 an update` | *"The default. Anthropic's model for long coding work."* |
| **Claude** | **Claude Sonnet 5** | `0.35 SOL` | `up to $1.00 an update` | *"The Sonnet before 5.5, at the same price."* |
| **Claude** | **Claude Haiku 4.5** | `0.30 SOL` | `up to $0.50 an update` | *"Anthropic's fastest and cheapest model. Best for simple ideas."* |
| **ChatGPT** | **GPT-6 Astra** | `0.95 SOL` | `up to $4.00 an update` | *"OpenAI's highest-tier reasoning & coding model."* |
| **ChatGPT** | **GPT-6 Sol** *(ChatGPT Default)* | `0.35 SOL` | `up to $1.00 an update` | *"Balanced OpenAI coding model."* |
| **ChatGPT** | **GPT-6 Luna** | `0.20 SOL` | `up to $0.50 an update` | *"OpenAI's fastest, lowest-cost model."* |
| **Gemini** | **Gemini 3.1 Pro** | `0.40 SOL` | `up to $1.00 an update` | *"Google's most capable model. Google still labels it a preview."* |
| **Gemini** | **Gemini 3.8 Flash** | `0.30 SOL` | `up to $1.00 an update` | *"Google's fast general model."* |
| **Grok** | **Grok 4.7** | `0.30 SOL` | `up to $3.50 an update` | *"xAI's flagship model."* |
| **Kimi** | **Kimi K3** | `0.45 SOL` | `up to $1.50 an update` | *"Moonshot AI's flagship model."* |
| **Kimi** | **Kimi K2.7 Code** | `0.25 SOL` | `up to $2.00 an update` | *"Moonshot AI's coding-focused model."* |
| **DeepSeek** | **DeepSeek V4 Flash** | `0.20 SOL` | `up to $2.00 an update` | *"DeepSeek's fast model, as Cloudflare hosts it."* |
| **Qwen** | **Qwen 3.8 Max** | `0.30 SOL` | `up to $0.50 an update` | *"Alibaba's flagship Qwen model."* |
| **GLM** | **GLM 5.3** | `0.25 SOL` | `up to $5.00 an update` | *"Z.ai's flagship model, made for writing code."* |

---

## 8. Sealed Game Sandbox & `postMessage` SDK Protocol

Because games are generated from untrusted user prompts or uploaded as raw HTML files, PixelPad isolates game execution using **four independent security layers** (documented on `/docs` and verified in DOM/JS bundles):

### 8.1 Four-Layer Isolation Architecture
1. **Separate Untrusted Origin:** Games are never served from `pixelpad.fun`. Every game is served from an isolated Cloudflare Workers origin:
   `https://pixelpad-play.osmankng.workers.dev/<slug>/`
2. **Opaque Sandboxed Iframe:** Embedded with `<iframe sandbox="allow-scripts allow-pointer-lock">`.
   - **Intentionally omitted:** `allow-same-origin` (iframe runs with an opaque `null` origin and cannot read cookies/storage or reach injected Solana wallet providers like `window.solana`), `allow-top-navigation`, `allow-popups`, `allow-forms`, `allow-modals`.
3. **Zero-Network Content Security Policy (CSP):** The game worker sends strict HTTP CSP headers blocking all outbound `fetch`, `XMLHttpRequest`, `WebSocket`, external `<script>`/`<link>`/font loads, `Worker`, `eval`, `new Function`, and `WebAssembly`. Every game must be **one self-contained `.html` file (`<= 900 KB`)** with inline scripts/styles and procedural WebAudio/Canvas or `data:` URI assets.
4. **Static AST/Code Scan + Real Headless Browser Benchmark:**
   - **Pre-publish static scan** rejects network calls, wallet APIs (`window.solana`, `phantom`), links, forms, wallet addresses, and text soliciting keys, bets, or payments.
   - **Prepend Shim:** The host prepends a tiny bootstrapper script to shim `localStorage` and `sessionStorage` **in memory** for the duration of the tab visit, mute audio when requested, and expose the global `window.PIXELPAD` helper.
   - **Headless Browser Test:** Runs the HTML file under a throttled slow-phone profile, verifying it boots without uncaught errors, draws non-blank frames to `<canvas>` (2D or WebGL), responds to keyboard & touch events, and maintains **>= ~24 FPS** (recording the exact FPS in the Dev Log, e.g., `"Browser test passed: 41.5 frames a second"`).

### 8.2 Exact 3-Message `postMessage` Bridge
Verified directly from `/assets/shared-BqUrLCxO.js`:

1. **Game -> Host (`ready` handshake on boot):**
   ```json
   {
     "source": "pixelpad-game",
     "type": "ready"
   }
   ```
2. **Host -> Game (`init` configuration & coin branding):**
   ```json
   {
     "source": "pixelpad-host",
     "type": "init",
     "coin": {
       "name": "BEARPROOF",
       "ticker": "BPROOF",
       "imageUrl": "https://..."
     },
     "muted": false,
     "start": false,
     "full": false
   }
   ```
3. **Game -> Host (`score` telemetry via `PIXELPAD.score(points, isFinal)`):**
   - Live mid-run HUD update: `PIXELPAD.score(points, false)`
   - Run-over final submission: `PIXELPAD.score(points, true)`
   ```json
   {
     "source": "pixelpad-game",
     "type": "score",
     "score": 249,
     "final": true
   }
   ```
   - **Strict Host Validation:** The parent window ignores any `message` event unless `data.source === "pixelpad-game"`. For `type === "score"`, `score` must be a safe integer in `[0, 999_999_999]`, and `final` is coerced strictly via `data.final === true`.

---

## 9. Backend API Endpoints & JSON Data Schemas

All dynamic endpoints live under `https://pixelpad.fun/api/*` and use JSON payloads with micro-USD integers (`1 USD = 1_000_000` micro-USD) to avoid floating-point rounding bugs.

### 9.1 Read Endpoints
- **`GET /api/stats`** — Polled on homepage/global views for platform totals & featured top games:
  ```json
  {
    "stats": {
      "games": 12,
      "builds": 90,
      "plays": 3720,
      "feesUsdMicro": 343622928,
      "roundsOpen": 0,
      "includesDemo": true
    },
    "top": [ /* GameSummary objects */ ]
  }
  ```
- **`GET /api/games`** — Full arcade catalog:
  ```json
  {
    "games": [
      {
        "mint": "9qwxZnexzJK3iUNmYTkxzDfxGTGbEBaxXGw5E8aTALwR",
        "name": "GTA VII",
        "ticker": "GTAVII",
        "imageUrl": "...",
        "kind": "custom",
        "gameUrl": "https://pixelpad-play.osmankng.workers.dev/...",
        "gameLink": null,
        "creatorShareBps": 0,
        "posterUrl": "...",
        "posterSmallUrl": "...",
        "previewUrl": "...",
        "previewFrames": 12,
        "marketCapUsdMicro": 2000000000,
        "plays": 310,
        "version": 39,
        "lastUpdate": { "version": 39, "title": "...", "summary": "...", "at": 1791700000 },
        "budget": {
          "lifetimeFeesUsdMicro": 45000000,
          "wakeThresholdUsdMicro": 20000000,
          "awake": true,
          "budgetUsdMicro": 6200000,
          "updateThresholdUsdMicro": 5000000,
          "progress": 1,
          "state": "retrying"
        },
        "createdAt": 1791400000,
        "isDemo": false,
        "isShowcase": false,
        "official": false,
        "builtBy": "GPT-6 Astra",
        "template": null,
        "scoring": { "unit": "points", "how": "The cash in hand when you are wasted or busted." },
        "landscape": true,
        "gameKb": 142
      }
    ],
    "total": 12
  }
  ```
- **`GET /api/events`** — Live arcade activity stream (proposals, votes, builds).
- **`GET /api/coins/<mint_or_showcase>`** — Complete coin hub payload (`card`, `description`, `creator`, `status`, `feeRoutingVerified`, `pumpUrl`, `devLog`, `poll`, `board`, `buybackLamports`, `burnedTokens`, `aiPaused`, `builtWith`, `startedFrom`, `suggestions`, `suggestionsTotal`, `viewerIsCreator`, `notes`). Polled every `8s` when a build is actively running.
- **`GET /api/coins/<mint>/suggestions?offset=<n>`** — Paginated player suggestions.
- **`GET /api/boards/<slug>?period=day|week|month|all&limit=10|50`** — Per-game leaderboard for a specific timeframe.
- **`GET /api/arena?period=day|week|month|all`** — Global leaderboards, `Arcade champions` cross-game point totals, `Hall of fame`, and per-game top lists.

### 9.2 Player Session, Score, Voting & Creator Mutation Endpoints
- **`GET /api/me`** — Returns or initializes cookie-backed anonymous player identity:
  ```json
  {
    "player": {
      "name": "ATOMIC-CROW-41",
      "generated": true,
      "joinedAt": 1795792606,
      "streak": 1,
      "crews": []
    }
  }
  ```
- **`GET /api/me/key`** — Generates/returns secret cross-device bearer key (`{ "key": "ply_<ulid>.<salt>.<hmac>" }`) for `"Use this name on another device"`.
- **`POST /api/me/reset`** — Rotates session secret and invalidates all other signed-in browsers & sync links (`"Sign other devices out"`).
- **`POST /api/runs`** — Registers run start on the server (enforces minimum run duration of several seconds before accepting a final score).
- **`POST /api/scores`** — Submits final score for an active run (enforces 1 score per run + hourly per-player rate limit; generates `/s/<scoreId>` and `/card/<scoreId>.png`).
- **`POST /api/track`** — Lightweight first-party play/page event telemetry.
- **`POST /api/coins/<mint>/suggestions`** — `{ "text": "..." }` (wallet-authenticated; max 240 chars).
- **`POST /api/suggestions/<id>/back`** — Toggles wallet upvote on a suggestion (`{ "votes": 5, "backed": true }`).
- **`DELETE /api/suggestions/<id>`** — Deletes caller's own unbuilt suggestion.
- **`POST /api/polls/<pollId>/vote`** — `{ "option": 0 | 1 | 2 }` (requires signed-in wallet holding `>= 1,000` coin tokens).
- **`POST /api/coins/<mint>/game?note=<80_char_note>`** — Raw `text/html` body upload for `kind === "own"` creators shipping a new version.

---

## 10. Anonymous Player Identity, Leaderboards, Badges & Crews

One of PixelPad's strongest retention loops is its **accountless arcade identity system**:

1. **Instant Auto-Handle:** On first visit, `/api/me` assigns a memorable `ADJECTIVE-ANIMAL-NN` handle (e.g., `ATOMIC-CROW-41`, `SNEAKY-NEWT-16`) stored via HTTP cookie.
2. **Custom Handle Claiming:** Players can rename themselves anytime (`3–14` chars, `[A-Z0-9-]`) via `"Pick your own name"` / `"Change name"`.
3. **Passwordless Multi-Device Sync:** Instead of email/OAuth/wallet login for players, `/p/<HANDLE>` provides two one-click session tools:
   - `Use this name on another device` -> copies a signed capability URL (`ply_<id>...`) to open on mobile/desktop.
   - `Sign other devices out` -> rotates the token via `POST /api/me/reset`.
4. **4 Rolling Leaderboard Windows:** Every game tracks `Today`, `This week`, `This month`, and `All time` with explicit reset countdowns (e.g., *"This week's boards start over in 2 d 8 h"*).
5. **Cross-Game `Arcade champions` Scoring:** Awards Formula-1-style points across every game's board (`10 pts` for 1st place, `9 pts` for 2nd, ..., `1 pt` for 10th) summed across the entire arcade, plus a persistent `Hall of fame` celebrating last week's #1 champions.
6. **Profile Badges:** Automatically awarded on `/p/<HANDLE>` (e.g., `ON THE PODIUM` — *"In the top three this week on a board"*; `EARLY PLAYER` — *"One of the first hundred players on PixelPad's boards"*).
7. **Crews (Private Group Boards):** Up to `50` friends can create a named Crew (`Start a crew`) and share a short invite code (`Join with a code`) to compete on a private cross-game leaderboard.
8. **Viral Score Cards (`/s/<scoreId>` & `?vs=<scoreId>`):** Every completed run produces a shareable challenge page with a server-rendered retro PNG card (`/card/<scoreId>.png`) and a challenger tracker showing who attempted to beat that exact score.

---

## 11. Open-Source Game Templates, Moderation & Platform Limits

### 11.1 Credited Open-Source Games (`/docs`)
| Game | Original Author | License | AI Model Used | Role on PixelPad |
| :--- | :--- | :--- | :--- | :--- |
| **Coin Survivors** | PixelPad | Proprietary / Ours | Claude | Quick-launch template (`Survivors`) |
| **Flip Runner Racing** | Mark Castle | MIT | Claude Fable 5 | Quick-launch template (`Hill racing`) |
| **SkySprout** | DUBSOpenHub | MIT | GPT-6 Astra | Quick-launch template (`Platformer`) |
| **KAIJU DOKAN!** | tanuu5 (たぬ) | MIT | Claude Opus 5.5 | Arcade game |
| **GRAVEWAKE** | Liora Labs | MIT | Claude Opus 5.5 | Arcade game |
| **Minecraft 2** | GoldwinXS | MIT | Claude Sonnet 5.5 | Arcade game |
| **BEARPROOF** | BEARPROOF contributors *(from `canvas-vampire-survivors` by ricardo-foundry)* | MIT | Claude | Homepage showcase (CrowLab Experiment 001) |

### 11.2 Hard Platform Limits & Moderation Rules
- **Coin Metadata:** Name `<= 32` chars; Ticker `2–10` alphanumeric chars; Coin picture `<= 977 KB` (`PNG`, `JPEG`, `WebP`, `GIF`); Description optional; Custom game prompt `<= 1,200` chars; Suggestions `<= 240` chars; Creator version notes `<= 80` chars.
- **Game Bundle:** Single `.html` file `<= 900 KB`, 2D Canvas or 3D WebGL, keyboard + touch support, `>= ~24 FPS` on throttled mobile profile, zero network/eval/WASM/wallet/money references.
- **Rate Limits:** Maximum **3 free template launches per wallet per day**; anti-spam run duration floor + hourly score submission cap per player; Cloudflare Turnstile on `/launch`.
- **Automated Content Moderation (Pre-Generation & Pre-Publish):** Rejects sexual content, anything inappropriate involving minors, hate speech, harassment of real individuals, gambling/betting mechanics, false claims of official corporate endorsement, and impersonation of existing tokens/projects.

---

## 12. Homepage FAQ Reference (Exact Questions & Answers)

1. **Can I lose money?** — Yes; coins trade on `pump.fun` and most lose most or all value quickly. Playing games is always free and never requires a wallet.
2. **What does the wallet that launches a coin get?** — `0%` of ongoing creator fees (100% goes to the game budget up to `$100`, then 85% game / 15% platform), but the creator can buy tokens first in the atomic creation transaction.
3. **Who controls the fees?** — Locked on-chain via `pump.fun` fee-sharing instructions signed at launch; neither creator nor PixelPad can alter it (if `pump.fun` admin/CTO alters it, PixelPad marks the coin unverified and halts updates).
4. **What happens if a coin stops trading?** — AI updates stop once fees dry up, while the game remains permanently online and playable.
5. **What can the AI not build?** — No multiplayer, servers, user accounts, gambling/betting, or fake "official" games; builds single-file 2D/3D browser games and small incremental updates.
6. **Do I need a wallet to play?** — Never for browsing, playing, or leaderboards; only required for launching a coin, submitting/backing suggestions, or holder voting.
7. **Are high scores worth anything?** — No; browser scores can be spoofed, so leaderboards are strictly for fun with zero monetary prizes, raffles, or jackpots.

---

## 13. Rebuild Blueprint: Recommended Stack & Architecture

If you are building your own version of PixelPad inside this workspace (`pixelsite`), here is the clean, production-grade architecture that mirrors everything analyzed above:

### 1. Two-Origin Deployment Topology (Critical for Security)
- **Primary App Origin (`your-domain.fun`):**
  - **Frontend:** Vite + React/TypeScript (or Next.js App Router) styled with the exact CSS custom properties (`--laminate`, `--ink`, hard offset shadows, `Archivo` + `Archivo Display` + SVG pixel font renderer).
  - **API & Realtime State:** Cloudflare Workers + Hono (or Next.js Route Handlers) backed by **Postgres / D1 / Supabase** for `coins`, `builds`, `ledger_entries`, `suggestions`, `polls`, `votes`, `players`, `runs`, `scores`, and `crews`, plus **R2 / S3 / Blob Storage** for versioned `.html` game snapshots (`v1..vN`), WebP posters, and rendered `1200x630` score cards (`/card/<id>.png` via `@vercel/og` or `satori` + `resvg`).
- **Untrusted Game Sandbox Origin (`play.your-sandbox-workers.dev`):**
  - Stateless Cloudflare Worker serving immutable versioned HTML blobs from object storage with locked-down response headers:
    ```http
    Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; frame-ancestors https://your-domain.fun;
    Cross-Origin-Opener-Policy: same-origin
    X-Content-Type-Options: nosniff
    ```
  - Prepends the `<script>` shim implementing in-memory `localStorage`/`sessionStorage` and `window.PIXELPAD = { score(pts, final) { parent.postMessage({ source: 'pixelpad-game', type: 'score', score: Math.floor(pts), final: !!final }, '*'); } }`.

### 2. Solana / Launchpad Integration Layer
- **Wallet Auth (SIWS):** `@solana/wallet-adapter` signing an off-chain nonce message (`POST /api/auth/verify`) — zero gas cost for suggestions, upvotes, and token-gated poll voting (verify SPL token balance `>= 1,000` via Solana RPC `getTokenAccountsByOwner`).
- **Atomic Token + Fee-Lock Builder:** Construct a versioned Solana transaction combining token creation + fee-recipient lock instructions + optional creator initial buy, signed client-side by the creator's wallet, plus a Solana webhook / cron indexer (e.g. Helius webhooks) watching incoming fee transfers to the cold treasury address and crediting `feesUsdMicro` in the coin's ledger.

### 3. Autonomous AI Game Builder & Verification Worker Queue
- **Job Queue (Durable Workflow / BullMQ / Cloudflare Queues):**
  1. **Prompt Moderator:** Fast LLM classification screening coin metadata, images, prompts, and player suggestions.
  2. **Code Generator:** Multi-provider LLM router (Anthropic, OpenAI, Gemini, xAI, DeepSeek, etc.) enforcing token/USD budget caps per job and outputting a single self-contained `.html` file + structured dev-log & notebook JSON (`SHIPPED` / `PLANS` / `NOTICED`).
  3. **Static Security Scanner:** AST parse (e.g. `acorn` / `oxc` / `htmlparser2`) rejecting `fetch`, `XMLHttpRequest`, `WebSocket`, `eval`, `Function`, `WebAssembly`, external URLs, `<a href>`, `<form>`, and wallet/crypto strings.
  4. **Headless Playwright / Puppeteer Verifier:** Launches the `.html` inside a CPU-throttled mobile viewport, injects synthetic arrow/WASD/touch inputs, verifies zero page crashes, non-empty canvas pixel buffer, `ready` handshake, and `>= 24 FPS` average over a 5-second sample, captures the `16:10` WebP poster + preview frames, and publishes `v(N+1)` atomically.
