import { Link } from "react-router-dom";

export default function Intro() {
  return (
    <div className="cz-intro">
      <div className="cz-intro-top">
        <Link to="/" className="cz-intro-logo">Cric<span>Zone</span></Link>
        <span className="cz-intro-tag">YOUR LOCAL CRICKET HUB</span>
      </div>

      <section className="cz-intro-content">
        <div className="cz-intro-copy">
          <div className="cz-intro-eyebrow">EVERY MATCH. EVERY MOMENT.</div>
          <h1>Cricket is more<br />than just a <span>game.</span></h1>
          <p>
            Follow the action, stay connected with your teams,
            and experience local cricket — all in one place.
          </p>
          <Link to="/home" className="cz-intro-button">
            Explore CricZone <span>→</span>
          </Link>
          <div className="cz-intro-footnote">LIVE SCORES · MATCHES · STATS · TEAMS</div>
        </div>

        <div className="cz-intro-visual" aria-label="Cricket illustration">
          <div className="cz-visual-ring cz-ring-one"></div>
          <div className="cz-visual-ring cz-ring-two"></div>
          <div className="cz-visual-ball">🏏</div>
          <div className="cz-visual-caption">
            <span>THE GAME</span>
            <strong>Never stops.</strong>
          </div>
          <div className="cz-visual-mark">CZ</div>
        </div>
      </section>

      <div className="cz-intro-bottom">
        <span>CRICZONE</span>
        <span>MADE FOR THE LOVE OF CRICKET</span>
      </div>
    </div>
  );
}
