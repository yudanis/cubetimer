import type { Metadata } from "next";

import AuthMenu from "../../components/AuthMenu";
import PracticeClient from "../../components/PracticeClient";

export const metadata: Metadata = {
  title: "Practice",
  description:
    "Practice Cross, F2L, OLL, and PLL cases with dedicated scrambles, timers, and per-case history.",
  alternates: {
    canonical: "/practice",
  },
};

export default function PracticePage() {
  return (
    <main className="page">
      <header className="topbar">
        <a className="brand" href="/">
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
            <p>Practice mode</p>
          </div>
        </a>
        <div className="topbarActions">
          <a className="navLink" href="/">
            Timer
          </a>
          <AuthMenu />
        </div>
      </header>

      <PracticeClient />

      <footer className="footer">
        CubePace &middot; <a href="/">Back to timer</a> &middot;{" "}
        <a href="/support">Feedback &amp; Support</a>
      </footer>
    </main>
  );
}
