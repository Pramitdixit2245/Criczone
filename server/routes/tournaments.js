import { Router } from 'express';
import { Tournament, Team, Player } from '../models/index.js';
import { need, w, err } from '../middleware/auth.js';

const r = Router();

const isAdmin = u => u.role === 'admin';
const canManage = (u, t) => isAdmin(u) || String(t.owner || '') === String(u._id);
const validRoles = ['Batter', 'Wicketkeeper', 'All-rounder', 'Bowler'];

r.get('/', w(async (req, res) => {
  const items = await Tournament.find()
    .populate('teams')
    .populate('owner', 'name email')
    .sort({ createdAt: -1 })
    .lean();
  res.json(items);
}));

r.get('/:id', w(async (req, res) => {
  const item = await Tournament.findById(req.params.id)
    .populate('teams')
    .populate('owner', 'name email')
    .lean();
  if (!item) throw err(404, 'Tournament not found.');
  res.json(item);
}));

r.post('/', need('admin', 'host'), w(async (req, res) => {
  const { name, format, season, teamLimit, location, description } = req.body || {};
  if (!String(name || '').trim()) throw err(400, 'Tournament name is required.');

  const limit = Number(teamLimit ?? 8);
  if (!Number.isInteger(limit) || limit < 2 || limit > 32)
    throw err(400, 'Team limit must be between 2 and 32.');

  const item = await Tournament.create({
    name: String(name).trim(),
    format: String(format || 'T10'),
    season: String(season || ''),
    teamLimit: limit,
    location: String(location || '').trim(),
    description: String(description || '').trim(),
    owner: isAdmin(req.user) ? undefined : req.user._id
  });
  res.status(201).json(item);
}));

r.patch('/:id', need('admin', 'host'), w(async (req, res) => {
  const item = await Tournament.findById(req.params.id);
  if (!item) throw err(404, 'Tournament not found.');
  if (!canManage(req.user, item)) throw err(403, 'You cannot manage this tournament.');

  const allowed = ['name', 'format', 'season', 'teamLimit', 'location', 'description', 'status'];
  for (const key of allowed) {
    if (req.body?.[key] !== undefined) {
      if (key === 'teamLimit') {
        const n = Number(req.body[key]);
        if (!Number.isInteger(n) || n < 2 || n > 32)
          throw err(400, 'Team limit must be between 2 and 32.');
        if (n < item.teams.length)
          throw err(400, 'Team limit cannot be lower than registered teams.');
        item[key] = n;
      } else {
        item[key] = req.body[key];
      }
    }
  }
  await item.save();
  res.json(item);
}));

r.post('/:id/teams', need('admin', 'host'), w(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) throw err(404, 'Tournament not found.');
  if (!canManage(req.user, tournament))
    throw err(403, 'You cannot manage this tournament.');
  if (tournament.teams.length >= tournament.teamLimit)
    throw err(400, 'Tournament team limit reached.');

  const name = String(req.body?.name || '').trim();
  const short = String(req.body?.short || '').trim().toUpperCase();
  if (!name || !short) throw err(400, 'Team name and short name are required.');
  if (short.length > 4) throw err(400, 'Team short name must be 4 characters or fewer.');

  const existingTeams = await Team.find({ _id: { $in: tournament.teams } }).lean();
  if (existingTeams.some(t => t.name.toLowerCase() === name.toLowerCase() ||
    t.short.toLowerCase() === short.toLowerCase()))
    throw err(409, 'This team is already registered in the tournament.');

  const team = await Team.create({
    name,
    short,
    color: String(req.body?.color || '#1b6b47'),
    logo: String(req.body?.logo || '')
  });

  tournament.teams.push(team._id);
  await tournament.save();
  res.status(201).json({ message: 'Team registered in tournament.', team, tournament });
}));

// Add player to a registered tournament team
r.post('/:id/teams/:teamId/players', need('admin', 'host'), w(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) throw err(404, 'Tournament not found.');
  if (!canManage(req.user, tournament))
    throw err(403, 'You cannot manage this tournament.');

  if (!tournament.teams.some(id => String(id) === req.params.teamId))
    throw err(400, 'This team is not registered in the tournament.');

  const team = await Team.findById(req.params.teamId);
  if (!team) throw err(404, 'Team not found.');

  const name = String(req.body?.name || '').trim();
  const role = String(req.body?.role || 'Batter');
  if (!name) throw err(400, 'Player name is required.');
  if (!validRoles.includes(role)) throw err(400, 'Invalid player role.');

  const duplicate = await Player.findOne({ team: team._id, name: new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') });
  if (duplicate) throw err(409, 'This player is already registered in the team.');

  const player = await Player.create({
    name,
    role,
    team: team._id,
    order: Number.isInteger(Number(req.body?.order)) ? Number(req.body.order) : 99
  });
  res.status(201).json({ message: 'Player added to team.', player });
}));

// Edit a player belonging to a tournament team managed by this Host
r.patch('/:id/players/:playerId', need('admin', 'host'), w(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) throw err(404, 'Tournament not found.');
  if (!canManage(req.user, tournament))
    throw err(403, 'You cannot manage this tournament.');

  const player = await Player.findById(req.params.playerId);
  if (!player) throw err(404, 'Player not found.');
  if (!tournament.teams.some(id => String(id) === String(player.team)))
    throw err(403, 'This player does not belong to this tournament.');

  if (req.body?.name !== undefined) {
    const name = String(req.body.name).trim();
    if (!name) throw err(400, 'Player name cannot be empty.');
    player.name = name;
  }
  if (req.body?.role !== undefined) {
    if (!validRoles.includes(req.body.role)) throw err(400, 'Invalid player role.');
    player.role = req.body.role;
  }
  if (req.body?.order !== undefined) {
    const order = Number(req.body.order);
    if (!Number.isInteger(order) || order < 0) throw err(400, 'Invalid player order.');
    player.order = order;
  }

  await player.save();
  res.json(player);
}));

// Remove player from a tournament team
r.delete('/:id/players/:playerId', need('admin', 'host'), w(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) throw err(404, 'Tournament not found.');
  if (!canManage(req.user, tournament))
    throw err(403, 'You cannot manage this tournament.');

  const player = await Player.findById(req.params.playerId);
  if (!player) throw err(404, 'Player not found.');
  if (!tournament.teams.some(id => String(id) === String(player.team)))
    throw err(403, 'This player does not belong to this tournament.');

  await Player.deleteOne({ _id: player._id });
  res.json({ message: 'Player removed.' });
}));

r.delete('/:id/teams/:teamId', need('admin', 'host'), w(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) throw err(404, 'Tournament not found.');
  if (!canManage(req.user, tournament))
    throw err(403, 'You cannot manage this tournament.');

  const before = tournament.teams.length;
  tournament.teams = tournament.teams.filter(id => String(id) !== req.params.teamId);
  if (before === tournament.teams.length)
    throw err(404, 'Team is not registered in this tournament.');

  await tournament.save();
  res.json({ message: 'Team removed from tournament.', tournament });
}));

r.delete('/:id', need('admin', 'host'), w(async (req, res) => {
  const item = await Tournament.findById(req.params.id);
  if (!item) throw err(404, 'Tournament not found.');
  if (!canManage(req.user, item))
    throw err(403, 'You cannot delete this tournament.');

  await Tournament.deleteOne({ _id: item._id });
  res.json({ message: 'Tournament deleted.' });
}));

export default r;
