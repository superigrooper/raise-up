import type { HorseDiscipline } from "@/types/horse";

export const HORSE_DISCIPLINES: {
  id: HorseDiscipline;
  letter: string;
  name: string;
}[] = [
  { id: "holdem", letter: "H", name: "Fixed Limit Hold’em" },
  { id: "omahaHiLo", letter: "O", name: "Fixed Limit Omaha Hi-Lo" },
  { id: "razz", letter: "R", name: "Razz" },
  { id: "stud", letter: "S", name: "Seven Card Stud" },
  { id: "studHiLo", letter: "E", name: "Stud Hi-Lo 8-or-Better" },
];

/**
 * Small Bet ladder retained from the pre-separation H.O.R.S.E. structure.
 * This list is owned by the standalone mode and can be edited in its settings.
 */
export const HORSE_SMALL_BET_LEVELS: number[] = [
  2, 5, 10, 20, 30, 40, 50, 60, 80, 100, 150, 200, 250, 300, 400, 500, 600, 800,
  1000, 1200, 1400, 1600, 2000, 2500, 3000, 4000, 5000, 6000, 8000, 10000,
  12000, 15000, 20000, 25000, 30000, 40000, 50000, 60000, 80000, 100000, 120000,
  150000, 200000, 300000, 400000, 500000, 600000, 800000, 1000000,
];

export type HorseStructureGenerationMode = "standard" | "step";

export const HORSE_MAX_GENERATED_LEVELS = 50;

export function getStandardHorseSmallBetLevels(
  startSmallBet: number,
): number[] {
  if (
    !Number.isSafeInteger(startSmallBet) ||
    startSmallBet < 1 ||
    !Number.isSafeInteger(startSmallBet * 2)
  ) {
    return [];
  }

  return [
    startSmallBet,
    ...HORSE_SMALL_BET_LEVELS.filter((level) => level > startSmallBet),
  ];
}

export function generateHorseSmallBetLevels(
  startSmallBet: number,
  levelCount: number,
  mode: HorseStructureGenerationMode,
  step = 1,
): number[] | null {
  if (
    !Number.isSafeInteger(startSmallBet) ||
    startSmallBet < 1 ||
    !Number.isSafeInteger(startSmallBet * 2) ||
    !Number.isSafeInteger(levelCount) ||
    levelCount < 1 ||
    levelCount > HORSE_MAX_GENERATED_LEVELS
  ) {
    return null;
  }

  if (mode === "standard") {
    const standardLevels = getStandardHorseSmallBetLevels(startSmallBet);
    return levelCount <= standardLevels.length
      ? standardLevels.slice(0, levelCount)
      : null;
  }

  if (!Number.isSafeInteger(step) || step < 1) return null;

  const levels = Array.from(
    { length: levelCount },
    (_, index) => startSmallBet + index * step,
  );

  return levels.every(
    (level) => Number.isSafeInteger(level) && Number.isSafeInteger(level * 2),
  )
    ? levels
    : null;
}

/** Razz and both Stud disciplines use a forced bring-in. */
export function isBringInDiscipline(discipline: HorseDiscipline): boolean {
  return (
    discipline === "razz" || discipline === "stud" || discipline === "studHiLo"
  );
}

/** Calculate the default bring-in while keeping it below a full Small Bet. */
export function calculateBringInAmount(
  smallBet: number,
  percent: number,
): number {
  const safeSmallBet = Math.max(0, Math.floor(smallBet));
  const safePercent = Math.min(99, Math.max(1, Math.floor(percent)));
  const calculated = Math.max(
    1,
    Math.round((safeSmallBet * safePercent) / 100),
  );
  return safeSmallBet > 1 ? Math.min(safeSmallBet - 1, calculated) : 1;
}
