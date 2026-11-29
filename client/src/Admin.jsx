import { api, useFetch } from './api.js';
import { useAuth } from './auth.jsx';
import { Tbl, Status, Form, fmt } from './ui.jsx';
import { Link, Navigate } from 'react-router-dom';

const post = (p, body) => api(p, { method: 'POST', body });

export default function Admin() {
  const { user, ready } = useAuth();
  const [teams, , rt] = useFetch('/teams');
  const [users, , ru] = useFetch('/auth/users');
  const [ms, , rm] = useFetch('/matches?status=upcoming,live');

  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <div className="portal-shell"><div className="portal-card"><h1>Admin access required</h1><p className="mut">Please sign in with an administrator account.</p><Link to="/login" className="btn">Sign in</Link></div></div>;
  if (!teams || !users || !ms) return <Status />;

  const teamOptions = teams.map(t => [t._id, t.name]);
  const setUser = async (u, body) => {
    await api('/auth/users/' + u._id, { method: 'PATCH', body });
    ru();
  };

  return (
    <div className="portal-shell">
      <div className="portal-heading">
        <div><span className="portal-eyebrow">PLATFORM CONTROL</span><h1>Admin Console</h1><p>Manage platform users, teams, tournaments and match operations.</p></div>
        <span className="role-chip">Administrator</span>
      </div>

      <div className="portal-stat-grid">
        <div className="portal-stat"><span>REGISTERED USERS</span><strong>{users.length}</strong></div>
        <div className="portal-stat"><span>TEAMS</span><strong>{teams.length}</strong></div>
        <div className="portal-stat"><span>ACTIVE MATCHES</span><strong>{ms.length}</strong></div>
      </div>

      <section className="portal-card">
        <div className="portal-card-heading"><div><span className="portal-eyebrow">USER ACCESS</span><h2>Manage user roles</h2></div></div>
        <p className="mut">New registrations are Fans. Only an Admin can grant Host, Scorer or Admin access.</p>
        <div className="sc admin-user-table">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Current role</th><th>Status</th><th>Change access</th></tr></thead>
            <tbody>{users.map(u => <tr key={u._id}>
              <td><strong>{u.name}</strong></td>
              <td>{u.email}</td>
              <td><span className="role-chip">{u.role}</span></td>
              <td>{u.active ? 'Active' : 'Inactive'}</td>
              <td>{u._id === user.id ? <small>Your admin account</small> : <div className="role-actions">
                {['fan', 'host', 'scorer', 'admin'].filter(role => role !== u.role).map(role =>
                  <button key={role} className="btn alt role-btn" onClick={() => setUser(u, { role })}>Make {role}</button>
                )}
                <button className="btn alt role-btn" onClick={() => setUser(u, { active: !u.active })}>{u.active ? 'Deactivate' : 'Activate'}</button>
              </div>}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className="portal-card">
        <div className="portal-card-heading"><div><span className="portal-eyebrow">HOST VERIFICATION</span><h2>Host applications</h2></div><span className="preview-tag">Backend connection next</span></div>
        <p className="mut">The application review screen is prepared. Host requests, approval and rejection records need the backend application workflow before they can appear here.</p>
      </section>

      <section className="portal-card">
        <div className="portal-card-heading"><div><span className="portal-eyebrow">PLATFORM DATA</span><h2>Teams, players and tournaments</h2></div></div>
        <div className="portal-form-grid admin-form-grid">
          <Form title="Add team" fields={[
            { k: 'name', l: 'Team name' },
            { k: 'short', l: 'Short name (up to 4 letters)' },
            { k: 'color', l: 'Team colour', type: 'color', def: '#1b6b47', opt: true }
          ]} onSubmit={async v => { await post('/teams', { ...v, color: v.color || '#1b6b47' }); rt(); }} />

          <Form title="Add player" fields={[
            { k: 'name', l: 'Player name' },
            { k: 'team', l: 'Team', options: teamOptions },
            { k: 'role', l: 'Role', options: ['Batter', 'Wicketkeeper', 'All-rounder', 'Bowler'].map(r => [r, r]) },
            { k: 'order', l: 'Batting order (1-11)', type: 'number', opt: true }
          ]} onSubmit={v => post('/players', { ...v, order: v.order ? Number(v.order) - 1 : 99 })} />

          <Form title="Create tournament" fields={[
            { k: 'name', l: 'Tournament name' },
            { k: 'season', l: 'Season, for example 2026' }
          ]} onSubmit={v => post('/tournaments', { ...v, teams: teams.map(t => t._id) })} />

          <Form title="Assign scorer to match" btn="Assign scorer" fields={[
            { k: 'match', l: 'Match', options: ms.map(m => [m._id, `${m.team1.short} vs ${m.team2.short} · ${fmt(m.date)}`]) },
            { k: 'user', l: 'Scorer', options: users.filter(u => u.active && u.role === 'scorer').map(u => [u._id, `${u.name} (${u.role})`]) }
          ]} onSubmit={async v => {
            await api(`/matches/${v.match}/scorers`, { method: 'PATCH', body: { scorers: [v.user] } });
            rm();
          }} />
        </div>
      </section>
    </div>
  );
}
