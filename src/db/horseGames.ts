import type { HorseGame } from "@/types/poker";

export const HORSE_GAME_SEQUENCE: HorseGame[] = [
  "holdem",
  "omahaHiLo",
  "razz",
  "stud",
  "studHiLo",
];

export const HORSE_GAME_LABELS: Record<HorseGame, string> = {
  holdem: "Fixed Limit Hold’em",
  omahaHiLo: "Fixed Limit Omaha Hi-Lo",
  razz: "Razz",
  stud: "Seven Card Stud",
  studHiLo: "Stud Hi-Lo 8-or-Better",
};

export const HORSE_GAME_SHORT_LABELS: Record<HorseGame, string> = {
  holdem: "H",
  omahaHiLo: "O",
  razz: "R",
  stud: "S",
  studHiLo: "E",
};

/** Resolve the H.O.R.S.E. discipline for a 1-based timed game segment. */
export function getHorseGameForLevel(level: number): HorseGame {
  const safeLevel = Math.max(1, Math.floor(level));
  return HORSE_GAME_SEQUENCE[(safeLevel - 1) % HORSE_GAME_SEQUENCE.length];
}

/**
 * Each full H.O.R.S.E. rotation contains five game segments.
 * The blind level advances only after the configured number of full rotations.
 */
export function getBlindLevelForHorseLevel(
  level: number,
  cyclesPerBlindLevel: number,
): number {
  const safeLevel = Math.max(1, Math.floor(level));
  const safeCycles = Math.max(1, Math.floor(cyclesPerBlindLevel));
  const segmentsPerBlindLevel = HORSE_GAME_SEQUENCE.length * safeCycles;
  return Math.floor((safeLevel - 1) / segmentsPerBlindLevel) + 1;
}
