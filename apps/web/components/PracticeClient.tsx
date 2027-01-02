"use client";

import { useMemo, useState } from "react";
import {
  cubeEventInfo,
  DEFAULT_CUBE_EVENT,
  PRACTICE_CASES,
  PRACTICE_MODES,
  type CubeEvent,
  type PracticeMode,
} from "@cubetimer/shared";

import Timer from "./Timer";

export default function PracticeClient() {
  const [mode, setMode] = useState<PracticeMode>("cross");

  const events = useMemo(
    () =>
      PRACTICE_CASES.filter((practiceCase) => practiceCase.mode === mode).map(
        (practiceCase) => cubeEventInfo(practiceCase.id as CubeEvent),
      ),
    [mode],
  );

  const activeMode =
    PRACTICE_MODES.find((practiceMode) => practiceMode.id === mode) ??
    PRACTICE_MODES[0]!;
  const defaultEvent = events[0]?.id ?? DEFAULT_CUBE_EVENT;

  return (
    <>
      <div className="practiceIntro">
        <span className="label">Practice</span>
        <h1>{activeMode.label} practice</h1>
        <p>{activeMode.description}</p>
      </div>

      <div className="practiceTabs" role="group" aria-label="Practice mode">
        {PRACTICE_MODES.map((practiceMode) => (
          <button
            key={practiceMode.id}
            type="button"
            className="practiceTab"
            aria-pressed={practiceMode.id === mode}
            onClick={() => setMode(practiceMode.id)}
          >
            {practiceMode.label}
          </button>
        ))}
      </div>

      <Timer
        key={mode}
        events={events}
        defaultEvent={defaultEvent}
        eventStorageKey={`cubetimer.practice.${mode}.event.v1`}
      />
    </>
  );
}
