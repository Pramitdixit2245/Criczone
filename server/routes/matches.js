import { Router } from 'express';
import { Match, Tournament, User } from '../models/index.js';
import { card, present, loadCtx } from '../utils/scoring.js';
import { w, need, err } from '../middleware/auth.js';

const r = Router();

const load = async id => {
  const m = await Match.findById(id).catch(() => null);
  if (!m) throw err(404, 'Match not found.');
  return m;
};

const isAdmin = u => u.role === 'admin';

const ownsMatch = async (u, m) => {
  if (isAdmin(u)) return true;
  if (u.role !== 'host') return false;
  if (m.host && String(m.host) === String(u._id)) return true;
  if (!m.tournament) return false;
  const t = await Tournament.findById(m.tournament).select('owner');
  return !!t && String(t.owner) === String(u._id);
};

const isAssigned = (u, m) =>
  u.role === 'scorer' && m.scorers.some(s => String(s) === String(u._id));

const guardManage = async (u, m) => {
  if (!(await ownsMatch(u, m))) {
    throw err(403, 'You can only manage your own tournament matches.');
  }
};

const guardScore = async (u, m) => {
  if (isAdmin(u)) return;
  if (u.role === 'host') return guardManage(u, m);
  if (isAssigned(u, m)) return;
  throw err(403, 'You are not assigned to score this match.');
};

const guardStart = async (u, m) => {
  if (isAdmin(u)) return;
  if (u.role === 'host') return guardManage(u, m);
  if (isAssigned(u, m)) return;
  throw err(403, 'You do not have permission to start this match.');
};

// PUBLIC: match list
r.get('/', w(async (req, res) => {
  const f = {};
  if (req.query.status) f.status = { $in: String(req.query.status).split(',') };
  if (req.query.tournament) f.tournament = req.query.tournament;
  const [c, ms] = await Promise.all([loadCtx(), Match.find(f).sort('date').lean()]);
  res.json(ms.map(m => present(m, c, true)));
}));

// PUBLIC: featured live match
r.get('/featured', w(async (req, res) => {
  const [c, m] = await Promise.all([
    loadCtx(),
    Match.findOne({ status: 'live' }).sort('-date').lean()
  ]);
  res.json({ match: m ? present(m, c) : null });
}));

// PUBLIC: match details
r.get('/:id', w(async (req, res) => {
  const m = await load(req.params.id);
  res.json(present(m.toObject(), await loadCtx()));
}));

// ADMIN or tournament-owning HOST: create match
r.post('/', need('admin', 'host'), w(async (req, res) => {
  const { team1, team2, date, venue, tournament, overs } = req.body;

  if (!team1 || !team2 || String(team1) === String(team2)) {
    throw err(400, 'Pick two different teams.');
  }
  if (!date || !venue || !String(venue).trim()) {
    throw err(400, 'Date and venue are required.');
  }

  const matchDate = new Date(date);
  if (Number.isNaN(matchDate.getTime())) throw err(400, 'Enter a valid match date.');

  const matchOvers = overs === undefined || overs === null || overs === '' ? 10 : Number(overs);
  if (!Number.isInteger(matchOvers) || matchOvers < 1 || matchOvers > 50) {
    throw err(400, 'Overs must be a whole number between 1 and 50.');
  }

  const c = await loadCtx();
  if (!c.teams[String(team1)] || !c.teams[String(team2)]) {
    throw err(400, 'Both selected teams must exist.');
  }

  let tournamentDoc = null;
  if (tournament) {
    tournamentDoc = await Tournament.findById(tournament);
    if (!tournamentDoc) throw err(404, 'Tournament not found.');
    const registered = tournamentDoc.teams.map(String);
    if (!registered.includes(String(team1)) || !registered.includes(String(team2))) {
      throw err(400, 'Both teams must be registered in the selected tournament.');
    }
  } else if (req.user.role === 'host') {
    throw err(400, 'Hosts must create matches inside their own tournament.');
  }

  if (req.user.role === 'host') {
    if (!tournamentDoc || String(tournamentDoc.owner) !== String(req.user._id)) {
      throw err(403, 'You can only create matches in your own tournament.');
    }
  }

  const m = await Match.create({
    team1, team2, date: matchDate, venue: String(venue).trim(),
    tournament: tournament || undefined,
    overs: matchOvers,
    scorers: [],
    host: req.user.role === 'host' ? req.user._id : undefined
  });
  res.status(201).json(m);
}));

// ADMIN or tournament-owning HOST: assign scorers before match start
r.patch('/:id/scorers', need('admin', 'host'), w(async (req, res) => {
  const m = await load(req.params.id);
  await guardManage(req.user, m);

  if (m.status !== 'upcoming') throw err(400, 'Scorers can only be assigned before the match starts.');
  const scorerIds = req.body.scorers;
  if (!Array.isArray(scorerIds)) throw err(400, 'Scorers must be provided as a list.');

  const ids = [...new Set(scorerIds.map(String))];
  if (ids.length !== scorerIds.length) throw err(400, 'Duplicate scorer IDs are not allowed.');

  const users = await User.find({ _id: { $in: ids }, active: true }).select('_id role');
  if (users.length !== ids.length) throw err(400, 'One or more scorer accounts do not exist or are inactive.');
  if (users.some(u => u.role !== 'scorer')) throw err(400, 'Only Scorer accounts can be assigned.');

  m.scorers = ids;
  await m.save();
  res.json({ scorers: m.scorers });
}));

// ADMIN, tournament HOST, or assigned SCORER: start match
r.post('/:id/start', need('admin', 'host', 'scorer'), w(async (req, res) => {
  const m = await load(req.params.id);
  await guardStart(req.user, m);

  if (m.status !== 'upcoming') throw err(400, 'This match has already started.');
  const c = await loadCtx();
  if (c.lineup(m.team1).length < 2 || c.lineup(m.team2).length < 2) {
    throw err(400, 'Each team needs at least 2 players.');
  }

  const first = String(req.body.battingFirst || m.team1);
  const ids = [String(m.team1), String(m.team2)];
  if (!ids.includes(first)) throw err(400, 'Choose one of the two teams to bat first.');
  const second = ids.find(i => i !== first);

  m.innings = [{ battingTeam: first, bowlingTeam: second, deliveries: [] }];
  m.status = 'live';
  m.toss = `${c.teams[first].name} won the toss and chose to bat`;
  await m.save();
  res.json(present(m.toObject(), c));
}));

// ADMIN, tournament HOST, or assigned SCORER: record delivery
r.post('/:id/ball', need('admin', 'host', 'scorer'), w(async (req, res) => {
  const m = await load(req.params.id);
  await guardScore(req.user, m);

  if (m.status !== 'live') throw err(400, 'This match is not live.');
  const c = await loadCtx();
  const inn = m.innings[m.innings.length - 1];
  if (!inn) throw err(400, 'No active innings found.');

  const { bowler, extra, kind } = req.body;
  const wicket = req.body.wicket === undefined ? false : req.body.wicket;
  let runs = req.body.runs === undefined || req.body.runs === null || req.body.runs === ''
    ? 0 : Number(req.body.runs);

  if (typeof wicket !== 'boolean') throw err(400, 'Wicket must be true or false.');
  if (!Number.isInteger(runs) || runs < 0 || runs > 6) throw err(400, 'Runs must be a whole number from 0 to 6.');
  if (extra !== undefined && extra !== null && !['wd', 'nb'].includes(extra)) throw err(400, 'Extra must be wd or nb.');
  if (extra === 'wd' && runs !== 0) throw err(400, 'Wide deliveries cannot include batsman runs in this scoring mode.');
  if (wicket && extra) throw err(400, 'A wicket cannot be recorded on a wide or no ball.');
  if (wicket && runs !== 0) throw err(400, 'Record a wicket separately from runs using the W button.');

  if (!c.byId[bowler] || String(c.byId[bowler].team) !== String(inn.bowlingTeam)) {
    throw err(400, 'Choose a bowler from the fielding team.');
  }

  if (wicket && kind === 'caught') {
    const fielder = req.body.fielder;
    if (fielder && (!c.byId[fielder] || String(c.byId[fielder].team) !== String(inn.bowlingTeam))) {
      throw err(400, 'Choose a fielder from the fielding team.');
    }
  }

  if (card(inn.toObject(), c, m.overs).done) throw err(400, 'This innings is already complete.');
  if (extra === 'wd' || wicket) runs = 0;

  const d = { bowler, runs, extra: extra || undefined, wicket: !!wicket };
  if (wicket) {
    d.kind = ['bowled', 'caught', 'lbw'].includes(kind) ? kind : 'unknown';
    if (d.kind === 'caught' && c.byId[req.body.fielder]) d.fielder = req.body.fielder;
  }

  inn.deliveries.push(d);
  const after = card(inn.toObject(), c, m.overs);

  if (after.done) {
    if (m.innings.length === 1) {
      m.innings.push({
        battingTeam: inn.bowlingTeam,
        bowlingTeam: inn.battingTeam,
        target: after.total + 1,
        deliveries: []
      });
    } else {
      m.status = 'done';
    }
  }

  await m.save();
  res.json(present(m.toObject(), c));
}));

// ADMIN, tournament HOST, or assigned SCORER: undo last delivery
r.delete('/:id/ball', need('admin', 'host', 'scorer'), w(async (req, res) => {
  const m = await load(req.params.id);
  await guardScore(req.user, m);

  if (!['live', 'done'].includes(m.status)) throw err(400, 'Undo is only allowed on a live or completed match.');
  if (!m.innings.length) throw err(400, 'Nothing to undo.');

  let inn = m.innings[m.innings.length - 1];
  if (!inn.deliveries.length && m.innings.length > 1) {
    m.innings.pop();
    inn = m.innings[0];
  }
  if (!inn.deliveries.length) throw err(400, 'Nothing to undo.');

  inn.deliveries.pop();
  m.status = 'live';
  await m.save();
  res.json(present(m.toObject(), await loadCtx()));
}));

// ADMIN or owning HOST: delete match
r.delete('/:id', need('admin', 'host'), w(async (req, res) => {
  const m = await load(req.params.id);
  await guardManage(req.user, m);
  await Match.findByIdAndDelete(req.params.id);
  res.json({ deleted: true });
}));

export default r;
