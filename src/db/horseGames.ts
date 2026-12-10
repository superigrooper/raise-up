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

export const HORSE_STUD_GAMES: HorseGame[] = ["razz", "stud", "studHiLo"];

export function isHorseStudGame(game: HorseGame | undefined): boolean {
  return game !== undefined && HORSE_STUD_GAMES.includes(game);
}

/** Calculate a bring-in as a percentage of the current H.O.R.S.E. Small Bet. */
export function calculateBringInAmount(
  smallBet: number,
  percent: number,
): number {
  const safeSmallBet = Math.max(0, Math.floor(smallBet));
  const safePercent = Math.min(99, Math.max(1, Math.floor(percent)));
  const calculated = Math.max(1, Math.round((safeSmallBet * safePercent) / 100));
  return safeSmallBet > 1 ? Math.min(safeSmallBet - 1, calculated) : 1;
}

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
