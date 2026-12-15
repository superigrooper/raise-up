import { describe, expect, it } from "vitest";
import {
  calculateTournamentAverageStack,
  calculateTournamentChipTotal,
  calculateTournamentPrizePool,
  canParticipantPurchaseAddon,
  canParticipantRebuy,
  ensureBreakAfterLevel,
  getParticipantRebuyCount,
  getTournamentActionAvailability,
  participantHasAddon,
  validateTournamentForStart,
} from "@/lib/tournamentModel";
import type { TournamentRow } from "@/types/poker";
import type {
  TournamentParticipant,
  TournamentSettings,
} from "@/types/tournament";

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
