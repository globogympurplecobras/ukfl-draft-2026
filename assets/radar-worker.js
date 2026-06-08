// ── Radar / Pentagon charts — saved for future use ──────────────────
// Not currently loaded by any page. To activate:
//   1. Add <script src="assets/radar-worker.js"></script> to draft.html
//   2. Add <div id="radar-grid"></div> to the needs tab
//   3. Call buildRadarSection(teamPosVals, teamRank, rids, n, rankColor) from buildNeeds()

function buildRadarSection(teamPosVals, teamRank, rids, n, rankColor) {
  const POSITIONS = ['QB','RB','WR','TE'];

  // Axis positions for 4-point diamond (QB top, RB right, WR bottom, TE left)
  const axes = [
    { pos:'QB', angle:-90 },  // top
    { pos:'RB', angle:  0 },  // right
    { pos:'WR', angle: 90 },  // bottom
    { pos:'TE', angle:180 },  // left
  ];
  const cx=60, cy=60, r=38;

  function pt(angle, frac) {
    const rad = angle * Math.PI / 180;
    return { x: cx + Math.cos(rad)*r*frac, y: cy + Math.sin(rad)*r*frac };
  }

  const gridPolys = [0.25,0.5,0.75,1].map(frac => {
    const pts = axes.map(a => { const p=pt(a.angle,frac); return `${p.x},${p.y}`; }).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="var(--border)" stroke-width="${frac===1?1:0.5}"/>`;
  }).join('');

  const axisLines = axes.map(a => {
    const p = pt(a.angle, 1);
    return `<line x1="${cx}" y1="${cy}" x2="${p.x}" y2="${p.y}" stroke="var(--border)" stroke-width="0.5"/>`;
  }).join('');

  const radarCards = rids.map(rid => {
    const info = OWNER_INFO[rid];
    // Shape based on league rank (0=weakest, 1=strongest) so all 12 are directly comparable
    const teamPts = axes.map(a => {
      const rank = teamRank[rid][a.pos]; // 1=weakest, n=strongest
      const frac = (rank - 1) / (n - 1);
      return pt(a.angle, Math.max(frac, 0.05));
    });
    const polyPts = teamPts.map(p=>`${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

    const axisLabels = axes.map(a => {
      const lp = pt(a.angle, 1.28);
      return `<text x="${lp.x.toFixed(1)}" y="${lp.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="8.5" font-weight="700" fill="${POS_COL[a.pos]}">${a.pos}</text>`;
    }).join('');

    const rankLabels = axes.map(a => {
      const rank = teamRank[rid][a.pos];
      const { col:textCol } = rankColor(rank);
      const lp = pt(a.angle, 0.78);
      return `<text x="${lp.x.toFixed(1)}" y="${lp.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="7" fill="${textCol}" font-weight="600">#${rank}</text>`;
    }).join('');

    const logoHtml = info.logo
      ? `<img src="${info.logo}" class="team-logo-sm" style="width:22px;height:22px;border-radius:4px" onerror="this.style.display='none'" loading="lazy">`
      : '';

    return `<div class="radar-card">
      <div class="radar-header">
        ${logoHtml}
        <div>
          <div class="radar-owner">${info.owner}</div>
          <div class="radar-team">${info.team}</div>
        </div>
      </div>
      <svg viewBox="0 0 120 120" class="radar-svg">
        ${gridPolys}${axisLines}
        <polygon points="${polyPts}" fill="var(--wr)" fill-opacity="0.22" stroke="var(--wr)" stroke-width="1.8" stroke-linejoin="round"/>
        ${axisLabels}${rankLabels}
      </svg>
    </div>`;
  }).join('');

  document.getElementById('radar-grid').innerHTML = `<div class="radar-grid">${radarCards}</div>`;
}
