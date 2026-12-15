import { describe, expect, it } from "vitest";
import type { TournamentConfig } from "@/types/poker";
import {
  calculateAnte,
  calculateSmallBlind,
  getBlindRulesFromTournamentConfig,
} from "./blindRules";

function createConfig(
  overrides: Partial<TournamentConfig> = {},
): TournamentConfig {
  return {
    startBB: 2,
    levelDuration: 15,
    useAnte: false,
    anteMode: "standard",
    anteStartBB: 200,
    breakEvery: 4,
    breakDuration: 10,
    warningTime: 30,
    ...overrides,
  };
}

describe("blind rule extraction", () => {
  it("preserves the historical small blind calculation, including BB 5", () => {
    const rules = getBlindRulesFromTournamentConfig(createConfig());

    expect(calculateSmallBlind(2, rules.sb)).toBe(1);
    expect(calculateSmallBlind(3, rules.sb)).toBe(1.5);
    expect(calculateSmallBlind(5, rules.sb)).toBe(2);
    expect(calculateSmallBlind(10, rules.sb)).toBe(5);
  });

  it("maps disabled, percentage and BB ante settings to explicit rules", () => {
    const disabled = getBlindRulesFromTournamentConfig(createConfig());
    const percentage = getBlindRulesFromTournamentConfig(
      createConfig({
        useAnte: true,
        anteMode: "standard",
        anteStartBB: 50,
      }),
    );
    const bb = getBlindRulesFromTournamentConfig(
      createConfig({
        useAnte: true,
        anteMode: "bb",
        anteStartBB: 50,
      }),
    );

    expect(disabled.ante).toEqual({ mode: "none" });
    expect(calculateAnte(50, disabled)).toBe(0);
    expect(percentage.ante).toEqual({ mode: "percent", value: 10 });
    expect(calculateAnte(49, percentage)).toBe(0);
    expect(calculateAnte(50, percentage)).toBe(5);
    expect(calculateAnte(15, { ...percentage, anteStartBB: 0 })).toBe(2);
    expect(bb.ante).toEqual({ mode: "bb" });
    expect(calculateAnte(50, bb)).toBe(50);
  });
});
