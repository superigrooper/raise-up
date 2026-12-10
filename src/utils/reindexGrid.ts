import type { TournamentRow } from "@/types/poker";
import {
  getBlindLevelForHorseLevel,
  getHorseGameForLevel,
  calculateBringInAmount,
  HORSE_GAME_SHORT_LABELS,
  isHorseStudGame,
} from "@/db/horseGames";

export default function reindexGrid(
  grid: TournamentRow[],
  horseCyclesPerBlindLevel = 1,
  bringInPercent = 50,
): TournamentRow[] {
  let counter = 1;
  const hasHorseRotation = grid.some(
    (row) => row.horseGame !== undefined || row.blindLevelNum !== undefined,
  );

  return grid.map((row) => {
    if (row.isBreak) return row;

    if (hasHorseRotation) {
      const blindLevelNum = getBlindLevelForHorseLevel(
        counter,
        horseCyclesPerBlindLevel,
      );
      const horseGame = getHorseGameForLevel(counter);
      const { bringIn: existingBringIn, bringInIsCustom, ...rowWithoutBringIn } = row;
      const updated: TournamentRow = {
        ...rowWithoutBringIn,
        ...(isHorseStudGame(horseGame)
          ? {
              bringIn:
                bringInIsCustom && existingBringIn !== undefined
                  ? existingBringIn
                  : typeof row.sb === "number"
                    ? calculateBringInAmount(row.sb, bringInPercent)
                    : undefined,
              bringInIsCustom: bringInIsCustom === true,
            }
          : {}),
        levelNum: counter,
        labelText:
          "Ур. " + blindLevelNum + " · " + HORSE_GAME_SHORT_LABELS[horseGame],
        horseGame,
        blindLevelNum,
      };
      counter++;
      return updated;
    }

    const rowWithoutBringIn = { ...row };
    delete rowWithoutBringIn.bringIn;
    delete rowWithoutBringIn.bringInIsCustom;
    const updated: TournamentRow = {
      ...rowWithoutBringIn,
      levelNum: counter,
      labelText: "Уровень " + counter,
    };
    counter++;
    return updated;
  });
}
