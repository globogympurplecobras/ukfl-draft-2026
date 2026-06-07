# UKFL Dynasty Hub

**Live site:** https://ukfl.hollandtide.fyi  
**Repo:** GitHub Pages (static site)  
**League:** 12-team · Superflex · Half PPR · +0.5 rushing first downs  
**Sleeper League ID:** `1313849634820476928`

---

## File Structure

```
/
├── index.html          # Hub homepage — links to draft + season pages
├── draft.html          # 2026 Rookie Draft analyser
├── season.html         # In-Season Hub (power rankings, rosters, needs, trade calc)
├── assets/
│   ├── ukfl.css        # Shared stylesheet — all pages import this
│   ├── shared.js       # Shared utilities + LOGO_DATA_URI (base64 inline logo)
│   └── data.js         # Single source of truth: owners, rosters, picks, future picks
```

All pages load `assets/data.js` then `assets/shared.js` via `<script>` tags before their own inline script.

---

## Branding & Design

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0d1220` | Page background |
| `--bg2` | `#162241` (Navy) | Cards, nav |
| `--gold` / `--accent` | `#E0AA3E` | Primary accent, nav border |
| `--red` | `#E42E2C` | Alerts, reaches |
| `--green` | `#3ecf8e` | Positive values |

**Position colours (Sleeper defaults):**
| Pos | Hex | CSS var |
|---|---|---|
| QB | `#F06A27` | `--qb` |
| RB | `#4DBF91` | `--rb` |
| WR | `#60A8F0` | `--wr` |
| TE | `#FAAC58` | `--te` |

**Fonts:** DM Sans (body) + DM Mono (values/numbers)  
**Logo:** Inlined as base64 in `shared.js` as `LOGO_DATA_URI` — injected into `<img id="nav-logo">` on every page  
**Light/dark theme:** follows `prefers-color-scheme` by default; toggled via `.light` class on `<html>`, manual choice persisted in `localStorage`

---

## Data Sources

| Source | What | How |
|---|---|---|
| **RosterAudit** | Player SF dynasty values + future pick values | `loadRosterAudit(targetObj)` in shared.js |
| **FantasyCalc** | Player SF dynasty values (2QB, 12-team, half PPR) | `loadFantasyCalc(targetObj)` in shared.js |
| **Sleeper API** | Live rosters, league info, users | Fetched in `initSeason()` on season.html |

Both RA and FC fetches use **sessionStorage fallback caching** (1-hour TTL for RA). If a live fetch fails, the cached version is used automatically and the status bar shows "✓ cached".

**RA pick value keys** use the format `2027_1_early`, `2027_1_mid`, `2027_1_late`, `2027_2_early` etc. — these come from the same endpoint as player values. Slot 1–4 = early, 5–8 = mid, 9–12 = late.

---

## data.js — Key Exports

```js
OWNER_INFO      // {1: {owner, team}, ...} — roster ID 1–12 → owner name + team name
ROSTER_IDS      // {1: [sid, sid, ...], ...} — static snapshot of rosters (for draft page)
PLAYER_POS      // {sid: 'QB'|'RB'|'WR'|'TE'} — position lookup for all known players
PICKS           // 2026 rookie draft picks array (48 picks, 4 rounds × 12 teams)
FUTURE_PICKS    // 2027/28/29 picks — 144 total, defaulted to original owner
USERNAME_MAP    // Sleeper username → {owner, team} (for resolving live Sleeper data)
TEAMNAME_MAP    // Auto-built from USERNAME_MAP
LEAGUE_ID       // Sleeper league ID string
getPicksForRoster(rosterId)  // Helper: filter FUTURE_PICKS by currentRoster
```

**PICKS array shape:**
```js
{pick, r, round, s, slot, name, pos, team, roster, sid, adp, diff, owner}
```

**FUTURE_PICKS shape:**
```js
{id, year, round, slot, label, originalRoster, currentRoster, raKey, ra, fc}
// currentRoster defaults to originalRoster — update when trades are recorded
// ra populated at runtime by tcLoadPickValues() after RA fetch completes
```

---

## shared.js — Key Exports

```js
// Formatting
fmtVal(v)               // 1234 → "1.2k", 0 → "—"
fmtDiff(d)              // ±N.N (for ADP diff display)
diffClass(d)            // 'dp' | 'dn' | 'dz' (CSS classes for diff colouring)
ratingInfo(d)           // {text, cls} — "Great value" / "Reach" etc.
gradeInfo(avg)          // {g, cls} — "A+" / "B" etc.

// Images
sleeperImg(sid)         // CDN URL for player headshot
avatarImg(sid, cls)     // <img> HTML string with onerror fallback

// Data loaders (async, return {ok, source:'live'|'cache'|'none'})
loadRosterAudit(targetObj)   // Writes RA SF values into targetObj[sid] = value
loadFantasyCalc(targetObj)   // Writes FC values into targetObj[sid] = value

// Sleeper resolution
resolveOwner(sleeperUser)    // Returns {owner, team} from USERNAME_MAP

// UI
openModal(sid)          // Opens player modal with RA/FC/blend values + links
closeModal()
toggleTheme()

// Constants
POS_COL                 // {QB: '#F06A27', RB: '#4DBF91', WR: '#60A8F0', TE: '#FAAC58'}
LOGO_DATA_URI           // Base64 PNG — inject into <img src="">
```

---

## season.html — State Object

```js
window.S = {
  league, users, rosters, players,  // from Sleeper API
  RA2,      // {sid: raValue} — populated by loadRosterAudit
  FC,       // {sid: fcValue} — populated by loadFantasyCalc
  valueSource,   // 'blend' | 'ra' | 'fc'
  weights,       // {ra: 50, fc: 50} — blend slider percentages
  rosterSort,    // 'blend' | 'ra' | 'fc'
  allRosterRows, // flat array of all players with values, built by buildRosterRows()
  needsView,     // 'cards' | 'table'
}
```

**Trade calculator state:**
```js
window.TC = {
  weights: {ra:50, fc:50},   // independent blend sliders within the trade calc
  selected: {a: [], b: []},  // [{type:'player'|'pick', id, name, pos, ra, fc}]
  playerLists: {a: [], b: []},
}
```

---

## Pages & Tabs

### index.html
Simple hub with two cards linking to draft.html and season.html.

### draft.html — Tabs
| Tab | Description | Status |
|---|---|---|
| All picks | Full 48-pick table with ADP diff, RA/FC values, rating badges, owner filter | ✅ |
| Roster analysis | Cards per owner showing roster value, draft grade, rookie value added, pos bars | ✅ |
| Needs & fills | Table: pre/post-draft pos values, "Thin" threshold, needs addressed | ✅ |
| Reaches & values | Best value picks + biggest reaches ranked | ✅ |
| Positions | Summary by position, bar chart | ✅ |
| Chart | Scatter: pick# vs ADP, bubble size = RA value | ✅ |

### season.html — Tabs
| Tab | Description | Status |
|---|---|---|
| Power Rankings | Cards with pos bars, top 5 players, grade, expand on click | ✅ |
| Rosters | Filterable table — all players with RA/FC/blend, sort by any column | ✅ |
| Team Needs | Cards + table view, live Sleeper rosters, thin threshold = bottom 1/3 | ✅ |
| Trade Calculator | Team dropdowns, roster-filtered players, future picks 2027–29, blend verdict | ✅ |
| Trade Database | Coming soon (needs Supabase) | ⏳ |
| Injuries | Live roster scan — value lost to IR/Out by team, Questionable flagged | ✅ |
| Matchups | Coming soon | ⏳ |

---

## To-Do List

### No backend needed
- [x] **Team name column in Rosters table** — added Fantasy team column after Owner in season.html Rosters tab
- [x] **Team Needs readability** — non-thin bars now 70% opacity (`POS_COL + 'B3'`), thin bars `rgba(228,46,44,0.80)`; track background nudged to 8% white
- [x] **Value lost to injury** — `renderInjuries()` in season.html: flags IR/Out (definite) + Doubtful/Questionable (at risk), sorted by value lost, with stat cards
- [x] **Draft grade metric** — `getPickSlotRA(round, slot)` on draft.html; each roster card shows Pick cost + ROI %; per-pick displays slot value → player value with colour coding; new "Sort: Pick ROI" option
- [x] **Share link** — URL hash updated on tab switch and filter change on both pages; `restoreDraftHash()` / `restoreSeasonHash()` restore state on load

### No backend needed (future pages)
- [ ] **Historical rookie draft pages** — one page per past UKFL rookie draft, same model as `draft.html` (pick table, roster analysis, grades, ADP diff). Each year as a separate HTML file (`draft-2025.html`, `draft-2024.html` etc.) with a static `PICKS` snapshot in `data.js` or a per-year data file. Hub homepage updated to list all years.
- [ ] **Records & awards page** — static `records.html` showing past champions, season MVPs, UKFL end-of-season awards, notable records (most points in a week, biggest blowout, etc.). Data stored as a static object in a `records-data.js` file; no backend required.

### Needs Supabase backend
- [ ] **Trade database** — store all Sleeper league transactions; display with pick resolution (when a future pick is used, show the selected player)
- [ ] **Value over time / snapshots** — save roster value state at draft time + periodically; show change over time with grades
- [ ] **Notes/commentary per pick or owner** — editable, persisted

### Dropped / deferred
- ~~Export to PDF~~ — removed from scope

---

## Conventions for Claude

- **Always update both `season.html` and `data.js` together** when adding features that need new data
- **Never break the shared.js interface** — other pages depend on `loadRosterAudit`, `loadFantasyCalc`, `openModal`, `resolveOwner`, `POS_COL`, `LOGO_DATA_URI`
- **File paths in repo:** files live at root level as `index.html`, `draft.html`, `season.html`. Assets at `assets/ukfl.css`, `assets/shared.js`, `assets/data.js`
- **CSS goes in `ukfl.css`** for shared styles; page-specific styles go in a `<style>` block at the top of that page's `<head>`
- **No npm, no build step** — pure HTML/CSS/JS, everything loaded via CDN or inline
- **External CDNs allowed:** Google Fonts, Chart.js (`https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js`)
- **Sleeper player data** is huge (~5MB) — only fetched on season.html, not draft.html (draft uses the static `PLAYER_POS` lookup instead)
- **Blend weights:** global blend (status bar sliders) affects Power Rankings, Rosters, Team Needs. Trade Calculator has its own independent blend sliders (`TC.weights`)
- **Future picks `currentRoster`** defaults to `originalRoster` — update in data.js as trades are recorded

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

## Supabase Plan (when ready)

Planned tables:
- `trades` — league transactions with pick resolution
- `snapshots` — periodic roster value saves (draft day + weekly)
- `notes` — per-pick or per-owner commentary

When implementing: connect via the Supabase JS CDN client (`https://cdn.jsdelivr.net/npm/@supabase/supabase-js`), store the anon key in a `config.js` file (gitignored or public-safe anon key only).
