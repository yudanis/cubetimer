import AuthMenu from "../components/AuthMenu";
import CommunityTimers from "../components/CommunityTimers";
import Timer from "../components/Timer";

export default function HomePage() {
  return (
    <main className="page">
      <header className="topbar">
        <div className="brand">
          <img
            className="brandLogo"
            src="/logo.svg"
            alt=""
            width={48}
            height={48}
          />
          <div>
            <h1>
              Cube<span>Pace</span>
            </h1>
            <p>2x2&ndash;7x7 speedcubing timer</p>
          </div>
        </div>
        <div className="topbarActions">
          <a className="navLink" href="/practice">
            Practice
          </a>
          <a className="navLink" href="#community">
            Community
          </a>
          <AuthMenu />
        </div>
      </header>

      <Timer />

      <CommunityTimers />

      <footer className="footer">
        CubePace &middot; Monitored by HealOps &middot; MVP foundation &middot;{" "}
        <a href="/support">Feedback &amp; Support</a>
      </footer>
    </main>
  );
}
