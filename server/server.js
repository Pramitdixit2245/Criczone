import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import auth from './routes/auth.js';
import hostApplications from './routes/hostApplications.js';
import tournamentRoutes from './routes/tournaments.js';
import crud from './routes/crud.js';
import matches from './routes/matches.js';
import stats, { search } from './routes/stats.js';
import { Team, Player, Tournament } from './models/index.js';

if (!process.env.JWT_SECRET || !process.env.MONGO_URI) {
  console.error('Missing .env values. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS.'));
  }
}));

app.use(express.json({ limit: '1mb' }));

app.use('/api/auth', auth);
app.use('/api/host-applications', hostApplications);
app.use('/api/teams', crud(Team));
app.use('/api/players', crud(Player, { sort: 'team order' }));
app.use('/api/tournaments', tournamentRoutes);
app.use('/api/matches', matches);
app.use('/api/stats', stats);
app.use('/api/search', search);
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use((e, req, res, next) => {
  const status = e.status ||
    (['ValidationError', 'CastError'].includes(e.name) ? 400 :
    e.type === 'entity.too.large' ? 413 :
    e.message === 'Origin not allowed by CORS.' ? 403 : 500);

  if (status === 500) console.error(e);
  res.status(status).json({
    message: status === 500 ? 'Something went wrong on the server.' : e.message
  });
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => app.listen(process.env.PORT || 5000, () =>
    console.log('Criczone API running on port ' + (process.env.PORT || 5000))
  ))
  .catch(e => {
    console.error('MongoDB connection failed:', e.message);
    process.exit(1);
  });


