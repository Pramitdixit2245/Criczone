import { useState, useEffect } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { api, useFetch } from './api.js';
import { useAuth } from './auth.jsx';
import { Dot, Status, Form, MatchRow } from './ui.jsx';

function FixtureForm({ onDone }) {
  const [ts] = useFetch('/teams'), [trs] = useFetch('/tournaments');
  if (!ts || !trs) return <Status />;
  const options = ts.map(t => [t._id, t.name]);
  return <Form title="Create a match fixture" btn="Create fixture"
    fields={[
      { k: 'team1', l: 'Team 1', options },
      { k: 'team2', l: 'Team 2', options },
      { k: 'tournament', l: 'Tournament', options: trs.map(t => [t._id, t.name]), opt: true },
      { k: 'date', l: 'Match date', type: 'date' },
      { k: 'venue', l: 'Ground / venue' }
    ]}
    onSubmit={async values => {
      await api('/matches', { method: 'POST', body: values });
      onDone();
    }} />;
}

function HostSetupPreview() {
  return (
    <section className="portal-card">
      <div className="portal-card-heading"><div><span className="portal-eyebrow">ORGANISER TOOLS</span><h2>Tournament setup</h2></div><span className="preview-tag">Backend connection next</span></div>
      <div className="portal-form-grid">
        <label>Tournament name<input disabled placeholder="Tournament name" /></label>
        <label>Season<input disabled placeholder="e.g. 2026" /></label>
        <label>Team limit<input disabled type="number" placeholder="e.g. 8" /></label>
        <label>Location<input disabled placeholder="Ground / town" /></label>
      </div>
      <div className="portal-form-grid">
        <button className="btn" disabled>Create tournament</button>
        <button className="btn alt" disabled>Register team</button>
        <button className="btn alt" disabled>Add player</button>
      </div>
      <p className="mut">The organiser screens are prepared here. Team registration, tournament ownership and team limits will be connected in the backend phase.</p>
    </section>
  );
}

function Panel({ mode }) {
  const { user } = useAuth();
  const [ms, e, reload] = useFetch('/matches?status=live,upcoming');
  const [sel, setSel] = useState('');
  const [m, setM] = useState(null);
  const [bw, setBw] = useState('');
  const [first, setFirst] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (ms && !sel && ms.length) {
      setSel((ms.find(x => x.status === 'live') || ms[0])._id);
    }
  }, [ms, sel]);

  useEffect(() => {
    setM(null);
    setBw('');
    if (sel) api('/matches/' + sel).then(setM).catch(x => setMsg(x.message));
  }, [sel]);

  const n = m?.innings?.[m.innings.length - 1];
  const [roster] = useFetch(n ? '/players?team=' + n.bowlingTeam._id : null);
  const isHost = mode === 'host';

  if (!ms) return <Status e={e} />;

  const act = async (path, method, body) => {
    try {
      const result = await api(`/matches/${sel}${path}`, { method, body });
      setM(result);
      setMsg('');
      reload();
      const innings = result.innings[result.innings.length - 1];
      if (innings && innings.balls % 6 === 0) setBw('');
    } catch (x) {
      setMsg(x.message);
    }
  };

  const def = !n || !roster?.length ? '' :
    (n.thisOver.length && n.balls % 6
      ? n.lastBowler
      : roster[Math.min([10, 9, 8, 7, 6][Math.floor(n.balls / 6) % 5], roster.length - 1)]._id);

  const ball = b => act('/ball', 'POST', { bowler: bw || def, ...b });

  return (
    <div className="portal-shell">
      <div className="portal-heading">
        <div>
          <span className="portal-eyebrow">{isHost ? 'TOURNAMENT MANAGEMENT' : 'OFFICIAL SCORING'}</span>
          <h1>{isHost ? 'Host dashboard' : 'Match Desk'}</h1>
          <p>{isHost
            ? 'Create fixtures and manage your tournament. Your match-scoring workspace is shown below.'
            : 'Manage ball-by-ball scoring for matches assigned to your account.'}</p>
        </div>
        <span className="role-chip">{isHost ? 'Tournament Host' : 'Authorised Scorer'}</span>
      </div>

      <div className="portal-stat-grid">
        <div className="portal-stat"><span>LIVE MATCHES</span><strong>{ms.filter(x => x.status === 'live').length}</strong></div>
        <div className="portal-stat"><span>UPCOMING</span><strong>{ms.filter(x => x.status === 'upcoming').length}</strong></div>
        <div className="portal-stat"><span>YOUR ACCOUNT</span><strong className="portal-stat-role">{user?.name || (isHost ? 'Host' : 'Scorer')}</strong></div>
      </div>

      {isHost && <HostSetupPreview />}

      <div className="portal-work-grid">
        <section className="portal-card">
          <div className="portal-card-heading"><div><span className="portal-eyebrow">MATCH LIST</span><h2>{isHost ? 'Tournament fixtures' : 'Available match desk'}</h2></div></div>
          {ms.length === 0
            ? <p className="mut">No live or upcoming matches are available.</p>
            : <div className="portal-match-list">{ms.map(item => <MatchRow key={item._id} m={item} />)}</div>}
        </section>

        <section className="portal-card">
          <div className="portal-card-heading"><div><span className="portal-eyebrow">SCORING WORKSPACE</span><h2>Match controls</h2></div></div>
          {ms.length === 0 ? <p className="mut">Create a fixture to get started.</p> : <>
            <label className="portal-label">Select match</label>
            <select className="portal-select" value={sel} onChange={x => setSel(x.target.value)}>
              {ms.map(x => <option key={x._id} value={x._id}>{x.team1.short} vs {x.team2.short} · {x.status}</option>)}
            </select>
            {!m ? <Status e={msg} /> : m.status === 'upcoming' ? <>
              <p className="mut">{m.team1.name} vs {m.team2.name}</p>
              <select className="portal-select" value={first || m.team1._id} onChange={x => setFirst(x.target.value)}>
                {[m.team1, m.team2].map(t => <option key={t._id} value={t._id}>{t.name} bat first</option>)}
              </select>
              <button className="btn" disabled={isHost} onClick={() => act('/start', 'POST', { battingFirst: first || m.team1._id })}>Start match</button>
            </> : <>
              {n && <>
                <div className="portal-score">
                  <span>{n.battingTeam.name}</span>
                  <strong>{n.total}/{n.wickets}</strong>
                  <small>{n.overs} overs · {m.summary}</small>
                </div>
                <div className="portal-balls">{n.thisOver.map((l, i) => <Dot key={i} l={l} />)}</div>
                <label className="portal-label">Bowler</label>
                <select className="portal-select" value={bw || def} onChange={x => setBw(x.target.value)}>
                  {(roster || []).map(p => <option key={p._id} value={p._id}>{p.name}</option>)}
                </select>
                <div className="pad">
                  {[0, 1, 2, 3, 4, 6].map(r => <button disabled={isHost} key={r} onClick={() => ball({ runs: r })}>{r}</button>)}
                  <button disabled={isHost} onClick={() => ball({ extra: 'wd' })}>Wd</button>
                  <button disabled={isHost} onClick={() => ball({ extra: 'nb' })}>Nb</button>
                  <button disabled={isHost} className="w" onClick={() => ball({ wicket: true })}>W</button>
                </div>
                <button className="btn alt" disabled={isHost} onClick={() => act('/ball', 'DELETE')}>Undo last ball</button>
              </>}
            </>}
            {isHost && <p className="notice-inline">Host scoring controls are displayed as part of the frontend. Host ownership and scoring permissions will be connected in the backend phase.</p>}
            {msg && <p className="err">{msg}</p>}
          </>}
        </section>
      </div>

      {isHost && <section className="portal-card">
        <div className="portal-card-heading"><div><span className="portal-eyebrow">SCHEDULE</span><h2>Create a match fixture</h2></div></div>
        <FixtureForm onDone={reload} />
      </section>}
    </div>
  );
}

export default function Scorer({ mode = 'scorer' }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;
  const allowed = mode === 'host' ? ['host', 'admin'] : ['scorer', 'admin'];
  if (!allowed.includes(user.role)) {
    return <div className="portal-shell"><div className="portal-card"><h1>Access not available</h1><p className="mut">Your current account does not have permission to open this portal. Contact the CricZone administrator.</p><Link to="/home" className="btn">Back to Home</Link></div></div>;
  }
  return <Panel mode={mode} />;
}
