import { Routes, Route, NavLink, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { Home, Matches, Series, Stats, Teams, Team, Search } from './pages.jsx';
import Match from './Match.jsx';
import Scorer from './Scorer.jsx';
import Admin from './Admin.jsx';
import Intro from './Intro.jsx';
import AuthPage from './AuthPage.jsx';
import HostApplication from './HostApplication.jsx';

export default function App() {
  const nav = useNavigate(), loc = useLocation(), { user, logout } = useAuth();
  const isWelcome = loc.pathname === '/';
  const portal = user?.role === 'admin'
    ? ['/admin', 'Admin Console']
    : user?.role === 'host'
      ? ['/host', 'Host Portal']
      : user?.role === 'scorer'
        ? ['/match-desk', 'Match Desk']
        : null;

  const links = [
    ["/home", "Home"],
    ["/matches", "Match Centre"],
    ["/series", "Series"],
    ["/teams", "Teams"],
    ["/stats", "Statistics"]
  ];

  return (
    <>
      {!isWelcome && <header><div className="wrap top">
        <Link className="logo" to="/home">Cric<span>Zone</span></Link>
        <nav>{links.map(([to, label]) =>
          <NavLink key={to} to={to} end={to === '/home'}>{label}</NavLink>
        )}</nav>
        <input type="search" placeholder="Search teams, players, matches" aria-label="Search"
          onChange={e => nav('/search?q=' + encodeURIComponent(e.target.value), { replace: loc.pathname === '/search' })} />
        {portal && <Link className="portal-nav-link" to={portal[0]}>{portal[1]}</Link>}
        {user?.role === 'fan' && <Link className="portal-nav-link" to="/host-application">Become a Host</Link>}
        {!user && <Link className="portal-nav-link" to="/login">Sign in</Link>}
        {user && <button className="btn alt" onClick={() => { logout(); nav('/home'); }}>Sign out</button>}
      </div></header>}

      <main className={isWelcome ? "cz-intro-main" : "wrap"}>
        <Routes>
          <Route path="/" element={<Intro />} />
          <Route path="/home" element={<Home />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/match/:id" element={<Match />} />
          <Route path="/series" element={<Series />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/team/:id" element={<Team />} />
          <Route path="/search" element={<Search />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/official-login" element={<Navigate to="/login" replace />} />
          <Route path="/host-application" element={<HostApplication />} />
          <Route path="/host" element={<Scorer mode="host" />} />
          <Route path="/match-desk" element={<Scorer mode="scorer" />} />
          <Route path="/scorer" element={<Navigate to="/match-desk" replace />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/portal" element={<Navigate to={portal?.[0] || '/login'} replace />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </main>
      {!isWelcome && <footer><div className="wrap">CricZone | Everyone can watch. Authorised people manage.</div></footer>}
    </>
  );
}
