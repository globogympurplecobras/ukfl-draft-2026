// ── 2025 Draft page JS ─────────────────────────────────────────────
// Adapted from draft.js. Uses PICKS_2025 (no ADP data).
// Highlights/chart are based on player value vs pick slot RA, not ADP diff.
document.getElementById('nav-logo').src = LOGO_DATA_URI;


// ── State ──────────────────────────────────────────────────────────
window.RA = {};
window.FC = {};
const FC  = window.FC;

function getRAVal(sid)  { return window.RA[sid]?.sf || 0; }
function getFCVal(sid)  { return FC[sid] || 0; }

// ── Pick slot value (approximate — uses 2026 slot values as proxy) ──
function getPickSlotRA(round, slot) {
  const key = `${round}.${String(slot).padStart(2,'0')}`;
  return PICK_SLOT_VALUES_2026[key] || 0;
}

// valDiff: player RA vs slot RA
function pickValDiff(p) {
  const ra = getRAVal(p.sid);
  const slot = getPickSlotRA(p.r, p.s);
  return (ra && slot) ? ra - slot : null;
}

// ── Roster helpers ─────────────────────────────────────────────────
function getRosterPosValues(rid) {
  const ids = ROSTER_IDS[rid] || [];
  const pv = {QB:0,RB:0,WR:0,TE:0};
  ids.forEach(sid => {
    const pos = PLAYER_POS[sid]; const val = getRAVal(sid);
    if (pos && pv[pos] !== undefined) pv[pos] += val;
  });
  return pv;
}
function getRookiePosValues(rid) {
  const pv = {QB:0,RB:0,WR:0,TE:0};
  PICKS_2025.filter(p => p.roster === rid).forEach(p => { pv[p.pos] += getRAVal(p.sid); });
  return pv;
}
function rosterTotalValue(rid) {
  return (ROSTER_IDS[rid]||[]).reduce((s,sid) => s + getRAVal(sid), 0);
}
function rookieValueAdded(rid) {
  return PICKS_2025.filter(p=>p.roster===rid).reduce((s,p)=>s+getRAVal(p.sid),0);
}

// ── Summary cards ──────────────────────────────────────────────────
function buildSummary() {
  const totalRA = PICKS_2025.reduce((s,p)=>s+getRAVal(p.sid),0);
  const withVal = PICKS_2025.filter(p => { const d=pickValDiff(p); return d!==null; });
  const winners = withVal.filter(p=>pickValDiff(p)>0).length;
  const losers  = withVal.filter(p=>pickValDiff(p)<0).length;
  const avgRoi  = withVal.length ? withVal.reduce((s,p)=>s+getRAVal(p.sid),0) / withVal.reduce((s,p)=>s+getPickSlotRA(p.r,p.s),0) : null;

  document.getElementById('summary-cards').innerHTML = [
    {l:'Total picks',           v:48,                                            c:''},
    {l:'Total RA value added',  v:fmtVal(totalRA),                               c:'green'},
    {l:'Players > slot value',  v:winners,                                       c:'green'},
    {l:'Players < slot value',  v:losers,                                        c:'red'},
    {l:'Draft ROI (approx)',    v:avgRoi!==null?Math.round(avgRoi*100)+'%':'—',  c:avgRoi===null?'':(avgRoi>=1?'green':'red')},
  ].map(c=>`<div class="card"><div class="card-label">${c.l}</div><div class="card-value ${c.c}">${c.v}</div></div>`).join('');
}

// ── Pick row ───────────────────────────────────────────────────────
function pickRow(p, short=false) {
  const ra = getRAVal(p.sid);
  const raStr = ra ? fmtVal(ra) : '—';
  const raColor = ra ? ra>3000?'var(--green)':ra>1500?'var(--amber)':'var(--muted)' : 'var(--muted)';
  const posBadge = `<span class="badge b${p.pos}">${p.pos}</span>`;
  const slotVal = getPickSlotRA(p.r, p.s);
  const slotStr = slotVal ? fmtVal(slotVal) : '—';
  const valDiff = pickValDiff(p);
  const valDiffFmt = valDiff === null ? '—'
    : valDiff >= 0 ? '+' + fmtVal(Math.round(valDiff))
    : '−' + fmtVal(Math.abs(Math.round(valDiff)));
  const valDiffColor = valDiff === null ? 'var(--muted)' : valDiff >= 0 ? 'var(--green)' : 'var(--red)';
  const {text, cls} = valDiff === null
    ? {text:'—', cls:'b-noadp'}
    : valDiff >= 400  ? {text:'Big hit',    cls:'b-great'}
    : valDiff >= 75   ? {text:'Hit',         cls:'b-value'}
    : valDiff >= -200 ? {text:'Fair',        cls:'b-fair'}
    : valDiff >= -500 ? {text:'Slight miss', cls:'b-reach'}
    : {text:'Big miss', cls:'b-bigreach'};

  if (short) {
    // Value vs Slot table
    const ftShort = OWNER_INFO[p.roster]?.team || '';
    return `<tr>
      <td class="pn">${p.r}.${String(p.s).padStart(2,'0')}</td>
      <td><div class="avatar-cell">${avatarImg(p.sid)}<span class="pw" style="cursor:pointer" onclick="openModal('${p.sid}')">${p.name}</span></div></td>
      <td class="on">${p.owner}</td>
      <td style="color:var(--muted);font-size:12px">${ftShort}</td>
      <td>${posBadge}</td>
      <td style="color:var(--muted);font-size:12px">${p.team}</td>
      <td style="color:var(--muted);font-family:'DM Mono',monospace;font-size:12px">${slotStr}</td>
      <td style="color:${raColor};font-family:'DM Mono',monospace;font-size:12px">${raStr}</td>
      <td style="color:${valDiffColor};font-family:'DM Mono',monospace;font-size:12px">${valDiffFmt}</td></tr>`;
  }

  // All picks table: Pick | Player | Owner | Team | Pos | NFL | Slot Value | Player Value | Value Diff | Rating
  const fantasyTeam = OWNER_INFO[p.roster]?.team || '';
  return `<tr>
    <td class="pn">${p.r}.${String(p.s).padStart(2,'0')}</td>
    <td><div class="avatar-cell">${avatarImg(p.sid)}<span class="pw" style="cursor:pointer" onclick="openModal('${p.sid}')">${p.name}</span></div></td>
    <td class="on">${p.owner}</td>
    <td style="color:var(--muted);font-size:12px">${fantasyTeam}</td>
    <td>${posBadge}</td>
    <td style="color:var(--muted);font-size:12px">${p.team}</td>
    <td style="color:var(--muted);font-family:'DM Mono',monospace;font-size:12px">${slotStr}</td>
    <td style="color:${raColor};font-family:'DM Mono',monospace;font-size:12px">${raStr}</td>
    <td style="color:${valDiffColor};font-family:'DM Mono',monospace;font-size:12px">${valDiffFmt}</td>
    <td><span class="badge ${cls}">${text}</span></td></tr>`;
}

function filterPicks() {
  const owner = document.getElementById('f-owner').value;
  const pos   = document.getElementById('f-pos').value;
  const rnd   = document.getElementById('f-rnd').value;
  const srt   = document.getElementById('f-sort').value;
  let rows = PICKS_2025.filter(p =>
    (!owner||p.owner===owner) && (!pos||p.pos===pos) && (!rnd||p.r===+rnd)
  );
  if (srt==='value') rows = [...rows].sort((a,b)=>(pickValDiff(b)??-999999)-(pickValDiff(a)??-999999));
  else if (srt==='reach') rows = [...rows].sort((a,b)=>(pickValDiff(a)??999999)-(pickValDiff(b)??999999));
  else rows = [...rows].sort((a,b)=>a.pick-b.pick);
  document.getElementById('picks-body').innerHTML = rows.map(p=>pickRow(p)).join('');
}

function buildOwnerFilter() {
  const names = [...new Set(PICKS_2025.map(p=>p.owner))].sort();
  const sel = document.getElementById('f-owner');
  names.forEach(n => {
    const o = document.createElement('option'); o.value=n; o.textContent=n; sel.appendChild(o);
  });
}

// ── Roster cards ───────────────────────────────────────────────────
function buildRosterCards() {
  const srt = document.getElementById('f-roster-sort').value;
  let rids = Object.keys(OWNER_INFO).map(Number);
  if (srt==='strength') rids.sort((a,b)=>rosterTotalValue(b)-rosterTotalValue(a));
  else if (srt==='roi') {
    const roiOf = rid => {
      const picks = PICKS_2025.filter(p=>p.roster===rid);
      const slotTotal = picks.reduce((s,p) => s + getPickSlotRA(p.r, p.s), 0);
      if (!slotTotal) return -99;
      const rookieRA = picks.reduce((s,p) => s + getRAVal(p.sid), 0);
      return rookieRA / slotTotal;
    };
    rids.sort((a,b) => roiOf(b) - roiOf(a));
  } else rids.sort((a,b)=>OWNER_INFO[a].owner.localeCompare(OWNER_INFO[b].owner));

  const maxPosVal = {QB:0,RB:0,WR:0,TE:0};
  rids.forEach(rid => {
    const ex=getRosterPosValues(rid); const rk=getRookiePosValues(rid);
    ['QB','RB','WR','TE'].forEach(pos => { maxPosVal[pos]=Math.max(maxPosVal[pos],(ex[pos]||0)+(rk[pos]||0)); });
  });

  document.getElementById('roster-grid').innerHTML = rids.map(rid => {
    const info = OWNER_INFO[rid];
    const totalVal = rosterTotalValue(rid); const rookieVal = rookieValueAdded(rid);
    const picks    = PICKS_2025.filter(p=>p.roster===rid);
    const exPv     = getRosterPosValues(rid); const rkPv = getRookiePosValues(rid);
    const pickSlotTotal = picks.reduce((s,p) => s + getPickSlotRA(p.r, p.s), 0);
    const hasROI = pickSlotTotal > 0;
    const roi = hasROI ? rookieVal / pickSlotTotal : null;
    const roiPct = roi !== null ? Math.round(roi * 100) : null;
    const roiColor = roi===null?'var(--muted)':roi>=1.1?'var(--green)':roi>=0.85?'var(--muted2)':'var(--amber)';

    const posBars = ['QB','RB','WR','TE'].map(pos => {
      const exV=exPv[pos]||0; const rkV=rkPv[pos]||0; const maxV=maxPosVal[pos]||1;
      const exPct=Math.round(exV/maxV*100); const rkPct=Math.round(rkV/maxV*100);
      return `<div class="rc-pos-row">
        <span class="rc-pos-label">${pos}</span>
        <div class="rc-bar-wrap">
          <div class="rc-bar-fill" style="width:${exPct}%;background:${POS_COL[pos]};opacity:0.5"></div>
          <div class="rc-bar-rookie" style="left:${exPct}%;width:${rkPct}%;background:${POS_COL[pos]}"></div>
        </div>
        <span class="rc-count">${fmtVal(exV)}<span style="color:${rkV>0?POS_COL[pos]:'var(--muted)'};margin-left:2px">+${fmtVal(rkV)}</span></span>
      </div>`;
    }).join('');

    const rookieItems = picks.length ? picks.map(p => {
      const val = getRAVal(p.sid);
      const slotRA = getPickSlotRA(p.r, p.s);
      const valVsPick = (val && slotRA) ? val - slotRA : null;
      const valVsPickFmt = valVsPick === null ? '—'
        : valVsPick >= 0 ? '+' + fmtVal(Math.round(valVsPick))
        : '−' + fmtVal(Math.abs(Math.round(valVsPick)));
      const pickRoiColor = !slotRA||!val?'var(--muted)':val>=slotRA*1.1?'var(--green)':val>=slotRA*0.85?'var(--muted2)':'var(--amber)';
      const valVsColor = valVsPick===null?'var(--muted)':valVsPick>=0?'var(--green)':'var(--red)';
      return `<div class="rc-rookie-item">
        <span style="display:flex;align-items:center;gap:6px">
          ${avatarImg(p.sid,'player-avatar-sm')}
          <span><span class="badge b${p.pos}" style="font-size:9px;padding:1px 5px">${p.pos}</span> ${p.name}</span>
        </span>
        <span style="display:flex;gap:6px;align-items:center">
          ${slotRA?`<span style="color:var(--muted);font-family:'DM Mono',monospace;font-size:10px" title="Pick slot RA value (approx)">${fmtVal(slotRA)}→</span>`:''}
          ${val?`<span style="color:${pickRoiColor};font-family:'DM Mono',monospace;font-size:11px" title="Player RA value">${fmtVal(val)}</span>`:'<span style="color:var(--muted);font-size:11px">—</span>'}
          <span style="color:${valVsColor};font-family:'DM Mono',monospace;font-size:11px" title="Player value vs pick slot value">${valVsPickFmt}</span>
        </span>
      </div>`;
    }).join('') : '<div style="font-size:12px;color:var(--red)">⚠️ No picks made</div>';

    const logoHtml = info.logo ? `<img src="${info.logo}" class="team-logo-sm" onerror="this.style.display='none'" loading="lazy">` : '';
    return `<div class="roster-card">
      <div class="rc-header">
        <div style="display:flex;align-items:center;gap:8px">
          ${logoHtml}
          <div><div class="rc-name">${info.owner}</div><div class="rc-team">${info.team}</div></div>
        </div>
        <div style="text-align:right">
          ${hasROI ? `<div class="badge ${roi>=1.1?'badge-green':roi>=0.85?'badge-muted':'badge-amber'}" style="font-size:14px;padding:3px 10px">${roiPct}% ROI</div>` : ''}
        </div>
      </div>
      ${posBars}
      <div class="rc-strength">
        <span style="color:var(--muted)">Roster RA value: </span><span style="font-family:'DM Mono',monospace;color:var(--heading)">${fmtVal(totalVal)}</span>
        <span style="color:var(--muted);margin-left:10px">Rookies added: </span><span style="font-family:'DM Mono',monospace;color:var(--green)">+${fmtVal(rookieVal)}</span>
        ${hasROI ? `<span style="color:var(--muted);margin-left:10px">Slot cost: </span><span style="font-family:'DM Mono',monospace;color:var(--muted2)">${fmtVal(pickSlotTotal)}</span>
        <span style="color:var(--muted);margin-left:6px">→ ROI: </span><span style="font-family:'DM Mono',monospace;color:${roiColor};font-weight:600">${roiPct}%</span>` : ''}
      </div>
      <div class="rc-rookies">
        <div class="rc-rookie-label">2025 rookies · slot value → player RA · vs slot</div>
        ${rookieItems}
      </div>
    </div>`;
  }).join('');
}

// ── Needs & Fills ──────────────────────────────────────────────────
function buildNeeds() {
  const POSITIONS = ['QB','RB','WR','TE'];
  const rids = Object.keys(OWNER_INFO).map(Number);
  const n = rids.length;

  const teamPosVals = {};
  rids.forEach(rid => {
    const ex = getRosterPosValues(rid), rk = getRookiePosValues(rid);
    teamPosVals[rid] = {};
    POSITIONS.forEach(pos => teamPosVals[rid][pos] = (ex[pos]||0) + (rk[pos]||0));
  });

  const posRanked = {};
  POSITIONS.forEach(pos => {
    posRanked[pos] = [...rids].sort((a,b) => teamPosVals[a][pos] - teamPosVals[b][pos]);
  });

  const teamRank = {};
  rids.forEach(rid => {
    teamRank[rid] = {};
    POSITIONS.forEach(pos => teamRank[rid][pos] = posRanked[pos].indexOf(rid) + 1);
  });

  function rankBg(rank) {
    if (rank <= 3)  return 'rgba(239,68,68,0.18)';
    if (rank <= 6)  return 'rgba(245,158,11,0.14)';
    if (rank <= 9)  return 'rgba(148,163,184,0.06)';
    return                 'rgba(34,197,94,0.14)';
  }
  function rankCol(rank) {
    if (rank <= 3)  return 'var(--red)';
    if (rank <= 6)  return 'var(--amber)';
    if (rank <= 9)  return 'var(--muted2)';
    return                 'var(--green)';
  }

  const boardHtml = `<div class="nb-board">` + POSITIONS.map(pos => {
    const bottom4 = posRanked[pos].slice(0, 4);
    const rows = bottom4.map((rid, i) => {
      const rank = i + 1;
      const info = OWNER_INFO[rid];
      const val  = teamPosVals[rid][pos];
      const logoHtml = info.logo ? `<img src="${info.logo}" style="width:18px;height:18px;border-radius:3px;object-fit:cover;flex-shrink:0" onerror="this.style.display='none'">` : '';
      return `<div class="nb-row" style="background:${rankBg(rank)}">
        <span class="nb-rank" style="color:${rankCol(rank)}">#${rank}</span>
        ${logoHtml}
        <span class="nb-owner" style="color:${rankCol(rank)}">${info.owner}</span>
        <span class="nb-val">${fmtVal(val)}</span>
      </div>`;
    }).join('');
    return `<div class="nb-col">
      <div class="nb-col-header" style="color:${POS_COL[pos]};border-bottom:2px solid ${POS_COL[pos]}">${pos} needs</div>
      ${rows}
    </div>`;
  }).join('') + `</div>`;

  const fillsBoardHtml = `<div class="nb-board">` + POSITIONS.map(pos => {
    const byRookie = [...rids]
      .map(rid => ({ rid, val: getRookiePosValues(rid)[pos] || 0 }))
      .filter(t => t.val > 0)
      .sort((a,b) => b.val - a.val)
      .slice(0, 4);

    const rows = byRookie.length ? byRookie.map(({ rid, val }, i) => {
      const info = OWNER_INFO[rid];
      const rookies = PICKS_2025.filter(p => p.roster === rid && p.pos === pos);
      const logoHtml = info.logo ? `<img src="${info.logo}" style="width:18px;height:18px;border-radius:3px;object-fit:cover;flex-shrink:0" onerror="this.style.display='none'">` : '';
      const playerNames = rookies.map(p => p.name.split(' ').pop()).join(', ');
      return `<div class="nb-row nb-row-fill">
        <span class="nb-rank" style="color:var(--green)">${i + 1}</span>
        ${logoHtml}
        <span class="nb-owner" style="color:var(--heading)">${info.owner}</span>
        <span class="nb-val" style="color:var(--green)">+${fmtVal(val)}</span>
      </div>
      ${playerNames ? `<div class="nb-subrow">${playerNames}</div>` : ''}`;
    }).join('') : `<div style="padding:10px 12px;font-size:12px;color:var(--muted)">No picks at ${pos}</div>`;

    return `<div class="nb-col">
      <div class="nb-col-header" style="color:${POS_COL[pos]};border-bottom:2px solid ${POS_COL[pos]}">${pos} fills</div>
      ${rows}
    </div>`;
  }).join('') + `</div>`;

  const sortedRids = [...rids].sort((a,b) => {
    const sumA = POSITIONS.reduce((s,pos) => s + teamRank[a][pos], 0);
    const sumB = POSITIONS.reduce((s,pos) => s + teamRank[b][pos], 0);
    return sumA - sumB;
  });

  const headerCols = POSITIONS.map(pos =>
    `<th style="color:${POS_COL[pos]};padding:8px 14px;font-size:12px;font-weight:700;letter-spacing:0.05em">${pos}</th>`
  ).join('');

  const tableRows = sortedRids.map(rid => {
    const info = OWNER_INFO[rid];
    const logoHtml = info.logo ? `<img src="${info.logo}" style="width:20px;height:20px;border-radius:3px;object-fit:cover;vertical-align:middle;margin-right:6px" onerror="this.style.display='none'">` : '';
    const cells = POSITIONS.map(pos => {
      const rank = teamRank[rid][pos];
      const disp = n + 1 - rank;
      const bg  = disp <= 3 ? 'rgba(34,197,94,0.14)'   : disp <= 6 ? 'rgba(148,163,184,0.06)' : disp <= 9 ? 'rgba(245,158,11,0.14)' : 'rgba(239,68,68,0.18)';
      const col = disp <= 3 ? 'var(--green)'            : disp <= 6 ? 'var(--muted2)'           : disp <= 9 ? 'var(--amber)'           : 'var(--red)';
      return `<td style="background:${bg};color:${col};font-weight:600;text-align:center;padding:8px 10px;font-size:13px;font-variant-numeric:tabular-nums">${disp}</td>`;
    }).join('');
    return `<tr>
      <td style="padding:6px 12px;white-space:nowrap">
        ${logoHtml}<span style="font-size:13px;font-weight:500">${info.owner}</span>
        <span style="font-size:11px;color:var(--muted);margin-left:6px">${info.team}</span>
      </td>
      ${cells}
    </tr>`;
  }).join('');

  const hmHtml = `<div class="tbl-wrap">
    <table class="hm-table">
      <thead><tr>
        <th style="padding:8px 12px;font-size:12px;color:var(--muted);font-weight:500;text-align:left">Team</th>
        ${headerCols}
      </tr></thead>
      <tbody>${tableRows}</tbody>
    </table>
  </div>`;

  document.getElementById('needs-board').innerHTML  = boardHtml;
  document.getElementById('fills-board').innerHTML  = fillsBoardHtml;
  document.getElementById('heatmap').innerHTML      = hmHtml;
}

// ── Highlights (Value vs Slot) ─────────────────────────────────────
function buildHighlights() {
  const withVal = PICKS_2025.filter(p => pickValDiff(p) !== null);
  document.getElementById('values-body').innerHTML  = [...withVal].sort((a,b)=>pickValDiff(b)-pickValDiff(a)).filter(p=>pickValDiff(p)>0).map(p=>pickRow(p,true)).join('');
  document.getElementById('reaches-body').innerHTML = [...withVal].sort((a,b)=>pickValDiff(a)-pickValDiff(b)).filter(p=>pickValDiff(p)<0).map(p=>pickRow(p,true)).join('');
}

// ── Chart: value vs slot ────────────────────────────────────────────
function buildChart() {
  const srt = document.getElementById('chart-sort')?.value || 'pick';
  let rows = PICKS_2025.filter(p => getPickSlotRA(p.r, p.s) > 0);
  if      (srt === 'value') rows = [...rows].sort((a,b) => (pickValDiff(b)??-999999) - (pickValDiff(a)??-999999));
  else if (srt === 'reach') rows = [...rows].sort((a,b) => (pickValDiff(a)??999999) - (pickValDiff(b)??999999));
  else if (srt === 'ra')    rows = [...rows].sort((a,b) => getRAVal(b.sid) - getRAVal(a.sid));
  else                      rows = [...rows].sort((a,b) => a.pick - b.pick);

  const maxAbs = Math.max(...rows.map(p => Math.abs(pickValDiff(p) ?? 0)), 1);

  document.getElementById('diff-chart').innerHTML = rows.map(p => {
    const ra  = getRAVal(p.sid);
    const diff = pickValDiff(p) ?? 0;
    const pct = Math.round(Math.abs(diff) / maxAbs * 46);
    const isPos = diff >= 0;
    const col = isPos ? 'var(--green)' : 'var(--red)';
    const posBadge = `<span class="badge b${p.pos}" style="font-size:9px;padding:1px 5px">${p.pos}</span>`;
    const pickStr = `${p.r}.${String(p.s).padStart(2,'0')}`;
    const diffFmt = diff >= 0 ? '+' + fmtVal(Math.round(diff)) : '−' + fmtVal(Math.abs(Math.round(diff)));

    const barInner = isPos
      ? `<div style="width:50%;display:flex;justify-content:flex-end"></div><div style="width:50%;display:flex"><div style="width:${pct*2}%;max-width:100%;height:100%;background:${col};border-radius:0 3px 3px 0;transition:width .3s"></div></div>`
      : `<div style="width:50%;display:flex;justify-content:flex-end"><div style="width:${pct*2}%;max-width:100%;height:100%;background:${col};border-radius:3px 0 0 3px;transition:width .3s"></div></div><div style="width:50%"></div>`;

    return `<div class="dc-row" onclick="openModal('${p.sid}')">
      <span class="dc-pick">${pickStr}</span>
      <div class="dc-player">
        ${avatarImg(p.sid,'player-avatar-sm')}
        <span class="dc-name">${p.name}</span>
        ${posBadge}
        <span class="dc-owner">${p.owner}</span>
      </div>
      <div class="dc-bar-wrap">
        <div class="dc-center-line"></div>
        ${barInner}
      </div>
      <span class="dc-diff" style="color:${col}">${diffFmt}</span>
      <span class="dc-ra" style="color:${ra>3000?'var(--green)':ra>1000?'var(--amber)':'var(--muted)'}">${ra ? fmtVal(ra) : '—'}</span>
    </div>`;
  }).join('');
}

// ── Tab switching ──────────────────────────────────────────────────
function showTab(id, btn) {
  document.querySelectorAll('.tab-pane').forEach(el=>el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(el=>el.classList.remove('active'));
  document.getElementById('tab-'+id).classList.add('active');
  btn.classList.add('active');
}

// ── Load values ────────────────────────────────────────────────────
async function init() {
  const msg = document.getElementById('loading-msg');
  const raTarget = {};
  const fcTarget = {};

  msg.textContent = 'Loading RosterAudit values…';
  const raResult = await loadRosterAudit(raTarget);
  Object.entries(raTarget).forEach(([sid,v]) => { window.RA[sid] = {sf:v}; });

  msg.textContent = 'Loading FantasyCalc values…';
  await loadFantasyCalc(fcTarget);
  Object.assign(FC, fcTarget);

  const srcNote = (!raResult.ok) ? ' (no live values)' : (raResult.source==='cache' ? ' ✓ (cached)' : ' ✓');
  msg.textContent = 'Values loaded' + srcNote;
  setTimeout(() => document.getElementById('loading-bar').style.display='none', 1500);

  document.getElementById('app').style.display = 'block';
  buildOwnerFilter();
  filterPicks();
  buildRosterCards();
  buildNeeds();
  buildHighlights();
  buildChart();
}

init();
