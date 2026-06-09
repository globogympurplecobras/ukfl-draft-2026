// ── UKFL 2025 Rookie Draft Data ──────────────────────────────────────
// Static snapshot of the 2025 UKFL rookie draft (4 rounds, 12 teams, linear).
// roster = roster_id of the team that made the pick (after any traded picks).
// adp is omitted — no ADP data recorded for 2025.

const PICKS_2025 = [
  {pick:1,  r:1, s:1,  name:"Ashton Jeanty",      pos:"RB", team:"LV",  roster:1,  sid:"12527"},
  {pick:2,  r:1, s:2,  name:"Tetairoa McMillan",   pos:"WR", team:"CAR", roster:2,  sid:"12526"},
  {pick:3,  r:1, s:3,  name:"Omarion Hampton",     pos:"RB", team:"LAC", roster:9,  sid:"12507"},
  {pick:4,  r:1, s:4,  name:"Travis Hunter",       pos:"WR", team:"JAX", roster:12, sid:"12530"},
  {pick:5,  r:1, s:5,  name:"Colston Loveland",    pos:"TE", team:"CHI", roster:4,  sid:"12517"},
  {pick:6,  r:1, s:6,  name:"Cam Ward",            pos:"QB", team:"TEN", roster:1,  sid:"12522"},
  {pick:7,  r:1, s:7,  name:"RJ Harvey",           pos:"RB", team:"DEN", roster:6,  sid:"12489"},
  {pick:8,  r:1, s:8,  name:"Emeka Egbuka",        pos:"WR", team:"TB",  roster:7,  sid:"12514"},
  {pick:9,  r:1, s:9,  name:"TreVeyon Henderson",  pos:"RB", team:"NE",  roster:5,  sid:"12529"},
  {pick:10, r:1, s:10, name:"Quinshon Judkins",    pos:"RB", team:"CLE", roster:8,  sid:"12512"},
  {pick:11, r:1, s:11, name:"Kaleb Johnson",       pos:"RB", team:"PIT", roster:11, sid:"12504"},
  {pick:12, r:1, s:12, name:"Luther Burden",       pos:"WR", team:"CHI", roster:10, sid:"12519"},
  {pick:13, r:2, s:1,  name:"Matthew Golden",      pos:"WR", team:"GB",  roster:8,  sid:"12501"},
  {pick:14, r:2, s:2,  name:"Tyler Warren",        pos:"TE", team:"IND", roster:2,  sid:"12518"},
  {pick:15, r:2, s:3,  name:"Jayden Higgins",      pos:"WR", team:"HOU", roster:9,  sid:"12484"},
  {pick:16, r:2, s:4,  name:"Bhayshul Tuten",      pos:"RB", team:"JAX", roster:2,  sid:"12490"},
  {pick:17, r:2, s:5,  name:"Cam Skattebo",        pos:"RB", team:"NYG", roster:4,  sid:"12481"},
  {pick:18, r:2, s:6,  name:"Tre' Harris",         pos:"WR", team:"LAC", roster:3,  sid:"12509"},
  {pick:19, r:2, s:7,  name:"Jack Bech",           pos:"WR", team:"LV",  roster:12, sid:"12483"},
  {pick:20, r:2, s:8,  name:"Tyler Shough",        pos:"QB", team:"NO",  roster:7,  sid:"12545"},
  {pick:21, r:2, s:9,  name:"Mason Taylor",        pos:"TE", team:"NYJ", roster:5,  sid:"12498"},
  {pick:22, r:2, s:10, name:"Jaxson Dart",         pos:"QB", team:"NYG", roster:6,  sid:"12508"},
  {pick:23, r:2, s:11, name:"Jalen Milroe",        pos:"QB", team:"SEA", roster:11, sid:"12510"},
  {pick:24, r:2, s:12, name:"Jaydon Blue",         pos:"RB", team:"DAL", roster:10, sid:"12457"},
  {pick:25, r:3, s:1,  name:"Shedeur Sanders",     pos:"QB", team:"CLE", roster:4,  sid:"12524"},
  {pick:26, r:3, s:2,  name:"Kyle Williams",       pos:"WR", team:"NE",  roster:2,  sid:"12547"},
  {pick:27, r:3, s:3,  name:"Elijah Arroyo",       pos:"TE", team:"SEA", roster:9,  sid:"12521"},
  {pick:28, r:3, s:4,  name:"Jaylin Noel",         pos:"WR", team:"HOU", roster:1,  sid:"12536"},
  {pick:29, r:3, s:5,  name:"Elic Ayomanor",       pos:"WR", team:"TEN", roster:8,  sid:"12499"},
  {pick:30, r:3, s:6,  name:"Dylan Sampson",       pos:"RB", team:"CLE", roster:12, sid:"12469"},
  {pick:31, r:3, s:7,  name:"Devin Neal",          pos:"RB", team:"NO",  roster:3,  sid:"12476"},
  {pick:32, r:3, s:8,  name:"Harold Fannin",       pos:"TE", team:"CLE", roster:7,  sid:"12506"},
  {pick:33, r:3, s:9,  name:"Jalen Royals",        pos:"WR", team:"KC",  roster:5,  sid:"12505"},
  {pick:34, r:3, s:10, name:"Terrance Ferguson",   pos:"TE", team:"LAR", roster:3,  sid:"12487"},
  {pick:35, r:3, s:11, name:"Ollie Gordon",        pos:"RB", team:"MIA", roster:11, sid:"12495"},
  {pick:36, r:3, s:12, name:"Pat Bryant",          pos:"WR", team:"DEN", roster:10, sid:"12492"},
  {pick:37, r:4, s:1,  name:"Dont'e Thornton",     pos:"WR", team:"LV",  roster:8,  sid:"12541"},
  {pick:38, r:4, s:2,  name:"Trevor Etienne",      pos:"RB", team:"CAR", roster:2,  sid:"12531"},
  {pick:39, r:4, s:3,  name:"Will Howard",         pos:"QB", team:"PIT", roster:9,  sid:"12511"},
  {pick:40, r:4, s:4,  name:"Jarquez Hunter",      pos:"RB", team:"LAR", roster:1,  sid:"11569"},
  {pick:41, r:4, s:5,  name:"Tai Felton",          pos:"WR", team:"MIN", roster:4,  sid:"12496"},
  {pick:42, r:4, s:6,  name:"Tory Horton",         pos:"WR", team:"SEA", roster:12, sid:"12497"},
  {pick:43, r:4, s:7,  name:"Jordan James",        pos:"RB", team:"SF",  roster:6,  sid:"12467"},
  {pick:44, r:4, s:8,  name:"Woody Marks",         pos:"RB", team:"HOU", roster:1,  sid:"12474"},
  {pick:45, r:4, s:9,  name:"Kyle Monangai",       pos:"RB", team:"CHI", roster:5,  sid:"12534"},
  {pick:46, r:4, s:10, name:"Chimere Dike",        pos:"WR", team:"TEN", roster:12, sid:"12540"},
  {pick:47, r:4, s:11, name:"Brashard Smith",      pos:"RB", team:"KC",  roster:11, sid:"12455"},
  {pick:48, r:4, s:12, name:"Dillon Gabriel",      pos:"QB", team:"CLE", roster:10, sid:"12486"},
];

PICKS_2025.forEach(p => {
  p.diff  = null; // no ADP data for 2025
  p.adp   = null;
  p.owner = OWNER_INFO[p.roster]?.owner || '?';
});
