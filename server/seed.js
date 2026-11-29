// Fills the database with demo data: 2 users, 6 teams x 11 players, 1 tournament, 15 matches (10 done, 1 live, 4 upcoming).
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Team, Player, Tournament, Match } from './models/index.js';
import { card, mk } from './utils/scoring.js';

const TM = [['Dehradun Dynamos', 'DD', '#1b6b47'], ['Bareilly Blasters', 'BB', '#c1272d'], ['Lucknow Lions', 'LL', '#c98400'],
  ['Delhi Knights', 'DK', '#2455c3'], ['Jaipur Jets', 'JJ', '#c63a86'], ['Mumbai Mavericks', 'MM', '#6a3fb5']];
const FN = 'Aarav Vihaan Kabir Rohan Arjun Ishaan Dev Yash Karan Nikhil Rahul Aditya Manav Tanish Harsh Veer Om Neel Parth Lakshya Zain Ayaan'.split(' ');
const SN = 'Sharma Verma Rawat Bisht Negi Khan Singh Mehta Joshi Nair Gupta Dixit'.split(' ');
const ROLE = ['Batter', 'Batter', 'Batter', 'Batter', 'Batter', 'Wicketkeeper', 'All-rounder', 'All-rounder', 'Bowler', 'Bowler', 'Bowler'];
const VN = ['Rajpur Road Ground', 'Future University Oval', 'Clock Tower Maidan', 'Nehru Stadium'];

let sd = 11; const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
const ball = (bowler, fld) => {
  const x = rnd(), y = rnd();
  if (x < .05) return { bowler, extra: 'wd', runs: 0 };
  if (x < .07) return { bowler, extra: 'nb', runs: 0 };
  if (x < .135) return { bowler, runs: 0, wicket: true, kind: ['bowled', 'caught', 'lbw', 'caught'][Math.floor(rnd() * 4)], fielder: fld[Math.floor(rnd() * fld.length)]._id };
  return { bowler, runs: y < .3 ? 0 : y < .6 ? 1 : y < .7 ? 2 : y < .72 ? 3 : y < .86 ? 4 : 6 };
};
const play = (inn, c, stopAt = 0) => {
  const fld = c.lineup(inn.bowlingTeam), bw = fld.slice(6, 11).reverse();
  for (;;) {
    const x = card(inn, c, 10);
    if (x.done || (stopAt && x.balls >= stopAt)) break;
    inn.deliveries.push(ball(bw[Math.floor(x.balls / 6) % 5]._id, fld));
  }
};

await mongoose.connect(process.env.MONGO_URI);
await Promise.all([User, Team, Player, Tournament, Match].map(M => M.deleteMany({})));

const [admin, scorer] = await User.create([
  { name: 'Admin', email: 'admin@criczone.com', password: await bcrypt.hash('admin123', 10), role: 'admin' },
  { name: 'Match Scorer', email: 'scorer@criczone.com', password: await bcrypt.hash('scorer123', 10), role: 'scorer' }
]);
const teams = await Team.create(TM.map(([name, short, color]) => ({ name, short, color })));
const players = await Player.create(teams.flatMap((t, ti) => Array.from({ length: 11 }, (_, i) => {
  const k = ti * 11 + i;
  return { name: FN[k % 22] + ' ' + SN[(k * 7) % 12], role: ROLE[i], team: t._id, order: i };
})));
const tr = await Tournament.create({ name: 'Future University Premier League', season: '2026', format: 'T10', teams: teams.map(t => t._id) });
const c = mk(players.map(p => p.toObject()), teams.map(t => t.toObject()));

// round-robin fixtures (circle method)
const pairs = []; let ar = [1, 2, 3, 4, 5];
for (let r = 0; r < 5; r++) { const row = [0, ...ar]; for (let k = 0; k < 3; k++) pairs.push([teams[row[k]], teams[row[5 - k]]]); ar.push(ar.shift()); }

const DAY = 864e5, docs = [];
pairs.forEach(([a, b], i) => {
  const f = rnd() < .5, first = f ? a : b, second = f ? b : a;
  const m = { tournament: tr._id, team1: a._id, team2: b._id, venue: VN[i % 4], overs: 10, status: 'upcoming', scorers: [scorer._id], innings: [],
    date: new Date(Date.now() + (i < 10 ? i - 10 : i - 10) * DAY) };
  if (i < 11) {
    const i1 = { battingTeam: first._id, bowlingTeam: second._id, deliveries: [] };
    play(i1, c);
    const i2 = { battingTeam: second._id, bowlingTeam: first._id, target: card(i1, c, 10).total + 1, deliveries: [] };
    play(i2, c, i < 10 ? 0 : 38);
    m.innings = [i1, i2];
    m.toss = `${first.name} won the toss and chose to bat`;
    m.status = i < 10 || card(i2, c, 10).done ? 'done' : 'live';
  }
  docs.push(m);
});
await Match.insertMany(docs);
console.log('Seeded: 6 teams, 66 players, 1 tournament, 15 matches.');
console.log('Admin  -> admin@criczone.com / admin123');
console.log('Scorer -> scorer@criczone.com / scorer123');
await mongoose.disconnect();
