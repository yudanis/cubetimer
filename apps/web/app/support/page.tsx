import type { Metadata } from "next";

import AuthMenu from "../../components/AuthMenu";
import FeedbackForm from "../../components/FeedbackForm";

export const metadata: Metadata = {
  title: "Feedback & Support",
  description:
    "Send feedback to CubePace, contact support, and read frequently asked questions.",
  alternates: {
    canonical: "/support",
  },
};

const EMAIL = "support@cubepace.com";

export default function SupportPage() {
  return (
    <main className="supportPage">
      <header className="supportHeader">
        <div className="shareBrand">
          <a className="supportBrandLink" href="/">
            <img
              className="brandLogo"
              src="/logo.svg"
              alt=""
              width={44}
              height={44}
            />
            <span>CubePace</span>
          </a>
        </div>
        <AuthMenu />
      </header>

      <section className="supportCard">
        <p className="shareKicker">Feedback &amp; Support</p>
        <h1 className="supportTitle">Need help or have feedback?</h1>
        <p className="supportIntro">
          Found a bug, have an idea for a new event or feature, or need help
          with CubePace? Send a message directly from this page. Include your
          browser, device, and steps to reproduce if it is a bug.
        </p>

        <p className="supportEmailLine">
          Prefer email?{" "}
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </p>

        <FeedbackForm />

        <div className="supportFaq">
          <h2>Frequently asked questions</h2>

          <details>
            <summary>How do I start and stop the timer?</summary>
            <p>
              On desktop, hold Space for 300ms until the clock turns green,
              then release to start; press Space to stop. On touch devices,
              press and hold the timer card until green, release to start, and
              tap the timer to stop.
            </p>
          </details>

          <details>
            <summary>Where are my solves stored?</summary>
            <p>
              Guest solves are stored locally in your browser using IndexedDB.
              When you sign in with Google, solves also sync to your CubePace
              account in Supabase and can be shared through an opt-in public
              timer profile. Clearing site data starts a fresh local session.
            </p>
          </details>

          <details>
            <summary>Can I use CubePace offline?</summary>
            <p>
              Yes. After your first online visit, CubePace caches its app shell
              and assets as a PWA. You can reopen the app without an internet
              connection and keep timing solves locally.
            </p>
          </details>

          <details>
            <summary>How do shared results work?</summary>
            <p>
              Sharing creates a result page link containing the event, time,
              scramble, and PB status. No account or server-side save is
              required.
            </p>
          </details>

          <details>
            <summary>How should I report a bug?</summary>
            <p>
              Sign in with Google and use the feedback form above, or email{" "}
              {EMAIL}. Include the event, the scramble, what you expected, and
              what happened. Include your browser and device if the issue is
              visual or touch-related.
            </p>
          </details>
        </div>
      </section>

      <footer className="footer">
        CubePace &middot; <a href="/">Back to timer</a>
      </footer>
    </main>
  );
}
