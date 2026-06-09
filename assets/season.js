// ── Season page JS ──────────────────────────────────────────────────
document.getElementById('nav-logo').src = LOGO_DATA_URI;

// ── Season state ───────────────────────────────────────────────────
window.S = {
  league: null, users: [], rosters: [], players: {},
  RA2: {}, FC: {},
  valueSource: 'blend',
  weights: {ra:50, fc:50},
  rosterSort: 'blend',
  allRosterRows: [],
  needsView: 'cards',
};

// ── Value helpers ──────────────────────────────────────────────────
function blendVal(sid) {
  const ra=S.RA2[sid]||0; const fc=S.FC[sid]||0;
  if (!ra&&!fc) return 0; if (!ra) return fc; if (!fc) return ra;
  return Math.round((ra*S.weights.ra + fc*S.weights.fc)/100);
}
function getVal(sid) {
  if (S.valueSource==='ra') return S.RA2[sid]||0;
  if (S.valueSource==='fc') return S.FC[sid]||0;
  return blendVal(sid);
}

function updateWeights(changed) {
  const ra=parseInt(document.getElementById('w-ra').value);
  if (changed==='ra') document.getElementById('w-fc').value = 100-ra;
  else document.getElementById('w-ra').value = 100-parseInt(document.getElementById('w-fc').value);
  S.weights.ra = parseInt(document.getElementById('w-ra').value);
  S.weights.fc = parseInt(document.getElementById('w-fc').value);
  document.getElementById('pct-ra').textContent = S.weights.ra+'%';
  document.getElementById('pct-fc').textContent = S.weights.fc+'%';
  if (S.rosters.length) { renderPowerRankings(); renderRosterTable(); renderNeeds(); renderInjuries(); renderHeatmap(); }
}

function setValSrc(src, btn) {
  S.valueSource = src;
  btn.closest('.vs-toggle').querySelectorAll('.vs-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  if (S.rosters.length) { renderPowerRankings(); renderRosterTable(); renderNeeds(); renderInjuries(); renderHeatmap(); }
}

function showSeasonTab(id, btn) {
  document.querySelectorAll('.stab-pane').forEach(el=>el.classList.remove('active'));
  document.querySelectorAll('.stab-btn').forEach(el=>el.classList.remove('active'));
  document.getElementById('stab-'+id).classList.add('active');
  btn.classList.add('active');
  history.replaceState(null, '', '#' + id);
  if (id === 'tradedb' || id === 'pickboard' || id === 'trade') loadTradeDB();
}

function setSStatus(text, type='') {
  const p=document.getElementById('s-status'); p.textContent=text;
  p.className='status-pill'+(type?' '+type:'');
}

// ── Roster value helpers ───────────────────────────────────────────
function rosterPosVals(roster) {
  const pv={QB:0,RB:0,WR:0,TE:0};
  (roster?.players||[]).forEach(sid => {
    const pos=S.players[sid]?.position;
    if (pos&&pv[pos]!==undefined) pv[pos]+=getVal(sid);
  });
  return pv;
}
function rosterTotal(roster) {
  return (roster?.players||[]).reduce((s,sid)=>s+getVal(sid),0);
}
function rosterPickTotal(rid) {
  return FUTURE_PICKS.filter(p => p.currentRoster === rid).reduce((s, p) => {
    const ra = p.ra || 0, fc = p.fc || 0;
    if (S.valueSource === 'ra') return s + ra;
    if (S.valueSource === 'fc') return s + fc;
    if (!ra && !fc) return s;
    if (!ra) return s + fc;
    if (!fc) return s + ra;
    return s + Math.round((ra * S.weights.ra + fc * S.weights.fc) / 100);
  }, 0);
}
function gradeFor(total, max) {
  const p=max?total/max:0;
  if (p>=0.85) return{g:'A+',cls:'grade-Ap'};
  if (p>=0.70) return{g:'A', cls:'grade-A'};
  if (p>=0.55) return{g:'B', cls:'grade-B'};
  if (p>=0.40) return{g:'C', cls:'grade-C'};
  return{g:'D',cls:'grade-D'};
}

// ── Power Rankings ─────────────────────────────────────────────────
function renderPowerRankings() {
  if (!S.rosters.length||!S.users.length) return;
  const sortBy=document.getElementById('pr-sort').value;
  const items=S.rosters.map(r=>{
    const user=S.users.find(u=>u.user_id===r.owner_id);
    const info=resolveOwner(user);
    const rid=+Object.entries(OWNER_INFO).find(([,v])=>v.owner===info.owner)?.[0]||0;
    return {
      roster:r, user,
      total:rosterTotal(r), pv:rosterPosVals(r),
      pickVal: rid ? rosterPickTotal(rid) : 0,
    };
  });
  items.sort((a,b)=>sortBy==='total'?b.total-a.total:sortBy==='picks'?(b.pickVal||0)-(a.pickVal||0):(b.pv[sortBy]||0)-(a.pv[sortBy]||0));
  const maxTotal=Math.max(...items.map(t=>t.total))||1;
  const maxPv={QB:0,RB:0,WR:0,TE:0};
  items.forEach(t=>['QB','RB','WR','TE'].forEach(p=>{if(t.pv[p]>maxPv[p])maxPv[p]=t.pv[p];}));
  const maxPickVal=Math.max(...items.map(t=>t.pickVal))||1;

  const n = items.length || 1;
  const avgPos = pos => fmtVal(Math.round(items.reduce((s, t) => s + (t.pv[pos] || 0), 0) / n));
  document.getElementById('pr-stat-cards').innerHTML=[
    {l:'Avg QB value', v:avgPos('QB'), c:''},
    {l:'Avg RB value', v:avgPos('RB'), c:''},
    {l:'Avg WR value', v:avgPos('WR'), c:''},
    {l:'Avg TE value', v:avgPos('TE'), c:''},
  ].map(c=>`<div class="stat-card"><div class="sc-label">${c.l}</div><div class="sc-value ${c.c}">${c.v}</div></div>`).join('');

  document.getElementById('pr-grid').innerHTML=items.map((t,i)=>{
    const rank=i+1;
    const info=resolveOwner(t.user);
    const {g,cls}=gradeFor(t.total,maxTotal);
    const top5=(t.roster?.players||[])
      .map(sid=>({sid,val:getVal(sid),pd:S.players[sid]}))
      .filter(p=>p.val>0&&p.pd).sort((a,b)=>b.val-a.val).slice(0,5);

    const posBars=['QB','RB','WR','TE'].map(pos=>{
      const val=t.pv[pos]||0; const pct=maxPv[pos]?Math.round(val/maxPv[pos]*100):0;
      return `<div class="pos-bar-row">
        <span class="pos-bar-label ${pos}">${pos}</span>
        <div class="pos-bar-track"><div class="pos-bar-fill" style="width:${pct}%;background:${POS_COL[pos]}"></div></div>
        <span class="pos-bar-vals">${fmtVal(val)}</span>
      </div>`;
    }).join('')+`<div class="pos-bar-row">
      <span class="pos-bar-label" style="color:var(--pick)">PICK</span>
      <div class="pos-bar-track"><div class="pos-bar-fill" style="width:${maxPickVal?Math.round(t.pickVal/maxPickVal*100):0}%;background:var(--pick)"></div></div>
      <span class="pos-bar-vals">${fmtVal(t.pickVal)}</span>
    </div>`;

    const playerRows=top5.map(p=>{
      const name=`${p.pd.first_name} ${p.pd.last_name}`;const pos=p.pd.position||'?';
      return `<div class="pl-row">
        <span style="display:flex;align-items:center;gap:6px">
          ${avatarImg(p.sid,'player-avatar-sm')}
          <span class="badge b${pos}" style="font-size:9px;padding:1px 5px">${pos}</span>
          <span class="pl-name" onclick="openModal('${p.sid}')">${name}</span>
        </span>
        <span class="pl-val">${fmtVal(p.val)}</span>
      </div>`;
    }).join('');

    return `<div class="pr-card" onclick="togglePRCard(event,this)">
      <div class="pr-header">
        <div class="pr-rank ${rank<=3?'top3':''}">#${rank}</div>
        <div class="pr-team"><div class="pr-owner">${info.owner}</div><div class="pr-teamname">${info.team}</div></div>
        <div class="pr-score"><div class="pr-score-val">${fmtVal(t.total)}</div>
          <div class="pr-score-label"><span class="grade ${cls}">${g}</span></div></div>
      </div>
      <div class="pos-bars">${posBars}</div>
      <div class="pr-detail">
        <div class="pr-detail-grid">
          <div class="pr-detail-stat"><div class="pds-label">Rank</div><div class="pds-val">#${rank} of ${items.length}</div></div>
          <div class="pr-detail-stat"><div class="pds-label">Total value</div><div class="pds-val">${fmtVal(t.total)}</div></div>
          <div class="pr-detail-stat"><div class="pds-label">QB</div><div class="pds-val" style="color:var(--qb)">${fmtVal(t.pv.QB)}</div></div>
          <div class="pr-detail-stat"><div class="pds-label">RB</div><div class="pds-val" style="color:var(--rb)">${fmtVal(t.pv.RB)}</div></div>
          <div class="pr-detail-stat"><div class="pds-label">WR</div><div class="pds-val" style="color:var(--wr)">${fmtVal(t.pv.WR)}</div></div>
          <div class="pr-detail-stat"><div class="pds-label">TE</div><div class="pds-val" style="color:var(--te)">${fmtVal(t.pv.TE)}</div></div>
          <div class="pr-detail-stat"><div class="pds-label">Picks</div><div class="pds-val" style="color:var(--pick)">${fmtVal(t.pickVal)}</div></div>
        </div>
        <div><div class="pl-header">Top assets · click to view</div>
          ${playerRows||'<span style="color:var(--muted);font-size:11px">No value data yet</span>'}
        </div>
      </div>
    </div>`;
  }).join('');
}

function togglePRCard(e,el) {
  if (e.target.classList.contains('pl-name')) return;
  const was=el.classList.contains('expanded');
  document.querySelectorAll('.pr-card.expanded').forEach(c=>c.classList.remove('expanded'));
  if (!was) el.classList.add('expanded');
}

// ── Rosters table ──────────────────────────────────────────────────
function buildRosterRows() {
  S.allRosterRows=[];
  S.rosters.forEach(r => {
    const user=S.users.find(u=>u.user_id===r.owner_id);
    const info=resolveOwner(user);
    (r.players||[]).forEach(sid => {
      const pd=S.players[sid]; if (!pd) return;
      S.allRosterRows.push({sid,pd,owner:info.owner,team:info.team,
        ra:S.RA2[sid]||0, fc:S.FC[sid]||0, blend:blendVal(sid)});
    });
  });
  const sel=document.getElementById('s-roster-owner');
  sel.innerHTML='<option value="">All owners</option>';
  [...new Set(S.allRosterRows.map(r=>r.owner))].sort().forEach(n=>{
    const o=document.createElement('option'); o.value=n; o.textContent=n; sel.appendChild(o);
  });
}

// ── Positional rank helper ───────────────────────────────────────────
// Returns the rank within position based on blend value (1 = highest).
// Rebuilds map each call — cheap enough since only called on render.
function getPosRankMap() {
  const byPos = {};
  S.allRosterRows.forEach(r => {
    const pos = r.pd?.position; if (!pos) return;
    (byPos[pos] = byPos[pos] || []).push({sid: r.sid, val: blendVal(r.sid)});
  });
  const map = {};
  Object.values(byPos).forEach(arr => {
    arr.sort((a,b) => b.val - a.val);
    arr.forEach((p,i) => { map[p.sid] = i + 1; });
  });
  return map;
}
window.getPosRank = function(sid) {
  if (!S.allRosterRows?.length) return null;
  return getPosRankMap()[sid] || null;
};

function renderRosterTable() {
  S.allRosterRows.forEach(row=>{ row.blend=blendVal(row.sid); });
  const ownerF=document.getElementById('s-roster-owner')?.value||'';
  const posF=document.getElementById('s-roster-pos')?.value||'';
  let rows=S.allRosterRows.filter(r=>(!ownerF||r.owner===ownerF)&&(!posF||r.pd?.position===posF));
  rows.sort((a,b)=>b[S.rosterSort]-a[S.rosterSort]);
  if (!rows.length) {
    document.getElementById('s-roster-tbody').innerHTML=`<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:2rem">No players found</td></tr>`;return;
  }
  document.getElementById('s-roster-tbody').innerHTML=rows.map(row=>{
    const pos=row.pd.position||'?'; const name=`${row.pd.first_name} ${row.pd.last_name}`;
    return `<tr>
      <td style="cursor:pointer" onclick="openModal('${row.sid}')"><div class="avatar-cell">${avatarImg(row.sid)}<span style="font-weight:500">${name}</span></div></td>
      <td><span class="badge b${pos}" title="${pos}${getPosRank(row.sid)||''}">${pos}${getPosRank(row.sid)||''}</span></td>
      <td style="color:var(--muted);font-size:12px">${row.pd.team||'FA'}</td>
      <td style="color:var(--muted);font-size:12px">${row.owner}</td>
      <td style="color:var(--muted);font-size:12px">${row.team}</td>
      <td style="font-family:'DM Mono',monospace;font-size:12px;color:var(--gold)">${row.ra?fmtVal(row.ra):'—'}</td>
      <td style="font-family:'DM Mono',monospace;font-size:12px;color:var(--green)">${row.fc?fmtVal(row.fc):'—'}</td>
      <td style="font-family:'DM Mono',monospace;font-size:12px;color:var(--wr)">${row.blend?fmtVal(row.blend):'—'}</td>
    </tr>`;
  }).join('');
}

function sortRosterBy(col) { S.rosterSort=col; renderRosterTable(); }

// ── Team Needs ─────────────────────────────────────────────────────
function setNeedsView(view, btn) {
  S.needsView = view;
  btn.closest('.vs-toggle').querySelectorAll('.vs-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('needs-cards-view').style.display = view==='cards'?'block':'none';
  document.getElementById('needs-table-view').style.display = view==='table'?'block':'none';
}

function toggleNeedsPosPlayers(el) {
  const pl = el.querySelector('.nc-pos-players');
  if (!pl) return;
  const isOpen = pl.style.display !== 'none';
  el.closest('.needs-card').querySelectorAll('.nc-pos-players').forEach(p => p.style.display = 'none');
  el.closest('.needs-card').querySelectorAll('.nc-pos-row').forEach(r => r.classList.remove('nc-pos-row-open'));
  if (!isOpen) { pl.style.display = 'block'; el.classList.add('nc-pos-row-open'); }
}

function renderNeeds() {
  if (!S.rosters.length) return;
  const rosterItems = S.rosters.map(r => {
    const user=S.users.find(u=>u.user_id===r.owner_id);
    const info=resolveOwner(user);
    const pv={QB:0,RB:0,WR:0,TE:0};
    (r.players||[]).forEach(sid=>{
      const pos=S.players[sid]?.position;
      if (pos&&pv[pos]!==undefined) pv[pos]+=getVal(sid);
    });
    const total=Object.values(pv).reduce((s,v)=>s+v,0);
    return {roster:r, info, pv, total};
  });
  const thinThresh={QB:0,RB:0,WR:0,TE:0};
  const strongThresh={QB:0,RB:0,WR:0,TE:0};
  ['QB','RB','WR','TE'].forEach(pos=>{
    const vals=[...rosterItems.map(t=>t.pv[pos]||0)].sort((a,b)=>a-b);
    thinThresh[pos]=vals[Math.floor(vals.length/3)];
    strongThresh[pos]=vals[Math.floor(vals.length*2/3)];
  });
  const maxPv={QB:0,RB:0,WR:0,TE:0};
  rosterItems.forEach(t=>['QB','RB','WR','TE'].forEach(p=>{if(t.pv[p]>maxPv[p])maxPv[p]=t.pv[p];}));
  rosterItems.sort((a,b)=>{
    const thin=t=>['QB','RB','WR','TE'].filter(pos=>t.pv[pos]<=thinThresh[pos]).length;
    return thin(b)-thin(a);
  });

  document.getElementById('needs-cards').innerHTML = rosterItems.map(t=>{
    const {roster, info, pv, total} = t;
    const thinPos=['QB','RB','WR','TE'].filter(pos=>pv[pos]<=thinThresh[pos]);
    const strongPos=['QB','RB','WR','TE'].filter(pos=>pv[pos]>=strongThresh[pos]);

    const posBars=['QB','RB','WR','TE'].map(pos=>{
      const val=pv[pos]||0; const maxV=maxPv[pos]||1;
      const pct=Math.round(val/maxV*100);
      const isThin=val<=thinThresh[pos];
      const isStrong=val>=strongThresh[pos];
      const barColor=isThin?'rgba(244,63,94,0.85)':POS_COL[pos]+'B3';
      const valColor=isThin?'var(--needs-thin)':isStrong?'var(--green)':'var(--muted)';
      const indicator=isThin?' ⚠':isStrong?' ★':'';

      const posPlayers=(roster?.players||[])
        .filter(sid=>(S.players[sid]?.position||PLAYER_POS[sid])===pos)
        .map(sid=>{
          const pd=S.players[sid];
          return {sid, name:pd?`${pd.first_name} ${pd.last_name}`:`Player ${sid}`, val:getVal(sid)};
        })
        .sort((a,b)=>b.val-a.val);

      const playerListHtml=posPlayers.length
        ? posPlayers.map(p=>`<div class="nc-player-row">
            <span class="nc-player-name" onclick="event.stopPropagation();openModal('${p.sid}')">${p.name}</span>
            <span class="nc-player-val">${p.val?fmtVal(p.val):'—'}</span>
          </div>`).join('')
        : '<div style="color:var(--muted);font-size:11px;padding:4px 0">No players</div>';

      return `<div class="nc-pos-row" onclick="toggleNeedsPosPlayers(this)" title="Click to view ${pos}s">
        <span class="nc-pos-label" style="color:${POS_COL[pos]}">${pos}</span>
        <div class="nc-bar-track"><div class="nc-bar-fill" style="width:${pct}%;background:${barColor}"></div></div>
        <span class="nc-val-label" style="color:${valColor}">${fmtVal(val)}${indicator}</span>
        <div class="nc-pos-players" style="display:none">${playerListHtml}</div>
      </div>`;
    }).join('');

    const alertBadges=[
      ...thinPos.map(pos=>`<span class="nc-alert thin">${pos} thin</span>`),
      ...strongPos.map(pos=>`<span class="nc-alert strong">${pos} strong</span>`),
    ];
    return `<div class="needs-card">
      <div class="nc-header">
        <div><div class="nc-owner">${info.owner}</div><div class="nc-team">${info.team}</div></div>
        <div style="text-align:right;font-family:'DM Mono',monospace;font-size:12px;color:var(--muted)">${fmtVal(total)}</div>
      </div>
      ${posBars}
      <div class="nc-summary">${alertBadges.length?alertBadges.join(' '):'<span class="nc-alert ok">Balanced</span>'}</div>
    </div>`;
  }).join('');

  const maxTV = Math.max(...rosterItems.map(t=>t.total))||1;
  document.getElementById('needs-tbody').innerHTML = rosterItems.map(t=>{
    const {info, pv, total} = t;
    const posCells=['QB','RB','WR','TE'].map(pos=>{
      const val=pv[pos]||0;
      const isThin=val<=thinThresh[pos]; const isStrong=val>=strongThresh[pos];
      const color=isThin?'var(--needs-thin)':isStrong?'var(--green)':'var(--text)';
      return `<td style="font-size:12px;color:${color};font-family:'DM Mono',monospace">${fmtVal(val)} ${isThin?'⚠️':isStrong?'★':''}</td>`;
    }).join('');
    const thinPos=['QB','RB','WR','TE'].filter(pos=>pv[pos]<=thinThresh[pos]);
    const strongPos=['QB','RB','WR','TE'].filter(pos=>pv[pos]>=strongThresh[pos]);
    const valColor=total>maxTV*0.8?'var(--green)':total<maxTV*0.5?'var(--needs-thin)':'var(--text)';
    return `<tr>
      <td class="pw">${info.owner}</td><td class="on">${info.team}</td>
      <td style="font-family:'DM Mono',monospace;font-size:12px;color:${valColor}">${fmtVal(total)}</td>
      ${posCells}
      <td style="font-size:12px">
        ${thinPos.map(p=>`<span style="color:var(--needs-thin)">${p} ⚠</span>`).join(' ')}
        ${strongPos.map(p=>`<span style="color:var(--green)">${p} ★</span>`).join(' ')}
        ${!thinPos.length&&!strongPos.length?'—':''}
      </td>
    </tr>`;
  }).join('');
}

// ══════════════════════════════════════════════════════════════════
// ── HEAT MAP ──────────────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════

function renderHeatmap() {
  const el = document.getElementById('s-heatmap');
  if (!el || !S.rosters.length) return;
  const POSITIONS = ['QB','RB','WR','TE'];

  // Build team items — same pattern as renderNeeds
  const items = S.rosters.map(r => {
    const user = S.users.find(u => u.user_id === r.owner_id);
    const info = resolveOwner(user);
    const pv = {QB:0, RB:0, WR:0, TE:0};
    (r.players || []).forEach(sid => {
      const pos = S.players[sid]?.position;
      if (pv[pos] !== undefined) pv[pos] += getVal(sid);
    });
    return {info, pv};
  });

  const n = items.length;

  // Rank teams at each position (index 0 = weakest)
  const posRanked = {};
  POSITIONS.forEach(pos => {
    posRanked[pos] = [...items].sort((a, b) => a.pv[pos] - b.pv[pos]);
  });

  // Assign rank numbers and sort weakest-overall first
  const ranked = items.map(item => {
    const ranks = {};
    POSITIONS.forEach(pos => { ranks[pos] = posRanked[pos].indexOf(item) + 1; });
    return {item, ranks, sum: POSITIONS.reduce((s, pos) => s + ranks[pos], 0)};
  }).sort((a, b) => a.sum - b.sum);

  // ── Biggest positional needs board (top 3 weakest per position) ──
  const needsBoardHtml = `<div class="nb-board">` + POSITIONS.map(pos => {
    const bottom3 = posRanked[pos].slice(0, 3);
    const rows = bottom3.map((item, i) => {
      const rank = i + 1;
      const col = rank === 1 ? 'var(--red)' : rank === 2 ? 'var(--amber)' : 'var(--muted2)';
      const bg  = rank === 1 ? 'rgba(239,68,68,0.18)' : rank === 2 ? 'rgba(245,158,11,0.14)' : 'rgba(148,163,184,0.06)';
      return `<div class="nb-row" style="background:${bg};grid-template-columns:22px 1fr auto">
        <span class="nb-rank" style="color:${col}">#${rank}</span>
        <span class="nb-owner" style="color:${col}">${item.info.owner} <span style="font-weight:400;opacity:0.7">${item.info.team}</span></span>
        <span class="nb-val">${fmtVal(item.pv[pos])}</span>
      </div>`;
    }).join('');
    return `<div class="nb-col">
      <div class="nb-col-header" style="color:${POS_COL[pos]};border-bottom:2px solid ${POS_COL[pos]}">${pos} needs</div>
      ${rows}
    </div>`;
  }).join('') + `</div>`;
  const needsBoardEl = document.getElementById('s-needs-board');
  if (needsBoardEl) needsBoardEl.innerHTML = needsBoardHtml;

  const headerCols = POSITIONS.map(pos =>
    `<th style="color:${POS_COL[pos]};padding:8px 14px;font-size:12px;font-weight:700;letter-spacing:0.05em">${pos}</th>`
  ).join('');

  const tableRows = ranked.map(({item, ranks}) => {
    const {info} = item;
    const cells = POSITIONS.map(pos => {
      const disp = n + 1 - ranks[pos]; // flip: 1=weakest, n=strongest
      const bg  = disp <= 3 ? 'rgba(34,197,94,0.14)'   : disp <= 6 ? 'rgba(148,163,184,0.06)' : disp <= 9 ? 'rgba(245,158,11,0.14)' : 'rgba(239,68,68,0.18)';
      const col = disp <= 3 ? 'var(--green)'            : disp <= 6 ? 'var(--muted2)'           : disp <= 9 ? 'var(--amber)'           : 'var(--red)';
      return `<td style="background:${bg};color:${col};font-weight:600;text-align:center;padding:8px 10px;font-size:13px;font-variant-numeric:tabular-nums">${disp}</td>`;
    }).join('');
    return `<tr>
      <td style="padding:6px 12px;white-space:nowrap">
        <span style="font-size:13px;font-weight:500">${info.owner}</span>
        <span style="font-size:11px;color:var(--muted);margin-left:6px">${info.team}</span>
      </td>
      ${cells}
    </tr>`;
  }).join('');

  el.innerHTML = `<div class="tbl-wrap">
    <table class="hm-table">
      <thead><tr>
        <th style="padding:8px 12px;font-size:12px;color:var(--muted);font-weight:500;text-align:left">Team</th>
        ${headerCols}
      </tr></thead>
      <tbody>${tableRows}</tbody>
    </table>
  </div>`;
}

// ══════════════════════════════════════════════════════════════════
// ── TRADE CALCULATOR ──────────────────────────────────────────────
// ══════════════════════════════════════════════════════════════════

const TC = {
  weights: { ra: 50, fc: 50 },
  // selected: {a: [{type:'player'|'pick', id, name, ra, fc}], b: [...]}
  selected: { a: [], b: [] },
  // roster player lists built after Sleeper loads
  playerLists: { a: [], b: [] },
};

// Returns a map of OWNER_INFO slot → power rank (1 = strongest roster).
// Rank 1–4 = top teams → their picks are Late; 5–8 → Mid; 9–12 → Early.
function tcPowerRankMap() {
  const entries = Object.entries(OWNER_INFO).map(([rid, info]) => {
    let total = 0;
    if (S.rosters.length) {
      const sr = S.rosters.find(r => {
        const user = S.users.find(u => u.user_id === r.owner_id);
        return user && resolveOwner(user).owner === info.owner;
      });
      total = sr ? rosterTotal(sr) : 0;
    }
    return { rid: +rid, total };
  });
  entries.sort((a, b) => b.total - a.total);
  const map = {};
  entries.forEach((e, i) => { map[e.rid] = i + 1; });
  return map;
}

// Convert power rank → pick tier string
function tcPickTierLabel(rank) {
  if (rank <= 4) return 'Late';
  if (rank <= 8) return 'Mid';
  return 'Early';
}

// Get ra/fc values for a future pick based on the original owner's power rank
function tcPickVals(pick) {
  const rankMap = tcPowerRankMap();
  const rank = rankMap[pick.originalRoster] || pick.slot;
  const tierLabel = tcPickTierLabel(rank);
  const tierKey = tierLabel.toLowerCase();
  const key = `${pick.round}_${tierKey}`;
  const discount = PICK_YEAR_DISCOUNT[pick.year] || 0.67;
  const ra = Math.round((PICK_BASE_VALUES[key] || 0) * discount);
  // FC pick values come from FC_PICK_VALUES (round averages, no tier breakdown)
  const fc = pick.fc || FC_PICK_VALUES[`FP_${pick.year}_${pick.round}`] || ra;
  return { ra, fc, tierLabel };
}

// Blend a value using TC's own weight sliders
function tcBlend(ra, fc) {
  if (!ra && !fc) return 0;
  if (!ra) return fc;
  if (!fc) return ra;
  return Math.round((ra * TC.weights.ra + fc * TC.weights.fc) / 100);
}

function tcUpdateWeights(changed) {
  const ra = parseInt(document.getElementById('tc-w-ra').value);
  if (changed === 'ra') document.getElementById('tc-w-fc').value = 100 - ra;
  else document.getElementById('tc-w-ra').value = 100 - parseInt(document.getElementById('tc-w-fc').value);
  TC.weights.ra = parseInt(document.getElementById('tc-w-ra').value);
  TC.weights.fc = parseInt(document.getElementById('tc-w-fc').value);
  document.getElementById('tc-pct-ra').textContent = TC.weights.ra + '%';
  document.getElementById('tc-pct-fc').textContent = TC.weights.fc + '%';
  tcRenderVerdict();
  tcRenderSelectedLists();
}

// Populate team dropdowns once Sleeper data is loaded
function tcBuildTeamDropdowns() {
  const owners = Object.entries(OWNER_INFO).map(([rid, info]) => ({ rid: +rid, ...info }));
  ['a','b'].forEach(side => {
    const sel = document.getElementById(`tc-team-${side}`);
    sel.innerHTML = '<option value="">— Select team —</option>';
    owners.sort((x,y) => x.owner.localeCompare(y.owner)).forEach(o => {
      const opt = document.createElement('option');
      opt.value = o.rid;
      opt.textContent = `${o.owner} — ${o.team}`;
      sel.appendChild(opt);
    });
  });
}

// Build the player + pick lists for a side when team is selected
function tcBuildLists(side) {
  const rid = parseInt(document.getElementById(`tc-team-${side}`).value);
  TC.playerLists[side] = [];

  if (!rid) {
    document.getElementById(`tc-list-${side}`).innerHTML = '';
    document.getElementById(`tc-picks-${side}`).innerHTML = '';
    return;
  }

  // Players: use live Sleeper roster if available, else fall back to ROSTER_IDS
  let sids = [];
  if (S.rosters.length) {
    const sleeperRoster = S.rosters.find(r => {
      const user = S.users.find(u => u.user_id === r.owner_id);
      if (!user) return false;
      const info = resolveOwner(user);
      return OWNER_INFO[rid]?.owner === info.owner;
    });
    sids = sleeperRoster?.players || ROSTER_IDS[rid] || [];
  } else {
    sids = ROSTER_IDS[rid] || [];
  }

  TC.playerLists[side] = sids.map(sid => {
    const pd = S.players[sid];
    const name = pd ? `${pd.first_name} ${pd.last_name}` : `Player ${sid}`;
    const pos  = pd?.position || PLAYER_POS[sid] || '?';
    const ra   = S.RA2[sid] || 0;
    const fc   = S.FC[sid]  || 0;
    return { type: 'player', id: sid, name, pos, ra, fc };
  }).sort((a, b) => tcBlend(b.ra, b.fc) - tcBlend(a.ra, a.fc));

  tcFilterList(side);
  tcRenderPickList(side, rid);
}

function tcShowDropdown(side) {
  if (!TC.playerLists[side].length) return;
  const el = document.getElementById(`tc-list-${side}`);
  el.style.display = 'block';
}

function tcHideDropdown(side) {
  // Delay so clicks on items register before hiding
  setTimeout(() => {
    const el = document.getElementById(`tc-list-${side}`);
    if (el) el.style.display = 'none';
  }, 180);
}

function tcFilterList(side) {
  const q = (document.getElementById(`tc-search-${side}`)?.value || '').toLowerCase();
  const players = TC.playerLists[side].filter(p =>
    !q || p.name.toLowerCase().includes(q) || p.pos.toLowerCase().includes(q)
  );
  const selIds = new Set(TC.selected[side].filter(x=>x.type==='player').map(x=>x.id));
  const listEl = document.getElementById(`tc-list-${side}`);

  listEl.innerHTML = players.length
    ? players.map(p => {
        const bl = tcBlend(p.ra, p.fc);
        const isSel = selIds.has(p.id);
        return `<div class="tc-player-item${isSel?' selected':''}" onclick="tcTogglePlayer('${side}','${p.id}')">
          <span class="badge b${p.pos}" style="font-size:9px;padding:1px 5px">${p.pos}${getPosRank(p.id)||''}</span>
          <span class="tc-player-name">${p.name}</span>
          <span class="tc-player-val">${bl ? fmtVal(bl) : '—'}</span>
        </div>`;
      }).join('')
    : '<div class="tc-empty-note">No players found</div>';

  // Keep dropdown visible while there's a query or it was already open
  if (q) listEl.style.display = 'block';
}

function tcRenderPickList(side, rid) {
  const picks = FUTURE_PICKS.filter(p => p.currentRoster === rid);
  const selIds = new Set(TC.selected[side].filter(x=>x.type==='pick').map(x=>x.id));

  const picksEl = document.getElementById(`tc-picks-${side}`);
  const scrollEl = picksEl.parentElement;
  if (!picks.length) {
    scrollEl.style.border = 'none';
    picksEl.innerHTML = '<div style="font-size:11px;color:var(--muted);padding:4px 0">No future picks held</div>';
  } else {
    scrollEl.style.border = '';
    picksEl.innerHTML = picks.map(p => {
      const isSel = selIds.has(p.id);
      const { ra, tierLabel } = tcPickVals(p);
      const fromLabel = p.originalRoster !== p.currentRoster
        ? ` <span style="color:var(--muted);font-weight:400">(${OWNER_INFO[p.originalRoster]?.owner || '?'})</span>`
        : '';
      return `<div class="tc-pick-item${isSel?' selected':''}" onclick="tcTogglePick('${side}','${p.id}')">
          <span class="tc-pick-year">${p.year}</span>
          <span class="tc-pick-round">Rd ${p.round} · ${tierLabel}${fromLabel}</span>
          <span class="tc-pick-val">${ra ? fmtVal(ra) : '—'}</span>
        </div>`;
    }).join('');
  }
}

function tcTogglePlayer(side, sid) {
  const existing = TC.selected[side].findIndex(x => x.type==='player' && x.id===sid);
  if (existing >= 0) {
    TC.selected[side].splice(existing, 1);
  } else {
    const p = TC.playerLists[side].find(x => x.id === sid);
    if (p) TC.selected[side].push({ ...p });
  }
  tcFilterList(side);
  tcRenderSelectedLists();
  tcRenderVerdict();
}

function tcTogglePick(side, pickId) {
  const existing = TC.selected[side].findIndex(x => x.type==='pick' && x.id===pickId);
  if (existing >= 0) {
    TC.selected[side].splice(existing, 1);
  } else {
    const p = FUTURE_PICKS.find(x => x.id === pickId);
    if (p) {
      const { ra, fc, tierLabel } = tcPickVals(p);
      const name = `${p.year} Rd ${p.round} · ${tierLabel} (${OWNER_INFO[p.originalRoster]?.owner || '?'})`;
      TC.selected[side].push({ type:'pick', id:p.id, name, ra, fc });
    }
  }
  // Re-render pick list to update selected state
  const rid = parseInt(document.getElementById(`tc-team-${side}`).value);
  if (rid) tcRenderPickList(side, rid);
  tcRenderSelectedLists();
  tcRenderVerdict();
}

function tcRemoveAsset(side, id) {
  TC.selected[side] = TC.selected[side].filter(x => x.id !== id);
  tcFilterList(side);
  const rid = parseInt(document.getElementById(`tc-team-${side}`).value);
  if (rid) tcRenderPickList(side, rid);
  tcRenderSelectedLists();
  tcRenderVerdict();
}

function tcRenderSelectedLists() {
  ['a','b'].forEach(side => {
    const items = TC.selected[side];
    const el = document.getElementById(`tc-selected-${side}`);
    const totalEl = document.getElementById(`tc-total-${side}`);
    if (!items.length) {
      el.innerHTML = '<div class="tc-empty-note">Nothing selected</div>';
      totalEl.textContent = '—';
      return;
    }
    const totalBlend = items.reduce((s, x) => s + tcBlend(x.ra, x.fc), 0);
    totalEl.textContent = fmtVal(totalBlend);
    el.innerHTML = items.map(x => {
      const bl = tcBlend(x.ra, x.fc);
      const icon = x.type === 'pick' ? '🏈' : '';
      return `<div class="tc-selected-item">
        ${icon ? `<span>${icon}</span>` : `<span class="badge b${x.pos}" style="font-size:9px;padding:1px 5px">${(x.pos||'')}${x.type==='player'?(getPosRank(x.id)||''): ''}</span>`}
        <span class="tc-selected-name">${x.name}</span>
        <span class="tc-selected-val">${bl ? fmtVal(bl) : '—'}</span>
        <span class="tc-remove" onclick="tcRemoveAsset('${side}','${x.id}')">✕</span>
      </div>`;
    }).join('');
  });
}

function tcRenderVerdict() {
  const hasA = TC.selected.a.length > 0;
  const hasB = TC.selected.b.length > 0;
  const verdict = document.getElementById('tc-verdict');
  if (!hasA && !hasB) { verdict.style.display='none'; return; }
  verdict.style.display = 'block';

  const totals = side => ({
    ra: TC.selected[side].reduce((s,x) => s + (x.ra||0), 0),
    fc: TC.selected[side].reduce((s,x) => s + (x.fc||0), 0),
    bl: TC.selected[side].reduce((s,x) => s + tcBlend(x.ra, x.fc), 0),
  });
  const tA = totals('a');
  const tB = totals('b');

  // diff > 0 means Side A sends more value → trade favours Side B
  // diff < 0 means Side B sends more value → trade favours Side A
  function verdictFor(srcA, srcB) {
    const diff = srcA - srcB; // positive = A overpays
    const abs = Math.abs(diff);
    let grade, favours;
    if (abs < 50) {
      grade = 'Balanced'; favours = 'even';
    } else if (abs < 200) {
      grade = 'Slight edge'; favours = diff > 0 ? 'b' : 'a';
    } else if (abs < 500) {
      grade = 'Favours'; favours = diff > 0 ? 'b' : 'a';
    } else {
      grade = 'Heavily favours'; favours = diff > 0 ? 'b' : 'a';
    }
    return { grade, favours, margin: fmtVal(abs) };
  }

  const vRA = verdictFor(tA.ra, tB.ra);
  const vFC = verdictFor(tA.fc, tB.fc);
  const vBL = verdictFor(tA.bl, tB.bl);

  const nameA = document.getElementById('tc-team-a');
  const nameB = document.getElementById('tc-team-b');
  const labelA = nameA.options[nameA.selectedIndex]?.text?.split(' — ')[0] || 'Side A';
  const labelB = nameB.options[nameB.selectedIndex]?.text?.split(' — ')[0] || 'Side B';

  function renderWinner(v, elW, elM) {
    const w = document.getElementById(elW);
    const m = document.getElementById(elM);
    if (v.favours === 'even') {
      w.textContent = 'Balanced'; w.style.color = 'var(--muted2)';
      m.textContent = 'Close trade';
    } else {
      const beneficiary = v.favours === 'b' ? labelB : labelA;
      const colour = v.favours === 'b' ? 'var(--red)' : 'var(--green)';
      w.textContent = `${v.grade} ${beneficiary}`; w.style.color = colour;
      m.textContent = `by ${v.margin}`;
    }
  }

  renderWinner(vRA, 'tv-ra-winner', 'tv-ra-margin');
  renderWinner(vFC, 'tv-fc-winner', 'tv-fc-margin');
  renderWinner(vBL, 'tv-bl-winner', 'tv-bl-margin');


  // Consensus banner: 2/3 sources agree
  const votes = [vRA, vFC, vBL].map(v => v.favours);
  const aFavours = votes.filter(v=>v==='a').length;
  const bFavours = votes.filter(v=>v==='b').length;
  const banner = document.getElementById('tv-banner');
  if (aFavours >= 2) {
    banner.textContent = `✓ Consensus: trade favours ${labelA}`;
    banner.className = 'tc-verdict-banner a-wins';
  } else if (bFavours >= 2) {
    banner.textContent = `✓ Consensus: trade favours ${labelB}`;
    banner.className = 'tc-verdict-banner b-wins';
  } else {
    banner.textContent = 'Sources disagree — check each metric above';
    banner.className = 'tc-verdict-banner fair';
  }
}

function tcClear() {
  TC.selected.a = [];
  TC.selected.b = [];
  ['a','b'].forEach(side => {
    document.getElementById(`tc-search-${side}`).value = '';
    tcFilterList(side);
    const rid = parseInt(document.getElementById(`tc-team-${side}`).value);
    if (rid) tcRenderPickList(side, rid);
  });
  tcRenderSelectedLists();
  tcRenderVerdict();
}

// ── Injury Tracker ────────────────────────────────────────────────
const OUT_STATUSES  = new Set(['IR','Out','PUP','PUP-R','NFI-A','NFI-R','Susp','COVID-19','Sus']);
const RISK_STATUSES = new Set(['Doubtful','Questionable']);

function renderInjuries() {
  const el = document.getElementById('injury-content');
  if (!el) return;
  if (!S.players || !Object.keys(S.players).length) {
    el.innerHTML = '<div class="coming-soon"><div class="cs-icon">🏥</div><div class="cs-title">Waiting for player data…</div></div>';
    return;
  }

  const teams = S.rosters.map(r => {
    const user = S.users.find(u => u.user_id === r.owner_id);
    const info = resolveOwner(user);
    const injured = [], atRisk = [];
    (r.players || []).forEach(sid => {
      const pd = S.players[sid]; if (!pd) return;
      const status = pd.injury_status;
      const val = getVal(sid);
      const name = `${pd.first_name} ${pd.last_name}`;
      const pos  = pd.position || '?';
      const entry = { sid, name, pos, val, status };
      if (OUT_STATUSES.has(status))   injured.push(entry);
      else if (RISK_STATUSES.has(status)) atRisk.push(entry);
    });
    injured.sort((a,b) => b.val - a.val);
    atRisk.sort((a,b) => b.val - a.val);
    const totalInjuredVal = injured.reduce((s,p) => s + p.val, 0);
    const totalAtRiskVal  = atRisk.reduce((s,p)  => s + p.val, 0);
    return { info, injured, atRisk, totalInjuredVal, totalAtRiskVal };
  }).filter(t => t.injured.length > 0 || t.atRisk.length > 0);

  teams.sort((a,b) =>
    (b.totalInjuredVal + b.totalAtRiskVal * 0.5) -
    (a.totalInjuredVal + a.totalAtRiskVal * 0.5)
  );

  if (!teams.length) {
    el.innerHTML = `<div class="coming-soon">
      <div class="cs-icon">✅</div>
      <div class="cs-title">No injuries reported</div>
      <div class="cs-desc">All players on active rosters are healthy — nothing flagged by Sleeper.</div>
    </div>`;
    return;
  }

  const totalOut      = teams.reduce((s,t) => s + t.injured.length, 0);
  const totalRisk     = teams.reduce((s,t) => s + t.atRisk.length, 0);
  const totalValLost  = teams.reduce((s,t) => s + t.totalInjuredVal, 0);
  const mostHit       = teams[0];

  let html = `<div class="stat-cards" style="margin-bottom:1.25rem">
    ${[
      {l:'Players IR/Out', v:totalOut,             c:'red'},
      {l:'QUES',            v:totalRisk,             c:'amber'},
      {l:'Value on IR/Out',v:fmtVal(totalValLost),  c:'red'},
      {l:'Most affected',  v:mostHit.info.owner,    c:''},
    ].map(c=>`<div class="stat-card"><div class="sc-label">${c.l}</div><div class="sc-value ${c.c}">${c.v}</div></div>`).join('')}
  </div><div class="inj-grid">`;

  teams.forEach(t => {
    const rows = [
      ...t.injured.map(p => ({...p, cat:'out'})),
      ...t.atRisk.map(p  => ({...p, cat:'risk'})),
    ];
    const playerRows = rows.map(p => {
      const statusLabel = p.status === 'Questionable' ? 'QUES' : p.status;
      const badge = `<span class="inj-badge ${p.cat}">${statusLabel}</span>`;
      const valColor = p.cat==='out' ? 'var(--red)' : 'var(--amber)';
      return `<div class="inj-player-row">
        <span style="display:flex;align-items:center;gap:6px">
          ${avatarImg(p.sid,'player-avatar-sm')}
          <span class="badge b${p.pos}" style="font-size:9px;padding:1px 5px">${p.pos}</span>
          <span style="font-size:12px;font-weight:500;cursor:pointer" onclick="openModal('${p.sid}')">${p.name}</span>
        </span>
        <span style="display:flex;align-items:center;gap:8px">
          ${badge}
          <span style="font-family:'DM Mono',monospace;font-size:11px;color:${valColor}">${p.val ? fmtVal(p.val) : '—'}</span>
        </span>
      </div>`;
    }).join('');

    html += `<div class="inj-card">
      <div class="inj-card-header">
        <div><div class="nc-owner">${t.info.owner}</div><div class="nc-team">${t.info.team}</div></div>
        <div style="text-align:right">
          ${t.totalInjuredVal  ? `<div style="font-family:'DM Mono',monospace;font-size:12px;color:var(--red)">Out: ${fmtVal(t.totalInjuredVal)}</div>` : ''}
          ${t.totalAtRiskVal   ? `<div style="font-family:'DM Mono',monospace;font-size:12px;color:var(--amber)">At risk: ${fmtVal(t.totalAtRiskVal)}</div>` : ''}
        </div>
      </div>
      ${playerRows}
    </div>`;
  });

  html += `</div><p style="font-size:11px;color:var(--muted);margin-top:10px">IR/Out = definite absences. Doubtful/QUES = uncertain. Values use current blend settings.</p>`;
  el.innerHTML = html;
}

// ══════════════════════════════════════════════════════════════════
// ── TRADE DATABASE + PICK BOARD ───────────────────────────────────
// ══════════════════════════════════════════════════════════════════

window.TD = { loaded: false, loading: false, seasons: [], tradedPicks: [], draftPickMap: {} };

async function loadTradeDB() {
  if (TD.loading || TD.loaded) return;
  TD.loading = true;

  const statusEl = document.getElementById('tdb-status');
  const pbEl     = document.getElementById('pb-content');
  if (statusEl) statusEl.innerHTML = '<div class="cs-icon">⏳</div><div class="cs-title">Loading trade history…</div>';
  if (pbEl)     pbEl.innerHTML     = '<div class="coming-soon"><div class="cs-icon">⏳</div><div class="cs-title">Loading pick data…</div></div>';

  try {
    const res = await fetch('/cache/trades.json');
    if (!res.ok) throw new Error('trades.json not found — run fetch-cache.js first');
    const json = await res.json();
    TD.seasons     = json.seasons     || [];
    TD.tradedPicks = json.traded_picks || [];

    // Build roster→slot map per season from slot_to_roster data.
    // Needed because trade pick roster_id (original owner) ≠ draft_slot in general.
    TD.rosterToSlot = {}; // { "2026": { rosterId: slotNum }, ... }
    TD.seasons.forEach(s => {
      const map = {};
      Object.entries(s.slot_to_roster || {}).forEach(([slot, rid]) => {
        map[rid] = parseInt(slot);
      });
      TD.rosterToSlot[s.season] = map;
    });

    // Patch in the 2026 draft_id from already-loaded S.league if cache predates this field.
    const s2026 = TD.seasons.find(s => s.season === '2026');
    if (s2026 && !s2026.draft_id && S.league?.draft_id) {
      s2026.draft_id = S.league.draft_id;
    }

    // Patch in the 2025 draft_id if cache predates this field.
    const s2025 = TD.seasons.find(s => s.season === '2025');
    if (s2025 && !s2025.draft_id) {
      s2025.draft_id = '1180138315214864385';
    }

    // For any season missing slot_to_roster (cache predates this field), fetch live from Sleeper.
    const missingSeasonsWithDraftId = TD.seasons.filter(s =>
      !Object.keys(TD.rosterToSlot[s.season] || {}).length && s.draft_id
    );
    if (missingSeasonsWithDraftId.length) {
      await Promise.all(missingSeasonsWithDraftId.map(async s => {
        try {
          const info = await fetch(`https://api.sleeper.app/v1/draft/${s.draft_id}`).then(r => r.json());
          const map = {};
          Object.entries(info.slot_to_roster_id || {}).forEach(([slot, rid]) => {
            map[rid] = parseInt(slot);
          });
          TD.rosterToSlot[s.season] = map;
        } catch (_) { /* leave empty — pickRow falls back to roster_id */ }
      }));
    }

    // Build pick resolution map: "season_round_draftSlot" → { pick_no, slot, player_id, player_name, pos }
    TD.draftPickMap = {};
    TD.seasons.forEach(s => {
      (s.draft_picks || []).forEach(dp => {
        if (!dp.player_id) return; // unpicked slots (in-progress draft)
        const key = `${s.season}_${dp.round}_${dp.draft_slot}`;
        TD.draftPickMap[key] = {
          pick_no:     dp.pick_no,
          round:       dp.round,
          slot:        dp.draft_slot,
          player_id:   dp.player_id,
          player_name: dp.player_name || null,
          pos:         dp.pos || null,
        };
      });
    });
    // Also seed from the local PICKS constant (current-season 2026 draft — always up to date).
    if (typeof PICKS !== 'undefined') {
      PICKS.forEach(p => {
        const key = `2026_${p.r}_${p.s}`;
        if (!TD.draftPickMap[key]) {
          TD.draftPickMap[key] = { pick_no: p.pick, round: p.r, slot: p.s, player_id: p.sid, player_name: p.name, pos: p.pos };
        }
      });
    }

    TD.loaded = true;
    updatePickOwnership();
    populateTDBFilters();
    renderTradeDB();
    renderPickBoard();
  } catch (e) {
    const msg = `<div class="coming-soon"><div class="cs-icon">⚠️</div><div class="cs-title">Could not load trades</div><div class="cs-desc">${e.message}</div></div>`;
    if (statusEl) statusEl.outerHTML = msg;
    if (pbEl)     pbEl.innerHTML     = msg;
  }
  TD.loading = false;
}

// Apply traded_picks data to FUTURE_PICKS so Trade Calculator uses real ownership
function updatePickOwnership() {
  FUTURE_PICKS.forEach(p => { p.currentRoster = p.originalRoster; });
  TD.tradedPicks.forEach(tp => {
    const yr = parseInt(tp.season);
    const pick = FUTURE_PICKS.find(p =>
      p.year === yr && p.round === tp.round && p.originalRoster === tp.roster_id
    );
    if (pick) pick.currentRoster = tp.owner_id;
  });
  // Refresh trade calculator pick panels if a team is already selected
  ['a','b'].forEach(side => {
    const rid = parseInt(document.getElementById(`tc-team-${side}`)?.value);
    if (rid) tcRenderPickList(side, rid);
  });
}

function populateTDBFilters() {
  const seasonSel = document.getElementById('tdb-season-filter');
  const tdbTeam   = document.getElementById('tdb-team-filter');


  if (seasonSel) {
    seasonSel.innerHTML = '<option value="">All seasons</option>';
    TD.seasons.forEach(s => {
      const o = document.createElement('option');
      o.value = s.season; o.textContent = `${s.season} Season`;
      seasonSel.appendChild(o);
    });
  }
  const ownerOpts = Object.entries(OWNER_INFO)
    .sort(([,a],[,b]) => a.owner.localeCompare(b.owner))
    .map(([rid,info]) => `<option value="${rid}">${info.owner} — ${info.team}</option>`)
    .join('');
  if (tdbTeam) tdbTeam.innerHTML = '<option value="">All teams</option>' + ownerOpts;
}

// ── Trade DB rendering ─────────────────────────────────────────────

function renderTradeDB() {
  const listEl   = document.getElementById('tdb-list');
  const statusEl = document.getElementById('tdb-status');
  if (!listEl) return;

  if (!TD.loaded) {
    listEl.style.display = 'none';
    return;
  }
  if (statusEl) statusEl.style.display = 'none';
  listEl.style.display = '';
  const instrEl = document.querySelector('.tdb-instruction');
  if (instrEl) instrEl.style.display = 'block';

  const seasonF = document.getElementById('tdb-season-filter')?.value || '';
  const teamF   = parseInt(document.getElementById('tdb-team-filter')?.value) || 0;

  let allTrades = [];
  TD.seasons.forEach(s => {
    s.trades.forEach(t => allTrades.push({ ...t, _season: s.season }));
  });
  // Number all trades chronologically (1 = oldest) before filtering
  allTrades.sort((a, b) => (a.created || 0) - (b.created || 0));
  allTrades.forEach((t, i) => { t._tradeNum = i + 1; });

  if (seasonF) allTrades = allTrades.filter(t => t._season === seasonF);
  if (teamF)   allTrades = allTrades.filter(t => (t.roster_ids || []).includes(teamF));
  // Display newest first
  allTrades.sort((a, b) => (b.created || 0) - (a.created || 0));

  const countEl = document.getElementById('tdb-count');
  if (countEl) countEl.textContent = `${allTrades.length} trade${allTrades.length !== 1 ? 's' : ''}`;

  if (!allTrades.length) {
    listEl.innerHTML = '<div class="coming-soon"><div class="cs-icon">🔍</div><div class="cs-title">No trades found</div></div>';
    return;
  }
  listEl.innerHTML = allTrades.map(t => renderTradeCard(t)).join('');
}

function _rosterName(rid) {
  return OWNER_INFO[rid]?.owner || `Team ${rid}`;
}
function _rosterFullName(rid) {
  const info = OWNER_INFO[rid];
  if (!info) return `Team ${rid}`;
  return info.team || info.owner || `Team ${rid}`;
}
function _playerName(sid) {
  const pd = S.players[sid];
  return pd ? `${pd.first_name} ${pd.last_name}` : `Player ${sid}`;
}
function _playerPos(sid) {
  return S.players[sid]?.position || PLAYER_POS[sid] || '?';
}
function _pickLabel(pick, traderRids = []) {
  // Only show original owner if they're not one of the two teams in this trade
  const origRid  = pick.roster_id;
  const origName = OWNER_INFO[origRid]?.owner || `Team ${origRid}`;
  const showOwner = !traderRids.includes(origRid);
  return `${pick.season} R${pick.round}${showOwner ? ` (${origName})` : ''}`;
}
function _pickVal(pick) {
  const slot  = pick.roster_id;
  // slot 1–4 = best teams (pick last = Late), slot 9–12 = worst teams (pick first = Early)
  const tier  = slot <= 4 ? 'late' : slot <= 8 ? 'mid' : 'early';
  const disc  = PICK_YEAR_DISCOUNT[parseInt(pick.season)] || 0.5;
  const ra    = Math.round((PICK_BASE_VALUES[`${pick.round}_${tier}`] || 0) * disc);
  const fc    = (S.FC && S.FC[`FP_${pick.season}_${pick.round}`]) || 0;
  if (!ra && !fc) return 0;
  if (!ra) return fc;
  if (!fc) return ra;
  return Math.round((ra * S.weights.ra + fc * S.weights.fc) / 100);
}

function renderTradeCard(trade) {
  const [ridA, ridB] = trade.roster_ids || [0, 0];
  const nameA     = _rosterName(ridA);
  const nameB     = _rosterName(ridB);
  const fullNameA = _rosterFullName(ridA);
  const fullNameB = _rosterFullName(ridB);
  const date  = trade.created
    ? new Date(trade.created).toLocaleDateString('en-GB', { day:'numeric', month:'short' })
    : '?';
  const seasonCls = trade._season ? `s${trade._season}` : '';

  // Split assets by who receives them
  const aPlayers = Object.entries(trade.adds || {}).filter(([, r]) => r === ridA).map(([sid]) => sid);
  const bPlayers = Object.entries(trade.adds || {}).filter(([, r]) => r === ridB).map(([sid]) => sid);
  const aPicks   = (trade.draft_picks || []).filter(p => p.owner_id === ridA);
  const bPicks   = (trade.draft_picks || []).filter(p => p.owner_id === ridB);
  const aFAAB    = (trade.waiver_budget || []).filter(w => w.receiver === ridA).reduce((s, w) => s + w.amount, 0);
  const bFAAB    = (trade.waiver_budget || []).filter(w => w.receiver === ridB).reduce((s, w) => s + w.amount, 0);

  function playerRow(sid) {
    const pos = _playerPos(sid); const bl = blendVal(sid);
    return `<div class="trade-asset">
      <span class="badge b${pos}">${pos}</span>
      <span class="trade-asset-name" onclick="event.stopPropagation();openModal('${sid}')">${_playerName(sid)}</span>
      ${bl ? `<span class="trade-asset-val">${fmtVal(bl)}</span>` : ''}
    </div>`;
  }

  function pickRow(pick) {
    const label = _pickLabel(pick, [ridA, ridB]);
    // Translate roster_id → draft_slot (draft order ≠ roster ID order)
    const slot = (TD.rosterToSlot[pick.season] || {})[pick.roster_id] || pick.roster_id;
    const key = `${pick.season}_${pick.round}_${slot}`;
    const resolved = TD.draftPickMap[key];
    let resLine = '';
    if (resolved) {
      // Format as R.SS (e.g. 2.02) using draft_slot, not pick_no offset (which breaks in snake drafts)
      const pickRef = `${resolved.round}.${String(resolved.slot).padStart(2, '0')}`;
      const pName = resolved.player_name ||
        (S.players[resolved.player_id] ? `${S.players[resolved.player_id].first_name} ${S.players[resolved.player_id].last_name}` : `Player ${resolved.player_id}`);
      const pPos  = resolved.pos || S.players[resolved.player_id]?.position || '';
      const usedBy = resolved.roster_id && resolved.roster_id !== pick.owner_id
        ? ` <span class="pick-res-used-by">(${_rosterName(resolved.roster_id)})</span>` : '';
      resLine = `<div class="pick-resolution">→ <strong>${pickRef}</strong>${pPos ? ` <span class="pick-res-pos b${pPos}">${pPos}</span>` : ''} ${pName}${usedBy}</div>`;
    } else if (parseInt(pick.season) <= new Date().getFullYear()) {
      resLine = `<div class="pick-resolution pick-res-pending">→ pending</div>`;
    }
    const pv = (resolved?.player_id && blendVal(resolved.player_id)) || _pickVal(pick);
    return `<div class="trade-asset pick-asset">
      <span class="trade-pick-icon">🎯</span>
      <div style="min-width:0;flex:1">
        <div class="trade-asset-name">${label}</div>
        ${resLine}
      </div>
      ${pv ? `<span class="trade-asset-val">${fmtVal(pv)}</span>` : ''}
    </div>`;
  }

  const faabRow = amt => `<div class="trade-asset"><span class="badge" style="background:var(--muted);color:var(--bg)">$</span><span class="trade-asset-name">$${amt} FAAB</span></div>`;
  const aHtml = [...aPlayers.map(playerRow), ...aPicks.map(pickRow), ...(aFAAB ? [faabRow(aFAAB)] : [])].join('') || '<span class="trade-nothing">—</span>';
  const bHtml = [...bPlayers.map(playerRow), ...bPicks.map(pickRow), ...(bFAAB ? [faabRow(bFAAB)] : [])].join('') || '<span class="trade-nothing">—</span>';

  // Current value totals (for verdict bar) — use resolved player value for spent picks
  function _pickValResolved(pick) {
    const slot = (TD.rosterToSlot[pick.season] || {})[pick.roster_id] || pick.roster_id;
    const resolved = TD.draftPickMap[`${pick.season}_${pick.round}_${slot}`];
    return (resolved?.player_id && blendVal(resolved.player_id)) || _pickVal(pick);
  }
  const aTotal = [...aPlayers.map(blendVal), ...aPicks.map(_pickValResolved)].reduce((s, v) => s + v, 0);
  const bTotal = [...bPlayers.map(blendVal), ...bPicks.map(_pickValResolved)].reduce((s, v) => s + v, 0);
  const diff   = aTotal - bTotal;
  const total  = aTotal + bTotal;
  const isFair = total === 0 || Math.abs(diff) / total < 0.10;
  const winner = isFair ? 'even' : diff > 0 ? nameA : nameB;
  const wColor = isFair ? 'var(--muted)' : diff > 0 ? 'var(--green)' : 'var(--red)';

  return `<div class="trade-card" onclick="toggleTradeCard(this)">
    <div class="trade-header">
      <div class="trade-teams">
        ${trade._tradeNum ? `<span class="trade-num">#${trade._tradeNum}</span>` : ''}
        <span class="trade-team-name">${fullNameA}</span>
        <span class="trade-arrow">⇄</span>
        <span class="trade-team-name">${fullNameB}</span>
      </div>
      <div class="trade-meta">
        <span class="trade-season-badge ${seasonCls}">${trade._season || '?'}</span>
        <span class="trade-date">${date}</span>
        <span class="trade-expand-hint">▾</span>
      </div>
    </div>
    <div class="trade-body">
      <div class="trade-side">
        <div class="trade-side-label">${nameA} receives</div>
        ${aHtml}
      </div>
      <div class="trade-divider">⇄</div>
      <div class="trade-side">
        <div class="trade-side-label">${nameB} receives</div>
        ${bHtml}
      </div>
    </div>
    <div class="trade-verdict-bar" style="display:none">
      <div style="font-size:11px;color:var(--muted);margin-bottom:.5rem;text-align:center">
        Current value · blend ${S.weights.ra}% RA / ${S.weights.fc}% FC
      </div>
      <div style="display:flex;gap:1.5rem;align-items:center;justify-content:center;flex-wrap:wrap">
        <div style="text-align:center">
          <div style="font-size:10px;color:var(--muted);margin-bottom:2px">${nameA} received</div>
          <div style="font-family:'DM Mono',monospace;font-size:1.1rem;font-weight:700;color:${aTotal>=bTotal?'var(--green)':'var(--fg)'}">${fmtVal(aTotal)}</div>
        </div>
        <div style="color:var(--muted)">vs</div>
        <div style="text-align:center">
          <div style="font-size:10px;color:var(--muted);margin-bottom:2px">${nameB} received</div>
          <div style="font-family:'DM Mono',monospace;font-size:1.1rem;font-weight:700;color:${bTotal>=aTotal?'var(--green)':'var(--fg)'}">${fmtVal(bTotal)}</div>
        </div>
      </div>
      <div style="margin-top:.4rem;font-size:12px;font-weight:600;color:${wColor};text-align:center">
        ${isFair ? '⚖ Fair trade at current values' : `✓ ${winner} came out ahead by ${fmtVal(Math.abs(diff))}`}
      </div>
      <div style="font-size:10px;color:var(--muted);text-align:center;margin-top:.2rem">
        Showing today's values — historical values not available.
      </div>
    </div>
  </div>`;
}

function toggleTradeCard(el) {
  const was = el.classList.contains('expanded');
  document.querySelectorAll('.trade-card.expanded').forEach(c => {
    c.classList.remove('expanded');
    c.querySelector('.trade-verdict-bar').style.display = 'none';
  });
  if (!was) {
    el.classList.add('expanded');
    el.querySelector('.trade-verdict-bar').style.display = '';
  }
}

// ── Pick Board rendering ───────────────────────────────────────────

function renderPickBoard() {
  const el = document.getElementById('pb-content');
  if (!el) return;

  if (!TD.loaded) {
    el.innerHTML = '<div class="coming-soon"><div class="cs-icon">🏈</div><div class="cs-title">Pick Board</div><div class="cs-desc">Open this tab to load future pick ownership.</div></div>';
    return;
  }

  const rosterIds = Object.keys(OWNER_INFO).map(Number).sort((a, b) => a - b);

  const cards = rosterIds.map(rid => {
    const info = OWNER_INFO[rid];

    // Picks this team currently holds, sorted year → round → slot
    const owned = FUTURE_PICKS
      .filter(p => p.currentRoster === rid)
      .sort((a, b) => a.year !== b.year ? a.year - b.year : a.round !== b.round ? a.round - b.round : a.slot - b.slot);

    // Picks this team originally owned but has traded away
    const tradedAway = FUTURE_PICKS
      .filter(p => p.originalRoster === rid && p.currentRoster !== rid)
      .sort((a, b) => a.year !== b.year ? a.year - b.year : a.round !== b.round ? a.round - b.round : a.slot - b.slot);

    const acquired = owned.filter(p => p.originalRoster !== rid);
    const isClean  = acquired.length === 0 && tradedAway.length === 0;

    const pickRow = (p, cls, metaHtml) => {
      const tier      = p.slot <= 4 ? 'late' : p.slot <= 8 ? 'mid' : 'early';
      const tierLabel = tier.charAt(0).toUpperCase() + tier.slice(1);
      return `<div class="pb-pick-row ${cls}">
        <div class="pb-pick-label">
          <span class="pb-year-tag">${p.year}</span>
          <span class="pb-round">R${p.round}</span>
          <span class="pb-tier pb-tier-${tier}">${tierLabel}</span>
        </div>
        <div class="pb-pick-meta">${metaHtml}</div>
      </div>`;
    };

    const acquiredRows = acquired.map(p => {
      const fromInfo = OWNER_INFO[p.originalRoster];
      return pickRow(p, 'pb-acquired',
        `<span class="pb-from">from ${fromInfo?.owner || `Team ${p.originalRoster}`}</span>
         <span class="pb-pick-val">${fmtVal(p.ra)}</span>`);
    }).join('');

    const awayRows = tradedAway.map(p => {
      const toInfo = OWNER_INFO[p.currentRoster];
      return pickRow(p, 'pb-away',
        `<span class="pb-to">→ ${toInfo?.owner || `Team ${p.currentRoster}`}</span>
         <span class="pb-pick-val">${fmtVal(p.ra)}</span>`);
    }).join('');

    const avatarHtml = info.logo
      ? `<img src="${info.logo}" alt="${info.owner}" onerror="this.style.display='none'">`
      : `<div style="width:30px;height:30px;border-radius:50%;background:var(--bg4);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;color:var(--muted);flex-shrink:0">${info.owner.charAt(0)}</div>`;

    const body = isClean
      ? `<div class="pb-own-picks">All own picks</div>`
      : `${acquired.length ? `
          <div class="pb-section-header">Acquired</div>
          <div class="pb-picks-list">${acquiredRows}</div>
        ` : ''}
        ${tradedAway.length ? `
          <div class="pb-away-header">Traded away</div>
          <div class="pb-picks-list">${awayRows}</div>
        ` : ''}`;

    return `<div class="pb-card${isClean ? ' pb-card-clean' : ''}">
      <div class="pb-card-header">
        ${avatarHtml}
        <div>
          <div class="pb-card-owner">${info.owner}</div>
          <div class="pb-card-team">${info.team}</div>
        </div>
        <div class="pb-card-count">${owned.length} pick${owned.length !== 1 ? 's' : ''}</div>
      </div>
      ${body}
    </div>`;
  }).join('');

  const legend = `<div class="pb-legend">
    <span><span class="pb-legend-dot acquired"></span>Acquired via trade</span>
    <span><span class="pb-legend-dot away"></span>Traded away</span>
  </div>`;

  el.innerHTML = legend + `<div class="pb-grid">${cards}</div>`;
}

// ── URL hash ───────────────────────────────────────────────────────
function restoreSeasonHash() {
  const hash = location.hash.slice(1);
  if (!hash) return;
  const validTabs = ['power','srosters','needs','trade','tradedb','pickboard','injuries','matchups','heatmap'];
  if (!validTabs.includes(hash)) return;
  const btn = [...document.querySelectorAll('.stab-btn')].find(b => b.getAttribute('onclick')?.includes(`'${hash}'`));
  if (btn) {
    document.querySelectorAll('.stab-pane').forEach(el=>el.classList.remove('active'));
    document.querySelectorAll('.stab-btn').forEach(el=>el.classList.remove('active'));
    document.getElementById('stab-'+hash).classList.add('active');
    btn.classList.add('active');
  }
}

// Pick values are baked into FUTURE_PICKS at init (see data.js PICK_BASE_VALUES).

// ── Source label helper ────────────────────────────────────────────
function srcLabel(result) {
  if (!result.ok) return '⚠ failed';
  if (result.source === 'file') return '✓ cached';
  return '✓ live';
}

// ── Update cache age display ───────────────────────────────────────
function updateCacheAgeUI() {
  const el = document.getElementById('cache-age');
  if (!el) return;
  const timestamps = [window.CACHE_TIMESTAMPS.ra, window.CACHE_TIMESTAMPS.fc, window.CACHE_TIMESTAMPS.sleeper].filter(Boolean);
  if (!timestamps.length) { el.textContent = ''; return; }
  el.textContent = 'Data from ' + _fmtAge(Math.min(...timestamps));
}

// ── Init ───────────────────────────────────────────────────────────
async function initSeason(forceRefresh = false) {
  setSStatus('Loading…');
  const refreshBtn = document.getElementById('refresh-btn');
  if (refreshBtn) { refreshBtn.disabled = true; refreshBtn.textContent = 'Refreshing…'; }

  // ── Sleeper: league / users / rosters ─────────────────────────────
  let sleeperSource = 'live';
  try {
    if (!forceRefresh) {
      try {
        const res = await fetch('/cache/sleeper-league.json');
        if (res.ok) {
          const json = await res.json();
          S.league = json.league; S.users = json.users; S.rosters = json.rosters;
          window.CACHE_TIMESTAMPS.sleeper = json._fetched_at || null;
          sleeperSource = 'file';
        }
      } catch (_) { /* fall through to live */ }
    }
    if (sleeperSource === 'live' || forceRefresh) {
      const [lr,ur,rr] = await Promise.all([
        fetch(`https://api.sleeper.app/v1/league/${LEAGUE_ID}`),
        fetch(`https://api.sleeper.app/v1/league/${LEAGUE_ID}/users`),
        fetch(`https://api.sleeper.app/v1/league/${LEAGUE_ID}/rosters`),
      ]);
      S.league=await lr.json(); S.users=await ur.json(); S.rosters=await rr.json();
      window.CACHE_TIMESTAMPS.sleeper = Date.now();
      sleeperSource = 'live';
    }
    document.getElementById('s-league-name').textContent = S.league.name||'Dynasty League';
    document.getElementById('s-league-sub').textContent  = `${S.league.total_rosters} teams · Season ${S.league.season} · ${S.league.status}`;
  } catch(e) { setSStatus('Sleeper error','err'); return; }

  // ── RA + FC in parallel ────────────────────────────────────────────
  const [raResult, fcResult] = await Promise.all([
    loadRosterAudit(S.RA2, forceRefresh),
    loadFantasyCalc(S.FC,  forceRefresh),
  ]);

  document.getElementById('ra-st').textContent = srcLabel(raResult);
  document.getElementById('ra-st').style.color = raResult.ok ? 'var(--green)' : 'var(--red)';
  Object.entries(S.RA2).forEach(([sid,v]) => { window.RA[sid] = {sf:v}; });

  document.getElementById('fc-st').textContent = srcLabel(fcResult);
  document.getElementById('fc-st').style.color = fcResult.ok ? 'var(--green)' : 'var(--red)';
  // Merge static FC pick values (FC API doesn't return pick data)
  if (window.FC_PICK_VALUES) Object.assign(S.FC, FC_PICK_VALUES);

  // ── Sleeper players ────────────────────────────────────────────────
  setSStatus('Loading players…');
  try {
    let loaded = false;
    if (!forceRefresh) {
      try {
        const res = await fetch('/cache/sleeper-players.json');
        if (res.ok) { const json = await res.json(); S.players = json.data; loaded = true; }
      } catch (_) { /* fall through to live */ }
    }
    if (!loaded) {
      const res = await fetch('https://api.sleeper.app/v1/players/nfl');
      S.players = await res.json();
    }
  } catch(e) { console.warn('Players load failed', e); }

  const allCached = raResult.source === 'file' && fcResult.source === 'file' && sleeperSource === 'file';
  setSStatus(allCached ? 'Cached ✓' : 'Live ✓', 'live');
  updateCacheAgeUI();
  if (refreshBtn) { refreshBtn.disabled = false; refreshBtn.textContent = '↺ Refresh'; }

  buildRosterRows();
  renderPowerRankings();
  renderRosterTable();
  renderNeeds();
  renderInjuries();
  renderHeatmap();
  tcBuildTeamDropdowns();
  restoreSeasonHash();
}

async function refreshData() {
  S.RA2 = {}; S.FC = {}; S.players = {}; S.league = null; S.users = []; S.rosters = [];
  await initSeason(true);
}

initSeason();
