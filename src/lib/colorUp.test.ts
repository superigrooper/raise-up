import { describe, expect, it } from "vitest";
import { calculateColorUp } from "@/lib/colorUp";

describe("calculateColorUp", () => {
  it("converts lower denominations and keeps each player's remainder for chip race", () => {
    const result = calculateColorUp(
      [
        {
          id: "a",
          name: "Игрок A",
          chipCounts: { 5: 3, 25: 2, 100: 1, 500: 0 },
        },
        {
          id: "b",
          name: "Игрок B",
          chipCounts: { 5: 7, 25: 3, 100: 2, 500: 1 },
        },
      ],
      [5, 25, 100, 500],
      100,
    );

    expect(result.removedDenominations).toEqual([5, 25]);
    expect(result.totalOriginalStackValue).toBe(715);
    expect(result.totalRemovedChipValue).toBe(175);
    expect(result.totalNewTargetChips).toBe(1);
    expect(result.totalRaceRemainder).toBe(75);
    expect(result.players[0]).toMatchObject({
      removedChipValue: 65,
      retainedChipValue: 100,
      newTargetChips: 0,
      raceRemainder: 65,
      stackValueAfterExchange: 100,
    });
    expect(result.players[1]).toMatchObject({
      removedChipValue: 110,
      retainedChipValue: 300,
      newTargetChips: 1,
      raceRemainder: 10,
      stackValueAfterExchange: 400,
    });
  });

  it("keeps a sub-denomination remainder for chip race", () => {
    const result = calculateColorUp(
      [
        {
          id: "a",
          name: "Игрок A",
          chipCounts: { 5: 1, 25: 1, 100: 0 },
        },
      ],
      [5, 25, 100],
      100,
    );

    expect(result.players[0].newTargetChips).toBe(0);
    expect(result.players[0].raceRemainder).toBe(30);
  });

  it("converts all removed denominations together", () => {
    const result = calculateColorUp(
      [
        {
          id: "a",
          name: "Игрок A",
          chipCounts: { 5: 10, 25: 4, 100: 1, 500: 0 },
        },
      ],
      [5, 25, 100, 500],
      100,
    );

    expect(result.players[0].removedChipValue).toBe(150);
    expect(result.players[0].newTargetChips).toBe(1);
    expect(result.players[0].raceRemainder).toBe(50);
    expect(result.players[0].stackValueAfterExchange).toBe(200);
  });

  it("rejects invalid denominations, target and player counts", () => {
    const player = {
      id: "a",
      name: "Игрок A",
      chipCounts: { 5: 1, 25: 1, 100: 1 },
    };

    expect(() => calculateColorUp([player], [5], 5)).toThrow(
      "не менее двух номиналов",
    );
    expect(() => calculateColorUp([player], [5, 5, 100], 100)).toThrow(
      "уникальными",
    );
    expect(() => calculateColorUp([player], [0, 25, 100], 100)).toThrow(
      "положительными",
    );
    expect(() => calculateColorUp([player], [5, 25, 100], 5)).toThrow(
      "Выберите номинал выше",
    );
    expect(() => calculateColorUp([player], [5, 25, 100], 50)).toThrow(
      "Выберите номинал выше",
    );
    expect(() => calculateColorUp([], [5, 25], 25)).toThrow(
      "Добавьте хотя бы одного игрока",
    );
    expect(() =>
      calculateColorUp([{ ...player, name: " " }], [5, 25, 100], 100),
    ).toThrow("имя");
    expect(() =>
      calculateColorUp(
        [{ ...player, chipCounts: { ...player.chipCounts, 5: -1 } }],
        [5, 25, 100],
        100,
      ),
    ).toThrow("неотрицательным");
  });
});
