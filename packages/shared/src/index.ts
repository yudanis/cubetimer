export type Penalty = "none" | "+2" | "dnf";

export type CubeEvent = "222" | "333" | "444" | "555" | "666" | "777";

export interface CubeEventInfo {
  id: CubeEvent;
  label: string;
  scrambleLength: number;
  maxWideLayers: number;
  faces: readonly Face[];
}

export const DEFAULT_CUBE_EVENT: CubeEvent = "333";

export interface Solve {
  id: string;
  scramble: string;
  timeMs: number;
  penalty: Penalty;
  createdAt: string;
  event?: CubeEvent;
}

const FACES = ["U", "D", "L", "R", "F", "B"] as const;
type Face = (typeof FACES)[number];

export const CUBE_EVENTS: readonly CubeEventInfo[] = [
  {
    id: "222",
    label: "2x2",
    scrambleLength: 11,
    maxWideLayers: 1,
    faces: ["R", "U", "F"],
  },
  {
    id: "333",
    label: "3x3",
    scrambleLength: 20,
    maxWideLayers: 1,
    faces: FACES,
  },
  {
    id: "444",
    label: "4x4",
    scrambleLength: 40,
    maxWideLayers: 2,
    faces: FACES,
  },
  {
    id: "555",
    label: "5x5",
    scrambleLength: 60,
    maxWideLayers: 3,
    faces: FACES,
  },
  {
    id: "666",
    label: "6x6",
    scrambleLength: 80,
    maxWideLayers: 3,
    faces: FACES,
  },
  {
    id: "777",
    label: "7x7",
    scrambleLength: 100,
    maxWideLayers: 3,
    faces: FACES,
  },
];

const CUBE_EVENT_BY_ID: Record<CubeEvent, CubeEventInfo> = {
  "222": CUBE_EVENTS[0]!,
  "333": CUBE_EVENTS[1]!,
  "444": CUBE_EVENTS[2]!,
  "555": CUBE_EVENTS[3]!,
  "666": CUBE_EVENTS[4]!,
  "777": CUBE_EVENTS[5]!,
};

export function isCubeEvent(value: unknown): value is CubeEvent {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(CUBE_EVENT_BY_ID, value)
  );
}

export function normalizeCubeEvent(value: unknown): CubeEvent {
  return isCubeEvent(value) ? value : DEFAULT_CUBE_EVENT;
}

export function cubeEventInfo(event: CubeEvent): CubeEventInfo {
  return CUBE_EVENT_BY_ID[event];
}

export function effectiveTimeMs(solve: Solve): number | null {
  if (solve.penalty === "dnf") {
    return null;
  }
  return solve.timeMs + (solve.penalty === "+2" ? 2000 : 0);
}

export function formatTime(ms: number): string {
  const safe = Math.max(0, Math.floor(ms));
  const minutes = Math.floor(safe / 60_000);
  const seconds = Math.floor((safe % 60_000) / 1000);
  const millis = safe % 1000;

  const secondsPart =
    minutes > 0 ? String(seconds).padStart(2, "0") : String(seconds);

  return `${minutes > 0 ? `${minutes}:` : ""}${secondsPart}.${String(
    millis,
  ).padStart(3, "0")}`;
}

/**
 * WCA-style trimmed average: drop the best and worst result. A single DNF
 * occupies the dropped-worst slot; two or more DNFs make the average a DNF.
 */
export function averageOf(
  solves: Solve[],
  size: number,
): number | "DNF" | null {
  if (!Number.isInteger(size) || size < 3) {
    return null;
  }

  const window = solves.slice(0, size);
  if (window.length < size) {
    return null;
  }

  const times = window.map(effectiveTimeMs);
  const dnfCount = times.filter((time) => time === null).length;

  if (dnfCount >= 2) {
    return "DNF";
  }

  const numeric = times
    .filter((time): time is number => time !== null)
    .sort((a, b) => a - b);

  if (dnfCount === 1) {
    const trimmed = numeric.slice(1);
    if (trimmed.length !== size - 2) {
      return "DNF";
    }
    return trimmed.reduce((a, b) => a + b, 0) / trimmed.length;
  }

  const trimmed = numeric.slice(1, numeric.length - 1);
  if (trimmed.length === 0) {
    return "DNF";
  }
  return trimmed.reduce((a, b) => a + b, 0) / trimmed.length;
}

export function bestTimeMs(solves: Solve[]): number | null {
  let best: number | null = null;
  for (const solve of solves) {
    const time = effectiveTimeMs(solve);
    if (time !== null && (best === null || time < best)) {
      best = time;
    }
  }
  return best;
}

const MODIFIERS = ["", "'", "2"] as const;
const AXES: Record<Face, string> = {
  U: "y",
  D: "y",
  L: "x",
  R: "x",
  F: "z",
  B: "z",
};

function isRedundant(
  face: Face,
  prev: Face | null,
  prev2: Face | null,
): boolean {
  if (face === prev) {
    return true;
  }
  const axis = AXES[face];
  return (
    prev !== null &&
    prev2 !== null &&
    axis === AXES[prev] &&
    axis === AXES[prev2]
  );
}

function formatMove(face: Face, wideLayers: number, modifier: string): string {
  if (wideLayers <= 1) {
    return `${face}${modifier}`;
  }
  if (wideLayers === 2) {
    return `${face}w${modifier}`;
  }
  return `${wideLayers}${face}w${modifier}`;
}

export function generateScramble(
  event: CubeEvent = DEFAULT_CUBE_EVENT,
): string {
  const info = cubeEventInfo(event);
  const moves: string[] = [];
  let prev: Face | null = null;
  let prev2: Face | null = null;

  for (let i = 0; i < info.scrambleLength; i += 1) {
    let face: Face = info.faces[0] ?? "U";
    do {
      face =
        info.faces[Math.floor(Math.random() * info.faces.length)] ?? "U";
    } while (isRedundant(face, prev, prev2));

    const wideLayers =
      info.maxWideLayers <= 1
        ? 1
        : 1 + Math.floor(Math.random() * info.maxWideLayers);
    const modifier =
      MODIFIERS[Math.floor(Math.random() * MODIFIERS.length)] ?? "";

    moves.push(formatMove(face, wideLayers, modifier));
    prev2 = prev;
    prev = face;
  }

  return moves.join(" ");
}
