import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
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
    <div className="cz-dashboard">
      <section className="cz-welcome">
        <div className="cz-welcome-text">
          <span className="cz-label">YOUR LOCAL CRICKET HUB</span>
          <h1>Cricket lives<br /><span>here.</span></h1>
          <p>Follow matches, track every run and bring your local cricket community together.</p>
          <div className="cz-welcome-actions">
            <Link to="/host-application" className="cz-btn-primary">Host a tournament</Link>
            <Link to="/matches" className="cz-btn-ghost">Explore matches →</Link>
          </div>
        </div>
        <div className="cz-ball-art">
          <div className="cz-ball">🏏</div>
          <span>CRICZONE</span>
          <small>LIVE THE GAME</small>
        </div>
      </section>

      <section className="cz-shortcuts">
        <Link to="/host-application" className="cz-shortcut">
          <span className="cz-short-icon">✚</span>
          <span><b>Host a Tournament</b><small>Start scoring a game</small></span>
          <span className="cz-arrow">↗</span>
        </Link>
        <Link to="/matches" className="cz-shortcut">
          <span className="cz-short-icon">◉</span>
          <span><b>Match Centre</b><small>Live & upcoming matches</small></span>
          <span className="cz-arrow">↗</span>
        </Link>
        <Link to="/teams" className="cz-shortcut">
          <span className="cz-short-icon">♟</span>
          <span><b>Teams & Players</b><small>Browse squads</small></span>
          <span className="cz-arrow">↗</span>
        </Link>
      </section>

      <section className="cz-section">
        <div className="cz-heading">
          <div><span className="cz-label">OVERVIEW</span><h2>Match activity</h2></div>
          <Link to="/matches">All matches →</Link>
        </div>
        <div className="cz-stat-grid">
          <div className="cz-stat"><span className="cz-stat-icon live-icon">●</span><small>Live now</small><strong>{live.length}</strong></div>
          <div className="cz-stat"><span className="cz-stat-icon">◷</span><small>Upcoming</small><strong>{ms.filter(m => m.status === 'upcoming').length}</strong></div>
          <div className="cz-stat"><span className="cz-stat-icon">✓</span><small>Completed</small><strong>{ms.filter(m => m.status === 'done').length}</strong></div>
          <div className="cz-stat"><span className="cz-stat-icon">♟</span><small>Teams</small><strong>{tb.length}</strong></div>
        </div>
      </section>

      {lv.match && <section className="cz-section">
        <div className="cz-heading"><div><span className="cz-label">LIVE COVERAGE</span><h2>Featured match</h2></div><span className="cz-live-pill">● LIVE</span></div>
        <div className="cz-live-card"><Hero m={lv.match} /></div>
      </section>}

      <div className="cz-match-grid">
        <section className="cz-section">
          <div className="cz-heading"><div><span className="cz-label">COMING UP</span><h2>Upcoming matches</h2></div><Link to="/matches">See all →</Link></div>
          {up.length ? up.map(m => <MatchRow key={m._id} m={m} />) :
            <div className="cz-empty"><span>📅</span><p>No upcoming matches scheduled.</p><Link to="/host-application">Create a match →</Link></div>}
        </section>
        <section className="cz-section">
          <div className="cz-heading"><div><span className="cz-label">RECENTLY PLAYED</span><h2>Recent results</h2></div><Link to="/matches">See all →</Link></div>
          {done.length ? done.map(m => <MatchRow key={m._id} m={m} />) :
            <div className="cz-empty"><span>🏆</span><p>No completed matches yet.</p></div>}
        </section>
      </div>

      <section className="cz-section">
        <div className="cz-heading"><div><span className="cz-label">PLAYER SPOTLIGHT</span><h2>Top performers</h2></div><Link to="/stats">Full statistics →</Link></div>
        <div className="cz-performers">
          <div className="cz-performer"><span className="cz-performer-icon">🏏</span><small>TOP RUN SCORER</small>
            {st.batting[0] ? <><b>{st.batting[0].player}</b><strong>{st.batting[0].runs} <small>RUNS</small></strong></> : <p>No batting records yet</p>}
          </div>
          <div className="cz-performer"><span className="cz-performer-icon">🎯</span><small>TOP WICKET TAKER</small>
            {st.bowling[0] ? <><b>{st.bowling[0].player}</b><strong>{st.bowling[0].wkts} <small>WICKETS</small></strong></> : <p>No bowling records yet</p>}
          </div>
        </div>
      </section>

      <section className="cz-bottom">
        <div><span className="cz-label">READY TO PLAY?</span><h2>Make your next match count.</h2><p>Create a fixture and let everyone follow the action.</p></div>
        <Link to="/host-application" className="cz-btn-primary">Become a Host →</Link>
      </section>
    </div>
  );
}
export function Matches() {
  const [ms, e] = useFetch('/matches');
  const [filter, setFilter] = useState('all');

  if (!ms) return <Status e={e} />;

  const live = ms.filter(m => m.status === 'live');
  const upcoming = ms.filter(m => m.status === 'upcoming');
  const done = [...ms.filter(m => m.status === 'done')].reverse();

  const visible = filter === 'live' ? live :
    filter === 'upcoming' ? upcoming :
    filter === 'done' ? done :
    [...live, ...upcoming, ...done];

  const options = [
    ['all', 'All matches', ms.length],
    ['live', 'Live now', live.length],
    ['upcoming', 'Upcoming', upcoming.length],
    ['done', 'Results', done.length]
  ];

  const emptyText = {
    all: 'No matches have been added yet.',
    live: 'No match is live right now.',
    upcoming: 'No upcoming fixtures are scheduled.',
    done: 'No completed match results yet.'
  };

  return (
    <div className="match-center">
      <section className="match-center-heading">
        <div>
          <span className="portal-eyebrow">FOLLOW THE GAME</span>
          <h1>Match Centre</h1>
          <p>All cricket matches, live updates and results in one place.</p>
        </div>
        <div className="match-center-live-count">
          <span className={live.length ? 'match-live-dot active' : 'match-live-dot'}></span>
          {live.length} LIVE
        </div>
      </section>

      <section className="match-center-stats">
        <div><small>TOTAL MATCHES</small><strong>{ms.length}</strong></div>
        <div><small>LIVE NOW</small><strong>{live.length}</strong></div>
        <div><small>UPCOMING</small><strong>{upcoming.length}</strong></div>
        <div><small>COMPLETED</small><strong>{done.length}</strong></div>
      </section>

      <section className="match-center-section">
        <div className="match-filter-bar" role="group" aria-label="Filter matches">
          {options.map(([key, label, count]) =>
            <button
              type="button"
              key={key}
              className={filter === key ? 'match-filter active' : 'match-filter'}
              onClick={() => setFilter(key)}
            >
              {label}<span>{count}</span>
            </button>
          )}
        </div>

        <div className="match-results-heading">
          <h2>{options.find(x => x[0] === filter)?.[1]}</h2>
          <small>{visible.length} matches</small>
        </div>

        {visible.length
          ? <div className="match-center-grid">
              {visible.map(m =>
                <div className="match-center-item" key={m._id}>
                  <MatchRow m={m} />
                </div>
              )}
            </div>
          : <div className="match-center-empty">
              <span>🏏</span>
              <h3>No matches found</h3>
              <p>{emptyText[filter]}</p>
            </div>}
      </section>
    </div>
  );
}

export function Series() {
  const [trs, tournamentError] = useFetch('/tournaments');
  const [selected, setSelected] = useState('all');

  const query = selected === 'all' ? '' : '?tournament=' + selected;
  const [tb, tableError] = useFetch(trs ? '/stats/table' + query : null);
  const [ms, matchError] = useFetch(trs ? '/matches' + query : null);

  if (!trs || !tb || !ms) {
    return <Status e={tournamentError || tableError || matchError} />;
  }

  const current = trs.find(t => t._id === selected);
  const played = tb.reduce((sum, row) => sum + (row.p || 0), 0);
  const totalWins = tb.reduce((sum, row) => sum + (row.w || 0), 0);
  const completed = ms.filter(m => m.status === 'done').length;
  const upcoming = ms.filter(m => m.status === 'upcoming').length;
  const live = ms.filter(m => m.status === 'live').length;

  return (
    <div className="series-page">
      <section className="series-page-heading">
        <div>
          <span className="portal-eyebrow">TOURNAMENTS & COMPETITIONS</span>
          <h1>Series & Standings</h1>
          <p>Follow tournament progress, team positions and match fixtures.</p>
        </div>
        <div className="series-total">
          <strong>{trs.length}</strong>
          <span>Tournaments</span>
        </div>
      </section>

      <section className="series-selector-card">
        <div>
          <span className="portal-eyebrow">SELECT COMPETITION</span>
          <h2>{current?.name || 'All tournaments'}</h2>
          <p className="mut">
            {current
              ? `Season ${current.season || '—'} · ${current.format || 'Cricket tournament'}`
              : 'View combined tournament standings and match activity.'}
          </p>
        </div>
        <select
          aria-label="Select tournament"
          value={selected}
          onChange={e => setSelected(e.target.value)}
        >
          <option value="all">All tournaments</option>
          {trs.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
        </select>
      </section>

      <section className="series-overview-grid">
        <div><small>TEAMS IN TABLE</small><strong>{tb.length}</strong></div>
        <div><small>LIVE MATCHES</small><strong>{live}</strong></div>
        <div><small>UPCOMING</small><strong>{upcoming}</strong></div>
        <div><small>COMPLETED</small><strong>{completed}</strong></div>
      </section>

      <section className="series-content-card">
        <div className="series-section-heading">
          <div>
            <span className="portal-eyebrow">LEAGUE TABLE</span>
            <h2>Points table</h2>
          </div>
          <small>Win: 2 points · Tie: 1 point</small>
        </div>

        {tb.length ? (
          <div className="series-table-wrap">
            <Tbl
              head={['Pos', 'Team', 'P', 'W', 'L', 'T', 'Pts', 'NRR']}
              rows={[...tb]
                .sort((a, b) => b.pts - a.pts || b.nrr - a.nrr)
                .map((r, i) => [
                  <strong className="series-position">{i + 1}</strong>,
                  <span className="series-team-cell"><Badge t={r.team} /><b>{r.team.name}</b></span>,
                  r.p, r.w, r.l, r.t, <strong>{r.pts}</strong>,
                  <span className={r.nrr >= 0 ? 'nrr-positive' : 'nrr-negative'}>{nrr(r.nrr)}</span>
                ])}
            />
          </div>
        ) : (
          <div className="series-empty">
            <h3>Standings not available</h3>
            <p>Team positions will appear when tournament match results are recorded.</p>
          </div>
        )}
      </section>

      <section className="series-content-card">
        <div className="series-section-heading">
          <div>
            <span className="portal-eyebrow">MATCH SCHEDULE</span>
            <h2>Fixtures & Results</h2>
          </div>
          <small>{ms.length} matches</small>
        </div>

        {ms.length ? (
          <div className="series-fixture-grid">
            {ms.map(m => <MatchRow key={m._id} m={m} />)}
          </div>
        ) : (
          <div className="series-empty">
            <h3>No fixtures yet</h3>
            <p>Fixtures will appear here when a tournament organiser schedules matches.</p>
          </div>
        )}
      </section>
    </div>
  );
}
export function Stats() {
  const [s, e] = useFetch('/stats');
  if (!s) return <Status e={e} />;

  const records = s.records || {};
  const batting = s.batting || [];
  const bowling = s.bowling || [];

  const recordCards = [
    {
      label: 'Highest team total',
      value: records.highestTotal
        ? `${records.highestTotal.total}/${records.highestTotal.wickets}`
        : '—',
      detail: records.highestTotal?.team || 'No record available',
      icon: 'TEAM'
    },
    {
      label: 'Highest individual score',
      value: records.highestScore?.hs ?? '—',
      detail: records.highestScore?.player || 'No record available',
      icon: 'BAT'
    },
    {
      label: 'Most sixes',
      value: records.mostSixes?.sixes ?? '—',
      detail: records.mostSixes?.player || 'No record available',
      icon: 'SIX'
    }
  ];

  return (
    <div className="stats-page">
      <section className="stats-page-heading">
        <div>
          <span className="portal-eyebrow">NUMBERS BEHIND THE GAME</span>
          <h1>Cricket Statistics</h1>
          <p>Player performance, batting records and bowling achievements.</p>
        </div>
        <div className="stats-page-mark">CZ <span>STATS</span></div>
      </section>

      <section className="stats-record-grid">
        {recordCards.map((record, i) => (
          <article className="stats-record-card" key={record.label}>
            <span className="stats-record-icon">{record.icon}</span>
            <small>{record.label}</small>
            <strong>{record.value}</strong>
            <span className="stats-record-detail">{record.detail}</span>
          </article>
        ))}
      </section>

      <section className="stats-leaderboard">
        <div className="stats-section-heading">
          <div>
            <span className="portal-eyebrow">BATTING PERFORMANCE</span>
            <h2>Top run scorers</h2>
            <p>Players ranked by total runs scored.</p>
          </div>
          <span className="stats-table-count">{batting.length} players</span>
        </div>

        {batting.length ? (
          <Tbl
            head={['Rank', 'Player', 'Inn', 'Runs', 'HS', 'SR', '4s', '6s']}
            rows={batting.slice(0, 10).map((p, i) => [
              <strong className="stats-rank">{i + 1}</strong>,
              <span className="stats-player-cell">
                <b>{p.player}</b>
                <small>{p.team?.short || '—'}</small>
              </span>,
              p.inn, <strong>{p.runs}</strong>, p.hs,
              f2(p.sr), p.fours, p.sixes
            ])}
          />
        ) : (
          <div className="series-empty"><p>Batting records will appear after matches are scored.</p></div>
        )}
      </section>

      <section className="stats-leaderboard">
        <div className="stats-section-heading">
          <div>
            <span className="portal-eyebrow">BOWLING PERFORMANCE</span>
            <h2>Top wicket takers</h2>
            <p>Players ranked by wickets taken.</p>
          </div>
          <span className="stats-table-count">{bowling.length} players</span>
        </div>

        {bowling.length ? (
          <Tbl
            head={['Rank', 'Player', 'Wkts', 'Runs', 'Balls', 'Economy']}
            rows={bowling.slice(0, 10).map((p, i) => [
              <strong className="stats-rank">{i + 1}</strong>,
              <span className="stats-player-cell">
                <b>{p.player}</b>
                <small>{p.team?.short || '—'}</small>
              </span>,
              <strong>{p.wkts}</strong>, p.conceded, p.bowled, f2(p.econ)
            ])}
          />
        ) : (
          <div className="series-empty"><p>Bowling records will appear after matches are scored.</p></div>
        )}
      </section>
    </div>
  );
}
export function Teams() {
  const [ts, e] = useFetch('/teams');
  const [tb] = useFetch('/stats/table');
  const [query, setQuery] = useState('');

  if (!ts || !tb) return <Status e={e} />;

  const filtered = ts.filter(t =>
    t.name.toLowerCase().includes(query.toLowerCase()) ||
    t.short.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="teams-page">
      <section className="teams-page-heading">
        <div>
          <span className="portal-eyebrow">EXPLORE THE CRICKET COMMUNITY</span>
          <h1>Teams</h1>
          <p>Discover teams, explore their squads and follow their match performance.</p>
        </div>
        <div className="teams-total">
          <strong>{ts.length}</strong>
          <span>Registered teams</span>
        </div>
      </section>

      <div className="teams-search">
        <span>Search</span>
        <input
          type="search"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search by team name or short name..."
          aria-label="Search teams"
        />
      </div>

      <div className="teams-results-heading">
        <h2>All teams</h2>
        <small>{filtered.length} teams found</small>
      </div>

      {filtered.length ? (
        <div className="teams-card-grid">
          {filtered.map(t => {
            const r = tb.find(x => x.team._id === t._id) || { p: 0, w: 0, pts: 0, nrr: 0 };
            return (
              <Link key={t._id} className="team-profile-card" to={'/team/' + t._id}>
                <div className="team-profile-top">
                  <Badge t={t} />
                  <span className="team-profile-tag">CRICKET TEAM</span>
                </div>
                <h2>{t.name}</h2>
                <p className="mut">Team code: {t.short}</p>
                <div className="team-card-stats">
                  <div><strong>{r.p}</strong><small>Played</small></div>
                  <div><strong>{r.w}</strong><small>Won</small></div>
                  <div><strong>{r.pts}</strong><small>Points</small></div>
                </div>
                <div className="team-card-link">View team & squad <span>→</span></div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="teams-empty">
          <h3>No teams found</h3>
          <p>Try another team name or short name.</p>
        </div>
      )}
    </div>
  );
}

export function Team() {
  const { id } = useParams();
  const [t, e] = useFetch('/teams/' + id);
  const [pl] = useFetch('/players?team=' + id);
  const [s] = useFetch('/stats');
  const [ms] = useFetch('/matches');

  if (!t || !pl || !s || !ms) return <Status e={e} />;

  const teamMatches = ms.filter(m =>
    String(m.team1?._id) === String(id) ||
    String(m.team2?._id) === String(id)
  );

  const played = teamMatches.filter(m => m.status === 'done').length;
  const live = teamMatches.filter(m => m.status === 'live').length;

  const playerRows = pl.map(p => {
    const batting = s.batting.find(x => x.player === p.name);
    const bowling = s.bowling.find(x => x.player === p.name);
    return {
      player: p,
      runs: batting?.runs || 0,
      wickets: bowling?.wkts || 0,
      role: p.role || 'Player'
    };
  });

  return (
    <div className="team-detail-page">
      <Link to="/teams" className="match-back-link">← Back to Teams</Link>

      <section className="team-detail-hero">
        <div className="team-detail-identity">
          <Badge t={t} />
          <div>
            <span className="portal-eyebrow">TEAM PROFILE</span>
            <h1>{t.name}</h1>
            <p>{t.short} · CricZone team directory</p>
          </div>
        </div>
        <div className="team-detail-count">
          <strong>{pl.length}</strong>
          <span>Squad members</span>
        </div>
      </section>

      <section className="team-detail-stats">
        <div><small>MATCHES PLAYED</small><strong>{played}</strong></div>
        <div><small>LIVE MATCHES</small><strong>{live}</strong></div>
        <div><small>WINS</small><strong>{teamMatches.filter(m => m.status === 'done' && m.summary?.toLowerCase().includes(t.name.toLowerCase())).length}</strong></div>
      </section>

      <section className="team-squad-section">
        <div className="teams-results-heading">
          <div><span className="portal-eyebrow">TEAM MEMBERS</span><h2>Squad</h2></div>
          <small>{pl.length} players</small>
        </div>

        {playerRows.length ? (
          <div className="team-player-grid">
            {playerRows.map(({ player, runs, wickets, role }) => (
              <article className="team-player-card" key={player._id}>
                <div className="player-avatar">{player.name.slice(0, 1).toUpperCase()}</div>
                <div className="team-player-info">
                  <h3>{player.name}</h3>
                  <span>{role}</span>
                </div>
                <div className="team-player-record">
                  <div><strong>{runs}</strong><small>Runs</small></div>
                  <div><strong>{wickets}</strong><small>Wickets</small></div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="teams-empty">
            <h3>No squad members added yet</h3>
            <p>Player details will appear here once the squad is registered.</p>
          </div>
        )}
      </section>

      <section className="team-squad-section">
        <div className="teams-results-heading">
          <div><span className="portal-eyebrow">TEAM FIXTURES</span><h2>Matches</h2></div>
          <small>{teamMatches.length} matches</small>
        </div>
        {teamMatches.length
          ? list(teamMatches, 'No matches for this team yet.')
          : <div className="teams-empty"><p>No fixtures have been scheduled for this team.</p></div>}
      </section>
    </div>
  );
}
export function Search() {
  const [p] = useSearchParams(), q = p.get('q') || '';
  const [d, e] = useFetch(q ? '/search?q=' + encodeURIComponent(q) : null);
  if (!q) return <><h1>Search</h1><p className="mut">Type a team, player or match in the box above.</p></>;
  if (!d) return <Status e={e} />;
  const none = !d.teams.length && !d.players.length && !d.matches.length;
  return <>
    <h1>Results for â€œ{q}â€</h1>
    {none && <p className="mut">Nothing found. Try a shorter name, such as â€œLionsâ€ or a surname.</p>}
    {d.teams.length > 0 && <><h2>Teams</h2>{d.teams.map(t => <Link key={t._id} className="mr" to={'/team/' + t._id}><Badge t={t} /> <b>{t.name}</b></Link>)}</>}
    {d.players.length > 0 && <><h2>Players</h2><Tbl head={['Player', 'Team', 'Role']} rows={d.players.map(x => [x.name, <Link to={'/team/' + x.team}>{x.teamInfo?.name}</Link>, x.role])} /></>}
    {d.matches.length > 0 && <><h2>Matches</h2>{list(d.matches)}</>}
  </>;
}


