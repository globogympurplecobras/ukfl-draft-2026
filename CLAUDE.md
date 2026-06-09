# UKFL Dynasty Hub — Claude Notes

## Project Identity

- **Live site:** https://ukfl.hollandtide.fyi
- **Hosting:** GitHub Pages (static, no build step)
- **League:** 12-team · Superflex · Half PPR · +0.5 rushing first downs
- **Sleeper League ID:** `1313849634820476928`

Full technical reference is in `README.md`. This file captures roadmap, decisions, and context for Claude.

## Working with Claude

- When attempting to make changes or fixes, don't make significant changes that involve a judgement call without asking first.
- Don't attempt anything that involves taking control of the user's computer.

---

## File Map

| File | Purpose |
|---|---|
| `index.html` | Landing/hub page — links to all pages |
| `draft.html` | 2026 rookie draft analysis page |
| `draft-2025.html` | 2025 rookie draft retrospective page |
| `season.html` | In-season hub (live Sleeper data) |
| `assets/data.js` | Single source of truth — `OWNER_INFO`, `ROSTER_IDS`, `PLAYER_POS`, `PICKS` (2026 draft), `FUTURE_PICKS` (2027–29), `PICK_SLOT_VALUES_2026`, `PICK_BASE_VALUES`, `PICK_YEAR_DISCOUNT`, `FC_PICK_VALUES`. Imported by both pages. |
| `assets/shared.js` | Shared utilities — `fmtVal`, `fmtDiff`, `diffClass`, `ratingInfo`, `pickRatingInfo`, `gradeInfo`, `avatarImg`, `openModal`, `resolveOwner`, `loadRosterAudit`, `loadFantasyCalc`, `toggleTheme`, `initTabScroll`, `LOGO_DATA_URI`, `POS_COL`. Never break these. |
| `assets/data-2025.js` | Static 2025 draft picks — `PICKS_2025` array (48 picks, no ADP). Loaded by `draft-2025.html` alongside `data.js`. |
| `assets/draft.js` | All logic for `draft.html` — pick table, roster cards, needs/fills boards, highlights, chart, summary. No Sleeper API calls; uses static `PICKS` from `data.js` + cached RA/FC values. |
| `assets/draft-2025.js` | All logic for `draft-2025.html` — same structure as `draft.js` but uses `PICKS_2025` and has no ADP columns. Highlights/chart are based on player value vs pick slot RA rather than ADP diff. |
| `assets/season.js` | All logic for `season.html` — power rankings, rosters, team needs, trade calculator, trade database, pick board, injuries, heatmap. Fetches live Sleeper data for league/users/rosters/players. |
| `assets/radar-worker.js` | **Dormant** — radar/pentagon chart code, not loaded by any page. To activate: add `<script src="assets/radar-worker.js">` to draft.html, add `<div id="radar-grid">` to the needs tab, call `buildRadarSection()` from `buildNeeds()`. |
| `assets/fc-player-ids.js` | Sleeper ID → FantasyCalc ID mapping (`FC_PLAYER_IDS`). Generated from FC dynasty rankings export. Loaded by `history.html`. Used when fetching per-player FC history from the FC API. |
| `assets/ukfl.css` | All shared styles. Page-specific styles go in a `<style>` block in that page's `<head>`. |
| `history.html` | Value history page — team value trends (animated bar chart + date scrubber), player value over time (local snapshots + FC history API), trade retrospectives. Uses `cache/snapshots.json`. |
| `cache/ra.json` | RosterAudit SF values — `{ _fetched_at, data: { sleeperId: value } }` |
| `cache/fc.json` | FantasyCalc player values — same shape. Does NOT contain pick values (those are hardcoded in `FC_PICK_VALUES` in `data.js`). |
| `cache/sleeper-league.json` | League metadata, users, rosters snapshot |
| `cache/sleeper-players.json` | Full Sleeper player database (~5MB). Only fetched on `season.html`. |
| `cache/trades.json` | Trade history + draft picks per season. Shape: `{ seasons: [{ season, league_id, draft_id, slot_to_roster, trades, draft_picks }], traded_picks }` |
| `cache/snapshots.json` | Timestamped roster value snapshots — `{ snapshots: [{ date, ts, rosters: { rosterId: { total, QB, RB, WR, TE } }, players: { sid: { ra, fc } } }] }`. One entry per calendar day (overwritten on duplicate). Appended by `fetch-cache.js` on every run. Used by `history.html`. |
| `scripts/fetch-cache.js` | Node script that populates all `cache/` files including appending to `snapshots.json`. Run by GitHub Actions twice daily (8am and 8pm UTC) and committed back to main. Can be run locally. |
| `.github/workflows/refresh-cache.yml` | GitHub Actions workflow — triggers `fetch-cache.js` on schedule and commits cache files with `[skip ci]` in the message. |

---

## season.html Tabs

| Tab ID | Label | Notes |
|---|---|---|
| `power` | Power Rankings | Per-team positional value bars (QB/RB/WR/TE + PICK capital), sortable by any position or total; stat cards show avg positional values across the league |
| `srosters` | Rosters | Full roster table with value by position |
| `needs` | Team Needs | Positional needs boards + cards/table view; value source toggleable (Blend/RA/FC) |
| `trade` | Trade Calculator | Two-sided asset picker with pick valuation (RA tier-based + real FC round averages) |
| `tradedb` | Trade Database | Loads `cache/trades.json` lazily on first open; trades numbered chronologically, season colour-coded, pick values shown inline |
| `pickboard` | Pick Board | Per-team tile grid showing acquired picks (green) and traded-away picks (red) |
| `injuries` | Injuries | Live from Sleeper player data; grouped by team |
| `matchups` | Matchups | **Not yet implemented** (shows placeholder) |
| `heatmap` | Heat Map | League-wide positional strength rankings table |

---

## Key Conventions

- **No npm, no build step** — pure HTML/CSS/JS, CDN or inline only
- **Shared interface** — never break `loadRosterAudit`, `loadFantasyCalc`, `openModal`, `resolveOwner`, `POS_COL`, `LOGO_DATA_URI`, `initTabScroll` in `shared.js`
- **CSS:** shared styles → `assets/ukfl.css`; page-specific → `<style>` block in that page's `<head>`
- **Data changes** — always update `season.html` and `data.js` together
- **`FUTURE_PICKS`** — auto-generates 2027–29 picks with `originalRoster` = slot number and `currentRoster` = slot number by default. Update `currentRoster` in `data.js` when trades happen. Slot numbers are not roster IDs — they're arbitrary positional labels for valuation tiers.
- **Pick tier direction** — slot 1–4 = **Late** (best teams, pick last), slot 5–8 = Mid, slot 9–12 = **Early** (worst teams, pick first). Early picks are most valuable. This is correct — do NOT reverse it. The trade calculator uses live power rank via `tcPowerRankMap()` / `tcPickTierLabel()` instead of slot number.
- **`FC_PICK_VALUES`** — hardcoded in `data.js`, keyed `FP_YEAR_ROUND` (e.g. `FP_2027_1: 3034`). FC API does not return pick data. These are FC's published round-average values for 2027–29. After `loadFantasyCalc` completes, `season.js` merges `FC_PICK_VALUES` into `S.FC` so `_pickVal` lookups work. FC gives no tier breakdown for picks — all slots in a year/round share the same FC value.
- **`pickRatingInfo(adpDiff, valDiff)`** — in `shared.js`. Used by `draft.js` pick table. Uses player RA vs pick slot RA (`valDiff`) as primary signal; falls back to ADP diff when value data isn't available. Supersedes plain `ratingInfo()` for pick rows.
- **Tab scroll arrows** — `initTabScroll()` in `shared.js` runs on `DOMContentLoaded` and wraps `.tabs` / `.season-tabs` in a `.tab-scroll-wrap` div with `‹`/`›` arrow buttons. Arrows appear/disappear based on scroll position. Does NOT wrap `.top-nav` (it's `position:sticky`).
- **Value blending** — `season.js` blends RA and FC values via `blendVal(sid)`; weights are adjustable in the UI. `draft.js` reads RA via `getRAVal()` and FC via `getFCVal()`.
- **`PICK_SLOT_VALUES_2026`** — keyed `"R.SS"` (e.g. `"1.01"`, `"2.10"`). Used by `draft.js` to compare player RA value vs the expected value of the pick slot.
- **Sleeper player data** (~5MB) only fetched on `season.html`, not `draft.html`
- **Position colours** — `POS_COL` in `shared.js` and `--qb`/`--rb`/`--wr`/`--te` CSS variables in `ukfl.css` use the official Sleeper palette (QB pink, RB mint, WR blue, TE amber). `--pick` (steel blue-grey) is used for draft capital bars and values — keep it visually distinct from TE amber.

---

## Owners (Roster ID → Name)

| ID | Owner | Team |
|---|---|---|
| 1 | Jon | Globo Gym Purple Cobras |
| 2 | Katie | Barbie's Dreamboats |
| 3 | Nick | Saints of Anarchy |
| 4 | Graham | Ealing Eagles |
| 5 | Steel | Steel Trying |
| 6 | Bob N | San Frantasy Football |
| 7 | Mark | Darth Raider |
| 8 | Damon | Wyverns |
| 9 | Bobby P | Hey Darnold! |
| 10 | Iain | Se7enthDemon |
| 11 | Hamish | Fridge Raiders |
| 12 | Rod | Sea Pandas |

---

## history.html — Architecture Notes

- Fetches `cache/snapshots.json` and `cache/trades.json` directly from the browser (same origin, GitHub Pages).
- Uses **Chart.js 4.x** from CDN + `chartjs-adapter-date-fns` for time axes. The adapter is loaded dynamically; `init()` is called from its `onload` callback with a fallback if the CDN fails.
- `ALL_DRAFT_PICKS` combines `PICKS_2025` (from `data-2025.js`) and `PICKS` (2026, from `data.js`) to show draft cost reference lines on player charts.
- Player names are enriched from `cache/sleeper-players.json` (best-effort; fallback to Sleeper ID).
- **FC history API** — tried client-side at `https://api.fantasycalc.com/values/history?isDynasty=true&numQbs=2&numTeams=12&ppr=0.5&playerId={sid}`. Returns per-player historical values if available; gracefully ignored on failure.
- **Snapshots shape:** `{ snapshots: [{ date: 'YYYY-MM-DD', ts: epoch, rosters: { rosterId: { total, QB, RB, WR, TE } }, players: { sid: { ra, fc } } }] }`. One entry per calendar day (same-day runs overwrite, not append).
- `TEAM_COLOURS` maps roster IDs 1–12 to fixed hex colours for consistent team identity across charts.

### Trades tab

- **Pick resolution** — `buildPickResolutionMaps()` (async, runs before `buildTradeList`) mirrors the same `rosterToSlot` / `draftPickMap` pattern used by `season.js`. Builds `tradeRosterToSlot` and `tradeDraftPickMap` from `TRADES_DATA`; falls back to fetching live from `https://api.sleeper.app/v1/draft/{draft_id}` for any season missing `slot_to_roster` in the cache. Also seeds from `PICKS` (2026) so current-season picks resolve immediately.
- **`resolvePick(pk)`** — translates a raw trade pick (`{ season, round, roster_id }`) to the actual drafted player using `roster_id → draft_slot → draftPickMap`.
- **`pickAssetValue(pk, snap?)`** — if the pick has been made, returns the drafted player's RA from the given snapshot (or the latest snapshot). For future picks, falls back to `FC_PICK_VALUES` then `PICK_BASE_VALUES` × year discount.
- **Trade chart** — delta line chart: Y-axis = sideA value − sideB value. Y=0 is a balanced trade. Fixed ±6,000 scale across all trades for consistent comparison. Filled area above/below 0 is coloured by team. Pick-only trades (no player `adds`) are now included; the only excluded trades are pure FAAB deals where only one roster appears as a value recipient.
- **Trade count** — 21 of 22 historical trades shown. The 22nd is a pick-for-FAAB deal where one side received only cash (can't be represented on a two-sided value chart).

---

## Trade Database — Pick Resolution (in-progress)

Pick resolution in `renderTradeCard` (in `assets/season.js`) maps traded picks to the actual player drafted. Key notes:

- **The critical bug:** Sleeper's `draft_slot` (1–12 position in draft order) does NOT equal `roster_id` (team ID). The draft order is set by the commissioner (based on league finish) and is arbitrary. You must use `slot_to_roster_id` from the Sleeper draft info API to translate `roster_id → draft_slot` before looking up a pick.
- **Draft slots are NOT persistent across seasons.** Each year's slot assignment is independent (determined by that year's league standings). Never infer or reuse a team's slot from a different season — always fetch `slot_to_roster_id` from the correct season's draft endpoint.
- **`TD.draftPickMap`** is keyed by `"season_round_draft_slot"`. To look up a traded pick (which carries `roster_id`), you must first convert `roster_id → draft_slot` via `TD.rosterToSlot[season][roster_id]`.
- **`TD.rosterToSlot`** is built from `slot_to_roster` stored in each season entry of `cache/trades.json`. If the cache predates this field, the code falls back to fetching `https://api.sleeper.app/v1/draft/{draft_id}` live. The 2026 `draft_id` is patched in from `S.league.draft_id` (already loaded).
- **`scripts/fetch-cache.js`** now fetches `slot_to_roster_id` from the Sleeper draft info endpoint for each season and stores it as `slot_to_roster` in `trades.json`. It also stores `draft_id` per season. Run locally or wait for GitHub Actions to regenerate the cache.
- **Draft formats:** 2024 was snake with a round-3 reversal. 2025 onwards is linear (non-snake). Pick display uses `draft_slot` directly (e.g. "4.10") — do NOT compute from `pick_no` offset as that breaks with non-sequential slot assignment.
- **There is a known remaining issue** with pick resolution that was not fully resolved before the conversation ended. Investigate `pickRow` in `assets/season.js` and the `TD.rosterToSlot` / `TD.draftPickMap` lookup chain.

---

## Roadmap

### No backend needed

- [x] **2025 rookie draft page** (`draft-2025.html`) — done. Data in `assets/data-2025.js` (`PICKS_2025`). No ADP recorded; uses 2026 slot values as approximation. Highlights/chart use value vs slot RA instead of ADP diff.
- [ ] **2024 startup draft page** (`draft-2024.html`) — deferred (startup draft is much more complex; 288 picks in `trades.json`).
- [ ] **Archive page (`archive.html`)** — dedicated historical records page. Sections:
  - All-time head-to-head records (win/loss/draw between every pair of managers across all seasons)
  - Past champions & championship starting rosters (season-by-season)
  - Hall of Fame (criteria TBD)
  - UKFL End of Season Awards history (data to be provided by Jon)
  
  Data sourced from manually provided historical records. Self-contained HTML, consistent with existing site style. Could share a `archive-data.js` with the historical draft pages.

### No backend needed (cached via GitHub Actions)

- [x] **Value over time / snapshots** — done. `cache/snapshots.json` appended by `fetch-cache.js` on every run (twice daily). First snapshot captured 2026-06-09.
- [x] **Trade analyser with historical value** — done (`history.html` Trades tab). Delta line chart (sideA − sideB, fixed ±6k scale). Picks resolved to actual drafted players. Gets richer as snapshots accumulate from 2026-06-09 onwards.
- [ ] **Draft hit/miss analyser** — covered by `draft-2025.html` "Value vs Slot" tab for 2025. Could be expanded with historical slot values if those become available.
- [ ] **Weekly summary** (`cache/matchups.json`) — cached after each gameweek via Actions. Goes beyond Sleeper: closest win (margin), biggest blowout, highest scorer, unluckiest loss (most points scored in a loss), most/least consistent scorer. Displayed as a digest on season.html or a dedicated tab.

### No backend needed (static data)

- [ ] **League lore timeline** — scrollable timeline of notable moments: big trades, upsets, controversies, memorable weeks. Data stored as a static array in `archive-data.js`, added to manually by Jon. Displayed on `archive.html`.
- [ ] **Manager rivalries** — derived from historical h2h data. Auto-surfaces each manager's nemesis (worst record against) and victim (best record against). Also flags notable patterns: close losses streak, recurring playoff eliminations by same opponent etc. Lives on `archive.html`.
- [ ] **Contention window score** — a single composite metric per team combining current roster value, roster age curve, and draft capital. Answers "built to win now vs. in 3 years?" Unique to UKFL's scoring settings. Displayed as a card or tab on `season.html`.

### Bugs / fixes

- [ ] **Matchups tab** — not yet implemented, shows placeholder.
- [ ] **Trade DB pick resolution** — known remaining issue with `TD.rosterToSlot` / `TD.draftPickMap` lookup chain. See notes above.

### Site restructure (planned)

Agreed direction for a future structural overhaul:

- **Landing page becomes the in-season hub** — `season.html` promoted to `index.html` (or redirects from it). The current hub/card landing page is removed or absorbed.
- **Draft hub** — a single `draft.html` entry point that links to / tabs between all draft years (2026, 2025, 2024 startup). Replaces the current per-year top-level pages.
- **Value history** — `history.html` stays as-is or is folded into another page (e.g. a tab on the draft hub or season hub) once there's enough data to justify it. TBD.
- **Records & archive** — `archive.html` covering h2h records, past champions, awards history, lore timeline, manager rivalries. See existing Archive page item above.
- **Sidebar nav instead of top nav** — replace the current `.top-nav` bar with a collapsible left sidebar. Motivation: more pages than the top bar can comfortably hold, and sidebar gives room to show section labels (In-Season, Drafts, History, Records). Should remain responsive (collapses to a hamburger/icon rail on mobile). Affects `ukfl.css` and all HTML files.

These are interconnected — the sidebar nav and landing-page change should probably land together.

### Dropped / deferred

- ~~Export to PDF~~ — removed from scope
- ~~Notes/commentary~~ — per-pick or per-owner editable notes; dropped, unlikely to be used
- ~~Supabase backend~~ — no longer needed; all features achievable statically
- ~~Draft capital tracker~~ — covered by the new pick board tile view on `season.html#pickboard`
