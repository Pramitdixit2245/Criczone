import { useState, useEffect } from 'react';
import { api, useFetch } from './api.js';
import { useAuth } from './auth.jsx';
import { Dot, Status, Form } from './ui.jsx';

function SignIn() {
  const { login, register } = useAuth(), [reg, setReg] = useState(false);
  return (
    <div style={{ maxWidth: 380 }}>
      <h1>{reg ? 'Create scorer account' : 'Scorer sign-in'}</h1>
      <p className="mut">Demo: scorer@criczone.com / scorer123 · admin@criczone.com / admin123</p>
      <Form key={reg} btn={reg ? 'Create account' : 'Sign in'} reset={false} onSubmit={v => reg ? register(v) : login(v)}
        fields={[...(reg ? [{ k: 'name', l: 'Full name' }] : []), { k: 'email', l: 'Email', type: 'email' }, { k: 'password', l: 'Password', type: 'password' }]} />
      <button className="btn alt" onClick={() => setReg(!reg)}>{reg ? 'I already have an account' : 'Create a scorer account'}</button>
    </div>
  );
}

function Panel() {
  const [ms, e, reload] = useFetch('/matches?status=live,upcoming');
  const [sel, setSel] = useState(''), [m, setM] = useState(null), [bw, setBw] = useState(''), [first, setFirst] = useState(''), [msg, setMsg] = useState('');
  useEffect(() => { if (ms && !sel && ms.length) setSel((ms.find(x => x.status === 'live') || ms[0])._id); }, [ms]);
  useEffect(() => { setM(null); setBw(''); if (sel) api('/matches/' + sel).then(setM).catch(x => setMsg(x.message)); }, [sel]);
  const n = m?.innings[m.innings.length - 1];
  const [roster] = useFetch(n ? '/players?team=' + n.bowlingTeam._id : null);

  if (!ms) return <Status e={e} />;
  const act = async (path, method, body) => {
    try {
      const r = await api(`/matches/${sel}${path}`, { method, body });
      setM(r); setMsg(''); reload();
      const x = r.innings[r.innings.length - 1];
      if (x && x.balls % 6 === 0) setBw('');
    } catch (x) { setMsg(x.message); }
  };
  // default bowler: same bowler mid-over, otherwise rotate through the last five in the batting order
  const def = !n || !roster?.length ? '' : (n.thisOver.length && n.balls % 6 ? n.lastBowler : roster[Math.min([10, 9, 8, 7, 6][Math.floor(n.balls / 6) % 5], roster.length - 1)]._id);
  const ball = b => act('/ball', 'POST', { bowler: bw || def, ...b });

  return <>
    <h1>Scorer panel</h1>
    {ms.length === 0 ? <p className="mut">No live or upcoming matches. Add a fixture below.</p> : <div className="card">
      <select value={sel} onChange={x => setSel(x.target.value)} aria-label="Match">
        {ms.map(x => <option key={x._id} value={x._id}>{x.team1.short} v {x.team2.short} · {x.status}</option>)}
      </select>
      {!m ? <Status e={msg} /> : m.status === 'upcoming' ? <>
        <select value={first || m.team1._id} onChange={x => setFirst(x.target.value)} aria-label="Batting first">
          {[m.team1, m.team2].map(t => <option key={t._id} value={t._id}>{t.name} bat first</option>)}
        </select>
        <button className="btn" onClick={() => act('/start', 'POST', { battingFirst: first || m.team1._id })}>Start match</button>
      </> : <>
        <h3>{n.battingTeam.name} {n.total}/{n.wickets} <small>({n.overs} ov)</small></h3>
        <small>{m.summary}</small>
        <div style={{ margin: '8px 0' }}>{n.thisOver.map((l, i) => <Dot key={i} l={l} />)}</div>
        <label className="mut">Bowler</label>
        <select value={bw || def} onChange={x => setBw(x.target.value)} aria-label="Bowler">{(roster || []).map(p => <option key={p._id} value={p._id}>{p.name}</option>)}</select>
        <div className="pad">
          {[0, 1, 2, 3, 4, 6].map(r => <button key={r} onClick={() => ball({ runs: r })}>{r}</button>)}
          <button onClick={() => ball({ extra: 'wd' })}>Wd</button>
          <button onClick={() => ball({ extra: 'nb' })}>Nb</button>
          <button className="w" onClick={() => ball({ wicket: true })}>W</button>
        </div>
        <button className="btn alt" onClick={() => act('/ball', 'DELETE')}>Undo last ball</button>
      </>}
      {msg && m && <p className="err">{msg}</p>}
    </div>}
    <FixtureForm onDone={reload} />
  </>;
}

function FixtureForm({ onDone }) {
  const [ts] = useFetch('/teams'), [trs] = useFetch('/tournaments');
  if (!ts || !trs) return null;
  const o = ts.map(t => [t._id, t.name]);
  return <Form title="Add fixture" fields={[{ k: 'team1', l: 'Team 1', options: o }, { k: 'team2', l: 'Team 2', options: o },
    { k: 'tournament', l: 'Tournament (optional)', options: trs.map(t => [t._id, t.name]), opt: true }, { k: 'date', l: 'Date', type: 'date' }, { k: 'venue', l: 'Venue' }]}
    onSubmit={async v => { await api('/matches', { method: 'POST', body: v }); onDone(); }} />;
}

export default function Scorer() {
  const { user, ready } = useAuth();
  if (!ready) return null;
  return user ? <Panel /> : <SignIn />;
}
