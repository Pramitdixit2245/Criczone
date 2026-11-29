import { card } from './scoring.js';

// Points table: win 2, tie 1. NRR = runs scored per over - runs conceded per over.
export function table(matches, c, ids) {
  const S = {};
  ids.forEach(id => { if (c.teams[id]) S[id] = { team: c.teams[id], p: 0, w: 0, l: 0, t: 0, pts: 0, rf: 0, bf: 0, ra: 0, bb: 0 }; });
  matches.filter(m => m.status === 'done' && m.innings.length === 2).forEach(m => {
    const [a, b] = m.innings.map(i => card(i, c, m.overs)), full = m.overs * 6;
    const x = S[String(m.innings[0].battingTeam)], y = S[String(m.innings[1].battingTeam)];
    if (!x || !y) return;
    const b1 = a.wickets >= 10 ? full : a.balls, b2 = b.wickets >= 10 ? full : b.balls;
    x.p++; y.p++; x.rf += a.total; x.bf += b1; x.ra += b.total; x.bb += b2; y.rf += b.total; y.bf += b2; y.ra += a.total; y.bb += b1;
    if (b.total > a.total) { y.w++; y.pts += 2; x.l++; }
    else if (b.total < a.total) { x.w++; x.pts += 2; y.l++; }
    else { x.t++; y.t++; x.pts++; y.pts++; }
  });
  return Object.values(S)
    .map(s => ({ ...s, nrr: s.bf && s.bb ? s.rf * 6 / s.bf - s.ra * 6 / s.bb : 0 }))
    .sort((p, q) => q.pts - p.pts || q.nrr - p.nrr);
}

export function stats(matches, c) {
  const S = {}; let top = null;
  const g = id => S[id] || (S[id] = {
    player: c.byId[id]?.name, team: c.teams[String(c.byId[id]?.team)],
    inn: 0, runs: 0, balls: 0, hs: 0, fours: 0, sixes: 0, wkts: 0, conceded: 0, bowled: 0
  });
  matches.forEach(m => m.innings.forEach(i => {
    const x = card(i, c, m.overs);
    if (!top || x.total > top.total) top = { total: x.total, wickets: x.wickets, team: c.teams[String(i.battingTeam)]?.name, against: c.teams[String(i.bowlingTeam)]?.name };
    x.batting.forEach(b => { if (!b.b) return; const s = g(b.id); s.inn++; s.runs += b.r; s.balls += b.b; s.hs = Math.max(s.hs, b.r); s.fours += b.f; s.sixes += b.s; });
    x.bowling.forEach(b => { const s = g(b.id); s.wkts += b.w; s.conceded += b.r; s.bowled += b.balls; });
  }));
  const all = Object.values(S);
  const batting = all.filter(p => p.balls).map(p => ({ ...p, sr: p.runs * 100 / p.balls })).sort((a, b) => b.runs - a.runs);
  const bowling = all.filter(p => p.bowled).map(p => ({ ...p, econ: p.conceded * 6 / p.bowled })).sort((a, b) => b.wkts - a.wkts || a.conceded - b.conceded);
  return {
    batting, bowling,
    records: {
      highestTotal: top,
      highestScore: [...batting].sort((a, b) => b.hs - a.hs)[0] || null,
      mostSixes: [...batting].sort((a, b) => b.sixes - a.sixes)[0] || null
    }
  };
}
