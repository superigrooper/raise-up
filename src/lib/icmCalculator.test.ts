import { describe, expect, it } from "vitest";
import { calculateIcmResults } from "@/lib/icmCalculator";

describe("calculateIcmResults", () => {
  it("calculates a heads-up ICM deal for a 3:1 chip lead", () => {
    const results = calculateIcmResults(
      [
        { id: "a", name: "Игрок A", stack: 3000 },
        { id: "b", name: "Игрок B", stack: 1000 },
      ],
      [80, 20],
    );

    expect(results[0].icmEquity).toBeCloseTo(65, 10);
    expect(results[1].icmEquity).toBeCloseTo(35, 10);
    expect(
      results.reduce((total, result) => total + result.icmEquity, 0),
    ).toBeCloseTo(100, 10);
  });

  it("gives equal equity to equal stacks regardless of payout shape", () => {
    const results = calculateIcmResults(
      [
        { id: "a", name: "Игрок A", stack: 5000 },
        { id: "b", name: "Игрок B", stack: 5000 },
        { id: "c", name: "Игрок C", stack: 5000 },
      ],
      [60, 30, 10],
    );

    for (const result of results) {
      expect(result.icmEquity).toBeCloseTo(100 / 3, 10);
    }
  });

  it("matches chip share when only first place is paid", () => {
    const results = calculateIcmResults(
      [
        { id: "a", name: "Игрок A", stack: 5000 },
        { id: "b", name: "Игрок B", stack: 3000 },
        { id: "c", name: "Игрок C", stack: 2000 },
      ],
      [100],
    );

    expect(results.map((result) => result.icmEquity)).toEqual([50, 30, 20]);
  });

  it("distributes only the configured paid places", () => {
    const results = calculateIcmResults(
      [
        { id: "a", name: "Игрок A", stack: 5000 },
        { id: "b", name: "Игрок B", stack: 3000 },
        { id: "c", name: "Игрок C", stack: 2000 },
      ],
      [70, 30],
    );

    expect(
      results.reduce((total, result) => total + result.icmEquity, 0),
    ).toBeCloseTo(100, 10);
    expect(results.every((result) => result.icmEquity >= 0)).toBe(true);
  });

  it("reports the probability of taking first place", () => {
    const results = calculateIcmResults(
      [
        { id: "a", name: "Игрок A", stack: 6000 },
        { id: "b", name: "Игрок B", stack: 4000 },
      ],
      [100, 0],
    );

    expect(results[0].firstPlaceProbability).toBeCloseTo(0.6, 10);
    expect(results[1].firstPlaceProbability).toBeCloseTo(0.4, 10);
  });

  it("calculates every paid place in a multi-player ICM distribution", () => {
    const results = calculateIcmResults(
      [
        { id: "a", name: "Игрок A", stack: 6000 },
        { id: "b", name: "Игрок B", stack: 3000 },
        { id: "c", name: "Игрок C", stack: 1000 },
      ],
      [50, 30, 20],
    );

    expect(results[0].icmEquity).toBeCloseTo(41.2380952381, 9);
    expect(results[1].icmEquity).toBeCloseTo(33.8333333333, 9);
    expect(results[2].icmEquity).toBeCloseTo(24.9285714286, 9);
    expect(
      results.reduce((total, result) => total + result.icmEquity, 0),
    ).toBeCloseTo(100, 10);
  });

  it("rejects invalid player counts, stacks and prize structures", () => {
    const twoPlayers = [
      { id: "a", name: "Игрок A", stack: 1000 },
      { id: "b", name: "Игрок B", stack: 1000 },
    ];

    expect(() => calculateIcmResults([twoPlayers[0]], [100])).toThrow(
      "минимум два игрока",
    );
    expect(() =>
      calculateIcmResults(
        [
          ...twoPlayers,
          { id: "c", name: "Игрок C", stack: 1000 },
          { id: "d", name: "Игрок D", stack: 1000 },
          { id: "e", name: "Игрок E", stack: 1000 },
          { id: "f", name: "Игрок F", stack: 1000 },
          { id: "g", name: "Игрок G", stack: 1000 },
          { id: "h", name: "Игрок H", stack: 1000 },
          { id: "i", name: "Игрок I", stack: 1000 },
          { id: "j", name: "Игрок J", stack: 1000 },
          { id: "k", name: "Игрок K", stack: 1000 },
          { id: "l", name: "Игрок L", stack: 1000 },
          { id: "m", name: "Игрок M", stack: 1000 },
          { id: "n", name: "Игрок N", stack: 1000 },
          { id: "o", name: "Игрок O", stack: 1000 },
          { id: "p", name: "Игрок P", stack: 1000 },
        ],
        [100],
      ),
    ).toThrow("не более 15 игроков");
    expect(() =>
      calculateIcmResults(
        [{ ...twoPlayers[0], stack: 0 }, twoPlayers[1]],
        [100],
      ),
    ).toThrow("положительным целым числом");
    expect(() => calculateIcmResults(twoPlayers, [])).toThrow("Укажите призы");
    expect(() => calculateIcmResults(twoPlayers, [100, 50, 25])).toThrow(
      "не больше числа игроков",
    );
    expect(() => calculateIcmResults(twoPlayers, [100, -1])).toThrow(
      "неотрицательным числом",
    );
    expect(() => calculateIcmResults(twoPlayers, [0, 0])).toThrow(
      "больше нуля",
    );
  });
});
