import { Routes, Route, NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { Home, Matches, Series, Stats, Teams, Team, Search } from './pages.jsx';
import Match from './Match.jsx';
import Scorer from './Scorer.jsx';
import Admin from './Admin.jsx';

export default function App() {
  const nav = useNavigate(), loc = useLocation(), { user, logout } = useAuth();
  const links = [['/', 'Home'], ['/matches', 'Matches'], ['/series', 'Series'], ['/stats', 'Stats'], ['/teams', 'Teams'], ['/scorer', 'Scorer panel'], ...(user?.role === 'admin' ? [['/admin', 'Admin']] : [])];
  return (
    <>
      <header><div className="wrap top">
        <Link className="logo" to="/">Cric<b>zone</b></Link>
        <nav>{links.map(([to, l]) => <NavLink key={to} to={to} end={to === '/'}>{l}</NavLink>)}</nav>
        <input type="search" placeholder="Search teams, players, matches" aria-label="Search"
          onChange={e => nav('/search?q=' + encodeURIComponent(e.target.value), { replace: loc.pathname === '/search' })} />
        {user && <button className="btn alt" onClick={logout}>Sign out</button>}
      </div></header>
      <main className="wrap">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/matches" element={<Matches />} />
          <Route path="/match/:id" element={<Match />} />
          <Route path="/series" element={<Series />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/team/:id" element={<Team />} />
          <Route path="/search" element={<Search />} />
          <Route path="/scorer" element={<Scorer />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <footer><div className="wrap">Criczone · BCA project by Pramit Dixit, Future University, Bareilly</div></footer>
    </>
  );
}
