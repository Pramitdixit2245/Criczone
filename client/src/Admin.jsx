import { api, useFetch } from './api.js';
import { useAuth } from './auth.jsx';
import { Tbl, Status, Form, fmt } from './ui.jsx';

const post = (p, body) => api(p, { method: 'POST', body });

export default function Admin() {
  const { user, ready } = useAuth();
  const [teams, , rt] = useFetch('/teams'), [users, , ru] = useFetch('/auth/users'), [ms, , rm] = useFetch('/matches?status=upcoming,live');
  if (!ready) return null;
  if (user?.role !== 'admin') return <p className="err">Admin access required. Sign in on the Scorer panel with an admin account.</p>;
  if (!teams || !users || !ms) return <Status />;
  const tOpt = teams.map(t => [t._id, t.name]);
  const setUser = async (u, body) => { await api('/auth/users/' + u._id, { method: 'PATCH', body }); ru(); };

  return <>
    <h1>Admin panel</h1>
    <div className="tg">
      <Form title="Add team" fields={[{ k: 'name', l: 'Team name' }, { k: 'short', l: 'Short name (up to 4 letters)' }, { k: 'color', l: 'Team colour', type: 'color', def: '#1b6b47', opt: true }]}
        onSubmit={async v => { await post('/teams', { ...v, color: v.color || '#1b6b47' }); rt(); }} />
      <Form title="Add player" fields={[{ k: 'name', l: 'Player name' }, { k: 'team', l: 'Team', options: tOpt },
        { k: 'role', l: 'Role', options: ['Batter', 'Wicketkeeper', 'All-rounder', 'Bowler'].map(r => [r, r]) }, { k: 'order', l: 'Batting order (1-11)', type: 'number', opt: true }]}
        onSubmit={v => post('/players', { ...v, order: v.order ? Number(v.order) - 1 : 99 })} />
      <Form title="Create tournament" fields={[{ k: 'name', l: 'Tournament name' }, { k: 'season', l: 'Season, for example 2026' }]}
        onSubmit={v => post('/tournaments', { ...v, teams: teams.map(t => t._id) })} />
      <Form title="Assign scorer to match" btn="Assign"
        fields={[{ k: 'match', l: 'Match', options: ms.map(m => [m._id, `${m.team1.short} v ${m.team2.short} · ${fmt(m.date)}`]) }, { k: 'user', l: 'Scorer', options: users.filter(u => u.active).map(u => [u._id, `${u.name} (${u.role})`]) }]}
        onSubmit={async v => { await api(`/matches/${v.match}/scorers`, { method: 'PATCH', body: { scorers: [v.user] } }); rm(); }} />
    </div>
    <h2>Users</h2>
    <Tbl head={['Name', 'Email', 'Role', 'Status', '']} rows={users.map(u => [u.name, u.email, u.role, u.active ? 'Active' : 'Inactive',
      u._id === user.id ? <small>You</small> : <>
        <button className="btn alt" onClick={() => setUser(u, { role: u.role === 'admin' ? 'scorer' : 'admin' })}>Make {u.role === 'admin' ? 'scorer' : 'admin'}</button>{' '}
        <button className="btn alt" onClick={() => setUser(u, { active: !u.active })}>{u.active ? 'Deactivate' : 'Activate'}</button></>])} />
  </>;
}
