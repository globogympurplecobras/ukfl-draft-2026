// scripts/fetch-cache.js
// Fetches RA, FantasyCalc, and Sleeper APIs and writes cache JSON files.
// Run by GitHub Actions twice daily; also runnable locally with `node scripts/fetch-cache.js`.

const https = require('https');
const fs    = require('fs');
const path  = require('path');

const LEAGUE_ID = process.env.LEAGUE_ID || '1313849634820476928';
const CACHE_DIR = path.join(__dirname, '..', 'cache');
fs.mkdirSync(CACHE_DIR, { recursive: true });

function get(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'ukfl-cache-bot/1.0' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return resolve(get(res.headers.location));
      }
      if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        try { resolve(JSON.parse(Buffer.concat(chunks).toString())); }
        catch (e) { reject(new Error(`JSON parse error for ${url}: ${e.message}`)); }
      });
    });
    req.on('error', reject);
    req.setTimeout(30000, () => { req.destroy(new Error(`Timeout fetching ${url}`)); });
  });
}

function write(filename, payload) {
  const out = { _fetched_at: Date.now(), ...payload };
  fs.writeFileSync(path.join(CACHE_DIR, filename), JSON.stringify(out));
  console.log(`✓ ${filename} (${(JSON.stringify(out).length / 1024).toFixed(0)} KB)`);
}

async function main() {
  const results = { ok: [], failed: [] };

  // ── RosterAudit ──────────────────────────────────────────────────
  try {
    const raw = await get('https://rosteraudit.com/wp-json/ra/v1/rankings/values?format_key=sf_ppr');
    // Normalise: { sleeperId: value } — RA returns { sid: { sf, '1qb', ... } }
    const data = {};
    for (const [sid, v] of Object.entries(raw)) {
      data[sid] = v.sf || v['1qb'] || 0;
    }
    write('ra.json', { data });
    results.ok.push('RosterAudit');
  } catch (e) {
    console.error('✗ RosterAudit:', e.message);
    results.failed.push('RosterAudit');
  }

  // ── FantasyCalc ──────────────────────────────────────────────────
  try {
    const raw = await get('https://api.fantasycalc.com/values/current?isDynasty=true&numQbs=2&numTeams=12&ppr=0.5&includeAdp=false');
    const data = {};
    for (const entry of raw) {
      const sid = entry.player?.sleeperId?.toString();
      if (sid) data[sid] = entry.value || 0;
    }
    write('fc.json', { data });
    results.ok.push('FantasyCalc');
  } catch (e) {
    console.error('✗ FantasyCalc:', e.message);
    results.failed.push('FantasyCalc');
  }

  // ── Sleeper: league + users + rosters (small, changes with trades) ─
  try {
    const [league, users, rosters] = await Promise.all([
      get(`https://api.sleeper.app/v1/league/${LEAGUE_ID}`),
      get(`https://api.sleeper.app/v1/league/${LEAGUE_ID}/users`),
      get(`https://api.sleeper.app/v1/league/${LEAGUE_ID}/rosters`),
    ]);
    write('sleeper-league.json', { league, users, rosters });
    results.ok.push('Sleeper league/users/rosters');
  } catch (e) {
    console.error('✗ Sleeper league:', e.message);
    results.failed.push('Sleeper league');
  }

  // ── Sleeper: all NFL players (large, changes slowly) ────────────
  try {
    const players = await get('https://api.sleeper.app/v1/players/nfl');
    write('sleeper-players.json', { data: players });
    results.ok.push('Sleeper players');
  } catch (e) {
    console.error('✗ Sleeper players:', e.message);
    results.failed.push('Sleeper players');
  }

  // ── Sleeper: full trade history + traded picks ────────────────────
  try {
    // Walk the previous_league_id chain to collect all historical season IDs.
    // Cap at 10 seasons for safety.
    const leagueChain = [];
    let lid = LEAGUE_ID;
    while (lid && leagueChain.length < 10) {
      const lg = await get(`https://api.sleeper.app/v1/league/${lid}`);
      leagueChain.push({ id: lid, season: lg.season, draftId: lg.draft_id, previousId: lg.previous_league_id });
      lid = lg.previous_league_id || null;
    }
    console.log(`  League chain: ${leagueChain.map(l => l.season).join(' → ')}`);

    // For each season fetch trade transactions week by week (weeks 1–20).
    // Break early only after 5 consecutive empty weeks to handle mid-season gaps.
    const seasons = [];
    for (const { id, season, draftId } of leagueChain) {
      const trades = [];
      let emptyStreak = 0;
      for (let week = 1; week <= 20; week++) {
        let txns;
        try {
          txns = await get(`https://api.sleeper.app/v1/league/${id}/transactions/${week}`);
        } catch (_) {
          if (++emptyStreak >= 5) break;
          continue;
        }
        if (!Array.isArray(txns) || !txns.length) {
          if (++emptyStreak >= 5) break;
          continue;
        }
        emptyStreak = 0;
        for (const t of txns) {
          if (t.type === 'trade' && t.status === 'complete') {
            trades.push({ ...t, _week: week });
          }
        }
      }

      // Fetch rookie draft info (for slot_to_roster_id) and picks.
      // slot_to_roster_id maps draft slot (1–12) → roster_id of the original owner.
      let draftPicks = [];
      let slotToRoster = {}; // { "1": rosterId, "2": rosterId, ... }
      if (draftId) {
        try {
          const [draftInfo, rawPicks] = await Promise.all([
            get(`https://api.sleeper.app/v1/draft/${draftId}`),
            get(`https://api.sleeper.app/v1/draft/${draftId}/picks`),
          ]);
          slotToRoster = draftInfo.slot_to_roster_id || {};
          if (Array.isArray(rawPicks)) {
            draftPicks = rawPicks.map(p => ({
              pick_no:    p.pick_no,
              round:      p.round,
              draft_slot: p.draft_slot,
              player_id:  p.player_id,
              roster_id:  p.roster_id,    // who actually made the pick
              player_name: p.metadata ? `${p.metadata.first_name || ''} ${p.metadata.last_name || ''}`.trim() : null,
              pos:         p.metadata?.position || null,
            }));
          }
        } catch (e) {
          console.warn(`  ⚠ Draft info/picks for ${season} failed: ${e.message}`);
        }
      }

      console.log(`  Season ${season}: ${trades.length} trades, ${draftPicks.length} draft picks`);
      seasons.push({ season, league_id: id, draft_id: draftId || null, trades, draft_picks: draftPicks, slot_to_roster: slotToRoster });
    }

    // Current league's traded picks — shows final state of all future pick ownership.
    const tradedPicks = await get(`https://api.sleeper.app/v1/league/${LEAGUE_ID}/traded_picks`);

    write('trades.json', { seasons, traded_picks: tradedPicks });
    results.ok.push('Sleeper trades');
  } catch (e) {
    console.error('✗ Sleeper trades:', e.message);
    results.failed.push('Sleeper trades');
  }

  // ── Snapshots: append timestamped roster/player value snapshot ──────
  // Reads ra.json (just written above) and sleeper-league.json to build a
  // roster-level value snapshot. Appended to cache/snapshots.json, which
  // grows over time and is used by history.html for trend charts.
  try {
    const snapshotFile = path.join(CACHE_DIR, 'snapshots.json');
    const existing = fs.existsSync(snapshotFile)
      ? JSON.parse(fs.readFileSync(snapshotFile, 'utf8'))
      : { snapshots: [] };

    // Load the freshly written ra.json for player values
    const raRaw = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'ra.json'), 'utf8'));
    const raData = raRaw.data || {};

    // Load fc.json for FC values
    const fcRaw = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'fc.json'), 'utf8'));
    const fcData = fcRaw.data || {};

    // Load sleeper-league.json for roster composition
    const leagueRaw = JSON.parse(fs.readFileSync(path.join(CACHE_DIR, 'sleeper-league.json'), 'utf8'));
    const rosters = leagueRaw.rosters || [];

    const dateStr = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

    // Build per-roster value breakdown
    const rosterSnapshot = {};
    for (const roster of rosters) {
      const rid = roster.roster_id;
      const players = roster.players || [];
      const posVals = { QB: 0, RB: 0, WR: 0, TE: 0 };
      let total = 0;

      // We need PLAYER_POS — inlined from data.js at build time.
      // Rather than import data.js (browser-only module), we read it via regex.
      // This is handled below after we load PLAYER_POS.
      rosterSnapshot[rid] = { players, posVals, total };
    }

    // Extract PLAYER_POS from data.js via a simple eval in a sandboxed context
    const dataJs = fs.readFileSync(path.join(__dirname, '..', 'assets', 'data.js'), 'utf8');
    const playerPosMatch = dataJs.match(/const PLAYER_POS\s*=\s*(\{[\s\S]*?\});/);
    let PLAYER_POS = {};
    if (playerPosMatch) {
      try { PLAYER_POS = eval('(' + playerPosMatch[1] + ')'); } catch(_) {}
    }

    // Re-compute with position data
    const rosterData = {};
    for (const roster of rosters) {
      const rid = roster.roster_id;
      const players = roster.players || [];
      const posVals = { QB: 0, RB: 0, WR: 0, TE: 0 };
      let total = 0;
      for (const sid of players) {
        const val = raData[sid] || 0;
        const pos = PLAYER_POS[sid];
        if (pos && posVals[pos] !== undefined) posVals[pos] += val;
        total += val;
      }
      rosterData[rid] = { total, ...posVals };
    }

    // Build per-player snapshot (only players currently on rosters)
    const allPlayerSids = [...new Set(rosters.flatMap(r => r.players || []))];
    const playerData = {};
    for (const sid of allPlayerSids) {
      playerData[sid] = { ra: raData[sid] || 0, fc: fcData[sid] || 0 };
    }

    const snapshot = {
      date: dateStr,
      ts: Date.now(),
      rosters: rosterData,
      players: playerData,
    };

    // Avoid duplicate snapshots on same day (overwrite if same date exists)
    const idx = existing.snapshots.findIndex(s => s.date === dateStr);
    if (idx >= 0) {
      existing.snapshots[idx] = snapshot;
      console.log(`✓ snapshots.json (updated today's snapshot for ${dateStr})`);
    } else {
      existing.snapshots.push(snapshot);
      console.log(`✓ snapshots.json (appended snapshot for ${dateStr}, total: ${existing.snapshots.length})`);
    }

    fs.writeFileSync(snapshotFile, JSON.stringify(existing));
    results.ok.push('Snapshots');
  } catch (e) {
    console.error('✗ Snapshots:', e.message);
    results.failed.push('Snapshots');
  }

  console.log(`\nDone. OK: ${results.ok.join(', ')}${results.failed.length ? ' | Failed: ' + results.failed.join(', ') : ''}`);
  if (results.failed.length) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });
