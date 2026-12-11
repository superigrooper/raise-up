import { describe, expect, it } from "vitest";
import type { TournamentRow } from "@/types/poker";
import reindexGrid from "./reindexGrid";

describe("reindexGrid", () => {
  it("renumbers game levels while leaving break rows outside the sequence", () => {
    const breakRow: TournamentRow = {
      isBreak: true,
      levelNum: "—",
      labelText: "Перерыв",
      sb: "—",
      bb: "—",
      ante: "—",
      duration: 10,
    };
    const grid: TournamentRow[] = [
      {
        isBreak: false,
        levelNum: 8,
        labelText: "Старый уровень 8",
        sb: 1,
        bb: 2,
        ante: 0,
        duration: 15,
      },
      breakRow,
      {
        isBreak: false,
        levelNum: 12,
        labelText: "Старый уровень 12",
        sb: 2,
        bb: 5,
        ante: 0,
        duration: 15,
      },
    ];

    const reindexed = reindexGrid(grid);

    expect(reindexed.map((row) => row.levelNum)).toEqual([1, "—", 2]);
    expect(reindexed.map((row) => row.labelText)).toEqual([
      "Уровень 1",
      "Перерыв",
      "Уровень 2",
    ]);
    expect(reindexed[1]).toBe(breakRow);
  });
});
