import mongoose from 'mongoose';
const { Schema, model } = mongoose, ref = n => ({ type: Schema.Types.ObjectId, ref: n });

export const User = model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'host', 'scorer', 'fan'], default: 'fan' },
  active: { type: Boolean, default: true }
}, { timestamps: true }));

export const HostApplication = model('HostApplication', new Schema({
  user: { ...ref('User'), required: true },
  organization: { type: String, required: true, trim: true },
  tournamentName: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  experience: { type: String, default: '' },
  contact: { type: String, default: '' },
  message: { type: String, default: '' },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  reviewedBy: ref('User'),
  reviewedAt: Date
}, { timestamps: true }));

HostApplication.schema.index(
  { user: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: 'pending' } }
);

export const Team = model('Team', new Schema({
  name: { type: String, required: true, trim: true },
  short: { type: String, required: true, trim: true, maxlength: 4, uppercase: true },
  color: { type: String, default: '#1b6b47' },
  logo: String
}));

export const Player = model('Player', new Schema({
  name: { type: String, required: true, trim: true },
  role: { type: String, enum: ['Batter', 'Wicketkeeper', 'All-rounder', 'Bowler'], default: 'Batter' },
  team: { ...ref('Team'), required: true },
  order: { type: Number, default: 99 }
}));

export const Tournament = model('Tournament', new Schema({
  name: { type: String, required: true },
  format: { type: String, default: 'T10' },
  season: String,
  teams: [ref('Team')],
  owner: ref('User'),
  teamLimit: { type: Number, default: 8, min: 2, max: 32 },
  location: String,
  description: String,
  status: { type: String, enum: ['upcoming', 'live', 'completed'], default: 'upcoming' }
}, { timestamps: true }));

const Delivery = new Schema({
  bowler: { ...ref('Player'), required: true },
  runs: { type: Number, default: 0, min: 0, max: 6 },
  extra: { type: String, enum: ['wd', 'nb'] },
  wicket: Boolean,
  kind: String,
  fielder: ref('Player')
}, { _id: false });

const Innings = new Schema({
  battingTeam: ref('Team'),
  bowlingTeam: ref('Team'),
  target: Number,
  deliveries: [Delivery]
}, { _id: false });

export const Match = model('Match', new Schema({
  tournament: ref('Tournament'),
  team1: { ...ref('Team'), required: true },
  team2: { ...ref('Team'), required: true },
  date: { type: Date, required: true },
  venue: { type: String, required: true },
  overs: { type: Number, default: 10 },
  status: { type: String, enum: ['upcoming', 'live', 'done'], default: 'upcoming' },
  toss: String,
  scorers: [ref('User')],
  host: ref('User'),
  innings: [Innings]
}, { timestamps: true }));
