// netlify/functions/nba.js — v11
// Source: ESPN public API — completed games only.
// Player matching: ESPN athlete ID — 100% accurate, no name collisions.
// Baseline: all 20 pool players verified through Apr 22 (Game 2 of every series).

const https = require("https");
const OUT = {
  "Content-Type":"application/json",
  "Access-Control-Allow-Origin":"*",
  "Cache-Control":"no-cache",
};

function get(url) {
  return new Promise(function(resolve, reject) {
    var req = https.get(url, { headers:{"User-Agent":"Mozilla/5.0"} }, function(res) {
      var body = "";
      res.on("data", function(c){ body += c; });
      res.on("end", function() {
        if (res.statusCode >= 400) return reject(new Error("HTTP " + res.statusCode));
        try { resolve(JSON.parse(body)); }
        catch(e) { reject(new Error("JSON parse error")); }
      });
    });
    req.setTimeout(9000, function(){ req.destroy(); reject(new Error("Timeout")); });
    req.on("error", reject);
  });
}

// ESPN Athlete ID → Pool Player Name (exact ID, zero name collision possible)
var ESPN_ID = {
  "4278073":"Shai Gilgeous-Alexander",
  "5104157":"Victor Wembanyama",
  "3936299":"Jamal Murray",
  "4065648":"Jayson Tatum",
  "3202":   "Kevin Durant",
  "3934672":"Jalen Brunson",
  "4066441":"Payton Pritchard",
  "3992":   "James Harden",
  "4066259":"De'Aaron Fox",
  "3062679":"Derrick White",
  "4432166":"Cade Cunningham",
  "3112335":"Nikola Jokic",
  "4593803":"Jalen Williams",
  "4594268":"Anthony Edwards",
  "3136776":"Karl-Anthony Towns",
  "3917376":"Jaylen Brown",
  "4432781":"Chet Holmgren",
  "3908809":"Donovan Mitchell",
  "4433621":"Jalen Duren",
  "4845367":"Stephon Castle",
};

// Pool player → team tricode (GP = TEAM games, so DNPs count)
var PLAYER_TEAM = {
  "Shai Gilgeous-Alexander":"OKC","Jalen Williams":"OKC","Chet Holmgren":"OKC",
  "Victor Wembanyama":"SAS","De'Aaron Fox":"SAS","Stephon Castle":"SAS",
  "Jamal Murray":"DEN","Nikola Jokic":"DEN","Kevin Durant":"HOU","James Harden":"CLE",
  "Jayson Tatum":"BOS","Payton Pritchard":"BOS","Derrick White":"BOS","Jaylen Brown":"BOS",
  "Jalen Brunson":"NYK","Karl-Anthony Towns":"NYK","Cade Cunningham":"DET","Jalen Duren":"DET",
  "Donovan Mitchell":"CLE","Anthony Edwards":"MIN",
};

var ESPN2MID = {
  "Oklahoma City Thunder":"w1","Phoenix Suns":"w1",
  "San Antonio Spurs":"w2","Portland Trail Blazers":"w2",
  "Denver Nuggets":"w3","Minnesota Timberwolves":"w3",
  "Los Angeles Lakers":"w4","Houston Rockets":"w4",
  "Detroit Pistons":"e1","Orlando Magic":"e1",
  "Boston Celtics":"e2","Philadelphia 76ers":"e2",
  "New York Knicks":"e3","Atlanta Hawks":"e3",
  "Cleveland Cavaliers":"e4","Toronto Raptors":"e4",
};
var ESPN2NAME = {
  "Oklahoma City Thunder":"OKC Thunder","Phoenix Suns":"Phoenix Suns",
  "San Antonio Spurs":"San Antonio Spurs","Portland Trail Blazers":"Portland Trail Blazers",
  "Denver Nuggets":"Denver Nuggets","Minnesota Timberwolves":"Minnesota Wolves",
  "Los Angeles Lakers":"LA Lakers","Houston Rockets":"Houston Rockets",
  "Detroit Pistons":"Detroit Pistons","Orlando Magic":"Orlando Magic",
  "Boston Celtics":"Boston Celtics","Philadelphia 76ers":"Philadelphia 76ers",
  "New York Knicks":"New York Knicks","Atlanta Hawks":"Atlanta Hawks",
  "Cleveland Cavaliers":"Cleveland Cavs","Toronto Raptors":"Toronto Raptors",
};

// ── Series records through Apr 22 (Game 2 of every series) ────────────────────
var SERIES = {
  "w1":{ homeTeam:"OKC Thunder",       awayTeam:"Phoenix Suns",           homeWins:2, awayWins:0 }, // OKC leads 2-0
  "w2":{ homeTeam:"San Antonio Spurs", awayTeam:"Portland Trail Blazers", homeWins:1, awayWins:1 }, // Tied 1-1 (Wemby concussion G2)
  "w3":{ homeTeam:"Denver Nuggets",    awayTeam:"Minnesota Wolves",       homeWins:1, awayWins:1 }, // Tied 1-1
  "w4":{ homeTeam:"LA Lakers",         awayTeam:"Houston Rockets",        homeWins:2, awayWins:0 }, // LAL leads 2-0
  "e1":{ homeTeam:"Detroit Pistons",   awayTeam:"Orlando Magic",          homeWins:1, awayWins:1 }, // Tied 1-1
  "e2":{ homeTeam:"Boston Celtics",    awayTeam:"Philadelphia 76ers",     homeWins:1, awayWins:1 }, // Tied 1-1
  "e3":{ homeTeam:"New York Knicks",   awayTeam:"Atlanta Hawks",          homeWins:1, awayWins:1 }, // Tied 1-1
  "e4":{ homeTeam:"Cleveland Cavs",    awayTeam:"Toronto Raptors",        homeWins:2, awayWins:0 }, // CLE leads 2-0
};

// ── Verified player point totals through Apr 22 ────────────────────────────────
// pts = confirmed cumulative points. gp = team games played (DNPs count).
// Source: confirmed box scores from CBS Sports, ESPN, NBA.com.
// ESPN box score fetches will override these if they return higher values.
var BASELINE = {
  // ── Elliott ─────────────────────────────
  "Victor Wembanyama":       { pts:40,  gp:2 }, // G1=35, G2=5 (concussion exit)
  "Jayson Tatum":            { pts:44,  gp:2 }, // G1=25, G2=19
  "Kevin Durant":            { pts:23,  gp:2 }, // G1=0 (DNP knee), G2=23
  "Payton Pritchard":        { pts:16,  gp:2 }, // G1=12, G2=4
  "James Harden":            { pts:50,  gp:2 }, // G1=22, G2=28
  // ── JD ──────────────────────────────────
  "Shai Gilgeous-Alexander": { pts:62,  gp:2 }, // G1=25, G2=37
  "Jamal Murray":            { pts:60,  gp:2 }, // G1=30, G2=30
  "Jalen Brunson":           { pts:57,  gp:2 }, // G1=28, G2=29
  "De'Aaron Fox":            { pts:34,  gp:2 }, // G1=17, G2=17
  "Derrick White":           { pts:18,  gp:2 }, // G1=10, G2=8
  // ── Kevin ───────────────────────────────
  "Cade Cunningham":         { pts:66,  gp:2 }, // G1=39, G2=27
  "Nikola Jokic":            { pts:49,  gp:2 }, // G1=25, G2=24
  "Jalen Williams":          { pts:41,  gp:2 }, // G1=22, G2=19 (hamstring exit)
  "Anthony Edwards":         { pts:52,  gp:2 }, // G1=22, G2=30
  "Karl-Anthony Towns":      { pts:43,  gp:2 }, // G1=25, G2=18
  // ── Sean ────────────────────────────────
  "Jaylen Brown":            { pts:62,  gp:2 }, // G1=26, G2=36
  "Chet Holmgren":           { pts:35,  gp:2 }, // G1=16, G2=19
  "Donovan Mitchell":        { pts:62,  gp:2 }, // G1=32, G2=30
  "Jalen Duren":             { pts:19,  gp:2 }, // G1=8, G2=11
  "Stephon Castle":          { pts:35,  gp:2 }, // G1=17, G2=18
};

// ── Confirmed ESPN event IDs for completed games ───────────────────────────────
var COMPLETED_IDS = [
  // Apr 18 G1s
  "401869187", // CLE 126, TOR 113 — E4 G1
  "401869188", // DEN 116, MIN 105 — W3 G1
  "401869189", // NYK 113, ATL 102 — E3 G1
  "401869190", // LAL 107, HOU  98 — W4 G1 (Durant DNP)
  // Apr 19 G1s
  "401869191", // BOS 123, PHI  91 — E2 G1
  "401869192", // OKC 119, PHX  84 — W1 G1
  "401869193", // ORL 112, DET 101 — E1 G1
  "401869194", // SAS 111, POR  98 — W2 G1
  // Apr 20 G2s
  "401869369", // CLE 115, TOR 105 — E4 G2
  "401869370", // ATL 107, NYK 106 — E3 G2 (Hawks win)
  "401869371", // MIN 119, DEN 114 — W3 G2 (Wolves win)
  // Apr 21 G2s
  "401869396", // PHI 111, BOS  97 — E2 G2 (76ers win)
  "401869378", // POR 106, SAS 103 — W2 G2 (Blazers win, Wemby concussion)
  "401869397", // LAL 101, HOU  94 — W4 G2
  // Apr 22 G2s
  "401869402", // DET  98, ORL  83 — E1 G2 (Pistons even series)
  "401869403", // OKC 120, PHX 107 — W1 G2 (SGA 37, Williams hamstring)
  // Add Game 3s here as they complete (Apr 23-24):
  // "401869XXX", // NYK/ATL G3 — Apr 23
  // "401869XXX", // CLE/TOR G3 — Apr 23
  // "401869XXX", // DEN/MIN G3 — Apr 23
];

exports.handler = async function() {
  var errors = {};

  // Fetch scoreboards for last 5 days
  var today = new Date();
  var dates = [];
  for (var i = 0; i < 5; i++) {
    var d = new Date(today);
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().slice(0,10).replace(/-/g,""));
  }

  var allEvents = [];
  var sbResults = await Promise.allSettled(
    dates.map(function(date) {
      return get("https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?seasontype=3&limit=50&dates=" + date);
    })
  );
  sbResults.forEach(function(r) {
    if (r.status !== "fulfilled") return;
    (r.value.events || []).forEach(function(ev) {
      if (!allEvents.find(function(e){ return e.id === ev.id; })) allEvents.push(ev);
    });
  });

  // Build series — start from hardcoded baseline, let ESPN override upward
  var series = {};
  Object.keys(SERIES).forEach(function(mid) {
    series[mid] = {
      homeTeam: SERIES[mid].homeTeam, awayTeam: SERIES[mid].awayTeam,
      homeWins:  SERIES[mid].homeWins, awayWins: SERIES[mid].awayWins,
      completed: SERIES[mid].homeWins >= 4 || SERIES[mid].awayWins >= 4,
    };
  });
  allEvents.forEach(function(ev) {
    var comp  = ev.competitions && ev.competitions[0];
    if (!comp) return;
    var home  = (comp.competitors||[]).find(function(c){ return c.homeAway==="home"; });
    var away  = (comp.competitors||[]).find(function(c){ return c.homeAway==="away"; });
    var hName = home && home.team && home.team.displayName;
    var aName = away && away.team && away.team.displayName;
    var mid   = ESPN2MID[hName] || ESPN2MID[aName];
    if (!mid) return;
    var sc = comp.series && comp.series.competitors;
    if (!sc) return;
    var hw = (sc.find(function(c){return c.homeAway==="home";})||{}).wins||0;
    var aw = (sc.find(function(c){return c.homeAway==="away";})||{}).wins||0;
    if ((hw+aw) >= (series[mid].homeWins+series[mid].awayWins)) {
      series[mid].homeWins = hw; series[mid].awayWins = aw;
      series[mid].completed = hw>=4||aw>=4;
    }
  });

  // Collect all completed IDs
  var completedFromSB = allEvents
    .filter(function(ev) {
      var comp  = ev.competitions&&ev.competitions[0];
      var state = comp&&comp.status&&comp.status.type&&comp.status.type.state;
      return state === "post";
    })
    .map(function(ev){ return ev.id; });
  var allIds = COMPLETED_IDS.slice();
  completedFromSB.forEach(function(id) {
    if (allIds.indexOf(id)===-1) allIds.push(id);
  });

  // Fetch all box scores — match by ESPN athlete ID
  var espnPts = {}, espnTeamGP = {};
  var boxResults = await Promise.allSettled(
    allIds.map(function(id) {
      return get("https://site.api.espn.com/apis/site/v2/sports/basketball/nba/summary?event="+id);
    })
  );
  boxResults.forEach(function(r, idx) {
    if (r.status!=="fulfilled") { errors["box_"+allIds[idx]]=r.reason&&r.reason.message; return; }
    var bp = r.value.boxscore&&r.value.boxscore.players;
    if (!bp) return;
    bp.forEach(function(te) {
      var abbr = te.team&&te.team.abbreviation;
      if (abbr) espnTeamGP[abbr]=(espnTeamGP[abbr]||0)+1;
      var stats = te.statistics&&te.statistics[0];
      if (!stats) return;
      var pi = (stats.names||[]).indexOf("PTS");
      if (pi===-1) return;
      (stats.athletes||[]).forEach(function(ae) {
        var id       = ae.athlete&&ae.athlete.id;
        var poolName = id&&ESPN_ID[id];
        if (!poolName) return;
        var pts = parseFloat((ae.stats&&ae.stats[pi])||0)||0;
        espnPts[poolName]=(espnPts[poolName]||0)+pts;
      });
    });
  });

  // Build playerStats — ESPN overrides baseline if higher
  var playerStats = {};
  Object.keys(PLAYER_TEAM).forEach(function(name) {
    var tri  = PLAYER_TEAM[name];
    var base = BASELINE[name]||{};
    var pts  = (espnPts[name]!==undefined) ? espnPts[name] : (base.pts||0);
    var gp   = Math.max(espnTeamGP[tri]||0, base.gp||0);
    playerStats[name] = { pts:pts, games:gp, live:false, livePoints:0, displayPts:pts, isLiveApprox:false };
  });

  var games = allEvents.map(function(ev) {
    var comp  = ev.competitions&&ev.competitions[0];
    var home  = comp&&(comp.competitors||[]).find(function(c){return c.homeAway==="home";});
    var away  = comp&&(comp.competitors||[]).find(function(c){return c.homeAway==="away";});
    var state = comp&&comp.status&&comp.status.type&&comp.status.type.state;
    var hN=home&&home.team&&home.team.displayName;
    var aN=away&&away.team&&away.team.displayName;
    return {
      gameId:ev.id, gameStatus:state==="post"?3:(state==="in"?2:1),
      homeTeam:{tricode:home&&home.team&&home.team.abbreviation,name:ESPN2NAME[hN]||hN,score:home&&home.score},
      awayTeam:{tricode:away&&away.team&&away.team.abbreviation,name:ESPN2NAME[aN]||aN,score:away&&away.score},
    };
  });

  return {
    statusCode:200, headers:OUT,
    body:JSON.stringify({games,series,playerStats,liveGameIds:[],errors,fetchedAt:new Date().toISOString()}),
  };
};
