"use client";

import { useState } from "react";
import {
  cubeEventInfo,
  formatTime,
  type CubeEvent,
} from "@cubetimer/shared";

import { copyToClipboard } from "../lib/clipboard";

interface ShareResultProps {
  event: CubeEvent;
  scramble: string;
  timeMs: number | null;
  isPb: boolean;
}

export default function ShareResult({
  event,
  scramble,
  timeMs,
  isPb,
}: ShareResultProps) {
  const [copied, setCopied] = useState(false);
  const eventInfo = cubeEventInfo(event);
  const displayTime = timeMs === null ? "DNF" : formatTime(timeMs);

  const copyScramble = async () => {
    if (!scramble || !(await copyToClipboard(scramble))) {
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className="sharePage">
      <header className="shareBrand">
        <img
          className="brandLogo"
          src="/logo.svg"
          alt=""
          width={44}
          height={44}
        />
        <span>CubePace</span>
      </header>

      <section className="shareCard">
        <p className="shareKicker">{eventInfo.label} result</p>
        <h1 className="shareTime">{displayTime}</h1>
        {isPb ? (
          <p className="pbBadge">New personal best!</p>
        ) : (
          <p className="shareBadge">Solve result</p>
        )}

        {scramble ? (
          <div className="shareScramble">
            <div className="shareScrambleHeader">
              <span className="label">Scramble</span>
              <button
                type="button"
                className="miniButton"
                onClick={copyScramble}
                aria-label="Copy scramble"
              >
                {copied ? "Copied!" : "Copy scramble"}
              </button>
            </div>
            <p>{scramble}</p>
          </div>
        ) : null}

        <a className="shareCta" href="/">
          Try CubePace
        </a>
      </section>

      <footer className="footer">
        CubePace &middot; speedcubing timer &middot;{" "}
        <a href="/support">Feedback &amp; Support</a>
      </footer>
    </main>
  );
}
