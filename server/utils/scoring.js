import { Player, Team } from '../models/index.js';

// ctx = lookup tables built once per request: players by id, teams by id, batting lineup per team.
export const mk = (players, teams) => {
  const byId = {}, tm = {}, by = {};
  players.forEach(p => { byId[String(p._id)] = p; (by[String(p.team)] || (by[String(p.team)] = [])).push(p); });
  teams.forEach(t => { tm[String(t._id)] = t; });
  return { byId, teams: tm, lineup: t => (by[String(t)] || []).slice(0, 11), name: id => byId[String(id)]?.name || 'Unknown' };
};
export const loadCtx = async () => {
  const [p, t] = await Promise.all([Player.find().sort('order').lean(), Team.find().lean()]);
  return mk(p, t);
};

const ovs = b => Math.floor(b / 6) + '.' + (b % 6);

// Everything shown on a scorecard is derived from the ball-by-ball events.
export function card(inn, c, overs = 10) {
  const bt = c.lineup(inn.battingTeam), N = id => c.name(id), bat = [], bo = {}, fow = [], cm = [];
  const ov = {}, ovd = {}, cur = {}, worm = [0], max = overs * 6, wk = Math.min(10, bt.length - 1);
  let tot = 0, w = 0, lb = 0, ext = 0, a = 0, b = 1, nx = 2, last = null;
  const en = i => cur[i] || (cur[i] = { id: String(bt[i]._id), name: bt[i].name, r: 0, b: 0, f: 0, s: 0, out: '' }, bat.push(cur[i]), cur[i]);
  if (bt.length > 1) { en(0); en(1); }

  for (const x of inn.deliveries) {
    const bow = String(x.bowler), L = lb, o = Math.floor(L / 6), e = x.extra ? 1 : 0, r = x.runs || 0, B = en(a);
    last = bow;
    const W = bo[bow] || (bo[bow] = { id: bow, name: N(bow), balls: 0, r: 0, w: 0, m: 0 });
    const O = ov[o] || (ov[o] = { bow, r: 0, l: 0 });
    tot += r + e; ext += e; W.r += r + e; O.r += r + e;
    if (x.extra !== 'wd') B.b++;
    B.r += r; if (r === 4) B.f++; if (r === 6) B.s++;
    if (!x.extra) { lb++; W.balls++; O.l++; }
    (ovd[o] || (ovd[o] = [])).push(x.wicket ? 'W' : x.extra === 'wd' ? 'Wd' : x.extra === 'nb' ? 'Nb' : r);

    let t = N(bow) + ' to ' + B.name + ', ';
    if (x.wicket) {
      w++; W.w++;
      B.out = x.kind === 'caught' ? 'c ' + N(x.fielder) + ' b ' + N(bow) : x.kind === 'lbw' ? 'lbw b ' + N(bow) : x.kind === 'bowled' ? 'b ' + N(bow) : 'out';
      fow.push(tot + '/' + w + ' (' + B.name + ', ' + ovs(lb) + ' ov)');
      t += 'OUT! ' + B.out;
      if (w < wk && nx < bt.length) { a = nx++; en(a); }
    } else {
      t += x.extra === 'wd' ? 'wide' : x.extra === 'nb' ? 'no ball' : r === 0 ? 'no run' : r === 4 ? 'FOUR' : r === 6 ? 'SIX' : r + (r > 1 ? ' runs' : ' run');
      if (r % 2) [a, b] = [b, a];
    }
    if (!x.extra && lb % 6 === 0) { [a, b] = [b, a]; worm.push(tot); }
    cm.unshift({ over: o + '.' + (x.extra ? (L % 6 || 1) : L % 6 + 1), text: t, wicket: !!x.wicket });
  }
  Object.values(ov).forEach(v => { if (v.l === 6 && v.r === 0) bo[v.bow].m++; });
  const k = Math.floor((lb - (lb && lb % 6 === 0 ? 1 : 0)) / 6);
  return {
    total: tot, wickets: w, balls: lb, overs: ovs(lb), extras: ext, runRate: lb ? tot * 6 / lb : 0,
    batting: bat.map(q => ({ ...q, sr: q.b ? q.r * 100 / q.b : 0 })),
    bowling: Object.values(bo).map(q => ({ id: q.id, name: q.name, overs: ovs(q.balls), balls: q.balls, m: q.m, r: q.r, w: q.w, econ: q.balls ? q.r * 6 / q.balls : 0 })),
    fow, commentary: cm, worm, yetToBat: bt.filter((p, i) => !cur[i]).map(p => p.name),
    striker: bt[a] && String(bt[a]._id), nonStriker: bt[b] && String(bt[b]._id), lastBowler: last,
    thisOver: ovd[k] || [], done: lb >= max || w >= wk || !!(inn.target && tot >= inn.target)
  };
}

// Shape a match for the API. lite = list view (no scorecard detail).
export function present(m, c, lite = false) {
  const cards = m.innings.map(i => card(i, c, m.overs)), t = id => c.teams[String(id)], tn = id => t(id)?.name;
  let summary = '';
  if (cards.length) {
    const k = cards.length - 1, x = cards[k], bt = tn(m.innings[k].battingTeam);
    if (m.status === 'done' && k === 1) {
      const [p, q] = cards;
      summary = q.total > p.total ? `${bt} won by ${10 - q.wickets} wickets`
        : q.total < p.total ? `${tn(m.innings[0].battingTeam)} won by ${p.total - q.total} runs` : 'Match tied';
    } else if (m.status === 'live') {
      summary = k === 1 ? `${bt} need ${m.innings[1].target - x.total} runs off ${m.overs * 6 - x.balls} balls` : `${bt} batting, ${x.overs} overs bowled`;
    }
  }
  return {
    _id: m._id, tournament: m.tournament, date: m.date, venue: m.venue, overs: m.overs, status: m.status,
    toss: m.toss, scorers: m.scorers, team1: t(m.team1), team2: t(m.team2), summary,
    innings: m.innings.map((i, k) => {
      const x = cards[k], base = { battingTeam: t(i.battingTeam), bowlingTeam: t(i.bowlingTeam), target: i.target };
      return lite ? { ...base, total: x.total, wickets: x.wickets, overs: x.overs } : { ...base, ...x };
    })
  };
}

