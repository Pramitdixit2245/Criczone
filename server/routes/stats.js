import { Router } from 'express';
import { Match, Tournament } from '../models/index.js';
import { loadCtx, present } from '../utils/scoring.js';
import { table, stats } from '../utils/stats.js';
import { w } from '../middleware/auth.js';

const r = Router();
r.get('/table', w(async (req, res) => {
  const c = await loadCtx(), f = { status: 'done' };
  let ids = Object.keys(c.teams);
  if (req.query.tournament) {
    f.tournament = req.query.tournament;
    const t = await Tournament.findById(req.query.tournament).lean();
    if (t) ids = t.teams.map(String);
  }
  res.json(table(await Match.find(f).lean(), c, ids));
}));
r.get('/', w(async (req, res) => {
  const c = await loadCtx();
  res.json(stats(await Match.find({ status: { $in: ['live', 'done'] } }).lean(), c));
}));
export default r;

const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const search = Router().get('/', w(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ teams: [], players: [], matches: [] });
  const c = await loadCtx(), x = new RegExp(esc(q), 'i');
  const teams = Object.values(c.teams).filter(t => x.test(t.name));
  const ids = teams.map(t => t._id);
  const players = Object.values(c.byId).filter(p => x.test(p.name)).slice(0, 12).map(p => ({ ...p, teamInfo: c.teams[String(p.team)] }));
  const ms = await Match.find({ $or: [{ team1: { $in: ids } }, { team2: { $in: ids } }, { venue: x }] }).sort('date').lean();
  res.json({ teams, players, matches: ms.map(m => present(m, c, true)) });
}));
