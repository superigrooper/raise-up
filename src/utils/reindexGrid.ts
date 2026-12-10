import type { TournamentRow } from "@/types/poker";
import {
  getBlindLevelForHorseLevel,
  getHorseGameForLevel,
  HORSE_GAME_SHORT_LABELS,
  isHorseStudGame,
} from "@/db/horseGames";

export default function reindexGrid(
  grid: TournamentRow[],
  horseCyclesPerBlindLevel = 1,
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
      const updated: TournamentRow = {
        ...row,
        ...(isHorseStudGame(horseGame) ? {} : { bringIn: undefined }),
        levelNum: counter,
        labelText:
          "Ур. " + blindLevelNum + " · " + HORSE_GAME_SHORT_LABELS[horseGame],
        horseGame,
        blindLevelNum,
      };
      counter++;
      return updated;
    }

    const updated: TournamentRow = {
      ...row,
      levelNum: counter,
      labelText: "Уровень " + counter,
    };
    counter++;
    return updated;
  });
}
