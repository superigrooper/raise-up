import { describe, expect, it } from "vitest";
import {
  calculateEffectiveTournamentMRatio,
  calculateTournamentAverageMRatio,
  calculateTournamentAverageStack,
  calculateTournamentAverageStackInBigBlinds,
  calculateTournamentChipTotal,
  calculateTournamentMRatio,
  calculateTournamentPrizePool,
  canParticipantPurchaseAddon,
  canParticipantRebuy,
  ensureBreakAfterLevel,
  getParticipantRebuyCount,
  getTournamentActionAvailability,
  getTournamentMZone,
  getTournamentStatsBlindRow,
  participantHasAddon,
  validateTournamentForStart,
} from "@/lib/tournamentModel";
import type { TournamentRow } from "@/types/poker";
import type {
  TournamentParticipant,
  TournamentSettings,
} from "@/types/tournament";
import { createStructureSpecFromLegacy } from "@/utils/structureSpec";

const grid: TournamentRow[] = [
  {
    isBreak: false,
    levelNum: 1,
    labelText: "Уровень 1",
    sb: 50,
    bb: 100,
    ante: 0,
    duration: 15,
  },
  {
    isBreak: false,
    levelNum: 2,
    labelText: "Уровень 2",
    sb: 100,
    bb: 200,
    ante: 0,
    duration: 15,
  },
  {
    isBreak: true,
    levelNum: "—",
    labelText: "Перерыв",
    sb: "—",
    bb: "—",
    ante: "—",
    duration: 10,
  },
  {
    isBreak: false,
    levelNum: 3,
    labelText: "Уровень 3",
    sb: 150,
    bb: 300,
    ante: 0,
    duration: 15,
  },
  {
    isBreak: true,
    levelNum: "—",
    labelText: "Перерыв",
    sb: "—",
    bb: "—",
    ante: "—",
    duration: 10,
  },
];

const settings: TournamentSettings = {
  buyIn: { price: 20, startingStack: 10_000 },
  rebuy: {
    enabled: true,
    price: 20,
    chips: 10_000,
    availableThroughLevel: 2,
    maxPerPlayer: 2,
  },
  addon: {
    enabled: true,
    price: 20,
    chips: 15_000,
    availableDuringBreakAfterLevel: 2,
  },
  lateRegistration: {
    enabled: true,
    availableThroughLevel: 2,
  },
  blindStructure: {
    config: {
      startBB: 100,
      levelDuration: 15,
      useAnte: false,
      anteMode: "standard",
      anteStartBB: 1,
      breakEvery: 2,
      breakDuration: 10,
      warningTime: 1,
    },
    customBlindValues: false,
    generationRule: {
      mode: "standard",
      levelCount: 45,
      value: 50,
      roundTo: 1,
    },
    spec: createStructureSpecFromLegacy({
      config: {
        startBB: 100,
        levelDuration: 15,
        useAnte: false,
        anteMode: "standard",
        anteStartBB: 1,
        breakEvery: 2,
        breakDuration: 10,
        warningTime: 1,
      },
      customBlindValues: false,
      generationRule: {
        mode: "standard",
        levelCount: 45,
        value: 50,
        roundTo: 1,
      },
      rows: grid,
    }),
    rows: grid,
  },
  payouts: {
    profile: "home",
    auto: true,
    rows: [
      { place: 1, percentage: 70 },
      { place: 2, percentage: 30 },
    ],
  },
};

function participant(
  id: string,
  entries: TournamentParticipant["entries"] = [],
): TournamentParticipant {
  return {
    id,
    name: id,
    status: "active",
    entries,
    registeredAt: 1,
    eliminatedAtLevel: null,
    finishPlace: null,
  };
}

describe("tournament domain model", () => {
  it("calculates the prize pool from the entry ledger, including eliminated players", () => {
    const participants = [
      participant("p1", [
        {
          id: "e1",
          kind: "buy-in",
          amount: 20,
          chips: 10_000,
          levelNumber: null,
          createdAt: 1,
        },
        {
          id: "e2",
          kind: "rebuy",
          amount: 20,
          chips: 10_000,
          levelNumber: 2,
          createdAt: 2,
        },
      ]),
      {
        ...participant("p2", [
          {
            id: "e3",
            kind: "buy-in",
            amount: 20,
            chips: 10_000,
            levelNumber: null,
            createdAt: 1,
          },
        ]),
        status: "eliminated" as const,
      },
    ];

    expect(calculateTournamentPrizePool(participants)).toBe(60);
  });

  it("calculates chips in play from all entries and the average for remaining players", () => {
    const participants = [
      participant("p1", [
        {
          id: "e1",
          kind: "buy-in",
          amount: 20,
          chips: 10_000,
          levelNumber: null,
          createdAt: 1,
        },
        {
          id: "e2",
          kind: "rebuy",
          amount: 20,
          chips: 5_000,
          levelNumber: 2,
          createdAt: 2,
        },
      ]),
      {
        ...participant("p2", [
          {
            id: "e3",
            kind: "buy-in",
            amount: 20,
            chips: 10_000,
            levelNumber: null,
            createdAt: 1,
          },
        ]),
        status: "eliminated" as const,
      },
      participant("p3", [
        {
          id: "e4",
          kind: "buy-in",
          amount: 20,
          chips: 10_000,
          levelNumber: null,
          createdAt: 1,
        },
      ]),
    ];

    expect(calculateTournamentChipTotal(participants)).toBe(35_000);
    expect(calculateTournamentAverageStack(participants)).toBe(17_500);
    expect(calculateTournamentAverageStack([])).toBeNull();
  });

  it("calculates average stack in big blinds", () => {
    expect(calculateTournamentAverageStackInBigBlinds(20_000, 100)).toBe(200);
    expect(calculateTournamentAverageStackInBigBlinds(null, 100)).toBeNull();
    expect(calculateTournamentAverageStackInBigBlinds(20_000, 0)).toBeNull();
  });

  it("calculates average M-ratio with standard and big blind antes", () => {
    const row = { ...grid[0], ante: 10 };

    expect(calculateTournamentAverageMRatio(20_000, row, 5, "standard")).toBe(
      100,
    );
    expect(calculateTournamentAverageMRatio(20_000, row, 5, "bb")).toBe(125);
    expect(
      calculateTournamentAverageMRatio(20_000, null, 5, "standard"),
    ).toBeNull();
  });

  it("calculates M-ratio from the cost of a full orbit at the table", () => {
    const row = { ...grid[0], ante: 10 };

    expect(calculateTournamentMRatio(20_000, row, 9, "standard")).toBe(
      20_000 / 240,
    );
    expect(calculateTournamentMRatio(20_000, row, 6, "standard")).toBe(
      20_000 / 210,
    );
    expect(calculateTournamentMRatio(20_000, row, 9, "bb")).toBe(125);
  });

  it("adjusts M for a short-handed table", () => {
    expect(calculateEffectiveTournamentMRatio(18, 6)).toBe(12);
    expect(calculateEffectiveTournamentMRatio(18, 9)).toBe(18);
    expect(calculateEffectiveTournamentMRatio(null, 6)).toBeNull();
    expect(calculateEffectiveTournamentMRatio(18, 10)).toBeNull();
  });

  it("classifies effective M into Harrington zones at the correct thresholds", () => {
    expect(getTournamentMZone(20)).toBe("green");
    expect(getTournamentMZone(19.99)).toBe("yellow");
    expect(getTournamentMZone(10)).toBe("yellow");
    expect(getTournamentMZone(9.99)).toBe("orange");
    expect(getTournamentMZone(6)).toBe("orange");
    expect(getTournamentMZone(5.99)).toBe("red");
    expect(getTournamentMZone(1)).toBe("red");
    expect(getTournamentMZone(0)).toBe("red");
    expect(getTournamentMZone(null)).toBeNull();
  });

  it("uses the previous blind level for statistics during a break", () => {
    expect(getTournamentStatsBlindRow(grid, 2)).toEqual(grid[1]);
    expect(getTournamentStatsBlindRow(grid, 0)).toEqual(grid[0]);
    expect(getTournamentStatsBlindRow([], 0)).toBeNull();
  });

  it("counts rebuys and detects an add-on from the participant ledger", () => {
    const player = participant("p1", [
      {
        id: "e1",
        kind: "buy-in",
        amount: 20,
        chips: 10_000,
        levelNumber: null,
        createdAt: 1,
      },
      {
        id: "e2",
        kind: "rebuy",
        amount: 20,
        chips: 10_000,
        levelNumber: 2,
        createdAt: 2,
      },
      {
        id: "e3",
        kind: "rebuy",
        amount: 20,
        chips: 10_000,
        levelNumber: 2,
        createdAt: 3,
      },
      {
        id: "e4",
        kind: "addon",
        amount: 20,
        chips: 15_000,
        levelNumber: 2,
        createdAt: 4,
      },
    ]);

    expect(getParticipantRebuyCount(player)).toBe(2);
    expect(participantHasAddon(player)).toBe(true);
    expect(canParticipantPurchaseAddon(settings, player, 2)).toBe(false);
  });

  it("keeps late registration and rebuys open through the break after the configured level", () => {
    expect(getTournamentActionAvailability(settings, 2)).toEqual({
      canRegisterLate: true,
      canRebuy: true,
      canPurchaseAddon: true,
    });
  });

  it("closes late registration and rebuys once the next level begins", () => {
    expect(getTournamentActionAvailability(settings, 3)).toEqual({
      canRegisterLate: false,
      canRebuy: false,
      canPurchaseAddon: false,
    });
  });

  it("inserts a break after an odd add-on level when needed", () => {
    const rows = ensureBreakAfterLevel(grid, 1, 7);
    expect(rows[1]).toMatchObject({
      isBreak: true,
      labelText: "Перерыв",
      duration: 7,
    });
    expect(rows[2]).toMatchObject({
      isBreak: false,
      levelNum: 2,
      labelText: "Уровень 2",
    });
    const addonSettings = {
      ...settings,
      addon: { ...settings.addon, availableDuringBreakAfterLevel: 1 },
      blindStructure: { ...settings.blindStructure, rows },
    };
    expect(
      getTournamentActionAvailability(addonSettings, 1).canPurchaseAddon,
    ).toBe(true);
  });

  it("only offers add-ons in the break immediately after the configured level", () => {
    expect(canParticipantPurchaseAddon(settings, participant("p1"), 2)).toBe(
      true,
    );
    expect(canParticipantPurchaseAddon(settings, participant("p1"), 4)).toBe(
      false,
    );
  });

  it("allows a participant to rebuy only while under their personal limit", () => {
    const oneRebuy = participant("p1", [
      {
        id: "e1",
        kind: "buy-in",
        amount: 20,
        chips: 10_000,
        levelNumber: null,
        createdAt: 1,
      },
      {
        id: "e2",
        kind: "rebuy",
        amount: 20,
        chips: 10_000,
        levelNumber: 1,
        createdAt: 2,
      },
    ]);
    const twoRebuys = participant("p2", [
      ...oneRebuy.entries,
      {
        id: "e3",
        kind: "rebuy",
        amount: 20,
        chips: 10_000,
        levelNumber: 2,
        createdAt: 3,
      },
    ]);

    expect(canParticipantRebuy(settings, oneRebuy, 2)).toBe(true);
    expect(canParticipantRebuy(settings, twoRebuys, 2)).toBe(false);
  });

  it("validates the minimum setup before a tournament can start", () => {
    expect(
      validateTournamentForStart("Домашний турнир", settings, [
        { name: "Анна" },
        { name: "Борис" },
      ]),
    ).toEqual([]);
  });

  it("reports missing players, blind levels and payout percentages", () => {
    const invalidSettings: TournamentSettings = {
      ...settings,
      blindStructure: { ...settings.blindStructure, rows: [] },
      payouts: {
        ...settings.payouts,
        rows: [
          { place: 1, percentage: 60 },
          { place: 2, percentage: 30 },
        ],
      },
    };

    const errors = validateTournamentForStart(" ", invalidSettings, [
      { name: " " },
    ]);

    expect(errors).toContain("Укажите название турнира.");
    expect(errors).toContain(
      "Для запуска необходимо зарегистрировать минимум двух игроков.",
    );
    expect(errors).toContain("У каждого игрока должно быть указано имя.");
    expect(errors).toContain(
      "Добавьте хотя бы один игровой уровень в структуру блайндов.",
    );
    expect(errors).toContain(
      "Распределение призовых мест должно составлять ровно 100%.",
    );
  });
});
