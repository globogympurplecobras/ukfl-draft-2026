# UKFL Dynasty Hub

**Live site:** https://ukfl.hollandtide.fyi  
**Repo:** GitHub Pages (static site, no build step)  
**League:** 12-team · Superflex · Half PPR · +0.5 rushing first downs  
**Sleeper League ID:** `1313849634820476928`

---

## File Structure

```
/
├── index.html              # Hub homepage — links to all pages
├── draft.html              # 2026 Rookie Draft analyser
├── draft-2025.html         # 2025 Rookie Draft retrospective
├── season.html             # In-Season Hub
├── history.html            # Value history — team trends, player charts, trade analyser
├── assets/
│   ├── ukfl.css            # Shared stylesheet — all pages import this
│   ├── shared.js           # Shared utilities + constants (see below)
│   ├── data.js             # Single source of truth: owners, rosters, picks, future picks, FC_PICK_VALUES
│   ├── data-2025.js        # Static 2025 draft picks — PICKS_2025 array (48 picks, no ADP)
│   ├── draft.js            # All logic for draft.html
│   ├── draft-2025.js       # All logic for draft-2025.html
│   ├── season.js           # All logic for season.html
│   ├── fc-player-ids.js    # Sleeper ID → FantasyCalc ID mapping (FC_PLAYER_IDS)
│   └── radar-worker.js     # Dormant — radar/pentagon charts, not loaded by any page
├── cache/
│   ├── ra.json             # RosterAudit SF values { _fetched_at, data: {sid: value} }
│   ├── fc.json             # FantasyCalc values — same shape
│   ├── sleeper-league.json # League metadata, users, rosters snapshot
│   ├── sleeper-players.json# Full Sleeper player DB (~5MB), used by season.html only
│   ├── trades.json         # Trade history + draft picks per season { seasons: [...], traded_picks }
│   └── snapshots.json      # Timestamped roster value snapshots, appended twice daily
├── scripts/
│   └── fetch-cache.js      # Node script that refreshes all cache/ files + appends snapshots
└── .github/workflows/
    └── refresh-cache.yml   # GitHub Actions: runs fetch-cache.js at 8am + 8pm UTC daily
```

All pages load `assets/data.js` then `assets/shared.js` via `<script>` tags before their own page script.

---

## Branding & Design

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0d1220` | Page background |
| `--bg2` | `#162241` (Navy) | Cards, nav |
| `--gold` / `--accent` | `#E0AA3E` | Primary accent, nav border |
| `--red` | `#E42E2C` | Alerts, reaches |
| `--green` | `#3ecf8e` | Positive values |

**Position colours (Sleeper palette):**
| Pos | Hex | CSS var |
|---|---|---|
| QB | `#D9658F` | `--qb` |
| RB | `#7ECFAD` | `--rb` |
| WR | `#52AEDD` | `--wr` |
| TE | `#E09550` | `--te` |
| Pick capital | `#9BAABB` | `--pick` |

**Fonts:** DM Sans (body) + DM Mono (values/numbers)  
**Logo:** Inlined as base64 in `shared.js` as `LOGO_DATA_URI` — injected into `<img id="nav-logo">` on every page  
**Light/dark theme:** follows `prefers-color-scheme` by default; toggled via `.light` class on `<html>`, manual choice persisted in `localStorage`

---

## Data Sources & Caching

| Source | What | How |
|---|---|---|
| **RosterAudit** | Player SF dynasty values | `loadRosterAudit(targetObj)` in shared.js |
| **FantasyCalc** | Player SF dynasty values (2QB, 12-team, half PPR) | `loadFantasyCalc(targetObj)` in shared.js |
| **Sleeper API** | Live rosters, league info, users, players, trades | Fetched in `season.js` and `fetch-cache.js` |

**Cache strategy:** `scripts/fetch-cache.js` runs via GitHub Actions twice daily and commits updated files to `cache/`. Pages load from `cache/*.json` first; if that fails they fall back to the live API directly.

**Pick values** are hardcoded in `data.js` as `PICK_SLOT_VALUES_2026` (2026 exact slot values) and `PICK_BASE_VALUES` (future pick tier baselines discounted by `PICK_YEAR_DISCOUNT`).

---

## data.js — Key Exports

```js
OWNER_INFO      // {1: {owner, team, logo}, ...} — roster ID 1–12 → owner + team + Sleeper logo URL
ROSTER_IDS      // {1: [sid, ...], ...} — static snapshot of rosters (for draft page value calc)
PLAYER_POS      // {sid: 'QB'|'RB'|'WR'|'TE'} — position lookup for all known players
PICKS           // 2026 rookie draft picks (48 picks, 4 rounds × 12 teams)
FUTURE_PICKS    // 2027–29 picks — 144 total, auto-generated from PICK_BASE_VALUES
PICK_SLOT_VALUES_2026  // {"1.01": 6085, "1.02": 5198, ...} — exact RA value per 2026 pick slot
PICK_BASE_VALUES       // {"1_early": 2400, "1_mid": 1650, ...} — future pick tier baselines
PICK_YEAR_DISCOUNT     // {2027: 1.0, 2028: 0.82, 2029: 0.67}
FC_PICK_VALUES  // {"FP_2027_1": 3034, ...} — FC round-average pick values for 2027–29
USERNAME_MAP    // Sleeper username → {owner, team}
LEAGUE_ID       // Sleeper league ID string
getPicksForRoster(rosterId)  // Filter FUTURE_PICKS by currentRoster
```

**PICKS array shape:**
```js
{pick, r, s, name, pos, team, roster, sid, adp, diff, owner}
// diff computed at load time: pick - adp (positive = fell past ADP = value)
```

**FUTURE_PICKS shape:**
```js
{id, year, round, slot, label, originalRoster, currentRoster, ra, fc}
// currentRoster defaults to slot number — update in data.js when trades happen
// originalRoster / currentRoster are slot numbers (1–12), NOT roster IDs
```

---

## shared.js — Key Exports

```js
// Formatting
fmtVal(v)               // 1234 → "1.2k", 0 → "—"
fmtDiff(d)              // ±N.N (for ADP diff display)
diffClass(d)            // 'dp' | 'dn' | 'dz' (CSS classes for diff colouring)
ratingInfo(d)           // {text, cls} — "Great value" / "Reach" etc.
pickRatingInfo(adpDiff, valDiff)  // {text, cls} — pick-specific rating; uses valDiff as primary signal
gradeInfo(avg)          // {g, cls} — "A+" / "B" etc.

// Images
sleeperImg(sid)         // CDN URL for player headshot
avatarImg(sid, cls)     // <img> HTML string with onerror fallback

// Data loaders (async, return {ok, source:'file'|'live'|'none'})
loadRosterAudit(targetObj)   // Writes RA SF values into targetObj[sid] = value
loadFantasyCalc(targetObj)   // Writes FC values into targetObj[sid] = value

// Sleeper resolution
resolveOwner(sleeperUser)    // Returns {owner, team} from USERNAME_MAP

// UI
openModal(sid)          // Opens player modal with RA/FC/blend values + links
closeModal()
toggleTheme()
initTabScroll()         // Wraps .tabs / .season-tabs with ‹/› scroll arrows (runs on DOMContentLoaded)

// Constants
POS_COL                 // {QB: '#D9658F', RB: '#7ECFAD', WR: '#52AEDD', TE: '#E09550'}
LOGO_DATA_URI           // Base64 PNG — inject into <img src="">
CACHE_TIMESTAMPS        // {ra, fc, sleeper} — _fetched_at timestamps from cache files
```

---

## season.html — State Object

```js
window.S = {
  league, users, rosters, players,  // from Sleeper API
  RA2,          // {sid: raValue} — populated by loadRosterAudit
  FC,           // {sid: fcValue} — populated by loadFantasyCalc
  valueSource,  // 'blend' | 'ra' | 'fc'
  weights,      // {ra: 50, fc: 50} — blend percentages
  rosterSort,   // active sort column for roster table
  allRosterRows,// flat array of all players with values
  needsView,    // 'cards' | 'table'
}
```

**Trade calculator state:**
```js
window.TC = {
  weights: {ra:50, fc:50},   // independent blend sliders within trade calc
  selected: {a: [], b: []},  // [{type:'player'|'pick', id, name, pos, ra, fc}]
  playerLists: {a: [], b: []},
}
```

**Trade database state:**
```js
window.TD = {
  loaded, loading,
  seasons,       // [{season, league_id, draft_id, slot_to_roster, trades, draft_picks}]
  tradedPicks,   // current traded_picks from Sleeper
  draftPickMap,  // {"season_round_slot": {pick_no, round, slot, player_id, ...}}
  rosterToSlot,  // {"2025": {rosterId: slotNum}, ...} — for pick resolution
}
```

---

## Pages & Tabs

### index.html
Hub with cards linking to all pages.

### draft.html — Tabs (2026 Rookie Draft)
| Tab | Description | Status |
|---|---|---|
| All picks | Full 48-pick table with ADP diff, RA/FC values, rating badges, filters | ✅ |
| Roster analysis | Cards per owner: roster value, draft grade, rookie value added, pos bars | ✅ |
| Needs & fills | Positional needs boards (bottom 4 per pos), fills boards, heatmap table | ✅ |
| Reaches & values | Biggest reaches + best value picks ranked by ADP diff | ✅ |
| Chart | Diverging bar chart: ADP diff per pick, sortable, RA value shown | ✅ |

### draft-2025.html — Tabs (2025 Rookie Draft retrospective)
Same structure as draft.html but uses `PICKS_2025` from `data-2025.js`. No ADP recorded — highlights and chart use player RA value vs pick slot RA value instead of ADP diff.

### season.html — Tabs
| Tab | Description | Status |
|---|---|---|
| Power Rankings | Cards with pos bars (QB/RB/WR/TE + picks capital), top players, grade, expandable; sortable by position or pick capital | ✅ |
| Rosters | Filterable table — all players with RA/FC/blend, sortable | ✅ |
| Team Needs | Positional needs boards + cards/table view; value source toggleable | ✅ |
| Trade Calculator | Team dropdowns, player + future pick lists, blend verdict | ✅ |
| Trade Database | Full Sleeper trade history with pick resolution (loaded lazily) | ✅ |
| Pick Board | Per-team tile grid showing acquired picks (green) and traded-away picks (red) | ✅ |
| Injuries | Live from Sleeper player data; IR/Out + QUES flagged by team | ✅ |
| Matchups | Not yet implemented | ⏳ |
| Heat Map | League-wide positional strength rankings (#1 = strongest) | ✅ |

### history.html — Tabs
| Tab | Description | Status |
|---|---|---|
| Teams | Animated bar chart of total roster value over time with date scrubber | ✅ |
| Players | Per-player value chart using local snapshots + FC historical API | ✅ |
| Trades | Delta line chart per trade (sideA − sideB over time, fixed ±6k scale); picks resolved to actual drafted players | ✅ |

---

## Conventions

- **No npm, no build step** — pure HTML/CSS/JS, CDN or inline only
- **Never break shared.js interface** — `loadRosterAudit`, `loadFantasyCalc`, `openModal`, `resolveOwner`, `POS_COL`, `LOGO_DATA_URI`
- **CSS:** shared styles → `assets/ukfl.css`; page-specific → `<style>` in that page's `<head>`
- **Data changes** — always update `season.html` and `data.js` together
- **Blend weights:** global blend (status bar buttons) affects Power Rankings, Rosters, Team Needs. Trade Calculator has its own independent blend sliders
- **Sleeper player data** (~5MB) only fetched on `season.html`; `draft.html` uses static `PLAYER_POS`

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
