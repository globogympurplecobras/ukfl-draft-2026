# UKFL Dynasty Hub — Claude Notes

## Project Identity

- **Live site:** https://ukfl.hollandtide.fyi
- **Hosting:** GitHub Pages (static, no build step)
- **League:** 12-team · Superflex · Half PPR · +0.5 rushing first downs
- **Sleeper League ID:** `1313849634820476928`

Full technical reference is in `README.md`. This file captures roadmap, decisions, and context for Claude.

---

## Key Conventions

- **No npm, no build step** — pure HTML/CSS/JS, CDN or inline only
- **Shared interface** — never break `loadRosterAudit`, `loadFantasyCalc`, `openModal`, `resolveOwner`, `POS_COL`, `LOGO_DATA_URI` in `shared.js`
- **CSS:** shared styles → `assets/ukfl.css`; page-specific → `<style>` block in that page's `<head>`
- **Data changes** — always update `season.html` and `data.js` together
- **Future picks `currentRoster`** defaults to `originalRoster`; update in `data.js` as trades happen
- **Sleeper player data** (~5MB) only fetched on `season.html`, not `draft.html`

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

- [ ] **Historical rookie draft pages** — one page per past UKFL rookie draft (`draft-2025.html`, `draft-2024.html` etc.), same model as `draft.html`. Static `PICKS` snapshot per year in `data.js` or a per-year data file. Hub updated to list all years.
- [ ] **Archive page (`archive.html`)** — dedicated historical records page. Sections:
  - All-time head-to-head records (win/loss/draw between every pair of managers across all seasons)
  - Past champions & championship starting rosters (season-by-season)
  - Hall of Fame (criteria TBD)
  - UKFL End of Season Awards history (data to be provided by Jon)
  
  Data sourced from manually provided historical records. Self-contained HTML, consistent with existing site style. Could share a `archive-data.js` with the historical draft pages.

### No backend needed (cached via GitHub Actions)

- [ ] **Trade database** — cache Sleeper transactions as `cache/trades.json` via scheduled Actions run; display with pick resolution
- [ ] **Value over time / snapshots** — append timestamped roster value snapshots to `cache/snapshots.json` on each Actions run; captures roster composition + RA/FC values at that moment
- [ ] **Trade analyser with historical value** — using trades.json + snapshots.json, show each completed trade's value at the time it was made vs. value today. "Who won this trade in hindsight?" Gets more valuable every season.
- [ ] **Draft hit/miss analyser** — per historical draft, compare pick cost at draft time vs. current value. Surfaces biggest hits (undervalued picks that exploded) and biggest misses (hyped picks that flopped). Uses per-year PICKS snapshots + current RA/FC values.
- [ ] **Weekly summary** (`cache/matchups.json`) — cached after each gameweek via Actions. Goes beyond Sleeper: closest win (margin), biggest blowout, highest scorer, unluckiest loss (most points scored in a loss), most/least consistent scorer. Displayed as a digest on season.html or a dedicated tab.

### No backend needed (static data)

- [ ] **League lore timeline** — scrollable timeline of notable moments: big trades, upsets, controversies, memorable weeks. Data stored as a static array in `archive-data.js`, added to manually by Jon. Displayed on `archive.html`.
- [ ] **Manager rivalries** — derived from historical h2h data. Auto-surfaces each manager's nemesis (worst record against) and victim (best record against). Also flags notable patterns: close losses streak, recurring playoff eliminations by same opponent etc. Lives on `archive.html`.
- [ ] **Contention window score** — a single composite metric per team combining current roster value, roster age curve, and draft capital. Answers "built to win now vs. in 3 years?" Unique to UKFL's scoring settings. Displayed as a card or tab on `season.html`.
- [ ] **Draft capital tracker** — visual map of all future picks (2027–29) across all 12 teams, colour-coded by projected slot value. Data already exists in `FUTURE_PICKS`; needs a dedicated view. New tab on `season.html` or section on `draft.html`.

### Bugs / fixes

- [ ] **Pick board broken** — the pick board visualisation on `draft.html` is not working correctly. Needs investigation and a rethink of how it's displayed.

### Dropped / deferred

- ~~Export to PDF~~ — removed from scope
- ~~Notes/commentary~~ — per-pick or per-owner editable notes; dropped, unlikely to be used
- ~~Supabase backend~~ — no longer needed; all features achievable statically
