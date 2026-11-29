import { useState } from 'react';
import { Link } from 'react-router-dom';

export const fmt = d => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
export const Badge = ({ t }) => <i className="bd" style={{ background: t.color }}>{t.short}</i>;
export const Dot = ({ l }) => <span className={'d ' + (l === 'W' ? 'W' : l === 'Wd' || l === 'Nb' ? 'x' : l === 4 ? 'b4' : l === 6 ? 'b6' : '')}>{l}</span>;
export const Status = ({ e }) => e ? <p className="err">{e}</p> : <p className="mut">Loading…</p>;

export const Tbl = ({ head, rows }) => (
  <div className="sc"><table>
    <thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
  </table></div>
);

export function MatchRow({ m }) {
  const sc = t => { const i = m.innings.find(n => n.battingTeam._id === t._id); return i ? <>{i.total}/{i.wickets} <small>({i.overs})</small></> : null; };
  return (
    <Link className="mr" to={'/match/' + m._id}>
      <span className={'pill ' + m.status}>{{ live: 'Live', done: 'Final', upcoming: 'Upcoming' }[m.status]}</span> <small>{fmt(m.date)} · {m.venue}</small>
      {[m.team1, m.team2].map(t => <div className="tl" key={t._id}><Badge t={t} /><b>{t.name}</b><span className="num">{sc(t)}</span></div>)}
      <small>{m.status === 'upcoming' ? 'Starts ' + fmt(m.date) : m.summary}</small>
    </Link>
  );
}

export function Hero({ m }) {
  const n = m.innings[m.innings.length - 1], f = m.innings.length > 1 ? m.innings[0] : null;
  const bw = n.bowling.find(b => b.id === n.lastBowler);
  return (
    <section className="hero">
      <div><span className="pill live">Live</span> <small>{m.venue}</small></div>
      <div className="hm">
        <div>
          <h3>{n.battingTeam.name}</h3>
          <div className="big num">{n.total}<small>/{n.wickets}</small></div>
          <div>{n.overs} overs · CRR {n.runRate.toFixed(2)}{n.target ? ` · need ${n.target - n.total} off ${m.overs * 6 - n.balls}` : ''}</div>
        </div>
        {f && <div style={{ textAlign: 'right' }}><small>{f.battingTeam.name}</small><div className="num" style={{ fontSize: 30, fontWeight: 700 }}>{f.total}/{f.wickets}</div><small>{f.overs} overs</small></div>}
      </div>
      <div>{n.thisOver.map((l, i) => <Dot key={i} l={l} />)}</div>
      <Tbl head={['Batter', 'R', 'B', '4s', '6s']} rows={[n.striker, n.nonStriker].map(id => { const b = n.batting.find(x => x.id === id); return b ? [b.name + (id === n.striker ? ' *' : ''), b.r, b.b, b.f, b.s] : ['-', 0, 0, 0, 0]; })} />
      {bw && <p>Bowling: <b>{bw.name}</b> {bw.overs}-{bw.m}-{bw.r}-{bw.w}</p>}
      <Link className="btn" to={'/match/' + m._id}>Open scorecard</Link>
    </section>
  );
}

// Small reusable form used by the admin page and sign-in screens.
export function Form({ title, fields, onSubmit, btn = 'Save', reset = true }) {
  const [v, setV] = useState({}), [msg, setMsg] = useState('');
  const set = (k, x) => setV({ ...v, [k]: x });
  return (
    <form className="card" onSubmit={async e => {
      e.preventDefault();
      try { await onSubmit(v); setMsg(reset ? 'Saved.' : ''); if (reset) setV({}); } catch (x) { setMsg(x.message); }
    }}>
      {title && <h3>{title}</h3>}
      {fields.map(f => f.options
        ? <select key={f.k} required={!f.opt} value={v[f.k] || ''} onChange={e => set(f.k, e.target.value)}>
            <option value="">{f.l}</option>{f.options.map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}
          </select>
        : <input key={f.k} type={f.type || 'text'} placeholder={f.l} aria-label={f.l} required={!f.opt} value={v[f.k] ?? f.def ?? ''} onChange={e => set(f.k, e.target.value)} />)}
      <button className="btn">{btn}</button> <small className={msg === 'Saved.' ? 'mut' : 'err'}>{msg}</small>
    </form>
  );
}
