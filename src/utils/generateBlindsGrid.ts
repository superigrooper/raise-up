import type { TournamentConfig, TournamentRow } from "@/types/poker";

export const BIG_BLINDS_ARRAY: number[] = [
  2, 5, 10, 20, 40, 50, 100, 150, 200, 250, 300, 400, 500, 600, 800,
  1000, 1200, 1400, 1600, 2000, 2500, 3000, 4000, 5000, 6000, 8000, 10000,
  12000, 15000, 20000, 25000, 30000, 40000, 50000, 60000, 80000, 100000, 120000,
  150000, 200000, 300000, 400000, 500000, 600000, 800000, 1000000,
];
 
export function getStandardBigBlindAt(index: number): number {
  if (index < BIG_BLINDS_ARRAY.length) return BIG_BLINDS_ARRAY[index];
  const lastBB = BIG_BLINDS_ARRAY[BIG_BLINDS_ARRAY.length - 1];
  const stepsOut = index - (BIG_BLINDS_ARRAY.length - 1);
  return Math.round((lastBB * Math.pow(1.5, stepsOut)) / 100000) * 100000;
}

function findStandardBigBlindIndex(value: number): number {
  for (let index = 0; index < BIG_BLINDS_ARRAY.length + 100; index++) {
    const candidate = getStandardBigBlindAt(index);
    if (candidate === value) return index;
    if (candidate > value) break;
  }
  return -1;
}

export function isStandardBigBlind(value: number): boolean {
  return findStandardBigBlindIndex(value) !== -1;
}

export function getNextStandardBigBlind(value: number): number {
  const exactIndex = findStandardBigBlindIndex(value);
  if (exactIndex !== -1) return getStandardBigBlindAt(exactIndex + 1);

  for (let index = 0; index < BIG_BLINDS_ARRAY.length + 100; index++) {
    const candidate = getStandardBigBlindAt(index);
    if (candidate > value) return candidate;
  }
  return getStandardBigBlindAt(BIG_BLINDS_ARRAY.length + 100);
}

export function getPreviousStandardBigBlind(value: number): number {
  const exactIndex = findStandardBigBlindIndex(value);
  if (exactIndex !== -1) return getStandardBigBlindAt(Math.max(0, exactIndex - 1));

  let previous = getStandardBigBlindAt(0);
  for (let index = 1; index < BIG_BLINDS_ARRAY.length + 100; index++) {
    const candidate = getStandardBigBlindAt(index);
    if (candidate >= value) return previous;
    previous = candidate;
  }
  return previous;
}

export function getNearestStandardBigBlind(value: number): number {
  let nearest = getStandardBigBlindAt(0);
  let nearestDistance = Math.abs(value - nearest);

  for (let index = 1; index < BIG_BLINDS_ARRAY.length + 100; index++) {
    const candidate = getStandardBigBlindAt(index);
    const distance = Math.abs(value - candidate);
    if (distance < nearestDistance) {
      nearest = candidate;
      nearestDistance = distance;
    } else if (candidate > value && distance > nearestDistance) {
      break;
    }
  }

  return nearest;
}


export default function generateBlindsGrid(
  config: TournamentConfig,
  customBlindValues = false,
): {
  tempGrid: TournamentRow[];
  totalMinutes: number;
} {
  let totalMinutes = 0;
  let gameLevelCounter = 1;
  const tempGrid: TournamentRow[] = [];

  let blindsPointer = 0;
  while (
    customBlindValues
      ? getStandardBigBlindAt(blindsPointer) <= config.startBB
      : getStandardBigBlindAt(blindsPointer) < config.startBB
  ) {
    blindsPointer++;
  }
  if (customBlindValues) blindsPointer--;

  let useCustomStartingBB = customBlindValues;
  let blindLevelCounter = 1;

  while (blindLevelCounter <= BIG_BLINDS_ARRAY.length - 1) {
    const currentBB = useCustomStartingBB
      ? config.startBB
      : getStandardBigBlindAt(blindsPointer);
    useCustomStartingBB = false;

    const sb = currentBB === 5 ? 2 : currentBB / 2;
    const bb = currentBB;
    const ante =
      config.useAnte && currentBB >= config.anteStartBB
        ? config.anteMode === "bb"
          ? currentBB
          : Math.max(1, Math.round(currentBB * 0.1))
        : 0;

    tempGrid.push({
      isBreak: false,
      levelNum: gameLevelCounter,
      labelText: "Уровень " + gameLevelCounter,
      sb,
      bb,
      ante,
      duration: config.levelDuration,
    });
    totalMinutes += config.levelDuration;
    gameLevelCounter++;

    blindsPointer++;

    const breakEvery = Math.max(1, Math.floor(config.breakEvery));
    if (blindLevelCounter % breakEvery === 0) {
      tempGrid.push({
        isBreak: true,
        levelNum: "—",
        labelText: "Перерыв",
        sb: "—",
        bb: "—",
        ante: "—",
        duration: config.breakDuration,
      });
      totalMinutes += config.breakDuration;
    }

    blindLevelCounter++;
  }
  return { tempGrid, totalMinutes };
}
