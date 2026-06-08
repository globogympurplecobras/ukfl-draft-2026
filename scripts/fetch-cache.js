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

  console.log(`\nDone. OK: ${results.ok.join(', ')}${results.failed.length ? ' | Failed: ' + results.failed.join(', ') : ''}`);
  if (results.failed.length) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });
