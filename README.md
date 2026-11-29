# Criczone: cricket score platform (MERN)

## Run it (Node 18+ and MongoDB running locally)

```bash
# 1. backend
cd server
cp .env.example .env        # on Windows: copy .env.example .env
npm install
npm run seed                # loads demo teams, players, matches and users
npm run dev                 # API on http://localhost:5000

# 2. frontend (new terminal)
cd client
npm install
npm run dev                 # app on http://localhost:5173
```

Demo logins (created by the seed):
- Admin: `admin@criczone.com` / `admin123`
- Scorer: `scorer@criczone.com` / `scorer123` (assigned to the live and upcoming matches)

## Folder structure

```
server/
  server.js            app setup, routes, error handler
  seed.js              demo data generator
  models/index.js      User, Team, Player, Tournament, Match (innings + deliveries embedded)
  middleware/auth.js   JWT check and role guard
  utils/scoring.js     scoring engine: scorecard derived from ball-by-ball events
  utils/stats.js       points table (NRR) and player statistics
  routes/              auth, crud (teams/players/tournaments), matches (scoring), stats + search
client/src/
  App.jsx  pages.jsx  Match.jsx  Scorer.jsx  Admin.jsx  ui.jsx  auth.jsx  api.js  styles.css
```

## API summary

| Method and path | Access | Purpose |
|---|---|---|
| POST /api/auth/register, /login; GET /me | public / user | JWT sign-up and sign-in |
| GET/PATCH /api/auth/users | admin | list users, change role, activate or deactivate |
| GET /api/teams, /players, /tournaments | public | read (supports `?q=`, `?team=`) |
| POST/PUT/DELETE on the same paths | admin | manage records |
| GET /api/matches, /matches/featured, /matches/:id | public | fixtures, live match, full scorecard |
| POST /api/matches | admin, scorer | create fixture |
| POST /api/matches/:id/start | assigned scorer or admin | start match, choose batting side |
| POST /api/matches/:id/ball | assigned scorer or admin | record a delivery `{bowler, runs, extra, wicket}` |
| DELETE /api/matches/:id/ball | assigned scorer or admin | undo last delivery |
| PATCH /api/matches/:id/scorers | admin | assign scorers |
| GET /api/stats, /stats/table | public | leaders, records, points table |
| GET /api/search?q= | public | teams, players, matches |

## How scoring works

Only raw deliveries are stored (bowler, runs, wide/no-ball, wicket). Totals, overs, strike rotation, batting and
bowling cards, maidens, fall of wickets, run rate, target and result are all calculated from them in
`server/utils/scoring.js`, so correcting a ball (undo) always keeps the scorecard consistent.

## Notes

- Matches are 10 overs by default (`overs` field per match). Test format and DLS are not implemented.
- Wicket type and fielder are chosen automatically when the scorer taps W; run-outs are not modelled yet.
- The live page refreshes by polling every few seconds. WebSockets are the natural next step.
- Before public deployment: set a strong `JWT_SECRET`, restrict CORS, add rate limiting and use a managed MongoDB.
