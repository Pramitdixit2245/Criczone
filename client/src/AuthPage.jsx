import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from './auth.jsx';

const portals = [
  { id: 'fan', title: 'Fan / Viewer', description: 'Follow matches, scores and cricket statistics.', icon: '◉', destination: '/home' },
  { id: 'host', title: 'Tournament Host', description: 'Organise tournaments, teams and fixtures.', icon: '♜', destination: '/host' },
  { id: 'scorer', title: 'Match Desk', description: 'Manage ball-by-ball scoring for assigned matches.', icon: '▤', destination: '/match-desk' },
  { id: 'admin', title: 'Administrator', description: 'Manage users and the CricZone platform.', icon: '⚙', destination: '/admin' }
];

export default function AuthPage() {
  const { user, login, register, logout } = useAuth();
  const [portal, setPortal] = useState('fan');
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const selected = portals.find(p => p.id === portal);

  const update = e => setForm(v => ({ ...v, [e.target.name]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      if (mode === 'register') {
        const result = await register({
          name: form.name,
          email: form.email,
          password: form.password
        });

        if (result.user.role !== 'fan') {
          logout();
          setError('New registrations are only allowed as Fan accounts.');
          return;
        }

        window.location.assign('/home');
        return;
      }

      const result = await login({
        email: form.email,
        password: form.password
      });

      const role = result.user.role;
      const valid =
        portal === 'fan' ? role === 'fan' :
        portal === 'host' ? ['host', 'admin'].includes(role) :
        portal === 'scorer' ? ['scorer', 'admin'].includes(role) :
        role === 'admin';

      if (!valid) {
        logout();
        setError(`This account does not have ${selected.title} access. Please select the correct portal or contact your administrator.`);
        return;
      }

      window.location.assign(
        portal === 'host' && role === 'admin' ? '/admin' : selected.destination
      );
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please check your details.');
    } finally {
      setBusy(false);
    }
  };

  if (user) {
    const current = portals.find(p =>
      p.id === user.role
    ) || portals.find(p => p.id === 'fan');

    return (
      <div className="auth-layout">
        <section className="auth-brand">
          <Link to="/" className="auth-logo">Cric<span>Zone</span></Link>
          <div>
            <span className="portal-eyebrow">ACCOUNT ACTIVE</span>
            <h1>Welcome<br /><span>{user.name}.</span></h1>
            <p>You are signed in with your {user.role} account.</p>
          </div>
          <small>CRICZONE · EVERYONE CAN WATCH</small>
        </section>
        <section className="auth-form-side">
          <div className="auth-form-card">
            <span className="portal-eyebrow">SIGNED IN</span>
            <h2>{current.title}</h2>
            <p className="mut">Continue to your account area or sign out to use another account.</p>
            <Link className="btn auth-submit auth-continue" to={current.destination}>Continue to portal →</Link>
            <button className="btn alt auth-switch-account" onClick={logout}>Sign out / Switch account</button>
            <Link className="auth-public-link" to="/home">Go to public Home</Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="auth-layout">
      <section className="auth-brand">
        <Link to="/" className="auth-logo">Cric<span>Zone</span></Link>
        <div>
          <span className="portal-eyebrow">CRICKET, CONNECTED</span>
          <h1>Every match.<br /><span>One place.</span></h1>
          <p>Follow local cricket, track live scores and stay connected with your cricket community.</p>
          <div className="auth-feature-list">
            <span>✓ Public live scores</span>
            <span>✓ Match scorecards</span>
            <span>✓ Teams and tournaments</span>
          </div>
        </div>
        <small>CRICZONE · MADE FOR THE LOVE OF CRICKET</small>
      </section>

      <section className="auth-form-side">
        <div className="auth-form-card">
          <span className="portal-eyebrow">SECURE ACCOUNT ACCESS</span>
          <h2>Choose your portal</h2>
          <p className="mut">Select the account type you have been authorised to use.</p>

          <div className="login-portal-grid">
            {portals.map(p => (
              <button
                type="button"
                key={p.id}
                className={`login-portal-option ${portal === p.id ? 'selected' : ''}`}
                onClick={() => {
                  setPortal(p.id);
                  setMode('login');
                  setError('');
                }}
              >
                <span className="login-portal-icon">{p.icon}</span>
                <span className="login-portal-copy">
                  <strong>{p.title}</strong>
                  <small>{p.description}</small>
                </span>
                <span className="login-portal-check">{portal === p.id ? '✓' : ''}</span>
              </button>
            ))}
          </div>

          <div className="auth-form-heading">
            <span className="portal-eyebrow">{selected.title.toUpperCase()}</span>
            <h2>{mode === 'login' ? 'Sign in' : 'Create Fan account'}</h2>
          </div>

          {portal !== 'fan' && (
            <p className="auth-official-note">
              Official accounts are created or authorised by a CricZone administrator. This portal does not grant access by itself.
            </p>
          )}

          {portal === 'fan' && (
            <div className="auth-switch">
              <button type="button" className={mode === 'login' ? 'selected' : ''} onClick={() => { setMode('login'); setError(''); }}>Sign in</button>
              <button type="button" className={mode === 'register' ? 'selected' : ''} onClick={() => { setMode('register'); setError(''); }}>Register</button>
            </div>
          )}

          <form onSubmit={submit}>
            {mode === 'register' && portal === 'fan' && (
              <label>Full name
                <input name="name" value={form.name} onChange={update} required placeholder="Your name" />
              </label>
            )}
            <label>Email address
              <input name="email" type="email" value={form.email} onChange={update} required placeholder="name@example.com" />
            </label>
            <label>Password
              <input name="password" type="password" value={form.password} onChange={update} required minLength={6} placeholder="Your password" />
            </label>
            {error && <p className="err auth-error">{error}</p>}
            <button className="btn auth-submit" disabled={busy}>
              {busy ? 'Please wait...' : mode === 'register' ? 'Create Fan account' : `Sign in as ${selected.title}`}
            </button>
          </form>

          {portal === 'fan' && (
            <div className="auth-help">
              <p>Want to organise a tournament?</p>
              <Link to="/host-application">Learn about becoming a Host →</Link>
            </div>
          )}

          <Link className="auth-public-link" to="/home">Continue as a public viewer</Link>
        </div>
      </section>
    </div>
  );
}
