// ── Draft page JS ──────────────────────────────────────────────────
document.getElementById('nav-logo').src = LOGO_DATA_URI;

// ── State ──────────────────────────────────────────────────────────
window.RA = {};   // {sid: {sf: number}}
window.FC = {};   // {sid: number} — also on window so shared modal can read it
const FC  = window.FC;

function getRAVal(sid)  { return window.RA[sid]?.sf || 0; }
function getFCVal(sid)  { return FC[sid] || 0; }

// ── Pick slot RA value ─────────────────────────────────────────────
// Returns RA's exact published value for a given 2026 pick slot.
function getPickSlotRA(round, slot) {
  const key = `${round}.${String(slot).padStart(2,'0')}`;
  return PICK_SLOT_VALUES_2026[key] || 0;
}
function anyPickSlotValues() { return true; }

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
  PICKS.filter(p => p.roster === rid).forEach(p => { pv[p.pos] += getRAVal(p.sid); });
  return pv;
}
function rosterTotalValue(rid) {
  return (ROSTER_IDS[rid]||[]).reduce((s,sid) => s + getRAVal(sid), 0);
}
function rookieValueAdded(rid) {
  return PICKS.filter(p=>p.roster===rid).reduce((s,p)=>s+getRAVal(p.sid),0);
}
function rosterAvgDiff(rid) {
  const picks = PICKS.filter(p=>p.roster===rid&&p.diff!==null);
  if (!picks.length) return null;
  return Math.round(picks.reduce((s,p)=>s+p.diff,0)/picks.length*10)/10;
}

// ── Summary cards ──────────────────────────────────────────────────
// ── Positional rank helper (draft page) ─────────────────────────────
window.getPosRank = function(sid) {
  if (!window.PICKS) return null;
  const player = PICKS.find(p => p.sid === sid);
  if (!player) return null;
  const pos = player.pos;
  const sorted = PICKS.filter(p => p.pos === pos)
    .sort((a,b) => (a.adp!==null?a.adp:999) - (b.adp!==null?b.adp:999));
  const idx = sorted.findIndex(p => p.sid === sid);
  return idx >= 0 ? idx + 1 : null;
};


function buildSummary() {
  const w = PICKS.filter(p=>p.diff!==null);
  const avg = w.reduce((s,p)=>s+p.diff,0)/w.length;
  const reaches = w.filter(p=>p.diff<=-5).length;
  const values  = w.filter(p=>p.diff>=6).length;
  const totalRA = PICKS.reduce((s,p)=>s+getRAVal(p.sid),0);
  document.getElementById('summary-cards').innerHTML = [
    {l:'Total picks',       v:48,                                    c:''},
    {l:'With ADP data',     v:w.length,                              c:''},
    {l:'League avg diff',   v:(avg>=0?'+':'')+avg.toFixed(1),        c:avg>=0?'green':'red'},
    {l:'Big reaches',       v:reaches,                               c:'red'},
    {l:'Great value picks', v:values,                                c:'green'},
    {l:'Total RA added',    v:fmtVal(totalRA),                       c:'green'},
  ].map(c=>`<div class="card"><div class="card-label">${c.l}</div><div class="card-value ${c.c}">${c.v}</div></div>`).join('');
}

// ── Pick row ───────────────────────────────────────────────────────
function pickRow(p, short=false) {
  const {text,cls} = ratingInfo(p.diff);
  const ra = getRAVal(p.sid); const fc = getFCVal(p.sid);
  const raStr = ra ? fmtVal(ra) : '—';
  const raColor = ra ? ra>3000?'var(--green)':ra>1500?'var(--amber)':'var(--muted)' : 'var(--muted)';
  const posRank = window.getPosRank && window.getPosRank(p.sid);
  const posBadge = `<span class="badge b${p.pos}">${p.pos}${posRank ? ' ' + posRank : ''}</span>`;

  if (short) {
    // Highlights table: Pick | Player | Pos | NFL | ADP | Diff | RA value | Owner
    return `<tr>
      <td class="pn">${p.r}.${String(p.s).padStart(2,'0')}</td>
      <td><div class="avatar-cell">${avatarImg(p.sid)}<span class="pw" style="cursor:pointer" onclick="openModal('${p.sid}')">${p.name}</span></div></td>
      <td>${posBadge}</td>
      <td style="color:var(--muted);font-size:12px">${p.team}</td>
      <td class="av">${p.adp!==null?p.adp.toFixed(1):'—'}</td>
      <td class="${diffClass(p.diff)}">${fmtDiff(p.diff)}</td>
      <td style="color:${raColor};font-family:'DM Mono',monospace;font-size:12px">${raStr}</td>
      <td class="on">${p.owner}</td></tr>`;
  }

  // All picks table: Pick | Player | Owner | Pos | ADP | ADP Diff | Pick Value | Player Value | Value Diff | Rating
  const pickVal = getPickSlotRA(p.r, p.s);
  const pickValStr = pickVal ? fmtVal(pickVal) : '—';
  const valDiff = (ra && pickVal) ? ra - pickVal : null;
  const valDiffDisplay = valDiff !== null ? (valDiff >= 0 ? '+' : '-') + fmtVal(Math.abs(Math.round(valDiff))) : '—';
  const valDiffColor = valDiff === null ? 'var(--muted)' : valDiff >= 0 ? 'var(--green)' : 'var(--red)';

  return `<tr>
    <td class="pn">${p.r}.${String(p.s).padStart(2,'0')}</td>
    <td><div class="avatar-cell">${avatarImg(p.sid)}<span class="pw" style="cursor:pointer" onclick="openModal('${p.sid}')">${p.name}</span></div></td>
    <td class="on">${p.owner}</td>
    <td>${posBadge}</td>
    <td class="av">${p.adp!==null?p.adp.toFixed(1):'—'}</td>
    <td class="${diffClass(p.diff)}">${fmtDiff(p.diff)}</td>
    <td style="color:var(--muted);font-family:'DM Mono',monospace;font-size:12px">${pickValStr}</td>
    <td style="color:${raColor};font-family:'DM Mono',monospace;font-size:12px">${raStr}</td>
    <td style="color:${valDiffColor};font-family:'DM Mono',monospace;font-size:12px">${valDiffDisplay}</td>
    <td><span class="badge ${cls}">${text}</span></td></tr>`;
}

function filterPicks() {
  const owner = document.getElementById('f-owner').value;
  const pos   = document.getElementById('f-pos').value;
  const rnd   = document.getElementById('f-rnd').value;
  const srt   = document.getElementById('f-sort').value;
  let rows = PICKS.filter(p =>
    (!owner||p.owner===owner) && (!pos||p.pos===pos) && (!rnd||p.r===+rnd)
  );
  if (srt==='value') rows = [...rows].sort((a,b)=>(b.diff??-999)-(a.diff??-999));
  else if (srt==='reach') rows = [...rows].sort((a,b)=>(a.diff??999)-(b.diff??999));
  else rows = [...rows].sort((a,b)=>a.pick-b.pick);
  document.getElementById('picks-body').innerHTML = rows.map(p=>pickRow(p)).join('');
  updateDraftHash();
}

function buildOwnerFilter() {
  const names = [...new Set(PICKS.map(p=>p.owner))].sort();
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
  else if (srt==='grade') rids.sort((a,b)=>(rosterAvgDiff(b)??-99)-(rosterAvgDiff(a)??-99));
  else if (srt==='roi') {
    const roiOf = rid => {
      const picks = PICKS.filter(p=>p.roster===rid);
      const slotTotal = picks.reduce((s,p) => s + getPickSlotRA(p.r, p.s), 0);
      if (!slotTotal) return rosterAvgDiff(rid) ?? -99;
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

  updateDraftHash();
  document.getElementById('roster-grid').innerHTML = rids.map(rid => {
    const info = OWNER_INFO[rid];
    const avg  = rosterAvgDiff(rid);
    const {g,cls} = gradeInfo(avg);
    const totalVal = rosterTotalValue(rid); const rookieVal = rookieValueAdded(rid);
    const picks    = PICKS.filter(p=>p.roster===rid);
    const exPv     = getRosterPosValues(rid); const rkPv = getRookiePosValues(rid);
    const avgStr   = avg!==null?(avg>=0?'+':'')+avg.toFixed(1):'—';
    const gradeColor = avg===null?'var(--muted)':avg>=2?'var(--green)':avg<=-2?'var(--red)':'var(--amber)';
    // Pick ROI: compare total player RA value vs total RA value of pick slots used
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
      const valVsPickStr = valVsPick !== null
        ? (valVsPick >= 0 ? '+' : '') + fmtVal(Math.abs(Math.round(valVsPick))) + (valVsPick < 0 ? '' : '')
        : '—';
      // Correct sign display: +X if player > slot, -X if player < slot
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
          ${slotRA?`<span style="color:var(--muted);font-family:'DM Mono',monospace;font-size:10px" title="Pick slot RA value">${fmtVal(slotRA)}→</span>`:''}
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
          <div class="badge ${cls}" style="font-size:14px;padding:3px 10px">${g}</div>
          <div style="font-size:11px;color:${gradeColor};font-family:'DM Mono',monospace;margin-top:3px"
               title="Average ADP diff for this team's picks. Positive = players fell past consensus ADP (value). Negative = players were taken ahead of ADP (reaches).">${avgStr} avg ADP diff</div>
        </div>
      </div>
      ${posBars}
      <div class="rc-strength">
        <span style="color:var(--muted)">Roster RA value: </span><span style="font-family:'DM Mono',monospace;color:var(--heading)">${fmtVal(totalVal)}</span>
        <span style="color:var(--muted);margin-left:10px">Rookies added: </span><span style="font-family:'DM Mono',monospace;color:var(--green)">+${fmtVal(rookieVal)}</span>
        ${hasROI ? `<span style="color:var(--muted);margin-left:10px">Pick cost: </span><span style="font-family:'DM Mono',monospace;color:var(--muted2)">${fmtVal(pickSlotTotal)}</span>
        <span style="color:var(--muted);margin-left:6px">→ ROI: </span><span style="font-family:'DM Mono',monospace;color:${roiColor};font-weight:600">${roiPct}%</span>` : ''}
      </div>
      <div class="rc-rookies">
        <div class="rc-rookie-label">2026 rookies · slot value → player RA · vs slot</div>
        ${rookieItems}
      </div>
    </div>`;
  }).join('');
}

// ── Needs cards ────────────────────────────────────────────────────
function buildNeeds() {
  const allPosVals = {QB:[],RB:[],WR:[],TE:[]};
  Object.keys(OWNER_INFO).map(Number).forEach(rid => {
    const ex=getRosterPosValues(rid); const rk=getRookiePosValues(rid);
    ['QB','RB','WR','TE'].forEach(pos => allPosVals[pos].push((ex[pos]||0)+(rk[pos]||0)));
  });
  const thinThresh = {};
  ['QB','RB','WR','TE'].forEach(pos => {
    const sorted = [...allPosVals[pos]].sort((a,b)=>a-b);
    thinThresh[pos] = sorted[Math.floor(sorted.length/3)];
  });
  const maxPosVal = {};
  ['QB','RB','WR','TE'].forEach(pos => maxPosVal[pos] = Math.max(...allPosVals[pos]) || 1);

  const rids = Object.keys(OWNER_INFO).map(Number).sort((a,b) => {
    const thin = rid => ['QB','RB','WR','TE'].filter(pos => {
      const ex=getRosterPosValues(rid); const rk=getRookiePosValues(rid);
      return (ex[pos]||0)+(rk[pos]||0) <= thinThresh[pos];
    }).length;
    return thin(b)-thin(a);
  });

  document.getElementById('needs-grid').innerHTML = rids.map(rid => {
    const info = OWNER_INFO[rid];
    const exPv = getRosterPosValues(rid); const rkPv = getRookiePosValues(rid);
    const filled    = ['QB','RB','WR','TE'].filter(pos => (exPv[pos]||0)<=thinThresh[pos] && ((exPv[pos]||0)+(rkPv[pos]||0))>thinThresh[pos]);
    const stillThin = ['QB','RB','WR','TE'].filter(pos => ((exPv[pos]||0)+(rkPv[pos]||0))<=thinThresh[pos]);

    const logoHtml = info.logo ? `<img src="${info.logo}" class="team-logo-sm" onerror="this.style.display='none'" loading="lazy">` : '';

    const posBars = ['QB','RB','WR','TE'].map(pos => {
      const exV=exPv[pos]||0; const rkV=rkPv[pos]||0; const afterV=exV+rkV;
      const max=maxPosVal[pos];
      const exPct=Math.round(exV/max*100);
      const rkPct=Math.round(rkV/max*100);
      const threshPct=Math.round(thinThresh[pos]/max*100);
      const isThin=afterV<=thinThresh[pos];
      const col=POS_COL[pos];
      const valColor=isThin?'var(--red)':'var(--muted)';
      return `<div class="nc-pos-row">
        <span class="nc-pos-label" style="color:${col}">${pos}</span>
        <div class="nc-bar-track">
          <div class="nc-bar-fill" style="left:0;width:${exPct}%;background:${col};opacity:0.35"></div>
          <div class="nc-bar-fill" style="left:${exPct}%;width:${rkPct}%;background:${col}"></div>
          <div style="position:absolute;left:${threshPct}%;top:0;bottom:0;width:2px;background:rgba(255,255,255,0.25);border-radius:1px" title="Thin threshold"></div>
        </div>
        <span class="nc-val-label" style="color:${valColor}">${fmtVal(afterV)}${isThin?' ⚠':''}</span>
      </div>`;
    }).join('');

    const badges = [
      ...filled.map(p=>`<span class="nc-alert ok">${p} ✓ filled</span>`),
      ...stillThin.map(p=>`<span class="nc-alert thin">${p} ⚠ thin</span>`),
    ];
    if (!filled.length && !stillThin.length) badges.push(`<span class="nc-alert ok">No needs</span>`);

    return `<div class="needs-card">
      <div class="nc-header">
        <div style="display:flex;align-items:center;gap:8px">
          ${logoHtml}
          <div><div class="nc-owner">${info.owner}</div><div class="nc-team">${info.team}</div></div>
        </div>
      </div>
      ${posBars}
      <div class="nc-summary">${badges.join('')}</div>
    </div>`;
  }).join('');
}

// ── Highlights ─────────────────────────────────────────────────────
function buildHighlights() {
  const w = PICKS.filter(p=>p.diff!==null);
  document.getElementById('reaches-body').innerHTML = [...w].sort((a,b)=>a.diff-b.diff).filter(p=>p.diff<-1.5).map(p=>pickRow(p,true)).join('');
  document.getElementById('values-body').innerHTML  = [...w].sort((a,b)=>b.diff-a.diff).filter(p=>p.diff>1.5).map(p=>pickRow(p,true)).join('');
}

// ── Diff bar chart (replaces scatter) ──────────────────────────────
function buildChart() {
  const srt = document.getElementById('chart-sort')?.value || 'pick';
  let rows = PICKS.filter(p => p.diff !== null);
  if      (srt === 'value') rows = [...rows].sort((a,b) => b.diff - a.diff);
  else if (srt === 'reach') rows = [...rows].sort((a,b) => a.diff - b.diff);
  else if (srt === 'ra')    rows = [...rows].sort((a,b) => getRAVal(b.sid) - getRAVal(a.sid));
  else                      rows = [...rows].sort((a,b) => a.pick - b.pick);

  const maxAbs = Math.max(...rows.map(p => Math.abs(p.diff)), 1);

  document.getElementById('diff-chart').innerHTML = rows.map(p => {
    const ra  = getRAVal(p.sid);
    const pct = Math.round(Math.abs(p.diff) / maxAbs * 46); // max 46% each side, leaves room for label
    const isPos = p.diff >= 0;
    const col = isPos ? 'var(--green)' : 'var(--red)';
    const posRank = window.getPosRank && window.getPosRank(p.sid);
    const posBadge = `<span class="badge b${p.pos}" style="font-size:9px;padding:1px 5px">${p.pos}${posRank ? posRank : ''}</span>`;
    const pickStr = `${p.r}.${String(p.s).padStart(2,'0')}`;

    // Bar: left half = reaches (red, right-aligned), right half = values (green, left-aligned)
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
      <span class="dc-diff" style="color:${col}">${fmtDiff(p.diff)}</span>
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
  updateDraftHash();
}

// ── URL hash ───────────────────────────────────────────────────────
function getActiveTab() {
  const tabs = ['picks','rosters','needs','highlights','chart'];
  return tabs.find(t => document.getElementById('tab-'+t)?.classList.contains('active')) || 'picks';
}

function updateDraftHash() {
  const tab = getActiveTab();
  const parts = [tab];
  if (tab === 'picks') {
    const owner = document.getElementById('f-owner')?.value;
    const pos   = document.getElementById('f-pos')?.value;
    const rnd   = document.getElementById('f-rnd')?.value;
    const sort  = document.getElementById('f-sort')?.value;
    if (owner) parts.push('owner=' + encodeURIComponent(owner));
    if (pos)   parts.push('pos=' + pos);
    if (rnd)   parts.push('rnd=' + rnd);
    if (sort && sort !== 'pick') parts.push('sort=' + sort);
  } else if (tab === 'rosters') {
    const rsort = document.getElementById('f-roster-sort')?.value;
    if (rsort && rsort !== 'strength') parts.push('rsort=' + rsort);
  }
  history.replaceState(null, '', '#' + parts.join('&'));
}

function restoreDraftHash() {
  const hash = location.hash.slice(1);
  if (!hash) return;
  const [tab, ...rawParams] = hash.split('&');
  const params = {};
  rawParams.forEach(p => { const [k,v] = p.split('='); params[k] = decodeURIComponent(v||''); });

  const validTabs = ['picks','rosters','needs','highlights','chart'];
  if (validTabs.includes(tab)) {
    const btn = [...document.querySelectorAll('.tab-btn')].find(b => b.getAttribute('onclick')?.includes(`'${tab}'`));
    if (btn) {
      document.querySelectorAll('.tab-pane').forEach(el=>el.classList.remove('active'));
      document.querySelectorAll('.tab-btn').forEach(el=>el.classList.remove('active'));
      document.getElementById('tab-'+tab).classList.add('active');
      btn.classList.add('active');
    }
    if (tab === 'picks') {
      if (params.owner) document.getElementById('f-owner').value = params.owner;
      if (params.pos)   document.getElementById('f-pos').value   = params.pos;
      if (params.rnd)   document.getElementById('f-rnd').value   = params.rnd;
      if (params.sort)  document.getElementById('f-sort').value  = params.sort;
      filterPicks();
    } else if (tab === 'rosters') {
      if (params.rsort) { document.getElementById('f-roster-sort').value = params.rsort; buildRosterCards(); }
    }
  }
}

// ── Load values ────────────────────────────────────────────────────
async function init() {
  const msg = document.getElementById('loading-msg');
  const raTarget = {};
  const fcTarget = {};

  msg.textContent = 'Loading RosterAudit values…';
  const raResult = await loadRosterAudit(raTarget);
  Object.entries(raTarget).forEach(([sid,v]) => { window.RA[sid] = {sf:v}; });
  document.getElementById('ra-st') && (document.getElementById('ra-st').textContent = raResult.ok ? (raResult.source==='cache'?'✓ cached':'✓ live') : '⚠ failed');

  msg.textContent = 'Loading FantasyCalc values…';
  const fcResult = await loadFantasyCalc(fcTarget);
  Object.assign(FC, fcTarget);

  const srcNote = (!raResult.ok && !fcResult.ok) ? ' (no live values — ADP analysis still works)' :
                  (raResult.source==='cache' || fcResult.source==='cache') ? ' ✓ (using cached values)' : ' ✓';
  msg.textContent = 'Values loaded' + srcNote;
  setTimeout(() => document.getElementById('loading-bar').style.display='none', 1500);

  document.getElementById('app').style.display = 'block';
  buildSummary();
  buildOwnerFilter();
  filterPicks();
  buildRosterCards();
  buildNeeds();
  buildHighlights();
  buildChart();
  restoreDraftHash();
}

init();
