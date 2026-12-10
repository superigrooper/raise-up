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

/**
 * Resolve the H.O.R.S.E. discipline for a 1-based playing level.
 * Break rows do not count as levels and therefore never advance rotation.
 */
export function getHorseGameForLevel(
  level: number,
  levelsPerGame: number,
): HorseGame {
  const safeLevel = Math.max(1, Math.floor(level));
  const safeLevelsPerGame = Math.max(1, Math.floor(levelsPerGame));
  const gameIndex =
    Math.floor((safeLevel - 1) / safeLevelsPerGame) %
    HORSE_GAME_SEQUENCE.length;

  return HORSE_GAME_SEQUENCE[gameIndex];
}
