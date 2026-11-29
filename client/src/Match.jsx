import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useFetch } from './api.js';
import { Badge, Tbl, Status, fmt } from './ui.jsx';

function Innings({ n }) {
  return <>
    <h2>{n.battingTeam.name} innings</h2>
    <Tbl head={['Batter', 'R', 'B', '4s', '6s', 'SR']} rows={n.batting.map(b => [<><b>{b.name}</b><br /><small>{b.out || 'not out'}</small></>, b.r, b.b, b.f, b.s, b.sr.toFixed(2)])} />
    <p>Extras {n.extras} · <b>Total {n.total}/{n.wickets} ({n.overs} ov)</b>
      {n.yetToBat.length > 0 && <><br /><small>Did not bat: {n.yetToBat.join(', ')}</small></>}
      {n.fow.length > 0 && <><br /><small>Fall of wickets: {n.fow.join(', ')}</small></>}</p>
    <Tbl head={['Bowler', 'O', 'M', 'R', 'W', 'Econ']} rows={n.bowling.map(b => [b.name, b.overs, b.m, b.r, b.w, b.econ.toFixed(2)])} />
  </>;
}

function Worm({ m }) {
  const mx = Math.max(20, ...m.innings.flatMap(n => n.worm)), step = 540 / m.overs;
  const X = i => 40 + i * step, Y = v => 170 - v / mx * 150;
  return <>
    <svg viewBox="0 0 600 200" width="100%" role="img" aria-label="Runs after each over">
      {[0, .25, .5, .75, 1].map(f => <g key={f}><line x1="40" x2="580" y1={Y(mx * f)} y2={Y(mx * f)} stroke="var(--line)" /><text x="34" y={Y(mx * f) + 4} textAnchor="end" fontSize="11" style={{ fill: 'var(--mute)' }}>{Math.round(mx * f)}</text></g>)}
      {Array.from({ length: m.overs + 1 }, (_, i) => i).filter(i => i % 2 === 0).map(i => <text key={i} x={X(i)} y="190" textAnchor="middle" fontSize="11" style={{ fill: 'var(--mute)' }}>{i}</text>)}
      {m.innings.map((n, i) => <polyline key={i} fill="none" stroke={n.battingTeam.color} strokeWidth="3" strokeLinejoin="round" points={n.worm.map((v, j) => X(j) + ',' + Y(v)).join(' ')} />)}
    </svg>
    <p>{m.innings.map(n => <Badge key={n.battingTeam._id} t={n.battingTeam} />)} <small>Total runs after each over</small></p>
  </>;
}

export default function Match() {
  const { id } = useParams(), [m, e] = useFetch('/matches/' + id, 6000), [tab, setTab] = useState('sc');
  if (!m) return <Status e={e} />;
  return <>
    <small>{fmt(m.date)} · {m.venue} · {m.overs}-over match</small>
    <h1>{m.team1.name} vs {m.team2.name}</h1>
    {m.innings.map(n => <div className="tl" key={n.battingTeam._id}><Badge t={n.battingTeam} /><b>{n.battingTeam.name}</b><span className="num">{n.total}/{n.wickets} <small>({n.overs})</small></span></div>)}
    <p><b>{m.status === 'upcoming' ? 'This match has not started.' : m.summary}</b><br /><small>{m.toss}</small></p>
    {m.innings.length > 0 && <>
      <div className="tabs">{[['sc', 'Scorecard'], ['cm', 'Commentary'], ['ch', 'Run chart']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'sc' && m.innings.map(n => <Innings key={n.battingTeam._id} n={n} />)}
      {tab === 'cm' && [...m.innings].reverse().map(n => <div key={n.battingTeam._id}><h2>{n.battingTeam.name} innings</h2>
        {n.commentary.slice(0, 90).map((x, i) => <div key={i} className={'cm ' + (x.wicket ? 'w' : '')}><b>{x.over}</b><span>{x.text}</span></div>)}</div>)}
      {tab === 'ch' && <Worm m={m} />}
    </>}
  </>;
}
