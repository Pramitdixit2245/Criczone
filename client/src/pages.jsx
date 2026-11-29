import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useFetch } from './api.js';
import { Badge, Tbl, Status, MatchRow, Hero } from './ui.jsx';

const f2 = n => n.toFixed(2);
const nrr = n => (n >= 0 ? '+' : '') + f2(n);
const list = (ms, empty) => ms.length ? ms.map(m => <MatchRow key={m._id} m={m} />) : <p className="mut">{empty}</p>;
export function Home() {
  const [lv] = useFetch('/matches/featured', 8000);
  const [ms] = useFetch('/matches');
  const [tb] = useFetch('/stats/table');
  const [st] = useFetch('/stats');

  if (!lv || !ms || !tb || !st) return <Status />;

  const live = ms.filter(m => m.status === 'live');
  const up = ms.filter(m => m.status === 'upcoming').slice(0, 3);
  const done = ms.filter(m => m.status === 'done').slice(-3).reverse();

  return (
    <div className="home-page">

      <section className="home-welcome">
        <div className="welcome-content">
          <span className="welcome-tag">🏏 YOUR CRICKET HUB</span>
          <h1>Welcome to <span>CricZone</span></h1>
          <p>
            Every match. Every run. Every moment.
            Create your own match and bring your cricket game to life.
          </p>

          <div className="welcome-actions">
            <Link to="/scorer" className="home-primary-btn">
              ＋ Create Match
            </Link>
            <Link to="/matches" className="home-secondary-btn">
              Explore Matches →
            </Link>
          </div>
        </div>

        <div className="welcome-cricket-icon">
          🏏
          <span>CRICKET</span>
        </div>
      </section>

      <section className="home-quick-grid">
        <Link to="/scorer" className="home-quick-card create-card">
          <div className="quick-icon">🏏</div>
          <div>
            <h3>Create a Match</h3>
            <p>Score your college & local matches</p>
          </div>
          <span className="quick-arrow">→</span>
        </Link>

        <Link to="/matches" className="home-quick-card">
          <div className="quick-icon">📺</div>
          <div>
            <h3>Live & Matches</h3>
            <p>Follow scores and match results</p>
          </div>
          <span className="quick-arrow">→</span>
        </Link>

        <Link to="/teams" className="home-quick-card">
          <div className="quick-icon">👥</div>
          <div>
            <h3>Teams & Players</h3>
            <p>Explore teams and player squads</p>
          </div>
          <span className="quick-arrow">→</span>
        </Link>

        <Link to="/series" className="home-quick-card">
          <div className="quick-icon">🏆</div>
          <div>
            <h3>Tournaments</h3>
            <p>Standings, fixtures and points</p>
          </div>
          <span className="quick-arrow">→</span>
        </Link>
      </section>

      <section className="home-section">
        <div className="home-section-heading">
          <div>
            <span className="home-eyebrow">MATCH CENTER</span>
            <h2>Matches at a glance</h2>
          </div>
          <Link to="/matches">View all →</Link>
        </div>

        <div className="home-stats-grid">
          <div className="home-stat-card">
            <span>🔴</span>
            <div className="home-stat-number">{live.length}</div>
            <p>Live matches</p>
          </div>

          <div className="home-stat-card">
            <span>📅</span>
            <div className="home-stat-number">{ms.filter(m => m.status === 'upcoming').length}</div>
            <p>Upcoming</p>
          </div>

          <div className="home-stat-card">
            <span>✅</span>
            <div className="home-stat-number">{ms.filter(m => m.status === 'done').length}</div>
            <p>Completed</p>
          </div>

          <div className="home-stat-card">
            <span>🏆</span>
            <div className="home-stat-number">{tb.length}</div>
            <p>Teams</p>
          </div>
        </div>
      </section>

      {lv.match && (
        <section className="home-section">
          <div className="home-section-heading">
            <div>
              <span className="home-eyebrow">LIVE ACTION</span>
              <h2>Live match</h2>
            </div>
          </div>
          <Hero m={lv.match} />
        </section>
      )}

      <div className="home-match-columns">
        <section className="home-section">
          <div className="home-section-heading">
            <h2>📅 Upcoming matches</h2>
            <Link to="/matches">View all →</Link>
          </div>
          {up.length
            ? up.map(m => <MatchRow key={m._id} m={m} />)
            : <div className="home-empty">
                <span>📅</span>
                <p>No upcoming matches yet.</p>
                <Link to="/scorer" className="btn">Create a match</Link>
              </div>
          }
        </section>

        <section className="home-section">
          <div className="home-section-heading">
            <h2>🏁 Recent results</h2>
            <Link to="/matches">View all →</Link>
          </div>
          {done.length
            ? done.map(m => <MatchRow key={m._id} m={m} />)
            : <div className="home-empty">
                <span>🏏</span>
                <p>No results available yet.</p>
              </div>
          }
        </section>
      </div>

      <section className="home-section home-leaderboard">
        <div className="home-section-heading">
          <div>
            <span className="home-eyebrow">PLAYER PERFORMANCE</span>
            <h2>Top performers</h2>
          </div>
          <Link to="/stats">All stats →</Link>
        </div>

        <div className="home-performers">
          <div className="home-performer-card">
            <span className="performer-icon">🏏</span>
            <h3>Top Run Scorer</h3>
            {st.batting[0]
              ? <>
                  <strong>{st.batting[0].player}</strong>
                  <span>{st.batting[0].runs} Runs</span>
                </>
              : <p>No batting records yet</p>
            }
          </div>

          <div className="home-performer-card">
            <span className="performer-icon">🎯</span>
            <h3>Top Wicket Taker</h3>
            {st.bowling[0]
              ? <>
                  <strong>{st.bowling[0].player}</strong>
                  <span>{st.bowling[0].wkts} Wickets</span>
                </>
              : <p>No bowling records yet</p>
            }
          </div>
        </div>
      </section>

      <section className="home-bottom-banner">
        <div>
          <span>YOUR MATCH. YOUR SCORE. YOUR CRICKET.</span>
          <h2>Ready to start your next match?</h2>
          <p>Set up teams, choose overs and start scoring.</p>
        </div>
        <Link to="/scorer" className="home-primary-btn">Start Scoring →</Link>
      </section>

    </div>
  );
}
export function Matches() {
  const [ms, e] = useFetch('/matches');
  if (!ms) return <Status e={e} />;
  const g = s => ms.filter(m => m.status === s);
  return <><h1>Matches</h1>
    <h2>Live</h2>{list(g('live'), 'No match is live right now.')}
    <h2>Upcoming</h2>{list(g('upcoming'), 'Nothing scheduled.')}
    <h2>Results</h2>{list([...g('done')].reverse(), 'No completed matches yet.')}</>;
}

export function Series() {
  const [trs] = useFetch('/tournaments'), t = trs?.[0], q = t ? '?tournament=' + t._id : '';
  const [tb, e] = useFetch(trs ? '/stats/table' + q : null), [ms] = useFetch(trs ? '/matches' + q : null);
  if (!tb || !ms) return <Status e={e} />;
  return <>
    <h1>{t?.name || 'Standings'}</h1>
    <p className="mut">{t ? `Season ${t.season} · ${t.teams.length} teams · ${t.format} · ` : ''}Win 2 points, tie 1. Top four reach the playoffs.</p>
    <Tbl head={['Team', 'P', 'W', 'L', 'T', 'Pts', 'NRR']} rows={tb.map((r, i) => [<>{i + 1}. <Badge t={r.team} /> {r.team.name}</>, r.p, r.w, r.l, r.t, <b>{r.pts}</b>, nrr(r.nrr)])} />
    <h2>Fixtures and results</h2>{list(ms, 'No fixtures yet.')}
  </>;
}

export function Stats() {
  const [s, e] = useFetch('/stats');
  if (!s) return <Status e={e} />;
  const r = s.records;
  return <>
    <h1>Statistics and records</h1>
    <div className="tg">
      {r.highestTotal && <div className="card"><small>Highest team total</small><h3>{r.highestTotal.total}/{r.highestTotal.wickets}</h3><small>{r.highestTotal.team}</small></div>}
      {r.highestScore && <div className="card"><small>Highest individual score</small><h3>{r.highestScore.hs}</h3><small>{r.highestScore.player}</small></div>}
      {r.mostSixes && <div className="card"><small>Most sixes</small><h3>{r.mostSixes.sixes}</h3><small>{r.mostSixes.player}</small></div>}
    </div>
    <h2>Top run-scorers</h2>
    <Tbl head={['Player', 'Inn', 'Runs', 'HS', 'SR', '4s', '6s']} rows={s.batting.slice(0, 8).map(p => [<>{p.player} <small>{p.team?.short}</small></>, p.inn, p.runs, p.hs, f2(p.sr), p.fours, p.sixes])} />
    <h2>Top wicket-takers</h2>
    <Tbl head={['Player', 'Wkts', 'Runs', 'Balls', 'Econ']} rows={s.bowling.slice(0, 8).map(p => [<>{p.player} <small>{p.team?.short}</small></>, p.wkts, p.conceded, p.bowled, f2(p.econ)])} />
  </>;
}

export function Teams() {
  const [ts, e] = useFetch('/teams'), [tb] = useFetch('/stats/table');
  if (!ts || !tb) return <Status e={e} />;
  return <><h1>Teams</h1><div className="tg">{ts.map(t => {
    const r = tb.find(x => x.team._id === t._id) || { p: 0, w: 0, pts: 0 };
    return <Link key={t._id} className="mr" to={'/team/' + t._id}><Badge t={t} /> <b>{t.name}</b><br /><small>Played {r.p} · Won {r.w} · {r.pts} points</small></Link>;
  })}</div></>;
}

export function Team() {
  const { id } = useParams();
  const [t, e] = useFetch('/teams/' + id), [pl] = useFetch('/players?team=' + id), [s] = useFetch('/stats'), [ms] = useFetch('/matches');
  if (!t || !pl || !s || !ms) return <Status e={e} />;
  const row = p => { const b = s.batting.find(x => x.player === p.name), w = s.bowling.find(x => x.player === p.name); return [p.name, p.role, b?.runs || 0, w?.wkts || 0]; };
  return <>
    <small><Link to="/teams">Teams</Link></small>
    <h1><Badge t={t} /> {t.name}</h1>
    <h2>Squad</h2><Tbl head={['Player', 'Role', 'Runs', 'Wkts']} rows={pl.map(row)} />
    <h2>Matches</h2>{list(ms.filter(m => m.team1._id === id || m.team2._id === id), 'No matches yet.')}
  </>;
}

export function Search() {
  const [p] = useSearchParams(), q = p.get('q') || '';
  const [d, e] = useFetch(q ? '/search?q=' + encodeURIComponent(q) : null);
  if (!q) return <><h1>Search</h1><p className="mut">Type a team, player or match in the box above.</p></>;
  if (!d) return <Status e={e} />;
  const none = !d.teams.length && !d.players.length && !d.matches.length;
  return <>
    <h1>Results for “{q}”</h1>
    {none && <p className="mut">Nothing found. Try a shorter name, such as “Lions” or a surname.</p>}
    {d.teams.length > 0 && <><h2>Teams</h2>{d.teams.map(t => <Link key={t._id} className="mr" to={'/team/' + t._id}><Badge t={t} /> <b>{t.name}</b></Link>)}</>}
    {d.players.length > 0 && <><h2>Players</h2><Tbl head={['Player', 'Team', 'Role']} rows={d.players.map(x => [x.name, <Link to={'/team/' + x.team}>{x.teamInfo?.name}</Link>, x.role])} /></>}
    {d.matches.length > 0 && <><h2>Matches</h2>{list(d.matches)}</>}
  </>;
}
