export type ScoringFormat = "TWO_SET_21" | "ONE_SET_30" | "BO3_21";

export interface MatchScoreInput {
  scoringFormat: ScoringFormat;
  set1A?: number | null;
  set1B?: number | null;
  set2A?: number | null;
  set2B?: number | null;
  set3A?: number | null;
  set3B?: number | null;
}

export interface ComputedMatchResult {
  setsWonA: number;
  setsWonB: number;
  totalPointsA: number;
  totalPointsB: number;
  winner: "A" | "B" | "DRAW" | null;
  isComplete: boolean;
}

export function computeMatchResult(input: MatchScoreInput): ComputedMatchResult {
  const sets: Array<[number, number]> = [];

  if (input.set1A != null && input.set1B != null) {
    sets.push([input.set1A, input.set1B]);
  }
  if (
    input.scoringFormat !== "ONE_SET_30" &&
    input.set2A != null &&
    input.set2B != null
  ) {
    sets.push([input.set2A, input.set2B]);
  }
  if (
    input.scoringFormat === "BO3_21" &&
    input.set3A != null &&
    input.set3B != null
  ) {
    sets.push([input.set3A, input.set3B]);
  }

  let setsWonA = 0;
  let setsWonB = 0;
  let totalPointsA = 0;
  let totalPointsB = 0;

  for (const [a, b] of sets) {
    totalPointsA += a;
    totalPointsB += b;
    if (a > b) setsWonA += 1;
    else if (b > a) setsWonB += 1;
  }

  if (sets.length === 0) {
    return {
      setsWonA: 0,
      setsWonB: 0,
      totalPointsA: 0,
      totalPointsB: 0,
      winner: null,
      isComplete: false,
    };
  }

  if (input.scoringFormat === "ONE_SET_30") {
    const [a, b] = sets[0];
    const winner = a > b ? "A" : b > a ? "B" : "DRAW";
    return {
      setsWonA,
      setsWonB,
      totalPointsA,
      totalPointsB,
      winner,
      isComplete: true,
    };
  }

  if (input.scoringFormat === "TWO_SET_21") {
    const isComplete = sets.length >= 2;
    let winner: "A" | "B" | "DRAW" | null = null;
    if (isComplete) {
      if (setsWonA > setsWonB) winner = "A";
      else if (setsWonB > setsWonA) winner = "B";
      else winner = "DRAW";
    }
    return {
      setsWonA,
      setsWonB,
      totalPointsA,
      totalPointsB,
      winner,
      isComplete,
    };
  }

  // BO3_21
  const isComplete = setsWonA >= 2 || setsWonB >= 2;
  let winner: "A" | "B" | "DRAW" | null = null;
  if (isComplete) {
    winner = setsWonA > setsWonB ? "A" : "B";
  }
  return {
    setsWonA,
    setsWonB,
    totalPointsA,
    totalPointsB,
    winner,
    isComplete,
  };
}

export function isSetFinished(
  scoreA: number,
  scoreB: number,
  targetPoints: number,
  useDeuce: boolean,
  maxPoints: number
): boolean {
  const high = Math.max(scoreA, scoreB);
  const low = Math.min(scoreA, scoreB);
  if (high < targetPoints) return false;
  if (!useDeuce) return high >= targetPoints && high !== low;
  if (high >= maxPoints) return high !== low;
  return high - low >= 2;
}

export function formatScoringLabel(format: string, pointsPerSet = 21): string {
  switch (format) {
    case "TWO_SET_21":
      return `2 Set × ${pointsPerSet} Poin (Menang/Imbang/Kalah)`;
    case "ONE_SET_30":
      return "1 Set × 30 Poin";
    case "BO3_21":
      return `Best of 3 × ${pointsPerSet} Poin (BWF)`;
    default:
      return format;
  }
}

export function formatDateID(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatShortDateID(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(d);
}
