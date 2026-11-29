import { Link } from 'react-router-dom';

export default function HostApplication() {
  return (
    <div className="portal-shell">
      <div className="portal-heading">
        <div><span className="portal-eyebrow">ORGANISE LOCAL CRICKET</span><h1>Become a Host</h1>
          <p>Host access is intended for verified tournament organisers.</p></div>
          <Link to="/login" className="btn alt">Sign in</Link>
      </div>
      <div className="portal-card host-application-card">
        <h2>Host access request</h2>
        <p className="mut">A Host can organise tournaments, register teams, create fixtures and manage their matches.</p>
        <div className="portal-form-grid">
          <label>Your name<input disabled placeholder="Your full name" /></label>
          <label>Tournament name<input disabled placeholder="e.g. Village Premier League" /></label>
          <label>Ground / Location<input disabled placeholder="Village, town or ground" /></label>
          <label>Expected number of teams<input disabled type="number" placeholder="e.g. 8" /></label>
        </div>
        <button className="btn" disabled>Host application will be enabled in the backend phase</button>
        <p className="mut">For now, only an existing Admin can grant Host access. Public registration never creates a Host or Admin account.</p>
      </div>
      <Link to="/home" className="portal-back-link">← Back to CricZone</Link>
    </div>
  );
}
