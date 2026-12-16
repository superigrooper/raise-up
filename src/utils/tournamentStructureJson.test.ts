import { describe, expect, it } from "vitest";
import type { TournamentConfig, TournamentRow } from "@/types/poker";
import { DEFAULT_BLIND_GENERATION_RULE } from "@/types/poker";
import { createStructureSpecFromLegacy } from "@/utils/structureSpec";
import {
  createTournamentStructureJson,
  MAX_TOURNAMENT_STRUCTURE_ROWS,
  parseTournamentStructureJson,
  TOURNAMENT_STRUCTURE_JSON_FORMAT,
  TOURNAMENT_STRUCTURE_JSON_VERSION,
} from "./tournamentStructureJson";

const config: TournamentConfig = {
  startBB: 2,
  levelDuration: 12,
  useAnte: true,
  anteMode: "standard",
  anteStartBB: 200,
  breakEvery: 3,
  breakDuration: 8,
  warningTime: 30,
};

const grid: TournamentRow[] = [
  {
    isBreak: false,
    levelNum: 1,
    labelText: "Уровень 1",
    sb: 3.5,
    bb: 7,
    ante: 0,
    duration: 12,
  },
  {
    isBreak: true,
    levelNum: "—",
    labelText: "Перерыв",
    sb: "—",
    bb: "—",
    ante: "—",
    duration: 8,
  },
  {
    isBreak: false,
    levelNum: 2,
    labelText: "Уровень 2",
    sb: 5.5,
    bb: 11,
    ante: 2,
    duration: 15,
  },
];

function createFile(overrides: Record<string, unknown> = {}) {
  const values = {
    format: TOURNAMENT_STRUCTURE_JSON_FORMAT,
    version: TOURNAMENT_STRUCTURE_JSON_VERSION,
    exportedAt: "2026-12-14T10:00:00.000Z",
    name: "Турнирная структура",
    config: { ...config },
    customBlindValues: true,
    generationRule: { ...DEFAULT_BLIND_GENERATION_RULE },
    grid: grid.map((row) => ({ ...row })),
    ...overrides,
  };
  const rows = values.grid as TournamentRow[];
  const currentConfig = values.config as TournamentConfig;
  const currentRule =
    values.generationRule as typeof DEFAULT_BLIND_GENERATION_RULE;
  const customValues = values.customBlindValues as boolean;
  const structureSpec =
    rows.some((row) => !row.isBreak) &&
    rows.filter((row) => !row.isBreak).length <= 100
      ? createStructureSpecFromLegacy({
          config: currentConfig,
          customBlindValues: customValues,
          generationRule: currentRule,
          rows,
        })
      : createStructureSpecFromLegacy({
          config,
          customBlindValues: true,
          generationRule: DEFAULT_BLIND_GENERATION_RULE,
          rows: grid,
        });

  return { ...values, structureSpec };
}

describe("tournament structure JSON", () => {
  it("exports all tournament settings and the complete custom grid", () => {
    const file = createTournamentStructureJson({
      name: "  Тестовая структура  ",
      config,
      customBlindValues: true,
      generationRule: { ...DEFAULT_BLIND_GENERATION_RULE },
      grid,
    });

    expect(file).toMatchObject({
      format: TOURNAMENT_STRUCTURE_JSON_FORMAT,
      version: TOURNAMENT_STRUCTURE_JSON_VERSION,
      name: "Тестовая структура",
      config,
      customBlindValues: true,
      generationRule: DEFAULT_BLIND_GENERATION_RULE,
      structureSpec: expect.objectContaining({
        schemaVersion: 1,
        levelIds: expect.any(Array),
        overrides: expect.any(Object),
      }),
      grid,
    });
    expect(Number.isNaN(Date.parse(file.exportedAt))).toBe(false);
  });

  it("round-trips an exported JSON file and reindexes levels", () => {
    const exported = createTournamentStructureJson({
      name: "Тестовая структура",
      config,
      customBlindValues: true,
      generationRule: { ...DEFAULT_BLIND_GENERATION_RULE },
      grid,
    });
    const imported = parseTournamentStructureJson(JSON.stringify(exported));

    expect(imported.name).toBe("Тестовая структура");
    expect(imported.config).toEqual(config);
    expect(imported.customBlindValues).toBe(true);
    expect(imported.generationRule).toEqual(DEFAULT_BLIND_GENERATION_RULE);
    expect(imported.structureSpec).toEqual(
      createStructureSpecFromLegacy({
        config,
        customBlindValues: true,
        generationRule: DEFAULT_BLIND_GENERATION_RULE,
        rows: grid,
      }),
    );
    expect(imported.grid.map((row) => row.labelText)).toEqual([
      "Уровень 1",
      "Перерыв",
      "Уровень 2",
    ]);
    expect(imported.grid.map((row) => row.bb)).toEqual([7, "—", 11]);
    expect(imported.grid.map((row) => row.sb)).toEqual([3.5, "—", 5.5]);
    expect(imported.grid.map((row) => row.duration)).toEqual([12, 8, 15]);
  });

  it("normalizes legacy v2 labels and derives small blinds from imported big blinds", () => {
    const file = createFile({
      version: 2,
      grid: [
        {
          isBreak: false,
          levelNum: 99,
          labelText: "Чужое имя",
          sb: 999,
          bb: 10,
          ante: 1,
          duration: 20,
        },
      ],
    });

    const imported = parseTournamentStructureJson(JSON.stringify(file));

    expect(imported.grid[0]).toEqual({
      isBreak: false,
      levelNum: 1,
      labelText: "Уровень 1",
      sb: 5,
      bb: 10,
      ante: 1,
      duration: 20,
    });
  });

  it("accepts standard blind values when custom mode is disabled", () => {
    const file = createFile({
      customBlindValues: false,
      config: { ...config, startBB: 5, anteStartBB: 200 },
      grid: [
        {
          isBreak: false,
          levelNum: 1,
          labelText: "Уровень 1",
          sb: 2,
          bb: 5,
          ante: 0,
          duration: 15,
        },
      ],
    });

    expect(parseTournamentStructureJson(JSON.stringify(file)).grid[0].bb).toBe(
      5,
    );
  });

  it("imports version 1 and 2 files and reconstructs their structure spec", () => {
    const legacyV1 = createFile({ version: 1 });
    delete (legacyV1 as Record<string, unknown>).generationRule;
    const legacyV2 = createFile({ version: 2 });
    delete (legacyV2 as Record<string, unknown>).structureSpec;

    const importedV1 = parseTournamentStructureJson(JSON.stringify(legacyV1));
    const importedV2 = parseTournamentStructureJson(JSON.stringify(legacyV2));

    expect(importedV1.generationRule).toEqual(DEFAULT_BLIND_GENERATION_RULE);
    expect(importedV1.structureSpec.levelIds).toHaveLength(2);
    expect(importedV2.structureSpec.levelIds).toHaveLength(2);
  });

  it("preserves non-half small blinds and custom break labels in version 3", () => {
    const customRows = [
      { ...grid[0], labelText: "Opening", sb: 3, bb: 7 },
      { ...grid[1], labelText: "Dinner break" },
      { ...grid[2], labelText: "Late level", sb: 7, bb: 11 },
    ];
    const structureSpec = createStructureSpecFromLegacy({
      config,
      customBlindValues: true,
      generationRule: DEFAULT_BLIND_GENERATION_RULE,
      rows: customRows,
    });
    const exported = createTournamentStructureJson({
      name: "Нестандартные SB",
      config,
      customBlindValues: true,
      generationRule: DEFAULT_BLIND_GENERATION_RULE,
      structureSpec,
      grid: customRows,
    });
    const imported = parseTournamentStructureJson(JSON.stringify(exported));

    expect(imported.grid.map((row) => row.sb)).toEqual([3, "—", 7]);
    expect(imported.grid.map((row) => row.bb)).toEqual([7, "—", 11]);
    expect(imported.grid.map((row) => row.labelText)).toEqual([
      "Opening",
      "Dinner break",
      "Late level",
    ]);
    expect(imported.structureSpec.overrides).toEqual(structureSpec.overrides);
  });

  it("rejects malformed JSON and unexpected file formats", () => {
    expect(() => parseTournamentStructureJson("{broken")).toThrow(
      "некорректный JSON",
    );
    expect(() =>
      parseTournamentStructureJson(
        JSON.stringify(createFile({ format: "other" })),
      ),
    ).toThrow("Это не JSON-файл");
  });

  it("rejects unsupported format versions", () => {
    expect(() =>
      parseTournamentStructureJson(JSON.stringify(createFile({ version: 4 }))),
    ).toThrow("Версия JSON-файла не поддерживается");
  });

  it("rejects fractional, out-of-range, or incorrectly typed settings", () => {
    const invalidConfigs = [
      { ...config, startBB: 2.5 },
      { ...config, levelDuration: 0 },
      { ...config, breakEvery: 0 },
      { ...config, useAnte: "true" },
      { ...config, anteMode: "unknown" },
    ];

    for (const invalidConfig of invalidConfigs) {
      expect(() =>
        parseTournamentStructureJson(
          JSON.stringify(createFile({ config: invalidConfig })),
        ),
      ).toThrow();
    }
  });

  it("rejects non-standard blind values when custom mode is disabled", () => {
    const file = createFile({
      customBlindValues: false,
      config: { ...config, startBB: 5 },
      grid: [
        {
          isBreak: false,
          levelNum: 1,
          labelText: "Уровень 1",
          sb: 3.5,
          bb: 7,
          ante: 0,
          duration: 15,
        },
      ],
    });

    expect(() => parseTournamentStructureJson(JSON.stringify(file))).toThrow(
      "нестандартный ББ",
    );
  });

  it("rejects invalid rows and empty game grids", () => {
    const invalidDuration = createFile({
      grid: [{ isBreak: false, bb: 10, ante: 0, duration: 1.5 }],
    });
    const noGameLevels = createFile({
      grid: [{ isBreak: true, duration: 10 }],
    });

    expect(() =>
      parseTournamentStructureJson(JSON.stringify(invalidDuration)),
    ).toThrow("Длительность блока");
    expect(() =>
      parseTournamentStructureJson(JSON.stringify(noGameLevels)),
    ).toThrow("хотя бы один игровой уровень");
  });

  it("rejects grids with too many blocks", () => {
    const oversizedGrid = Array.from(
      { length: MAX_TOURNAMENT_STRUCTURE_ROWS + 1 },
      (_, index) => ({
        isBreak: false,
        levelNum: index + 1,
        labelText: `Уровень ${index + 1}`,
        sb: 1,
        bb: 2,
        ante: 0,
        duration: 10,
      }),
    );

    expect(() =>
      parseTournamentStructureJson(
        JSON.stringify(createFile({ grid: oversizedGrid })),
      ),
    ).toThrow("слишком много блоков");
  });

  it("rejects empty or oversized names", () => {
    expect(() =>
      parseTournamentStructureJson(JSON.stringify(createFile({ name: " " }))),
    ).toThrow("Название структуры");
    expect(() =>
      parseTournamentStructureJson(
        JSON.stringify(createFile({ name: "x".repeat(51) })),
      ),
    ).toThrow("Название структуры");
  });

  it("rejects a JSON payload larger than the parser limit", () => {
    expect(() => parseTournamentStructureJson(" ".repeat(512_001))).toThrow(
      "слишком большой",
    );
  });
});
