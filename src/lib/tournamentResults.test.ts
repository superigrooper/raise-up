import { describe, expect, it } from "vitest";
import {
  buildTournamentResultsCsv,
  getTournamentResultsFilename,
} from "@/lib/tournamentResults";
import type {
  TournamentParticipant,
  TournamentSession,
} from "@/types/tournament";

const NOW = Date.UTC(2026, 11, 14, 18, 0, 0);

function createParticipant(
  id: string,
  name: string,
  finishPlace: number | null,
  entries: Array<{
    kind: "buy-in" | "rebuy" | "addon";
    amount: number;
  }>,
): TournamentParticipant {
  return {
    id,
    name,
    status: finishPlace === null ? "active" : "eliminated",
    entries: entries.map((entry, index) => ({
      id: `${id}-entry-${index}`,
      kind: entry.kind,
      amount: entry.amount,
      chips: 1_000,
      levelNumber: 1,
      createdAt: NOW + index,
    })),
    registeredAt: NOW,
    eliminatedAtLevel: finishPlace === null ? null : 1,
    finishPlace,
  };
}

function createSession(
  participants: TournamentParticipant[],
): TournamentSession {
  return {
    format: "raise-up-tournament-session",
    schemaVersion: 1,
    id: "session-1",
    templateId: null,
    name: "Домашний турнир",
    status: "completed",
    settings: {
      buyIn: { price: 100, startingStack: 10_000 },
      rebuy: {
        enabled: true,
        price: 50,
        chips: 10_000,
        availableThroughLevel: null,
        maxPerPlayer: null,
      },
      addon: {
        enabled: true,
        price: 25,
        chips: 15_000,
        availableDuringBreakAfterLevel: 1,
      },
      lateRegistration: { enabled: false, availableThroughLevel: null },
      blindStructure: {
        config: {} as TournamentSession["settings"]["blindStructure"]["config"],
        customBlindValues: false,
        generationRule: {
          mode: "standard",
          levelCount: 1,
          value: 50,
          roundTo: 1,
        },
        spec: {
          schemaVersion: 1,
          ladderId: "standard",
          startBB: 2,
          allowCustomStart: false,
          levelDuration: 10,
          progression: {
            mode: "standard",
            levelCount: 1,
            value: 50,
            roundTo: 1,
          },
          levelIds: ["level-1"],
          breaks: [],
          rules: {
            sb: { mode: "half", specialCases: { 5: 2 } },
            ante: { mode: "none" },
            anteStartBB: 1,
          },
          overrides: {},
        },
        rows: [],
      },
      payouts: {
        profile: "custom",
        auto: false,
        rows: [
          { place: 1, percentage: 70 },
          { place: 2, percentage: 30 },
        ],
      },
    },
    participants,
    timer: {
      currentRowIndex: 0,
      secondsRemaining: 0,
      isPaused: true,
      updatedAt: NOW,
    },
    events: [],
    createdAt: NOW,
    updatedAt: NOW,
    startedAt: NOW,
    completedAt: NOW,
  };
}

describe("tournament results export", () => {
  it("exports places, investments, payouts and net results with Excel-friendly CSV quoting", () => {
    const session = createSession([
      createParticipant("p1", 'Анна; "А"', 2, [
        { kind: "buy-in", amount: 100 },
        { kind: "rebuy", amount: 50 },
        { kind: "addon", amount: 25 },
      ]),
      createParticipant("p2", "Борис", 1, [{ kind: "buy-in", amount: 100 }]),
    ]);

    const csv = buildTournamentResultsCsv(session);

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain(
      '"Домашний турнир";"2026-12-14T18:00:00.000Z";"275";"2";"Анна; ""А""";"1";"1";"1";"175";"82";"-93"',
    );
    expect(csv).toContain(
      '"Домашний турнир";"2026-12-14T18:00:00.000Z";"275";"1";"Борис";"1";"0";"0";"100";"193";"93"',
    );
    expect(csv.endsWith("\r\n")).toBe(true);
  });

  it("leaves place and payout empty when the tournament ended before results were determined", () => {
    const session = createSession([
      createParticipant("p1", "Анна", null, [{ kind: "buy-in", amount: 100 }]),
    ]);

    expect(buildTournamentResultsCsv(session)).toContain(
      '"Домашний турнир";"2026-12-14T18:00:00.000Z";"100";"";"Анна";"1";"0";"0";"100";"";""',
    );
  });

  it("exports ICM payouts without assigning fictional finishing places", () => {
    const session = createSession([
      createParticipant("p1", "Анна", null, [{ kind: "buy-in", amount: 100 }]),
      createParticipant("p2", "Борис", null, [{ kind: "buy-in", amount: 100 }]),
    ]);
    session.icmSettlement = {
      type: "icm",
      settledAt: NOW,
      totalPayout: 200,
      payouts: [
        { participantId: "p1", amount: 110 },
        { participantId: "p2", amount: 90 },
      ],
    };

    const csv = buildTournamentResultsCsv(session);

    expect(csv).toContain(
      '"Домашний турнир";"2026-12-14T18:00:00.000Z";"200";"ICM";"Анна";"1";"0";"0";"100";"110";"10"',
    );
    expect(csv).toContain(
      '"Домашний турнир";"2026-12-14T18:00:00.000Z";"200";"ICM";"Борис";"1";"0";"0";"100";"90";"-10"',
    );
  });

  it("escapes cells that could be interpreted as spreadsheet formulas", () => {
    const session = createSession([
      createParticipant("p1", '=HYPERLINK("https://example.com")', 1, [
        { kind: "buy-in", amount: 100 },
      ]),
    ]);

    expect(buildTournamentResultsCsv(session)).toContain(
      `"Домашний турнир";"2026-12-14T18:00:00.000Z";"100";"1";"'=HYPERLINK(""https://example.com"")";"1"`,
    );
  });

  it("creates a safe descriptive filename", () => {
    expect(getTournamentResultsFilename('Кубок / "Пятница"')).toBe(
      "Кубок-Пятница-results.csv",
    );
    expect(getTournamentResultsFilename("   ")).toBe("tournament-results.csv");
  });
});
