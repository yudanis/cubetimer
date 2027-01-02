export type PracticeMode = "cross" | "f2l" | "oll" | "pll";

export type PracticeEvent = `practice:${string}`;

export interface PracticeCase {
  id: PracticeEvent;
  mode: PracticeMode;
  label: string;
  algorithm?: string;
}

export const PRACTICE_MODES: readonly {
  id: PracticeMode;
  label: string;
  description: string;
}[] = [
  {
    id: "cross",
    label: "Cross",
    description: "Time solving the cross from a fresh 3x3 scramble.",
  },
  {
    id: "f2l",
    label: "F2L",
    description: "Start from a case with the cross solved and practice one F2L case.",
  },
  {
    id: "oll",
    label: "OLL",
    description: "Start from a specific OLL case with F2L solved and time your algorithm.",
  },
  {
    id: "pll",
    label: "PLL",
    description: "Start from a specific PLL case and time your permutation algorithm.",
  },
];

export const PRACTICE_CASES: readonly PracticeCase[] = [
  {
    id: "practice:cross",
    mode: "cross",
    label: "Cross",
  },
  {
    id: "practice:f2l:right-insert",
    mode: "f2l",
    label: "Basic right insert",
    algorithm: "U R U' R'",
  },
  {
    id: "practice:f2l:left-insert",
    mode: "f2l",
    label: "Basic left insert",
    algorithm: "U' L' U L",
  },
  {
    id: "practice:f2l:front-right-pair",
    mode: "f2l",
    label: "Front-right pair",
    algorithm: "F' U' F U R U R' U'",
  },
  {
    id: "practice:f2l:corner-slot",
    mode: "f2l",
    label: "Corner in slot",
    algorithm: "R U R' U' R U R' U' R U R'",
  },
  {
    id: "practice:oll:sune",
    mode: "oll",
    label: "Sune",
    algorithm: "R U R' U R U2 R'",
  },
  {
    id: "practice:oll:anti-sune",
    mode: "oll",
    label: "Anti-Sune",
    algorithm: "R U2 R' U' R U' R'",
  },
  {
    id: "practice:oll:t-shape",
    mode: "oll",
    label: "T shape",
    algorithm: "F R U R' U' F'",
  },
  {
    id: "practice:oll:double-sune",
    mode: "oll",
    label: "Double Sune",
    algorithm: "R U R' U R U' R' U R U2 R'",
  },
  {
    id: "practice:pll:t-perm",
    mode: "pll",
    label: "T-perm",
    algorithm: "R U R' U' R' F R2 U' R' U' R U R' F'",
  },
  {
    id: "practice:pll:y-perm",
    mode: "pll",
    label: "Y-perm",
    algorithm: "F R U' R' U' R U R' F' R U R' U' R' F R F'",
  },
  {
    id: "practice:pll:ua-perm",
    mode: "pll",
    label: "Ua-perm",
    algorithm: "R U' R U R U R U' R' U' R2",
  },
  {
    id: "practice:pll:ub-perm",
    mode: "pll",
    label: "Ub-perm",
    algorithm: "R2 U R U R' U' R' U' R' U R'",
  },
];

const PRACTICE_CASE_BY_ID = new Map(
  PRACTICE_CASES.map((practiceCase) => [practiceCase.id, practiceCase]),
);

export function isPracticeEvent(value: string): value is PracticeEvent {
  return PRACTICE_CASE_BY_ID.has(value as PracticeEvent);
}

export function practiceCaseInfo(event: PracticeEvent): PracticeCase {
  const practiceCase = PRACTICE_CASE_BY_ID.get(event);
  if (!practiceCase) {
    throw new Error(`Unknown practice event: ${event}`);
  }
  return practiceCase;
}

export function practiceModeLabel(mode: PracticeMode): string {
  return PRACTICE_MODES.find((item) => item.id === mode)?.label ?? mode;
}

export function invertAlgorithm(algorithm: string): string {
  return algorithm
    .trim()
    .split(/\s+/)
    .reverse()
    .map((token) => {
      if (token.endsWith("2")) {
        return token;
      }
      if (token.endsWith("'")) {
        return token.slice(0, -1);
      }
      return `${token}'`;
    })
    .join(" ");
}

export function practiceScramble(event: PracticeEvent): string {
  const practiceCase = practiceCaseInfo(event);
  if (!practiceCase.algorithm) {
    return "";
  }
  return invertAlgorithm(practiceCase.algorithm);
}
