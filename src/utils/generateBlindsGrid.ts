import {
  calculateBringInAmount,
  HORSE_GAME_SEQUENCE,
  HORSE_GAME_SHORT_LABELS,
  isHorseStudGame,
} from "@/db/horseGames";
import type { TournamentConfig, TournamentRow } from "@/types/poker";

const BIG_BLINDS_ARRAY: number[] = [
  2, 5, 10, 20, 30, 40, 50, 60, 80, 100, 150, 200, 250, 300, 400, 500, 600, 800,
  1000, 1200, 1400, 1600, 2000, 2500, 3000, 4000, 5000, 6000, 8000, 10000,
  12000, 15000, 20000, 25000, 30000, 40000, 50000, 60000, 80000, 100000, 120000,
  150000, 200000, 300000, 400000, 500000, 600000, 800000, 1000000,
];

export default function generateBlindsGrid(config: TournamentConfig): {
  tempGrid: TournamentRow[];
  totalMinutes: number;
} {
  let totalMinutes = 0;
  let gameLevelCounter = 1;
  const tempGrid: TournamentRow[] = [];

  let blindsPointer = BIG_BLINDS_ARRAY.findIndex((bb) => bb >= config.startBB);
  if (blindsPointer === -1) blindsPointer = 0;

  let blindLevelCounter = 1;

  while (blindLevelCounter <= BIG_BLINDS_ARRAY.length - 1) {
    let currentBB = BIG_BLINDS_ARRAY[blindsPointer];
    if (!currentBB) {
      const lastBB = BIG_BLINDS_ARRAY[BIG_BLINDS_ARRAY.length - 1];
      const stepsOut = blindsPointer - (BIG_BLINDS_ARRAY.length - 1);
      currentBB =
        Math.round((lastBB * Math.pow(1.5, stepsOut)) / 100000) * 100000;
    }

    const standardSB = currentBB === 5 ? 2 : currentBB / 2;
    // In H.O.R.S.E. currentBB is the Fixed Limit Small Bet.
    const sb = config.format === "horse" ? currentBB : standardSB;
    const bb = config.format === "horse" ? currentBB * 2 : currentBB;
    const ante =
      config.useAnte && currentBB >= config.anteStartBB
        ? config.anteMode === "bb"
          ? config.format === "horse"
            ? bb
            : currentBB
          : Math.max(1, Math.round(currentBB * 0.1))
        : 0;

    if (config.format === "horse") {
      const cycles = Math.max(1, Math.floor(config.horseCyclesPerBlindLevel));
      for (let cycle = 0; cycle < cycles; cycle++) {
        for (const horseGame of HORSE_GAME_SEQUENCE) {
          tempGrid.push({
            isBreak: false,
            levelNum: gameLevelCounter,
            labelText:
              "Ур. " + blindLevelCounter + " · " + HORSE_GAME_SHORT_LABELS[horseGame],
            sb,
            bb,
            ante,
            ...(isHorseStudGame(horseGame)
              ? {
                  bringIn: calculateBringInAmount(sb, config.bringInPercent),
                  bringInIsCustom: false,
                }
              : {}),
            duration: config.levelDuration,
            horseGame,
            blindLevelNum: blindLevelCounter,
          });
          totalMinutes += config.levelDuration;
          gameLevelCounter++;
        }
      }
    } else {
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
    }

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
