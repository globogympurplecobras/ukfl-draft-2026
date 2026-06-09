// ── UKFL SHARED JS ──────────────────────────────────────────────────
// Utility functions shared across draft.html and season.html

// ── Tab scroll arrows ────────────────────────────────────────────────
// Wraps any .tabs, .season-tabs, or .top-nav in a .tab-scroll-wrap and
// adds left/right arrow buttons. Safe to call multiple times.
function initTabScroll() {
  // .top-nav is position:sticky so we can't wrap it — only handle inner tab bars
  const selectors = '.tabs:not(.tab-scroll-init), .season-tabs:not(.tab-scroll-init)';
  document.querySelectorAll(selectors).forEach(el => {
    el.classList.add('tab-scroll-init');

    // Wrap in a relative container (unless already wrapped)
    let wrap = el.parentElement;
    if (!wrap.classList.contains('tab-scroll-wrap')) {
      wrap = document.createElement('div');
      wrap.className = 'tab-scroll-wrap';
      el.parentNode.insertBefore(wrap, el);
      wrap.appendChild(el);
    }

    const btnL = document.createElement('button');
    const btnR = document.createElement('button');
    btnL.className = 'tab-nav-arrow left';
    btnR.className = 'tab-nav-arrow right';
    btnL.innerHTML = '&#8249;';
    btnR.innerHTML = '&#8250;';
    btnL.setAttribute('aria-label', 'Scroll tabs left');
    btnR.setAttribute('aria-label', 'Scroll tabs right');
    wrap.appendChild(btnL);
    wrap.appendChild(btnR);

    const STEP = 120;
    btnL.addEventListener('click', () => el.scrollBy({ left: -STEP, behavior: 'smooth' }));
    btnR.addEventListener('click', () => el.scrollBy({ left:  STEP, behavior: 'smooth' }));

    function update() {
      const atLeft  = el.scrollLeft <= 4;
      const atRight = el.scrollLeft >= el.scrollWidth - el.clientWidth - 4;
      wrap.classList.toggle('can-left',  !atLeft);
      wrap.classList.toggle('can-right', !atRight);
    }

    el.addEventListener('scroll', update, { passive: true });
    // Re-check after layout settles
    update();
    setTimeout(update, 300);
  });
}

document.addEventListener('DOMContentLoaded', initTabScroll);

// ── Value caches (populated by each page's loaders) ──
// Pages read from these; season.html writes S.RA2 / S.FC,
// draft.html writes RA. Shared functions read from both.
window.RA  = window.RA  || {};  // {sid: {sf: number}}  — draft page
window.S   = window.S   || {};  // season state object

// ── Cache timestamps (set by loaders, read by UI) ───────────────────
window.CACHE_TIMESTAMPS = { ra: null, fc: null, sleeper: null };

function _fmtAge(ts) {
  if (!ts) return '';
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 2)  return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return hrs === 1 ? '1h ago' : `${hrs}h ago`;
}

// ── Formatting ──────────────────────────────────────────────────────
function fmtVal(v) {
  if (!v || v === 0) return '—';
  if (v >= 1000) return (v / 1000).toFixed(1) + 'k';
  return v.toString();
}

function fmtDiff(d) {
  if (d === null) return '—';
  return (d > 0 ? '+' : '') + d.toFixed(1);
}

function diffClass(d) {
  if (d === null) return 'dz';
  return d >= 2 ? 'dp' : d <= -2 ? 'dn' : 'dz';
}

function ratingInfo(d) {
  if (d === null) return { text: 'No ADP', cls: 'b-noadp' };
  if (d >= 6)    return { text: 'Great value', cls: 'b-great' };
  if (d >= 2)    return { text: 'Value', cls: 'b-value' };
  if (d >= -1.5) return { text: 'Fair', cls: 'b-fair' };
  if (d >= -5)   return { text: 'Reach', cls: 'b-reach' };
  return { text: 'Big reach', cls: 'b-bigreach' };
}

// Combined pick rating using value diff (player RA - pick slot RA) as primary signal,
// falling back to ADP diff when value data isn't available.
function pickRatingInfo(adpDiff, valDiff) {
  if (valDiff !== null) {
    if (valDiff >= 400)  return { text: 'Great value', cls: 'b-great' };
    if (valDiff >= 75)   return { text: 'Value', cls: 'b-value' };
    if (valDiff >= -200) return { text: 'Fair', cls: 'b-fair' };
    if (valDiff >= -500) return { text: 'Reach', cls: 'b-reach' };
    return { text: 'Big reach', cls: 'b-bigreach' };
  }
  return ratingInfo(adpDiff);
}

function gradeInfo(avg) {
  if (avg === null) return { g: '?', cls: 'b-B' };
  if (avg >= 5)  return { g: 'A+', cls: 'b-Ap' };
  if (avg >= 2)  return { g: 'A',  cls: 'b-A' };
  if (avg >= 0)  return { g: 'B',  cls: 'b-B' };
  if (avg >= -3) return { g: 'C',  cls: 'b-C' };
  return { g: 'D', cls: 'b-D' };
}

// ── Sleeper images ───────────────────────────────────────────────────
// Generic player silhouette shown when Sleeper has no photo for a player yet.
// Uses onerror so it auto-upgrades to the real photo once Sleeper populates it.
const SILHOUETTE_URI = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Ccircle cx='20' cy='13' r='8' fill='%23556'/%3E%3Cellipse cx='20' cy='34' rx='14' ry='10' fill='%23556'/%3E%3C/svg%3E";

function sleeperImg(sid) {
  return 'https://sleepercdn.com/content/nfl/players/' + sid + '.jpg';
}
function avatarImg(sid, cls = 'player-avatar') {
  return `<img src="${sleeperImg(sid)}" class="${cls}" onerror="this.src=SILHOUETTE_URI" loading="lazy">`;
}

// ── Position colours (Sleeper defaults) ─────────────────────────────
const POS_COL = { QB: '#F06A27', RB: '#4DBF91', WR: '#60A8F0', TE: '#FAAC58' };

// ── Theme toggle ────────────────────────────────────────────────────
function applyTheme(isLight) {
  document.documentElement.classList.toggle('light', isLight);
  document.querySelectorAll('.theme-toggle').forEach(btn => {
    btn.textContent = isLight ? '☀️' : '🌙';
  });
}

function toggleTheme() {
  const isLight = !document.documentElement.classList.contains('light');
  applyTheme(isLight);
  // Explicit user choice overrides system preference
  localStorage.setItem('ukfl-theme', isLight ? 'light' : 'dark');
}

(function () {
  const stored = localStorage.getItem('ukfl-theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
  // Use stored preference if set; otherwise follow system
  const isLight = stored ? stored === 'light' : !prefersDark.matches;
  applyTheme(isLight);

  // Listen for system theme changes (only if user hasn't set a preference)
  prefersDark.addEventListener('change', e => {
    if (!localStorage.getItem('ukfl-theme')) {
      applyTheme(!e.matches);
    }
  });
})();

// ── Player modal ─────────────────────────────────────────────────────
function openModal(sid) {
  const state = window.S || {};
  const pd = state.players && state.players[sid];
  const draftPick = (window.PICKS || []).find(p => p.sid === sid);
  const name = pd ? pd.first_name + ' ' + pd.last_name : (draftPick?.name || 'Unknown Player');
  const pos  = pd?.position || draftPick?.pos || '?';
  const nflTeam = pd?.team || draftPick?.team || '—';

  document.getElementById('modal-name').textContent = name;

  // Position rank with space (e.g. "RB 3")
  const posRank = (window.getPosRank && window.getPosRank(sid)) || null;
  const posLabel = posRank ? pos + ' ' + posRank : pos;

  // UKFL team & pick info from draft data
  let ukflInfo = '';
  if (draftPick) {
    const ownerInfo = (window.OWNER_INFO || {})[draftPick.roster];
    const pickStr = draftPick.r + '.' + String(draftPick.s).padStart(2, '0');
    ukflInfo = (ownerInfo ? ownerInfo.team + ' · ' : '') + 'Pick ' + pickStr;
  }

  // UKFL owner lookup from live season rosters
  let ukflRosterInfo = '';
  if (!ukflInfo && state.rosters && state.rosters.length && state.users && state.users.length) {
    const ownerRoster = state.rosters.find(r => (r.players || []).includes(sid));
    if (ownerRoster) {
      const user = state.users.find(u => u.user_id === ownerRoster.owner_id);
      if (user) {
        const info = (window.resolveOwner || resolveOwner)(user);
        ukflRosterInfo = info.owner + ' · ' + info.team;
      }
    }
  }

  document.getElementById('modal-meta').innerHTML =
    '<span>' + posLabel + ' · ' + nflTeam + '</span>' +
    (ukflInfo ? '<br><span style="font-size:11px;color:var(--muted)">' + ukflInfo + '</span>' : '') +
    (ukflRosterInfo ? '<br><span style="font-size:11px;color:var(--muted)">' + ukflRosterInfo + '</span>' : '');

  const av = document.getElementById('modal-avatar');
  av.style.display = 'block';
  av.src = sleeperImg(sid);
  av.onerror = () => { av.src = SILHOUETTE_URI; av.onerror = null; };

  // Values: RA from either season state or draft page window.RA
  const ra = (state.RA2 && state.RA2[sid]) || (window.RA && window.RA[sid]?.sf) || 0;
  // FC: check season state, then draft page FC object
  const fc = (state.FC && state.FC[sid]) || (window.FC && window.FC[sid]) || 0;
  const raW = state.weights?.ra ?? 50;
  const fcW = state.weights?.fc ?? 50;
  const blend = ra && fc ? Math.round((ra * raW + fc * fcW) / 100) : (ra || fc);

  document.getElementById('modal-values').innerHTML =
    '<div class="mv-card"><div class="mv-source" style="color:var(--gold)">RosterAudit</div><div class="mv-val">' + fmtVal(ra) + '</div><div class="mv-sub">SF value</div></div>' +
    '<div class="mv-card"><div class="mv-source" style="color:var(--green)">FantasyCalc</div><div class="mv-val">' + fmtVal(fc) + '</div><div class="mv-sub">SF value</div></div>' +
    '<div class="mv-card"><div class="mv-source" style="color:var(--wr)">Blended</div><div class="mv-val">' + fmtVal(blend) + '</div><div class="mv-sub">RA ' + raW + '% / FC ' + fcW + '%</div></div>';

  document.getElementById('modal-links').innerHTML =
    '<a class="modal-link" href="https://keeptradecut.com/dynasty-rankings?search=' + encodeURIComponent(name) + '" target="_blank">↗ KeepTradeCut</a>' +
    '<a class="modal-link" href="https://fantasycalc.com/dynasty-rankings?search=' + encodeURIComponent(name) + '" target="_blank">↗ FantasyCalc</a>' +
    '<a class="modal-link" href="https://rosteraudit.com" target="_blank">↗ RosterAudit</a>';

  document.getElementById('player-modal').classList.add('open');
}

function closeModal() {
  document.getElementById('player-modal').classList.remove('open');
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

// ── Shared nav logo HTML ─────────────────────────────────────────────
const LOGO_DATA_URI = 'assets/logo.png';

// ── Value loaders ────────────────────────────────────────────────────
// Strategy: try the committed cache file first (fast, CDN-served, updated
// twice daily by GitHub Actions). Falls back to the live API if the file
// is missing or errors. Pass forceRefresh=true to skip the cache file.

async function loadRosterAudit(targetObj, forceRefresh = false) {
  // 1. Try committed cache file
  if (!forceRefresh) {
    try {
      const res = await fetch('/cache/ra.json');
      if (res.ok) {
        const json = await res.json();
        Object.entries(json.data || {}).forEach(([sid, val]) => {
          targetObj[sid] = val;
          if (window.RA) window.RA[sid] = { sf: val };
        });
        window.CACHE_TIMESTAMPS.ra = json._fetched_at || null;
        return { ok: true, source: 'file', fetchedAt: json._fetched_at };
      }
    } catch (_) { /* fall through to live */ }
  }

  // 2. Live API
  try {
    const res = await fetch('https://rosteraudit.com/wp-json/ra/v1/rankings/values?format_key=sf_ppr');
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    Object.entries(data).forEach(([sid, v]) => {
      const val = v.sf || v['1qb'] || 0;
      targetObj[sid] = val;
      if (window.RA) window.RA[sid] = { sf: val };
    });
    window.CACHE_TIMESTAMPS.ra = Date.now();
    return { ok: true, source: 'live' };
  } catch (e) {
    return { ok: false, source: 'none' };
  }
}

async function loadFantasyCalc(targetObj, forceRefresh = false) {
  // 1. Try committed cache file
  if (!forceRefresh) {
    try {
      const res = await fetch('/cache/fc.json');
      if (res.ok) {
        const json = await res.json();
        Object.entries(json.data || {}).forEach(([sid, val]) => { targetObj[sid] = val; });
        window.CACHE_TIMESTAMPS.fc = json._fetched_at || null;
        return { ok: true, source: 'file', fetchedAt: json._fetched_at };
      }
    } catch (_) { /* fall through to live */ }
  }

  // 2. Live API
  try {
    const res = await fetch('https://api.fantasycalc.com/values/current?isDynasty=true&numQbs=2&numTeams=12&ppr=0.5&includeAdp=false');
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    data.forEach(entry => {
      const sid = entry.player?.sleeperId?.toString();
      if (sid) targetObj[sid] = entry.value || 0;
    });
    window.CACHE_TIMESTAMPS.fc = Date.now();
    return { ok: true, source: 'live' };
  } catch (e) {
    return { ok: false, source: 'none' };
  }
}

// ── Resolve Sleeper username → owner info ────────────────────────────
function resolveOwner(user) {
  if (!user) return { owner: 'Unknown', team: 'Unknown' };
  const uname = (user.username || user.display_name || '').toLowerCase();
  if (USERNAME_MAP[uname]) return USERNAME_MAP[uname];
  const dname = (user.display_name || '').toLowerCase();
  if (USERNAME_MAP[dname]) return USERNAME_MAP[dname];
  const teamName = (user.metadata?.team_name || '').toLowerCase();
  if (TEAMNAME_MAP[teamName]) return TEAMNAME_MAP[teamName];
  return { owner: user.display_name || user.username || '?', team: user.metadata?.team_name || '?' };
}
