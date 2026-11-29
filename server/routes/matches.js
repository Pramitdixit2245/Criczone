import { Router } from 'express';
import { Match } from '../models/index.js';
import { card, present, loadCtx } from '../utils/scoring.js';
import { w, need, err } from '../middleware/auth.js';

const r = Router();
const canScore = (u, m) => u.role === 'admin' || m.scorers.some(s => String(s) === String(u._id));
const load = async id => { const m = await Match.findById(id).catch(() => null); if (!m) throw err(404, 'Match not found.'); return m; };
const guard = (u, m) => { if (!canScore(u, m)) throw err(403, 'You are not assigned to score this match.'); };

r.get('/', w(async (req, res) => {
  const f = {};
  if (req.query.status) f.status = { $in: String(req.query.status).split(',') };
  if (req.query.tournament) f.tournament = req.query.tournament;
  const [c, ms] = await Promise.all([loadCtx(), Match.find(f).sort('date').lean()]);
  res.json(ms.map(m => present(m, c, true)));
}));

r.get('/featured', w(async (req, res) => {
  const [c, m] = await Promise.all([loadCtx(), Match.findOne({ status: 'live' }).sort('-date').lean()]);
  res.json({ match: m ? present(m, c) : null });
}));

r.get('/:id', w(async (req, res) => {
  const m = await load(req.params.id);
  res.json(present(m.toObject(), await loadCtx()));
}));

r.post('/', need('admin', 'scorer'), w(async (req, res) => {
  const { team1, team2, date, venue, tournament, overs } = req.body;
  if (!team1 || !team2 || team1 === team2) throw err(400, 'Pick two different teams.');
  if (!date || !venue) throw err(400, 'Date and venue are required.');
  const m = await Match.create({ team1, team2, date, venue, tournament: tournament || undefined, overs: overs || 10, scorers: [req.user._id] });
  res.status(201).json(m);
}));

r.patch('/:id/scorers', need('admin'), w(async (req, res) => {
  const m = await load(req.params.id);
  m.scorers = req.body.scorers || [];
  await m.save();
  res.json({ scorers: m.scorers });
}));

r.post('/:id/start', need('admin', 'scorer'), w(async (req, res) => {
  const m = await load(req.params.id); guard(req.user, m);
  if (m.status !== 'upcoming') throw err(400, 'This match has already started.');
  const c = await loadCtx();
  if (c.lineup(m.team1).length < 2 || c.lineup(m.team2).length < 2) throw err(400, 'Each team needs at least 2 players.');
  const first = String(req.body.battingFirst || m.team1), ids = [String(m.team1), String(m.team2)];
  if (!ids.includes(first)) throw err(400, 'Choose one of the two teams to bat first.');
  const second = ids.find(i => i !== first);
  m.innings = [{ battingTeam: first, bowlingTeam: second, deliveries: [] }];
  m.status = 'live';
  m.toss = `${c.teams[first].name} won the toss and chose to bat`;
  await m.save();
  res.json(present(m.toObject(), c));
}));

// Record one delivery. Body: { bowler, runs, extra: 'wd'|'nb', wicket }
r.post('/:id/ball', need('admin', 'scorer'), w(async (req, res) => {
  const m = await load(req.params.id); guard(req.user, m);
  if (m.status !== 'live') throw err(400, 'This match is not live.');
  const c = await loadCtx(), inn = m.innings[m.innings.length - 1];
  const { bowler, extra, wicket = false, kind } = req.body;
  let runs = Number(req.body.runs || 0);
  if (!c.byId[bowler] || String(c.byId[bowler].team) !== String(inn.bowlingTeam)) throw err(400, 'Choose a bowler from the fielding team.');
  if (![0, 1, 2, 3, 4, 5, 6].includes(runs)) throw err(400, 'Runs must be between 0 and 6.');
  if (extra && !['wd', 'nb'].includes(extra)) throw err(400, 'Extra must be wd or nb.');
  if (wicket && extra) throw err(400, 'A wicket cannot be recorded on a wide or no ball.');
  if (card(inn.toObject(), c, m.overs).done) throw err(400, 'This innings is already complete.');
  if (extra === 'wd' || wicket) runs = 0;

  const d = { bowler, runs, extra: extra || undefined, wicket: !!wicket };
  if (wicket) {
    const field = c.lineup(inn.bowlingTeam);
    d.kind = ['bowled', 'caught', 'lbw'].includes(kind) ? kind : ['bowled', 'caught', 'lbw'][Math.floor(Math.random() * 3)];
    d.fielder = field[Math.floor(Math.random() * field.length)]._id;
  }
  inn.deliveries.push(d);

  const after = card(inn.toObject(), c, m.overs);
  if (after.done) {
    if (m.innings.length === 1) m.innings.push({ battingTeam: inn.bowlingTeam, bowlingTeam: inn.battingTeam, target: after.total + 1, deliveries: [] });
    else m.status = 'done';
  }
  await m.save();
  res.json(present(m.toObject(), c));
}));

r.delete('/:id/ball', need('admin', 'scorer'), w(async (req, res) => {
  const m = await load(req.params.id); guard(req.user, m);
  if (!m.innings.length) throw err(400, 'Nothing to undo.');
  let inn = m.innings[m.innings.length - 1];
  if (!inn.deliveries.length && m.innings.length > 1) { m.innings.pop(); inn = m.innings[0]; }
  if (!inn.deliveries.length) throw err(400, 'Nothing to undo.');
  inn.deliveries.pop();
  m.status = 'live';
  await m.save();
  res.json(present(m.toObject(), await loadCtx()));
}));

r.delete('/:id', need('admin'), w(async (req, res) => { await load(req.params.id); await Match.findByIdAndDelete(req.params.id); res.json({ deleted: true }); }));
export default r;
