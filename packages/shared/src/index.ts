import {
  PRACTICE_CASES,
  isPracticeEvent,
  practiceModeLabel,
  practiceScramble,
  type PracticeEvent,
} from "./practice";

export {
  PRACTICE_CASES,
  PRACTICE_MODES,
  invertAlgorithm,
  isPracticeEvent,
  practiceCaseInfo,
  practiceModeLabel,
  practiceScramble,
  type PracticeCase,
  type PracticeEvent,
  type PracticeMode,
} from "./practice";

export type Penalty = "none" | "+2" | "dnf";

export type CubeEvent =
  | "222"
  | "333"
  | "333oh"
  | "333bld"
  | "333mbld"
  | "444"
  | "444bld"
  | "555"
  | "555bld"
  | "666"
  | "777"
  | "clock"
  | "megaminx"
  | "pyraminx"
  | "skewb"
  | "sq1"
  | "fto"
  | PracticeEvent;

const FACES = ["U", "D", "L", "R", "F", "B"] as const;
type Face = (typeof FACES)[number];

export interface ScrambleMoveGroup {
  wideLayers: number;
  faces: readonly Face[];
}

export interface CubeEventInfo {
  id: CubeEvent;
  label: string;
  scrambleLength: number;
  moveGroups: readonly ScrambleMoveGroup[];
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

export const CUBE_EVENTS: readonly CubeEventInfo[] = [
  {
    id: "222",
    label: "2x2",
    scrambleLength: 11,
    moveGroups: [{ wideLayers: 1, faces: ["R", "U", "F"] }],
  },
  {
    id: "333",
    label: "3x3",
    scrambleLength: 20,
    moveGroups: [{ wideLayers: 1, faces: FACES }],
  },
  {
    id: "333oh",
    label: "3x3 OH",
    scrambleLength: 20,
    moveGroups: [{ wideLayers: 1, faces: FACES }],
  },
  {
    id: "333bld",
    label: "3x3 BLD",
    scrambleLength: 20,
    moveGroups: [{ wideLayers: 1, faces: FACES }],
  },
  {
    id: "333mbld",
    label: "3x3 MBLD",
    scrambleLength: 40,
    moveGroups: [],
  },
  {
    id: "444",
    label: "4x4",
    scrambleLength: 40,
    moveGroups: [
      { wideLayers: 1, faces: FACES },
      { wideLayers: 2, faces: ["R", "U", "F"] },
    ],
  },
  {
    id: "444bld",
    label: "4x4 BLD",
    scrambleLength: 40,
    moveGroups: [
      { wideLayers: 1, faces: FACES },
      { wideLayers: 2, faces: ["R", "U", "F"] },
    ],
  },
  {
    id: "555",
    label: "5x5",
    scrambleLength: 60,
    moveGroups: [
      { wideLayers: 1, faces: FACES },
      { wideLayers: 2, faces: FACES },
    ],
  },
  {
    id: "555bld",
    label: "5x5 BLD",
    scrambleLength: 60,
    moveGroups: [
      { wideLayers: 1, faces: FACES },
      { wideLayers: 2, faces: FACES },
    ],
  },
  {
    id: "666",
    label: "6x6",
    scrambleLength: 80,
    moveGroups: [
      { wideLayers: 1, faces: FACES },
      { wideLayers: 2, faces: FACES },
      { wideLayers: 3, faces: ["R", "U", "F"] },
    ],
  },
  {
    id: "777",
    label: "7x7",
    scrambleLength: 100,
    moveGroups: [
      { wideLayers: 1, faces: FACES },
      { wideLayers: 2, faces: FACES },
      { wideLayers: 3, faces: FACES },
    ],
  },
  {
    id: "clock",
    label: "Clock",
    scrambleLength: 14,
    moveGroups: [],
  },
  {
    id: "megaminx",
    label: "Megaminx",
    scrambleLength: 77,
    moveGroups: [],
  },
  {
    id: "pyraminx",
    label: "Pyraminx",
    scrambleLength: 11,
    moveGroups: [],
  },
  {
    id: "skewb",
    label: "Skewb",
    scrambleLength: 11,
    moveGroups: [],
  },
  {
    id: "sq1",
    label: "Square-1",
    scrambleLength: 12,
    moveGroups: [],
  },
  {
    id: "fto",
    label: "FTO",
    scrambleLength: 28,
    moveGroups: [],
  },
];

export const PRACTICE_EVENTS: readonly CubeEventInfo[] = PRACTICE_CASES.map(
  (practiceCase) => ({
    id: practiceCase.id,
    label:
      practiceCase.mode === "cross"
        ? practiceCase.label
        : `${practiceModeLabel(practiceCase.mode)} · ${practiceCase.label}`,
    scrambleLength: practiceCase.mode === "cross" ? 20 : 0,
    moveGroups: [],
  }),
);

const CUBE_EVENT_BY_ID = Object.fromEntries(
  [...CUBE_EVENTS, ...PRACTICE_EVENTS].map((event) => [event.id, event]),
) as Record<CubeEvent, CubeEventInfo>;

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

export interface ProgressPoint {
  id: string;
  createdAt: string;
  index: number;
  timeMs: number | null;
  pbMs: number | null;
  ao5Ms: number | "DNF" | null;
}

export function buildProgressSeries(solves: Solve[]): ProgressPoint[] {
  const chronological = [...solves].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
  let pb: number | null = null;

  return chronological.map((solve, index) => {
    const time = effectiveTimeMs(solve);
    if (time !== null && (pb === null || time < pb)) {
      pb = time;
    }

    const rollingWindow = chronological.slice(Math.max(0, index - 4), index + 1);

    return {
      id: solve.id,
      createdAt: solve.createdAt,
      index: index + 1,
      timeMs: time,
      pbMs: pb,
      ao5Ms: averageOf(rollingWindow, 5),
    };
  });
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

interface ScrambleMove {
  face: Face;
  wideLayers: number;
  modifier: string;
}

interface CenterSticker {
  position: [number, number, number];
  normal: [number, number, number];
  color: Face;
}

const FACE_ORIENTATION: Record<
  Face,
  { axis: 0 | 1 | 2; sign: 1 | -1; normal: [number, number, number] }
> = {
  U: { axis: 1, sign: 1, normal: [0, 1, 0] },
  D: { axis: 1, sign: -1, normal: [0, -1, 0] },
  L: { axis: 0, sign: -1, normal: [-1, 0, 0] },
  R: { axis: 0, sign: 1, normal: [1, 0, 0] },
  F: { axis: 2, sign: 1, normal: [0, 0, 1] },
  B: { axis: 2, sign: -1, normal: [0, 0, -1] },
};

function rotateCenterVector(
  vector: [number, number, number],
  axis: [number, number, number],
  modifier: string,
): [number, number, number] {
  const dot =
    vector[0] * axis[0] + vector[1] * axis[1] + vector[2] * axis[2];

  if (modifier === "2") {
    return [
      2 * dot * axis[0] - vector[0],
      2 * dot * axis[1] - vector[1],
      2 * dot * axis[2] - vector[2],
    ];
  }

  const sine = modifier === "'" ? 1 : -1;
  const cross: [number, number, number] = [
    axis[1] * vector[2] - axis[2] * vector[1],
    axis[2] * vector[0] - axis[0] * vector[2],
    axis[0] * vector[1] - axis[1] * vector[0],
  ];

  return [
    cross[0] * sine + axis[0] * dot,
    cross[1] * sine + axis[1] * dot,
    cross[2] * sine + axis[2] * dot,
  ];
}

function buildCenterStickers(size: number): CenterSticker[] {
  const limit = size - 1;
  const centerCoordinates: number[] = [];
  for (let coordinate = -limit + 2; coordinate <= limit - 2; coordinate += 2) {
    centerCoordinates.push(coordinate);
  }

  const stickers: CenterSticker[] = [];
  for (const face of FACES) {
    const { axis, normal } = FACE_ORIENTATION[face];
    const otherAxes = [0, 1, 2].filter((candidate) => candidate !== axis);

    for (const first of centerCoordinates) {
      for (const second of centerCoordinates) {
        const position: [number, number, number] = [0, 0, 0];
        position[axis] = FACE_ORIENTATION[face].sign * limit;
        position[otherAxes[0] as 0 | 1 | 2] = first;
        position[otherAxes[1] as 0 | 1 | 2] = second;
        stickers.push({
          position,
          normal: [normal[0], normal[1], normal[2]],
          color: face,
        });
      }
    }
  }
  return stickers;
}

function faceFromNormal(normal: [number, number, number]): Face {
  if (normal[0] === 1) return "R";
  if (normal[0] === -1) return "L";
  if (normal[1] === 1) return "U";
  if (normal[1] === -1) return "D";
  if (normal[2] === 1) return "F";
  return "B";
}

function applyCenterMove(
  stickers: CenterSticker[],
  size: number,
  move: ScrambleMove,
): void {
  const { axis, sign, normal } = FACE_ORIENTATION[move.face];
  const limit = size - 1;
  const layers = new Set<number>();
  for (let layer = 0; layer < move.wideLayers; layer += 1) {
    layers.add(sign * (limit - 2 * layer));
  }

  for (const sticker of stickers) {
    if (!layers.has(sticker.position[axis])) {
      continue;
    }
    sticker.position = rotateCenterVector(
      sticker.position,
      normal,
      move.modifier,
    );
    sticker.normal = rotateCenterVector(sticker.normal, normal, move.modifier);
  }
}

function centersAreMixed(moves: ScrambleMove[], size: number): boolean {
  if (size < 4) {
    return true;
  }

  const stickers = buildCenterStickers(size);
  for (const move of moves) {
    applyCenterMove(stickers, size, move);
  }

  const centerStickerCount = (size - 2) * (size - 2);
  const solvedThreshold = Math.ceil((centerStickerCount * 2) / 3);
  const solvedByFace: Record<Face, number> = {
    U: 0,
    D: 0,
    L: 0,
    R: 0,
    F: 0,
    B: 0,
  };

  for (const sticker of stickers) {
    if (faceFromNormal(sticker.normal) === sticker.color) {
      solvedByFace[sticker.color] += 1;
    }
  }

  return FACES.every((face) => solvedByFace[face] < solvedThreshold);
}

function scrambleMoves(
  info: CubeEventInfo,
): Array<Omit<ScrambleMove, "modifier">> {
  return info.moveGroups.flatMap((group) =>
    group.faces.map((face) => ({ face, wideLayers: group.wideLayers })),
  );
}

function buildScrambleSequence(info: CubeEventInfo): ScrambleMove[] {
  const candidates = scrambleMoves(info);
  const moves: ScrambleMove[] = [];
  let prev: Face | null = null;
  let prev2: Face | null = null;

  for (let i = 0; i < info.scrambleLength; i += 1) {
    let candidate = candidates[0] ?? {
      face: "U" as Face,
      wideLayers: 1,
    };
    do {
      candidate =
        candidates[Math.floor(Math.random() * candidates.length)] ?? candidate;
    } while (isRedundant(candidate.face, prev, prev2));

    const modifier =
      MODIFIERS[Math.floor(Math.random() * MODIFIERS.length)] ?? "";

    moves.push({
      face: candidate.face,
      wideLayers: candidate.wideLayers,
      modifier,
    });
    prev2 = prev;
    prev = candidate.face;
  }

  return moves;
}

const QUARTER_TURN_MODIFIERS = ["", "'"] as const;
const CLOCK_MOVE_LABELS = [
  "U",
  "R",
  "D",
  "L",
  "ALL",
  "UR",
  "DR",
  "DL",
  "UL",
] as const;
const CLOCK_FINAL_MOVE_LABELS = ["U", "R", "D", "L", "ALL"] as const;
const CLOCK_AMOUNTS = ["1", "2", "3", "4", "5", "6"] as const;
const PYRAMINX_FACES = ["U", "L", "R", "B"] as const;
const PYRAMINX_TIPS = ["u", "l", "r", "b"] as const;
const SKEWB_FACES = ["U", "L", "R", "B"] as const;
const FTO_FACES = ["U", "D", "F", "B", "L", "R", "BL", "BR"] as const;
const MBLD_CUBE_COUNT = 2;

function randomItem<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)] as T;
}

function randomInt(max: number): number {
  return Math.floor(Math.random() * max);
}

function generateClockScramble(): string {
  const turn = (label: string): string =>
    `${label}${randomItem(CLOCK_AMOUNTS)}${Math.random() < 0.5 ? "+" : "-"}`;

  const first = CLOCK_MOVE_LABELS.map(turn).join(" ");
  const second = CLOCK_FINAL_MOVE_LABELS.map(turn).join(" ");
  return `${first} y2 ${second}`;
}

function generateMegaminxScramble(): string {
  const lines: string[] = [];

  for (let line = 0; line < 7; line += 1) {
    const moves: string[] = [];
    for (let pair = 0; pair < 5; pair += 1) {
      moves.push(`R${randomItem(["++", "--"] as const)}`);
      moves.push(`D${randomItem(["++", "--"] as const)}`);
    }
    moves.push(`U${randomItem(QUARTER_TURN_MODIFIERS)}`);
    lines.push(moves.join(" "));
  }

  return lines.join("\n");
}

function generatePyraminxScramble(): string {
  const moves: string[] = [];
  let previousFace: string | null = null;

  for (let index = 0; index < 8; index += 1) {
    let face = randomItem(PYRAMINX_FACES);
    while (face === previousFace) {
      face = randomItem(PYRAMINX_FACES);
    }
    previousFace = face;
    moves.push(`${face}${randomItem(QUARTER_TURN_MODIFIERS)}`);
  }

  const tips = PYRAMINX_TIPS.filter(() => Math.random() < 0.5);
  if (tips.length === 0) {
    tips.push(randomItem(PYRAMINX_TIPS));
  }
  for (const tip of tips) {
    moves.push(`${tip}${randomItem(QUARTER_TURN_MODIFIERS)}`);
  }

  return moves.join(" ");
}

function generateSkewbScramble(): string {
  const moves: string[] = [];
  let previousFace: string | null = null;

  for (let index = 0; index < 11; index += 1) {
    let face = randomItem(SKEWB_FACES);
    while (face === previousFace) {
      face = randomItem(SKEWB_FACES);
    }
    previousFace = face;
    moves.push(`${face}${randomItem(QUARTER_TURN_MODIFIERS)}`);
  }

  return moves.join(" ");
}

function generateSquare1Scramble(): string {
  const turns: string[] = [];

  for (let index = 0; index < 12; index += 1) {
    let top = 0;
    let bottom = 0;
    do {
      top = randomInt(11) - 5;
      bottom = randomInt(11) - 5;
    } while (top === 0 && bottom === 0);
    turns.push(`(${top}, ${bottom}) /`);
  }

  return turns.join(" ");
}

function generateFtoScramble(): string {
  const moves: string[] = [];
  let previousFace: string | null = null;

  for (let index = 0; index < 28; index += 1) {
    let face = randomItem(FTO_FACES);
    while (face === previousFace) {
      face = randomItem(FTO_FACES);
    }
    previousFace = face;
    moves.push(`${face}${randomItem(QUARTER_TURN_MODIFIERS)}`);
  }

  return moves.join(" ");
}

function generateMbldScramble(): string {
  return Array.from(
    { length: MBLD_CUBE_COUNT },
    (_, index) => `${index + 1}) ${generateNxnScramble("333")}`,
  ).join("\n");
}

function generateNxnScramble(event: CubeEvent): string {
  const info = cubeEventInfo(event);
  const size = Number(event[0]);
  const maxAttempts = 32;
  let moves: ScrambleMove[] = [];

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    moves = buildScrambleSequence(info);
    if (centersAreMixed(moves, size)) {
      break;
    }
  }

  return moves
    .map((move) => formatMove(move.face, move.wideLayers, move.modifier))
    .join(" ");
}

export function generateScramble(
  event: CubeEvent = DEFAULT_CUBE_EVENT,
): string {
  if (event === "practice:cross") {
    return generateNxnScramble("333");
  }
  if (isPracticeEvent(event)) {
    return practiceScramble(event);
  }

  switch (event) {
    case "clock":
      return generateClockScramble();
    case "megaminx":
      return generateMegaminxScramble();
    case "pyraminx":
      return generatePyraminxScramble();
    case "skewb":
      return generateSkewbScramble();
    case "sq1":
      return generateSquare1Scramble();
    case "fto":
      return generateFtoScramble();
    case "333mbld":
      return generateMbldScramble();
    default:
      return generateNxnScramble(event);
  }
}
