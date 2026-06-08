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

### Dropped / deferred

- ~~Export to PDF~~ — removed from scope
- ~~Notes/commentary~~ — per-pick or per-owner editable notes; dropped, unlikely to be used
- ~~Supabase backend~~ — no longer needed; all features achievable statically
