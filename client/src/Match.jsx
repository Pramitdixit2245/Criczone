import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useFetch } from './api.js';
import { Badge, Tbl, Status, fmt } from './ui.jsx';

function Innings({ n }) {
  return (
    <section className="match-innings">
      <div className="match-innings-heading">
        <div>
          <span className="portal-eyebrow">BATTING INNINGS</span>
          <h2><Badge t={n.battingTeam} /> {n.battingTeam.name}</h2>
        </div>
        <strong>{n.total}/{n.wickets}</strong>
      </div>

      <div className="match-score-meta">
        <span>{n.overs} overs</span>
        <span>{n.extras} extras</span>
        <span>{n.balls} balls</span>
      </div>

      <h3 className="match-table-title">Batting</h3>
      <Tbl
        head={['Batter', 'R', 'B', '4s', '6s', 'SR']}
        rows={(n.batting || []).map(b => [
          <><b>{b.name}</b><br/><small>{b.out || 'not out'}</small></>,
          b.r, b.b, b.f, b.s, Number(b.sr || 0).toFixed(2)
        ])}
      />

      <div className="match-innings-notes">
        <p><b>Extras:</b> {n.extras}</p>
        {n.yetToBat?.length > 0 &&
          <p><b>Did not bat:</b> {n.yetToBat.join(', ')}</p>}
        {n.fow?.length > 0 &&
          <p><b>Fall of wickets:</b> {n.fow.join(', ')}</p>}
      </div>

      <h3 className="match-table-title">Bowling</h3>
      <Tbl
        head={['Bowler', 'O', 'M', 'R', 'W', 'Econ']}
        rows={(n.bowling || []).map(b => [
          b.name, b.overs, b.m, b.r, b.w, Number(b.econ || 0).toFixed(2)
        ])}
      />
    </section>
  );
}

function Worm({ m }) {
  const innings = (m.innings || []).filter(n => Array.isArray(n.worm) && n.worm.length);
  if (!innings.length) {
    return <p className="mut">Run chart is not available yet.</p>;
  }

  const maxRuns = Math.max(20, ...innings.flatMap(n => n.worm));
  const totalOvers = Math.max(1, Number(m.overs) || 20);
  const X = i => 40 + (i / totalOvers) * 540;
  const Y = v => 170 - (v / maxRuns) * 150;

  return (
    <div className="match-chart">
      <svg viewBox="0 0 600 205" width="100%" role="img" aria-label="Runs scored after each over">
        {[0, .25, .5, .75, 1].map(f => (
          <g key={f}>
            <line x1="40" x2="580" y1={Y(maxRuns * f)} y2={Y(maxRuns * f)} stroke="var(--line)" />
            <text x="33" y={Y(maxRuns * f) + 4} textAnchor="end" fontSize="11" fill="var(--mute)">
              {Math.round(maxRuns * f)}
            </text>
          </g>
        ))}
        {Array.from({ length: totalOvers + 1 }, (_, i) => i)
          .filter(i => i % 2 === 0)
          .map(i => (
            <text key={i} x={X(i)} y="193" textAnchor="middle" fontSize="11" fill="var(--mute)">
              {i}
            </text>
          ))}
        {innings.map((n, i) => (
          <polyline
            key={i}
            fill="none"
            stroke={n.battingTeam.color || '#17623f'}
            strokeWidth="3"
            strokeLinejoin="round"
            points={n.worm.map((v, j) => `${X(j)},${Y(v)}`).join(' ')}
          />
        ))}
      </svg>
      <div className="match-chart-legend">
        {innings.map(n => (
          <span key={n.battingTeam._id}>
            <i style={{ background:n.battingTeam.color || '#17623f' }}></i>
            {n.battingTeam.name}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function Match() {
  const { id } = useParams();
  const [m, e] = useFetch('/matches/' + id, 6000);
  const [tab, setTab] = useState('scorecard');

  if (!m) return <Status e={e} />;

  const innings = m.innings || [];
  const live = m.status === 'live';
  const finished = m.status === 'done';

  const statusText = live ? 'LIVE NOW' : finished ? 'COMPLETED' : 'UPCOMING';

  const teams = [m.team1, m.team2].map(team => {
    const teamInnings = innings.filter(n => n.battingTeam._id === team._id);
    return { team, score: teamInnings[teamInnings.length - 1] };
  });

  return (
    <div className="match-details">
      <Link to="/matches" className="match-back-link">← Back to Match Centre</Link>

      <section className="match-overview">
        <div className="match-overview-top">
          <span className={`match-status ${m.status}`}>{live && <i></i>}{statusText}</span>
          <span className="match-competition">{m.tournament?.name || 'Cricket Match'}</span>
        </div>

        <div className="match-meta-line">
          {fmt(m.date)} <span>·</span> {m.venue} <span>·</span> {m.overs}-over match
        </div>

        <div className="match-teams-board">
          {teams.map(({ team, score }) => (
            <div className="match-team-score" key={team._id}>
              <Badge t={team} />
              <h2>{team.name}</h2>
              {score
                ? <strong>{score.total}/{score.wickets}</strong>
                : <strong className="yet-to-bat">—</strong>}
              <small>{score ? `${score.overs} overs` : 'Yet to bat'}</small>
            </div>
          ))}
        </div>

        <div className="match-summary">
          {m.status === 'upcoming'
            ? 'This match has not started yet.'
            : m.summary || 'Match in progress.'}
        </div>
        {m.toss && <div className="match-toss">Toss: {m.toss}</div>}
      </section>

      {innings.length > 0 ? (
        <section className="match-detail-content">
          <div className="match-detail-heading">
            <div>
              <span className="portal-eyebrow">MATCH CENTRE</span>
              <h2>Match details</h2>
            </div>
            <span className="match-detail-refresh">Scores refresh automatically</span>
          </div>

          <div className="match-detail-tabs" role="tablist">
            {[
              ['scorecard', 'Scorecard'],
              ['commentary', 'Commentary'],
              ['chart', 'Run chart']
            ].map(([key, label]) => (
              <button
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={tab === key ? 'active' : ''}
                key={key}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === 'scorecard' && (
            <div className="match-tab-content">
              {innings.map(n => <Innings key={n.battingTeam._id} n={n} />)}
            </div>
          )}

          {tab === 'commentary' && (
            <div className="match-tab-content">
              {innings.map(n => (
                <section className="match-commentary-section" key={n.battingTeam._id}>
                  <h2>{n.battingTeam.name} innings</h2>
                  {n.commentary?.length
                    ? n.commentary.slice(0, 90).map((item, i) => (
                      <div className={`match-commentary-row ${item.wicket ? 'wicket' : ''}`} key={i}>
                        <strong>{item.over}</strong>
                        <span>{item.text}</span>
                        {item.wicket && <b>WICKET</b>}
                      </div>
                    ))
                    : <p className="mut">No commentary available yet.</p>}
                </section>
              ))}
            </div>
          )}

          {tab === 'chart' && (
            <div className="match-tab-content">
              <h2>Runs by over</h2>
              <p className="mut">A comparison of each team's scoring progress.</p>
              <Worm m={m} />
            </div>
          )}
        </section>
      ) : (
        <section className="match-upcoming-info">
          <h2>Match not started</h2>
          <p className="mut">The scorecard and commentary will appear here once the match begins.</p>
        </section>
      )}
    </div>
  );
}
