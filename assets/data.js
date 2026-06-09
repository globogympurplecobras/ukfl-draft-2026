// ── UKFL SHARED DATA ────────────────────────────────────────────────
// Single source of truth for rosters, picks, owners, player positions.
// Both draft.html and season.html import this file.

const OWNER_INFO = {
  1:{owner:"Jon",    team:"Globo Gym Purple Cobras", logo:"https://sleepercdn.com/uploads/d7d275df6fec74ef60f5a09d86ae3261"},
  2:{owner:"Katie",  team:"Barbie's Dreamboats",     logo:"https://sleepercdn.com/uploads/426754acf971757f55708823924ae94e.jpg"},
  3:{owner:"Nick",   team:"Saints of Anarchy",       logo:"https://sleepercdn.com/uploads/d726ff8214de5dd8e006c318a8e0bb22.jpg"},
  4:{owner:"Graham", team:"Ealing Eagles",           logo:"https://sleepercdn.com/uploads/84a14631519b2e664e8ef4098ddfcdb5.jpg"},
  5:{owner:"Steel",  team:"Steel Trying",            logo:"https://sleepercdn.com/uploads/34db67e167b778dae820ab00d0aa0a66.jpg"},
  6:{owner:"Bob N",  team:"San Frantasy Football",   logo:"https://sleepercdn.com/uploads/0de06ca6488cd37a12a9ead449d81d6a.jpg"},
  7:{owner:"Mark",   team:"Darth Raider",            logo:"https://sleepercdn.com/avatars/thumbs/4f4090e5e9c3941414db40a871e3e909"},
  8:{owner:"Damon",  team:"Wyverns",                 logo:"https://sleepercdn.com/uploads/01f6eb5ff0c27040f22d1e1d28670932.jpg"},
  9:{owner:"Bobby P",team:"Hey Darnold!",            logo:"https://sleepercdn.com/uploads/46f81a7e39eed82168aedf5ac5ebd3e6.jpg"},
  10:{owner:"Iain",  team:"Se7enthDemon",            logo:"https://sleepercdn.com/uploads/94e2bccf8e85f8f702128b88ee58018d.jpg"},
  11:{owner:"Hamish",team:"Fridge Raiders",          logo:"https://sleepercdn.com/uploads/3d876000b8913b554f41d5dbf1bb13fe"},
  12:{owner:"Rod",   team:"Sea Pandas",              logo:"https://sleepercdn.com/uploads/061a0acb1fb6ffb6c07de0386c638d0c.jpg"},
};

const ROSTER_IDS = {
  1:["11569","11576","11581","11583","11604","11620","11628","12471","12474","12493","12522","12527","12535","12536","12543","13272","13319","13417","13421","4984","7523","7543","8112","9221","9230","9488","9500","9508"],
  2:["10229","11199","11560","11610","11631","11643","1166","12490","12518","12526","12531","12547","13279","13305","13405","13414","1479","5096","5844","5967","6797","6945","7569","7596","7600","8155","9225","9484"],
  3:["11563","11565","11584","11618","11632","11646","12476","12487","12509","12641","12718","7588","8111","8130","8134","8150","8167","9224","9480","9486","9487","9502","9758"],
  4:["10222","10444","11575","11586","12481","12496","12517","12524","12533","12670","13268","13278","13301","13302","13400","3257","4018","5846","5870","6803","6804","7526","8148","8154","9506","9509"],
  5:["11603","11616","11651","11834","12498","12505","12529","12534","13276","13285","13338","13420","1373","2216","3294","4866","4881","4950","4981","5045","7002","7670","8138","8146","8147","8180"],
  6:["11597","11625","11655","12467","12485","12489","12508","13287","13293","13294","13303","2449","4034","4217","5012","5859","6790","6865","7049","7527","7528","7591","8126","8183","8408","8698","9997"],
  7:["10232","11564","11570","11629","11636","12506","12514","12545","13282","13311","13348","1426","1466","2374","3198","4033","4983","5849","5850","5857","5892","6768","6794","7021","7496","9494","9753"],
  8:["12470","12499","12501","12512","12541","13296","13330","13347","13353","13380","13402","2133","3271","4039","4046","4988","5022","5872","6813","6819","7090","7587","8132","8142","8144","8676","8800","9228"],
  9:["10219","10236","11435","11562","11596","11624","11626","11635","11637","11783","12484","12507","12511","12521","13275","13289","13346","13349","4035","4943","7564","7611","8117","8228","9229"],
  10:["11559","11566","11589","11627","11638","12457","12492","12519","13269","13274","13298","13345","13423","19","3214","4892","6149","6783","6786","6806","7525","7553","8131","8143","8151","9756"],
  11:["10213","10859","11647","12455","12495","12502","12504","12510","12539","13286","13317","13320","13416","4137","421","5001","5927","5947","6770","6801","7547","8121","8136","9226","9504","96"],
  12:["11557","11599","11600","12469","12483","12497","12530","12540","13281","13288","13337","13403","3163","3269","4037","4199","5848","6130","6904","7567","7594","8110","8137","8205","9493","9754"],
};

const PLAYER_POS = {
  "19":"QB","96":"QB","421":"QB","1166":"QB","1373":"QB","1426":"WR","1466":"TE","1479":"WR",
  "2133":"WR","2216":"WR","2374":"WR","2449":"WR","3163":"QB","3198":"RB","3214":"TE","3257":"QB",
  "3269":"WR","3271":"TE","3294":"QB","4018":"RB","4033":"TE","4034":"RB","4035":"RB","4037":"WR",
  "4039":"WR","4046":"QB","4137":"RB","4199":"RB","4217":"TE","4866":"RB","4881":"QB","4892":"QB",
  "4943":"QB","4950":"WR","4981":"WR","4983":"WR","4984":"QB","4988":"RB","5001":"TE","5012":"TE",
  "5022":"TE","5045":"WR","5096":"WR","5844":"TE","5846":"WR","5848":"WR","5849":"QB","5850":"RB",
  "5857":"TE","5859":"WR","5870":"QB","5872":"WR","5892":"RB","5927":"WR","5947":"WR","5967":"RB",
  "6130":"RB","6149":"WR","6768":"QB","6770":"QB","6783":"WR","6786":"WR","6790":"RB","6794":"WR",
  "6797":"QB","6801":"WR","6803":"WR","6804":"QB","6806":"RB","6813":"RB","6819":"WR","6865":"TE",
  "6904":"QB","6945":"RB","7002":"TE","7021":"RB","7049":"WR","7090":"WR","7496":"WR","7523":"QB",
  "7525":"WR","7526":"WR","7527":"QB","7528":"RB","7543":"RB","7547":"WR","7553":"TE","7564":"WR",
  "7567":"RB","7569":"WR","7587":"WR","7588":"RB","7591":"QB","7594":"RB","7596":"WR","7600":"TE",
  "7611":"RB","7670":"WR","8110":"TE","8111":"TE","8112":"WR","8117":"WR","8121":"WR","8126":"WR",
  "8130":"TE","8131":"TE","8132":"RB","8134":"WR","8136":"RB","8137":"WR","8138":"RB","8142":"WR",
  "8143":"RB","8144":"WR","8146":"WR","8147":"WR","8148":"WR","8150":"RB","8151":"RB","8154":"RB",
  "8155":"RB","8167":"WR","8180":"WR","8183":"QB","8205":"RB","8228":"RB","8408":"RB","8676":"WR",
  "8698":"TE","8800":"RB","9221":"RB","9224":"RB","9225":"RB","9226":"RB","9228":"QB","9229":"QB",
  "9230":"QB","9480":"TE","9484":"TE","9486":"WR","9487":"WR","9488":"WR","9493":"WR","9494":"WR",
  "9500":"WR","9502":"WR","9504":"WR","9506":"RB","9508":"RB","9509":"RB","9753":"RB","9754":"WR",
  "9756":"WR","9758":"QB","9997":"WR","10213":"WR","10219":"RB","10222":"WR","10229":"WR",
  "10232":"WR","10236":"TE","10444":"WR","10859":"TE","11199":"RB","11435":"RB","11557":"QB",
  "11559":"QB","11560":"QB","11562":"QB","11563":"QB","11564":"QB","11565":"QB","11566":"QB",
  "11569":"RB","11570":"RB","11575":"RB","11576":"RB","11581":"RB","11583":"RB","11584":"RB",
  "11586":"RB","11589":"RB","11596":"TE","11597":"TE","11599":"TE","11600":"TE","11603":"TE",
  "11604":"TE","11610":"WR","11618":"WR","11620":"WR","11624":"WR","11625":"WR","11626":"WR",
  "11627":"WR","11628":"WR","11629":"WR","11631":"WR","11632":"WR","11635":"WR","11636":"WR",
  "11637":"WR","11638":"WR","11643":"WR","11646":"WR","11647":"RB","11651":"RB","11655":"RB",
  "11783":"WR","11834":"WR","12457":"RB","12467":"WR","12469":"RB","12470":"QB","12471":"WR",
  "12474":"RB","12476":"RB","12483":"WR","12484":"RB","12485":"WR","12487":"RB","12489":"WR",
  "12490":"TE","12492":"WR","12493":"TE","12495":"RB","12496":"QB","12497":"WR","12498":"TE",
  "12499":"QB","12501":"QB","12502":"TE","12504":"RB","12505":"WR","12506":"WR","12507":"RB",
  "12508":"WR","12509":"WR","12510":"QB","12511":"RB","12512":"QB","12514":"WR","12517":"RB",
  "12518":"RB","12519":"WR","12521":"TE","12522":"WR","12524":"WR","12526":"WR","12527":"RB",
  "12529":"RB","12530":"WR","12531":"RB","12533":"RB","12534":"WR","12535":"WR","12536":"WR",
  "12539":"TE","12540":"WR","12541":"QB","12543":"WR","12545":"WR","12547":"RB","12641":"WR",
  "12670":"WR","12718":"WR","13269":"QB","13272":"QB","13274":"WR","13275":"QB","13276":"WR",
  "13278":"TE","13279":"WR","13281":"WR","13282":"TE","13285":"WR","13286":"RB","13287":"RB",
  "13288":"RB","13289":"QB","13293":"WR","13294":"WR","13296":"WR","13298":"WR","13301":"WR",
  "13302":"RB","13303":"QB","13305":"RB","13311":"WR","13317":"WR","13319":"TE","13320":"WR",
  "13330":"TE","13337":"RB","13338":"WR","13345":"RB","13346":"WR","13347":"RB","13348":"RB",
  "13349":"TE","13353":"WR","13380":"WR","13400":"TE","13401":"TE","13402":"WR","13403":"RB",
  "13405":"RB","13414":"RB","13416":"RB","13417":"WR","13420":"WR","13421":"TE","13423":"RB"
};

const PICKS = [
  {pick:1, r:1,s:1, name:"Jeremiyah Love",    pos:"RB",team:"ARI",roster:6, sid:"13287",adp:1.0},
  {pick:2, r:1,s:2, name:"Fernando Mendoza",   pos:"QB",team:"LV", roster:10,sid:"13269",adp:2.8},
  {pick:3, r:1,s:3, name:"Carnell Tate",        pos:"WR",team:"TEN",roster:2, sid:"13279",adp:3.3},
  {pick:4, r:1,s:4, name:"Jordyn Tyson",        pos:"WR",team:"NO", roster:12,sid:"13281",adp:3.5},
  {pick:5, r:1,s:5, name:"Makai Lemon",          pos:"WR",team:"PHI",roster:6, sid:"13294",adp:4.9},
  {pick:6, r:1,s:6, name:"Jadarian Price",      pos:"RB",team:"SEA",roster:11,sid:"13286",adp:6.8},
  {pick:7, r:1,s:7, name:"Kenyon Sadiq",        pos:"TE",team:"NYJ",roster:8, sid:"13330",adp:7.9},
  {pick:8, r:1,s:8, name:"Ty Simpson",          pos:"QB",team:"LAR",roster:9, sid:"13275",adp:10.4},
  {pick:9, r:1,s:9, name:"Omar Cooper",          pos:"WR",team:"NYJ",roster:5, sid:"13276",adp:9.3},
  {pick:10,r:1,s:10,name:"KC Concepcion",       pos:"WR",team:"CLE",roster:10,sid:"13298",adp:6.3},
  {pick:11,r:1,s:11,name:"Chris Brazzell",      pos:"WR",team:"CAR",roster:8, sid:"13353",adp:14.0},
  {pick:12,r:1,s:12,name:"Jonah Coleman",       pos:"RB",team:"DEN",roster:10,sid:"13345",adp:13.0},
  {pick:13,r:2,s:1, name:"Eli Stowers",          pos:"TE",team:"PHI",roster:9, sid:"13349",adp:11.0},
  {pick:14,r:2,s:2, name:"Denzel Boston",       pos:"WR",team:"CLE",roster:9, sid:"13346",adp:12.0},
  {pick:15,r:2,s:3, name:"Mike Washington",     pos:"RB",team:"LV", roster:2, sid:"13305",adp:18.0},
  {pick:16,r:2,s:4, name:"Nicholas Singleton",  pos:"RB",team:"TEN",roster:12,sid:"13288",adp:15.0},
  {pick:17,r:2,s:5, name:"Antonio Williams",    pos:"WR",team:"WAS",roster:4, sid:"13301",adp:24.0},
  {pick:18,r:2,s:6, name:"Ted Hurst",            pos:"WR",team:"TB", roster:11,sid:"13317",adp:22.0},
  {pick:19,r:2,s:7, name:"Elijah Sarratt",      pos:"WR",team:"BAL",roster:4, sid:"13268",adp:27.0},
  {pick:20,r:2,s:8, name:"Chris Bell",           pos:"WR",team:"MIA",roster:7, sid:"13311",adp:34.0},
  {pick:21,r:2,s:9, name:"Malachi Fields",      pos:"WR",team:"NYG",roster:5, sid:"13285",adp:16.0},
  {pick:22,r:2,s:10,name:"Max Klare",            pos:"TE",team:"LAR",roster:4, sid:"13278",adp:28.0},
  {pick:23,r:2,s:11,name:"De'Zhaun Stribling",  pos:"WR",team:"SF", roster:1, sid:"13417",adp:25.0},
  {pick:24,r:2,s:12,name:"Ja'Kobi Lane",        pos:"WR",team:"BAL",roster:6, sid:"13293",adp:31.0},
  {pick:25,r:3,s:1, name:"Cade Klubnik",         pos:"QB",team:"NYJ",roster:6, sid:"13303",adp:null},
  {pick:26,r:3,s:2, name:"Germie Bernard",       pos:"WR",team:"PIT",roster:10,sid:"13274",adp:17.0},
  {pick:27,r:3,s:3, name:"Kaytron Allen",        pos:"RB",team:"WAS",roster:2, sid:"13405",adp:19.0},
  {pick:28,r:3,s:4, name:"Emmett Johnson",       pos:"RB",team:"KC", roster:12,sid:"13337",adp:23.0},
  {pick:29,r:3,s:5, name:"Adam Randall",         pos:"RB",team:"BAL",roster:4, sid:"13302",adp:null},
  {pick:30,r:3,s:6, name:"Zachariah Branch",    pos:"WR",team:"ATL",roster:11,sid:"13320",adp:20.5},
  {pick:31,r:3,s:7, name:"Skyler Bell",          pos:"WR",team:"BUF",roster:8, sid:"13402",adp:null},
  {pick:32,r:3,s:8, name:"Jack Endries",         pos:"TE",team:"CIN",roster:7, sid:"13282",adp:null},
  {pick:33,r:3,s:9, name:"Kevin Coleman",        pos:"WR",team:"MIA",roster:5, sid:"13338",adp:null},
  {pick:34,r:3,s:10,name:"Oscar Delp",           pos:"TE",team:"NO", roster:1, sid:"13319",adp:29.0},
  {pick:35,r:3,s:11,name:"Carson Beck",          pos:"QB",team:"ARI",roster:1, sid:"13272",adp:33.0},
  {pick:36,r:3,s:12,name:"Brenen Thompson",      pos:"WR",team:"LAC",roster:8, sid:"13380",adp:null},
  {pick:37,r:4,s:1, name:"Drew Allar",            pos:"QB",team:"PIT",roster:9, sid:"13289",adp:26.0},
  {pick:38,r:4,s:2, name:"Eli Heidenreich",      pos:"RB",team:"PIT",roster:10,sid:"13423",adp:null},
  {pick:39,r:4,s:3, name:"Kaelon Black",          pos:"RB",team:"SF", roster:2, sid:"13414",adp:null},
  {pick:40,r:4,s:4, name:"Michael Trigg",        pos:"TE",team:"DAL",roster:12,sid:"13401",adp:null},
  {pick:41,r:4,s:5, name:"Justin Joly",           pos:"TE",team:"DEN",roster:4, sid:"13400",adp:null},
  {pick:42,r:4,s:6, name:"Roman Hemby",           pos:"RB",team:"LV", roster:11,sid:"13416",adp:null},
  {pick:43,r:4,s:7, name:"Demond Claiborne",     pos:"RB",team:"MIN",roster:8, sid:"13347",adp:30.0},
  {pick:44,r:4,s:8, name:"J'Mari Taylor",        pos:"RB",team:"JAX",roster:7, sid:"13348",adp:null},
  {pick:45,r:4,s:9, name:"Bryce Lance",           pos:"WR",team:"NO", roster:5, sid:"13420",adp:null},
  {pick:46,r:4,s:10,name:"Eli Raridon",           pos:"TE",team:"NE", roster:1, sid:"13421",adp:25.5},
  {pick:47,r:4,s:11,name:"Jam Miller",            pos:"RB",team:"NE", roster:12,sid:"13403",adp:null},
  {pick:48,r:4,s:12,name:"Caleb Douglas",         pos:"WR",team:"MIA",roster:8, sid:"13296",adp:32.0},
];
PICKS.forEach(p => {
  p.diff = p.adp !== null ? Math.round((p.pick - p.adp) * 10) / 10 : null;
  p.owner = OWNER_INFO[p.roster]?.owner || '?';
});

// Sleeper username → friendly name (for in-season page)
const USERNAME_MAP = {
  'jnylr':        {owner:'Jon',    team:'Globo Gym Purple Cobras'},
  'katiejhobbs':  {owner:'Katie',  team:"Barbie's Dreamboats"},
  'hamilton002':  {owner:'Nick',   team:'Saints of Anarchy'},
  'ealingeagle':  {owner:'Graham', team:'Ealing Eagles'},
  'jdstee1':      {owner:'Steel',  team:'Steel Trying'},
  'nutleyr05':    {owner:'Bob N',  team:'San Frantasy Football'},
  'bignutz88':    {owner:'Mark',   team:'Darth Raider'},
  'damonki':      {owner:'Damon',  team:'Wyverns'},
  'robparrett':   {owner:'Bobby P',team:'Hey Darnold!'},
  'se7enthdemon': {owner:'Iain',   team:'Se7enthDemon'},
  'hamish3386':   {owner:'Hamish', team:'Fridge Raiders'},
  'rbh14':        {owner:'Rod',    team:'Sea Pandas'},
};
const TEAMNAME_MAP = {};
Object.values(USERNAME_MAP).forEach(v => { TEAMNAME_MAP[v.team.toLowerCase()] = v; });

const LEAGUE_ID = '1313849634820476928';

// ── 2026 rookie draft pick RA values by exact slot ───────────────────
// Source: RosterAudit.com, June 2026 (SF/PPR)
const PICK_SLOT_VALUES_2026 = {
  '1.01':6085,'1.02':5198,'1.03':4428,'1.04':3765,'1.05':3359,'1.06':2980,
  '1.07':2599,'1.08':2270,'1.09':2021,'1.10':1868,'1.11':1638,'1.12':1435,
  '2.01':1170,'2.02':1088,'2.03': 975,'2.04': 870,'2.05': 806,'2.06': 733,
  '2.07': 684,'2.08': 606,'2.09': 557,'2.10': 508,'2.11': 457,'2.12': 408,
  '3.01': 360,'3.02': 324,'3.03': 288,'3.04': 252,'3.05': 227,'3.06': 202,
  '3.07': 175,'3.08': 150,'3.09': 145,'3.10': 142,'3.11': 137,'3.12': 132,
  '4.01': 126,'4.02': 122,'4.03': 118,'4.04': 114,'4.05': 112,'4.06': 108,
  '4.07': 106,'4.08': 102,'4.09':  97,'4.10':  94,'4.11':  89,'4.12':  84,
};

// Pick base values by round+tier for a 12-team 2QB SF dynasty league (2027 baseline).
// Each additional year out is discounted ~18%.
const PICK_BASE_VALUES = {
  '1_early': 2400, '1_mid': 1650, '1_late': 1200,
  '2_early':  800, '2_mid':  575, '2_late':  400,
  '3_early':  260, '3_mid':  180, '3_late':  130,
  '4_early':  100, '4_mid':   75, '4_late':   55,
};
const PICK_YEAR_DISCOUNT = { 2027: 1.0, 2028: 0.82, 2029: 0.67 };

// FantasyCalc round-average values for future picks (no tier breakdown available from FC).
// Keyed FP_YEAR_ROUND — same format used by _pickVal in season.js.
const FC_PICK_VALUES = {
  'FP_2027_1': 3034, 'FP_2027_2': 1594, 'FP_2027_3': 1081, 'FP_2027_4':  864,
  'FP_2028_1': 2191, 'FP_2028_2': 1368, 'FP_2028_3': 1011, 'FP_2028_4':  826,
  'FP_2029_1': 2052, 'FP_2029_2': 1292, 'FP_2029_3': 1015, 'FP_2029_4':  831,
};

// 2027/28/29 future picks — 144 total (3 years × 4 rounds × 12 slots)
const FUTURE_PICKS = (() => {
  const picks = [];
  // slot 1–4 = best teams (pick last = Late), slot 9–12 = worst teams (pick first = Early)
  const slotLabel = s => s <= 4 ? 'Late' : s <= 8 ? 'Mid' : 'Early';
  const tierKey   = s => s <= 4 ? 'late' : s <= 8 ? 'mid'  : 'early';
  for (const year of [2027, 2028, 2029]) {
    const discount = PICK_YEAR_DISCOUNT[year] || 0.67;
    for (let round = 1; round <= 4; round++) {
      for (let slot = 1; slot <= 12; slot++) {
        const tier = tierKey(slot);
        const baseVal = PICK_BASE_VALUES[`${round}_${tier}`] || 0;
        picks.push({
          id:             `${year}_${round}_${slot}`,
          year,
          round,
          slot,
          label:          `${year} R${round} · ${slotLabel(slot)}`,
          originalRoster: slot,
          currentRoster:  slot,
          ra:             Math.round(baseVal * discount),
          fc:             FC_PICK_VALUES[`FP_${year}_${round}`] || 0,
        });
      }
    }
  }
  return picks;
})();

function getPicksForRoster(rosterId) {
  return FUTURE_PICKS.filter(p => p.currentRoster === rosterId);
}

// Expose const-declared globals on window so shared.js can reference them
window.PICKS          = PICKS;
window.OWNER_INFO     = OWNER_INFO;
window.FC_PICK_VALUES = FC_PICK_VALUES;
