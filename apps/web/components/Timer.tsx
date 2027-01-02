"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  averageOf,
  bestTimeMs,
  CUBE_EVENTS,
  cubeEventInfo,
  DEFAULT_CUBE_EVENT,
  effectiveTimeMs,
  formatTime,
  generateScramble,
  isCubeEvent,
  normalizeCubeEvent,
  type CubeEvent,
  type CubeEventInfo,
  type Penalty,
  type Solve,
} from "@cubetimer/shared";

import {
  clearEventFromCloud,
  deleteSolveFromCloud,
  syncLocalAndCloud,
  uploadSolveToCloud,
} from "../lib/cloudSync";
import { copyToClipboard } from "../lib/clipboard";
import {
  addSolve,
  clearEvent,
  deleteSolve,
  loadSolves,
  MAX_SOLVES_PER_EVENT,
  replaceSolves,
  saveSolve,
} from "../lib/solveStore";
import { useAuth } from "./AuthProvider";
import ProgressChart from "./ProgressChart";

const DEFAULT_EVENT_STORAGE_KEY = "cubetimer.event.v1";
const READY_HOLD_MS = 300;

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatAverage(value: number | "DNF" | null): string {
  if (value === null) {
    return "-";
  }
  if (value === "DNF") {
    return "DNF";
  }
  return formatTime(value);
}

type Feedback =
  | "scramble"
  | "shared"
  | "shareCopied"
  | `solve:${string}`
  | null;

interface TimerProps {
  events?: readonly CubeEventInfo[];
  defaultEvent?: CubeEvent;
  eventStorageKey?: string;
}

export default function Timer({
  events = CUBE_EVENTS,
  defaultEvent = DEFAULT_CUBE_EVENT,
  eventStorageKey = DEFAULT_EVENT_STORAGE_KEY,
}: TimerProps = {}) {
  const { supabase, user } = useAuth();
  const userId = user?.id ?? null;
  const [event, setEvent] = useState<CubeEvent>(defaultEvent);
  const [ready, setReady] = useState(false);
  const [holding, setHolding] = useState(false);
  const [scramble, setScramble] = useState("");
  const [solves, setSolves] = useState<Solve[]>([]);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const startRef = useRef<number | null>(null);
  const frameRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const scrambleRef = useRef("");
  const eventRef = useRef<CubeEvent>(defaultEvent);
  const readyRef = useRef(false);
  const runningRef = useRef(false);

  const showFeedback = useCallback((next: Exclude<Feedback, null>) => {
    setFeedback(next);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      feedbackTimerRef.current = null;
      setFeedback(null);
    }, 1800);
  }, []);

  useEffect(() => {
    scrambleRef.current = scramble;
  }, [scramble]);

  useEffect(() => {
    eventRef.current = event;
  }, [event]);

  useEffect(() => {
    runningRef.current = running;
  }, [running]);

  useEffect(() => {
    let initialEvent = defaultEvent;
    try {
      const savedEvent = window.localStorage.getItem(eventStorageKey);
      if (
        isCubeEvent(savedEvent) &&
        events.some((eventInfo) => eventInfo.id === savedEvent)
      ) {
        initialEvent = savedEvent;
      }
    } catch {
      // Ignore unavailable storage.
    }

    eventRef.current = initialEvent;
    setEvent(initialEvent);
    const initialScramble = generateScramble(initialEvent);
    scrambleRef.current = initialScramble;
    setScramble(initialScramble);
  }, [defaultEvent, eventStorageKey, events]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const localSolves = await loadSolves();
      let nextSolves = localSolves;

      if (supabase && userId) {
        try {
          nextSolves = await syncLocalAndCloud(
            supabase,
            userId,
            localSolves,
          );
          await replaceSolves(nextSolves);
        } catch {
          nextSolves = localSolves;
        }
      }

      if (!cancelled) {
        setSolves(nextSolves);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [supabase, userId]);

  const tick = useCallback(() => {
    if (startRef.current === null) {
      return;
    }
    setElapsed(performance.now() - startRef.current);
    frameRef.current = requestAnimationFrame(tick);
  }, []);

  const cancelHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHolding(false);
    readyRef.current = false;
    setReady(false);
  }, []);

  const stop = useCallback(() => {
    if (startRef.current === null) {
      return;
    }

    const timeMs = performance.now() - startRef.current;
    startRef.current = null;

    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    cancelHold();
    setRunning(false);
    runningRef.current = false;
    setElapsed(0);

    const event = eventRef.current;
    const solve: Solve = {
      id: makeId(),
      scramble: scrambleRef.current,
      timeMs: Math.round(timeMs),
      penalty: "none",
      createdAt: new Date().toISOString(),
      event,
    };

    setSolves((prev) => {
      const next = [solve, ...prev];
      const sameEvent = next.filter(
        (item) => normalizeCubeEvent(item.event) === event,
      );
      if (sameEvent.length <= MAX_SOLVES_PER_EVENT) {
        return next;
      }
      const keepIds = new Set(
        sameEvent.slice(0, MAX_SOLVES_PER_EVENT).map((item) => item.id),
      );
      return next.filter(
        (item) =>
          normalizeCubeEvent(item.event) !== event || keepIds.has(item.id),
      );
    });
    void addSolve(solve, MAX_SOLVES_PER_EVENT).catch(() => {
      // Keep in-memory only if local storage is unavailable.
    });
    if (supabase && userId) {
      void uploadSolveToCloud(supabase, userId, solve).catch(() => {
        // Cloud sync can retry on the next login sync.
      });
    }

    const nextScramble = generateScramble(event);
    scrambleRef.current = nextScramble;
    setScramble(nextScramble);
  }, [cancelHold, supabase, userId]);

  const start = useCallback(() => {
    cancelHold();
    startRef.current = performance.now();
    runningRef.current = true;
    setElapsed(0);
    setRunning(true);
    frameRef.current = requestAnimationFrame(tick);
  }, [cancelHold, tick]);

  const beginHold = useCallback(() => {
    if (runningRef.current) {
      stop();
      return;
    }
    if (holdTimerRef.current !== null || readyRef.current) {
      return;
    }

    setHolding(true);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      setHolding(false);
      readyRef.current = true;
      setReady(true);
    }, READY_HOLD_MS);
  }, [stop]);

  const endHold = useCallback(() => {
    if (
      runningRef.current ||
      (!readyRef.current && holdTimerRef.current === null)
    ) {
      return;
    }

    const wasReady = readyRef.current;
    cancelHold();
    if (wasReady) {
      start();
    }
  }, [cancelHold, start]);

  const selectEvent = useCallback((nextEvent: CubeEvent) => {
    if (nextEvent === eventRef.current || runningRef.current) {
      return;
    }

    cancelHold();
    eventRef.current = nextEvent;
    setEvent(nextEvent);

    const nextScramble = generateScramble(nextEvent);
    scrambleRef.current = nextScramble;
    setScramble(nextScramble);

    try {
      window.localStorage.setItem(eventStorageKey, nextEvent);
    } catch {
      // Ignore unavailable storage.
    }
  }, [cancelHold, eventStorageKey]);

  useEffect(() => {
    const isEditable = (target: EventTarget | null): boolean => {
      const element = target as HTMLElement | null;
      return Boolean(
        element &&
          (element.tagName === "INPUT" ||
            element.tagName === "TEXTAREA" ||
            element.tagName === "SELECT" ||
            element.isContentEditable),
      );
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" || isEditable(event.target)) {
        return;
      }

      event.preventDefault();
      if (event.repeat) {
        return;
      }

      beginHold();
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space") {
        return;
      }

      if (
        runningRef.current ||
        (!readyRef.current && holdTimerRef.current === null)
      ) {
        return;
      }

      event.preventDefault();
      endHold();
    };

    const onBlur = () => {
      cancelHold();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    };
  }, [beginHold, cancelHold, endHold]);

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (!event.isPrimary) {
      return;
    }
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (target?.closest("button, select, input, textarea, a")) {
      return;
    }

    if (runningRef.current) {
      event.preventDefault();
      stop();
      return;
    }

    if (activePointerRef.current !== null) {
      return;
    }

    activePointerRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is optional.
    }
    beginHold();
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    if (activePointerRef.current !== event.pointerId) {
      return;
    }
    activePointerRef.current = null;

    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore if capture was already released.
    }

    if (runningRef.current) {
      return;
    }

    if (readyRef.current || holdTimerRef.current !== null) {
      event.preventDefault();
      endHold();
    }
  };

  const onPointerCancel = (event: ReactPointerEvent<HTMLElement>) => {
    if (activePointerRef.current !== event.pointerId) {
      return;
    }
    activePointerRef.current = null;
    cancelHold();
  };

  const setPenalty = (id: string, penalty: Penalty) => {
    const target = solves.find((solve) => solve.id === id);
    if (!target) {
      return;
    }
    const updated = { ...target, penalty };
    setSolves((prev) =>
      prev.map((solve) => (solve.id === id ? updated : solve)),
    );
    void saveSolve(updated).catch(() => {
      // Keep in-memory only if local storage is unavailable.
    });
    if (supabase && userId) {
      void uploadSolveToCloud(supabase, userId, updated).catch(() => {
        // Keep local changes if cloud sync is unavailable.
      });
    }
  };

  const removeSolve = (id: string) => {
    setSolves((prev) => prev.filter((solve) => solve.id !== id));
    void deleteSolve(id).catch(() => {
      // Keep in-memory only if local storage is unavailable.
    });
    if (supabase && userId) {
      void deleteSolveFromCloud(supabase, userId, id).catch(() => {
        // Keep local changes if cloud sync is unavailable.
      });
    }
  };

  const activeEvent = cubeEventInfo(event);
  const eventSolves = solves.filter(
    (solve) => normalizeCubeEvent(solve.event) === event,
  );

  const resetSession = () => {
    if (eventSolves.length === 0) {
      return;
    }
    if (
      window.confirm(`Clear all ${activeEvent.label} solves in this session?`)
    ) {
      setSolves((prev) =>
        prev.filter((solve) => normalizeCubeEvent(solve.event) !== event),
      );
      void clearEvent(event).catch(() => {
        // Keep in-memory only if local storage is unavailable.
      });
      if (supabase && userId) {
        void clearEventFromCloud(supabase, userId, event).catch(() => {
          // Keep local changes if cloud sync is unavailable.
        });
      }
    }
  };

  const ao5 = averageOf(eventSolves, 5);
  const ao12 = averageOf(eventSolves, 12);
  const best = bestTimeMs(eventSolves);
  const last = eventSolves[0];
  const lastEffective = last ? effectiveTimeMs(last) : null;
  const previousBest = bestTimeMs(eventSolves.slice(1));
  const isNewPb =
    lastEffective !== null &&
    (previousBest === null || lastEffective < previousBest);

  const display = running
    ? formatTime(elapsed)
    : ready
      ? "0.000"
      : last
        ? lastEffective === null
          ? "DNF"
          : formatTime(lastEffective)
        : "0.000";

  const hint = running
    ? "Press Space or tap to stop"
    : ready
      ? "Release to start"
      : holding
        ? "Keep holding..."
        : "Hold Space or tap and hold, then release";

  const copyScramble = async () => {
    if (!scramble || !(await copyToClipboard(scramble))) {
      return;
    }
    showFeedback("scramble");
  };

  const copySolveScramble = async (solve: Solve) => {
    if (!solve.scramble || !(await copyToClipboard(solve.scramble))) {
      return;
    }
    showFeedback(`solve:${solve.id}`);
  };

  const share = async () => {
    const baseUrl = window.location.origin;
    let shareUrl = `${baseUrl}/`;
    let text = "Try CubePace — a speedcubing timer for 2x2–7x7!";

    if (last) {
      const params = new URLSearchParams();
      params.set("event", normalizeCubeEvent(last.event ?? event));
      params.set("scramble", last.scramble);
      if (lastEffective === null) {
        params.set("dnf", "1");
      } else {
        params.set("time", String(Math.round(lastEffective)));
      }
      if (isNewPb) {
        params.set("pb", "1");
      }

      shareUrl = `${baseUrl}/share?${params.toString()}`;
      const result = `${lastEffective === null ? "DNF" : formatTime(lastEffective)} on ${activeEvent.label}`;
      text = isNewPb
        ? `New personal best! I just got ${result} in CubePace!`
        : `I just got ${result} in CubePace!`;
    }

    const shareNavigator = navigator as Navigator & {
      share?: (data: {
        title?: string;
        text?: string;
        url?: string;
      }) => Promise<void>;
    };

    if (typeof shareNavigator.share === "function") {
      try {
        await shareNavigator.share({
          title: isNewPb ? "CubePace PB" : "CubePace",
          text,
          url: shareUrl,
        });
        showFeedback("shared");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }

    if (await copyToClipboard(`${text} ${shareUrl}`)) {
      showFeedback("shareCopied");
    }
  };

  return (
    <section
      className="timer"
      id="timer"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      <div className="eventPicker">
        <label className="label" htmlFor="cube-event">
          Event
        </label>
        <select
          id="cube-event"
          className="eventSelect"
          value={event}
          disabled={running}
          onChange={(changeEvent) => {
            const nextEvent = changeEvent.target.value;
            if (isCubeEvent(nextEvent)) {
              selectEvent(nextEvent);
            }
            changeEvent.target.blur();
          }}
        >
          {events.map((eventInfo) => (
            <option key={eventInfo.id} value={eventInfo.id}>
              {eventInfo.label}
            </option>
          ))}
        </select>
      </div>

      <div className="scramble">
        <p aria-live="polite">{scramble || "Generating..."}</p>
      </div>

      <div
        className={`clock${running ? " running" : ready ? " ready" : ""}`}
        aria-live="off"
      >
        {display}
      </div>
      <p className="hint">{hint}</p>
      <div className="shareRow">
        <button
          type="button"
          className="miniButton"
          onClick={copyScramble}
          disabled={!scramble}
          aria-label="Copy scramble"
        >
          {feedback === "scramble" ? "Copied!" : "Copy scramble"}
        </button>
        <button
          type="button"
          className="miniButton"
          onClick={share}
          aria-label="Share CubePace result"
        >
          <svg
            className="shareIcon"
            viewBox="0 0 24 24"
            width="14"
            height="14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="M8.59 13.51 15.42 17.49M15.41 6.51 8.59 10.49" />
          </svg>
          {feedback === "shared"
            ? "Shared!"
            : feedback === "shareCopied"
              ? "Link copied!"
              : "Share"}
        </button>
      </div>

      <div className="stats">
        <Stat label="Best" value={best === null ? "-" : formatTime(best)} />
        <Stat label="Ao5" value={formatAverage(ao5)} />
        <Stat label="Ao12" value={formatAverage(ao12)} />
        <Stat label="Solves" value={String(eventSolves.length)} />
      </div>

      <ProgressChart solves={eventSolves} label={activeEvent.label} />

      <div className="historyHeader">
        <h2>History</h2>
        <button
          type="button"
          className="ghost"
          onClick={resetSession}
          disabled={eventSolves.length === 0}
        >
          Reset
        </button>
      </div>

      <ol className="history">
        {eventSolves.length === 0 ? (
          <li className="empty">
            No {activeEvent.label} solves yet. Hit Space to start.
          </li>
        ) : (
          eventSolves.map((solve, index) => {
            const effective = effectiveTimeMs(solve);
            return (
              <li
                key={solve.id}
                className={solve.penalty === "dnf" ? "dnf" : undefined}
              >
                <span className="index">
                  #{eventSolves.length - index}
                </span>
                <span className="solveTime">
                  {effective === null ? "DNF" : formatTime(effective)}
                </span>
                <span className="solveScramble" title={solve.scramble}>
                  {solve.scramble}
                </span>
                <span className="actions">
                  <button
                    type="button"
                    onClick={() => copySolveScramble(solve)}
                    aria-label="Copy solve scramble"
                  >
                    {feedback === `solve:${solve.id}` ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPenalty(
                        solve.id,
                        solve.penalty === "+2" ? "none" : "+2",
                      )
                    }
                    aria-pressed={solve.penalty === "+2"}
                  >
                    +2
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPenalty(
                        solve.id,
                        solve.penalty === "dnf" ? "none" : "dnf",
                      )
                    }
                    aria-pressed={solve.penalty === "dnf"}
                  >
                    DNF
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSolve(solve.id)}
                    aria-label="Delete solve"
                  >
                    Del
                  </button>
                </span>
              </li>
            );
          })
        )}
      </ol>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat">
      <span className="statLabel">{label}</span>
      <span className="statValue">{value}</span>
    </div>
  );
}
