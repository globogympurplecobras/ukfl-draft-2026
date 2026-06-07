// ── Draft page JS ──────────────────────────────────────────────────
document.getElementById('nav-logo').src = LOGO_DATA_URI;

// ── State ──────────────────────────────────────────────────────────
window.RA = {};   // {sid: {sf: number}}
window.FC = {};   // {sid: number} — also on window so shared modal can read it
const FC  = window.FC;

function getRAVal(sid)  { return window.RA[sid]?.sf || 0; }
function getFCVal(sid)  { return FC[sid] || 0; }

// ── Pick slot RA value ─────────────────────────────────────────────
// Looks up RA's published value for a given pick position (2026 draft).
// Returns 0 if RA hasn't published 2026 slot values.
function getPickSlotRA(round, slot) {
  const tier = slot <= 4 ? 'early' : slot <= 8 ? 'mid' : 'late';
  return window.RA[`2026_${round}_${tier}`]?.sf || 0;
}
function anyPickSlotValues() {
  return PICKS.some(p => getPickSlotRA(p.r, p.s) > 0);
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
      const dStr = p.diff!==null?(p.diff>0?'+':'')+p.diff.toFixed(1):'—';
      const dColor = p.diff===null?'var(--muted)':p.diff>=2?'var(--green)':p.diff<=-2?'var(--red)':'var(--muted)';
      const slotRA = getPickSlotRA(p.r, p.s);
      const pickRoiColor = !slotRA||!val?'var(--muted)':val>=slotRA*1.1?'var(--green)':val>=slotRA*0.85?'var(--muted2)':'var(--amber)';
      return `<div class="rc-rookie-item">
        <span style="display:flex;align-items:center;gap:6px">
          ${avatarImg(p.sid,'player-avatar-sm')}
          <span><span class="badge b${p.pos}" style="font-size:9px;padding:1px 5px">${p.pos}</span> ${p.name}</span>
        </span>
        <span style="display:flex;gap:8px;align-items:center">
          ${slotRA?`<span style="color:var(--muted);font-family:'DM Mono',monospace;font-size:10px" title="Pick slot RA value">${fmtVal(slotRA)}→</span>`:''}
          ${val?`<span style="color:${pickRoiColor};font-family:'DM Mono',monospace;font-size:11px">${fmtVal(val)}</span>`:''}
          <span style="color:${dColor};font-family:'DM Mono',monospace;font-size:11px">${dStr}</span>
        </span>
      </div>`;
    }).join('') : '<div style="font-size:12px;color:var(--red)">⚠️ No picks made</div>';

    return `<div class="roster-card">
      <div class="rc-header">
        <div><div class="rc-name">${info.owner}</div><div class="rc-team">${info.team}</div></div>
        <div style="text-align:right">
          <div class="badge ${cls}" style="font-size:14px;padding:3px 10px">${g}</div>
          <div style="font-size:11px;color:${gradeColor};font-family:'DM Mono',monospace;margin-top:3px">${avgStr} avg diff</div>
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
        <div class="rc-rookie-label">2026 rookies · RA value · ADP diff</div>
        ${rookieItems}
      </div>
    </div>`;
  }).join('');
}

// ── Needs table ────────────────────────────────────────────────────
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

  const rows = Object.keys(OWNER_INFO).map(Number).sort((a,b) => {
    const thin = rid => ['QB','RB','WR','TE'].filter(pos => {
      const ex=getRosterPosValues(rid); const rk=getRookiePosValues(rid);
      return (ex[pos]||0)+(rk[pos]||0) <= thinThresh[pos];
    }).length;
    return thin(b)-thin(a);
  });

  const maxTV = Math.max(...rows.map(rosterTotalValue))||1;

  document.getElementById('needs-body').innerHTML = rows.map(rid => {
    const info = OWNER_INFO[rid];
    const totalVal = rosterTotalValue(rid); const rookieVal = rookieValueAdded(rid);
    const exPv = getRosterPosValues(rid); const rkPv = getRookiePosValues(rid);
    const posCells = ['QB','RB','WR','TE'].map(pos => {
      const exV=exPv[pos]||0; const rkV=rkPv[pos]||0; const afterV=exV+rkV;
      const thin=afterV<=thinThresh[pos]; const wasThin=exV<=thinThresh[pos];
      const color=thin?'var(--red)':wasThin?'var(--green)':'var(--text)'; const tag=thin?'⚠️':wasThin&&!thin?'✓':'';
      return `<td style="font-size:12px;color:${color};font-family:'DM Mono',monospace">${fmtVal(exV)}→${fmtVal(afterV)} ${tag}</td>`;
    }).join('');
    const filled    = ['QB','RB','WR','TE'].filter(pos => { const exV=exPv[pos]||0; const rkV=rkPv[pos]||0; return exV<=thinThresh[pos]&&(exV+rkV)>thinThresh[pos]; });
    const stillThin = ['QB','RB','WR','TE'].filter(pos => { return (exPv[pos]||0)+(rkPv[pos]||0)<=thinThresh[pos]; });
    const valColor  = totalVal>maxTV*0.8?'var(--green)':totalVal<maxTV*0.5?'var(--red)':'var(--text)';
    return `<tr>
      <td class="pw">${info.owner}</td><td class="on">${info.team}</td>
      <td style="font-family:'DM Mono',monospace;font-size:12px;color:${valColor}">${fmtVal(totalVal)}<span style="color:var(--green);margin-left:4px">+${fmtVal(rookieVal)}</span></td>
      ${posCells}
      <td style="font-size:12px;color:var(--green)">${filled.length?filled.join(', '):'—'}</td>
      <td style="font-size:12px;color:var(--red)">${stillThin.length?stillThin.join(', '):'—'}</td>
    </tr>`;
  }).join('');
}

// ── Highlights ─────────────────────────────────────────────────────
function buildHighlights() {
  const w = PICKS.filter(p=>p.diff!==null);
  document.getElementById('reaches-body').innerHTML = [...w].sort((a,b)=>a.diff-b.diff).filter(p=>p.diff<-1.5).map(p=>pickRow(p,true)).join('');
  document.getElementById('values-body').innerHTML  = [...w].sort((a,b)=>b.diff-a.diff).filter(p=>p.diff>1.5).map(p=>pickRow(p,true)).join('');
}

// ── Positions tab ──────────────────────────────────────────────────
let posChartInst = null;
function buildPositions() {
  document.getElementById('pos-body').innerHTML = '';
  ['QB','RB','WR','TE'].forEach(pos => {
    const pp=PICKS.filter(p=>p.pos===pos); const w=pp.filter(p=>p.diff!==null);
    const avg=w.length?w.reduce((s,p)=>s+p.diff,0)/w.length:null;
    const totalRaVal=pp.reduce((s,p)=>s+getRAVal(p.sid),0);
    const rounds=[1,2,3,4].map(r=>pp.filter(p=>p.r===r).length);
    const avgStr=avg!==null?(avg>=0?'+':'')+avg.toFixed(1):'—';
    document.getElementById('pos-body').innerHTML += `<tr>
      <td><span class="badge b${pos}">${pos}</span></td><td>${pp.length}</td>
      <td class="${avg!==null?diffClass(avg):'dz'}">${avgStr}</td>
      <td style="font-family:'DM Mono',monospace;font-size:12px;color:var(--green)">${fmtVal(totalRaVal)}</td>
      ${rounds.map(n=>`<td style="color:var(--muted);font-size:12px">${n||'—'}</td>`).join('')}
    </tr>`;
  });
  if (posChartInst) posChartInst.destroy();
  posChartInst = new Chart(document.getElementById('posChart'), {
    type:'bar',
    data:{labels:['R1','R2','R3','R4'],datasets:[
      {label:'QB',data:[2,0,2,1],backgroundColor:'#F06A2788'},
      {label:'RB',data:[3,2,3,6],backgroundColor:'#4DBF9188'},
      {label:'WR',data:[6,8,5,2],backgroundColor:'#60A8F088'},
      {label:'TE',data:[1,2,2,3],backgroundColor:'#D16FE488'},
    ]},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{labels:{color:'var(--muted)',font:{size:12},boxWidth:12}}},
      scales:{x:{stacked:true,ticks:{color:'var(--muted)'},grid:{color:'rgba(255,255,255,0.05)'}},
              y:{stacked:true,ticks:{color:'var(--muted)',stepSize:2},grid:{color:'rgba(255,255,255,0.05)'}}}}
  });
}

// ── Main chart ─────────────────────────────────────────────────────
let mainChartInst = null;
function buildChart() {
  const w = PICKS.filter(p=>p.adp!==null);
  const maxRa = Math.max(...w.map(p=>getRAVal(p.sid)));
  const datasets = ['QB','RB','WR','TE'].map(pos => ({
    label:pos,
    data:w.filter(p=>p.pos===pos).map(p => {
      const raV=getRAVal(p.sid)||500;
      return {x:p.pick,y:p.adp,n:p.name,owner:p.owner,diff:p.diff,r:Math.max(5,Math.round(raV/maxRa*20)),sid:p.sid};
    }),
    backgroundColor:POS_COL[pos]+'BB',
    pointRadius:ctx=>ctx.raw.r,
    pointHoverRadius:ctx=>ctx.raw.r+3,
  }));
  const mx = Math.max(...w.map(p=>Math.max(p.pick,p.adp)))+3;
  datasets.push({label:'Fair value',data:[{x:0,y:0},{x:mx,y:mx}],type:'line',borderColor:'rgba(255,255,255,0.12)',borderDash:[5,5],borderWidth:1.5,pointRadius:0,fill:false});
  if (mainChartInst) mainChartInst.destroy();
  mainChartInst = new Chart(document.getElementById('mainChart'), {
    type:'scatter',data:{datasets},
    options:{responsive:true,maintainAspectRatio:false,
      plugins:{legend:{display:false},tooltip:{callbacks:{label:ctx=>{
        if(ctx.dataset.label==='Fair value')return null;
        const d=ctx.raw;
        return[`${d.n} (${d.owner})`,`Pick ${d.x}  ·  ADP ${d.y.toFixed(1)}  ·  diff ${fmtDiff(d.diff)}`,`RA: ${fmtVal(getRAVal(d.sid))}`];
      }}}},
      scales:{
        x:{title:{display:true,text:'Pick number',color:'var(--muted)',font:{size:12}},min:0,ticks:{color:'var(--muted)'},grid:{color:'rgba(255,255,255,0.05)'}},
        y:{title:{display:true,text:'SF ADP',color:'var(--muted)',font:{size:12}},min:0,ticks:{color:'var(--muted)'},grid:{color:'rgba(255,255,255,0.05)'}},
      }
    }
  });
  document.getElementById('chart-legend').innerHTML = ['QB','RB','WR','TE'].map(pos=>
    `<span class="legend-item"><span class="legend-dot" style="background:${POS_COL[pos]}"></span>${pos}</span>`
  ).join('') + '<span class="legend-item" style="margin-left:8px;font-size:11px;color:var(--muted)">Bubble size = RA value</span>';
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
  const tabs = ['picks','rosters','needs','highlights','positions','chart'];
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

  const validTabs = ['picks','rosters','needs','highlights','positions','chart'];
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
  buildPositions();
  buildChart();
  restoreDraftHash();
}

init();
