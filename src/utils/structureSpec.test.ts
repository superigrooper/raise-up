import { describe, expect, it } from "vitest";
import type { TournamentConfig, TournamentRow } from "@/types/poker";
import { DEFAULT_BLIND_GENERATION_RULE } from "@/types/poker";
import generateBlindsGrid from "@/utils/generateBlindsGrid";
import {
  createStructureSpecFromLegacy,
  generateRowsFromStructureSpec,
  insertStructureBreak,
  insertStructureLevel,
  normalizeStructureSpec,
  removeStructureBreak,
  removeStructureLevel,
  updateStructureSpecFromConfig,
} from "./structureSpec";

const config: TournamentConfig = {
  startBB: 2,
  levelDuration: 15,
  useAnte: true,
  anteMode: "bb",
  anteStartBB: 10,
  breakEvery: 2,
  breakDuration: 7,
  warningTime: 30,
};

describe("StructureSpec", () => {
  it("converts a legacy grid into independent levels, breaks and overrides", () => {
    const legacyRows: TournamentRow[] = [
      {
        isBreak: false,
        levelNum: 1,
        labelText: "Уровень 1",
        sb: 3,
        bb: 7,
        ante: 0,
        duration: 12,
      },
      {
        isBreak: true,
        levelNum: "—",
        labelText: "Обед",
        sb: "—",
        bb: "—",
        ante: "—",
        duration: 25,
      },
      {
        isBreak: false,
        levelNum: 2,
        labelText: "Уровень 2",
        sb: 6,
        bb: 12,
        ante: 12,
        duration: 15,
      },
    ];
    const spec = createStructureSpecFromLegacy({
      config,
      customBlindValues: true,
      generationRule: { ...DEFAULT_BLIND_GENERATION_RULE, levelCount: 2 },
      rows: legacyRows,
    });

    expect(spec.levelIds).toHaveLength(2);
    expect(spec.breaks).toEqual([
      {
        id: "break-1",
        afterLevelId: spec.levelIds[0],
        duration: 25,
        labelText: "Обед",
      },
    ]);
    expect(spec.overrides[spec.levelIds[0]]).toMatchObject({
      sb: 3,
      bb: 7,
      duration: 12,
    });
    expect(generateRowsFromStructureSpec(spec)).toEqual(legacyRows);
  });

  it("round-trips an ordinary generated grid without unnecessary overrides", () => {
    const grid = generateBlindsGrid(config, false, {
      ...DEFAULT_BLIND_GENERATION_RULE,
      levelCount: 4,
    }).tempGrid;
    const spec = createStructureSpecFromLegacy({
      config,
      customBlindValues: false,
      generationRule: { ...DEFAULT_BLIND_GENERATION_RULE, levelCount: 4 },
      rows: grid,
    });

    expect(spec.overrides).toEqual({});
    expect(generateRowsFromStructureSpec(spec)).toEqual(grid);
  });

  it("preserves stable level and break IDs when updating existing rows", () => {
    const rows = generateBlindsGrid(config).tempGrid;
    const original = createStructureSpecFromLegacy({
      config,
      customBlindValues: false,
      generationRule: DEFAULT_BLIND_GENERATION_RULE,
      rows,
    });
    const updatedGrid = rows.map((row) => ({ ...row }));
    updatedGrid[0] = { ...updatedGrid[0], bb: 7, sb: 3.5 };
    const updated = createStructureSpecFromLegacy({
      config,
      customBlindValues: true,
      generationRule: DEFAULT_BLIND_GENERATION_RULE,
      rows: updatedGrid,
      existingSpec: original,
    });

    expect(updated.levelIds).toEqual(original.levelIds);
    expect(updated.breaks.map((item) => item.id)).toEqual(
      original.breaks.map((item) => item.id),
    );
    expect(generateRowsFromStructureSpec(updated)).toEqual(updatedGrid);
  });

  it("preserves custom blind rules while synchronizing edited row values", () => {
    const rows = generateBlindsGrid(config, false, {
      ...DEFAULT_BLIND_GENERATION_RULE,
      levelCount: 2,
    }).tempGrid;
    const original = createStructureSpecFromLegacy({
      config,
      customBlindValues: false,
      generationRule: { ...DEFAULT_BLIND_GENERATION_RULE, levelCount: 2 },
      rows,
    });
    const customSpec = {
      ...original,
      rules: {
        ...original.rules,
        sb: { mode: "ratio" as const, value: 0.4 },
        ante: { mode: "percent" as const, value: 12.5 },
        anteStartBB: 2,
      },
    };
    const editedRows = generateRowsFromStructureSpec(customSpec).map(
      (row, i) =>
        i === 0 && !row.isBreak ? { ...row, labelText: "Opening level" } : row,
    );
    const synchronized = createStructureSpecFromLegacy({
      config,
      customBlindValues: false,
      generationRule: { ...DEFAULT_BLIND_GENERATION_RULE, levelCount: 2 },
      rows: editedRows,
      existingSpec: customSpec,
    });

    expect(synchronized.rules).toEqual(customSpec.rules);
    expect(generateRowsFromStructureSpec(synchronized)[0].sb).toBe(0.8);
    expect(generateRowsFromStructureSpec(synchronized)[0].ante).toBe(1);
    expect(synchronized.overrides[synchronized.levelIds[0]].labelText).toBe(
      "Opening level",
    );
  });

  it("updates only break duration without moving or renaming custom breaks", () => {
    const rows = generateBlindsGrid({ ...config, breakEvery: 0 }, true, {
      ...DEFAULT_BLIND_GENERATION_RULE,
      levelCount: 2,
    }).tempGrid;
    const spec = createStructureSpecFromLegacy({
      config: { ...config, breakEvery: 0 },
      customBlindValues: true,
      generationRule: { ...DEFAULT_BLIND_GENERATION_RULE, levelCount: 2 },
      rows: [
        rows[0],
        {
          isBreak: true,
          levelNum: "—",
          labelText: "Lunch",
          sb: "—",
          bb: "—",
          ante: "—",
          duration: 30,
        },
        rows[1],
      ],
    });
    const updated = updateStructureSpecFromConfig(
      spec,
      { ...config, breakEvery: 0 },
      { ...config, breakEvery: 0, breakDuration: 15 },
    );

    expect(updated.breaks).toEqual([
      {
        ...spec.breaks[0],
        duration: 15,
        labelText: "Lunch",
        afterLevelId: spec.levelIds[0],
      },
    ]);
  });

  it("can insert and remove level and break IDs without reassigning the others", () => {
    const rows = generateBlindsGrid(config).tempGrid;
    const original = createStructureSpecFromLegacy({
      config,
      customBlindValues: false,
      generationRule: DEFAULT_BLIND_GENERATION_RULE,
      rows,
    });
    const insertedLevel = insertStructureLevel(original, 1);
    expect(insertedLevel.levelIds[0]).toBe(original.levelIds[0]);
    expect(insertedLevel.levelIds[2]).toBe(original.levelIds[1]);
    const removedLevel = removeStructureLevel(insertedLevel, 1);
    expect(removedLevel.levelIds).toEqual(original.levelIds);

    const insertedBreak = insertStructureBreak(
      original,
      0,
      original.levelIds[0],
      5,
    );
    expect(insertedBreak.breaks[1].id).toBe(original.breaks[0].id);
    const removedBreak = removeStructureBreak(insertedBreak, 0);
    expect(removedBreak.breaks).toEqual(original.breaks);
  });

  it("updates generation settings while preserving manual overrides and level IDs", () => {
    const rows = generateBlindsGrid(config, false, {
      ...DEFAULT_BLIND_GENERATION_RULE,
      levelCount: 4,
    }).tempGrid;
    const original = createStructureSpecFromLegacy({
      config,
      customBlindValues: false,
      generationRule: { ...DEFAULT_BLIND_GENERATION_RULE, levelCount: 4 },
      rows,
    });
    const manual = {
      ...original,
      overrides: {
        [original.levelIds[1]]: { bb: 77, sb: 33.5 },
      },
    };
    const nextConfig = { ...config, startBB: 5, levelDuration: 20 };
    const updated = updateStructureSpecFromConfig(manual, config, nextConfig);
    const result = generateRowsFromStructureSpec(updated);

    expect(updated.levelIds).toEqual(original.levelIds);
    expect(result[0].bb).toBe(5);
    expect(result[1].bb).toBe(77);
    expect(result[1].sb).toBe(33.5);
    expect(result[0].duration).toBe(20);
  });

  it("validates a serialized spec and rejects orphaned override IDs", () => {
    const rows = generateBlindsGrid(config).tempGrid;
    const spec = createStructureSpecFromLegacy({
      config,
      customBlindValues: false,
      generationRule: DEFAULT_BLIND_GENERATION_RULE,
      rows,
    });

    expect(normalizeStructureSpec(JSON.parse(JSON.stringify(spec)))).toEqual(
      spec,
    );
    expect(
      normalizeStructureSpec({
        ...spec,
        overrides: { missing: { bb: 10 } },
      }),
    ).toBeNull();
  });


  it("derives SB and ante from an overridden BB without freezing derived values", () => {
    const generationRule = {
      ...DEFAULT_BLIND_GENERATION_RULE,
      levelCount: 2,
    };
    const generatedRows = generateBlindsGrid(
      config,
      false,
      generationRule,
    ).tempGrid;
    const changedRows = generatedRows.map((row, index) =>
      index === 0 ? { ...row, bb: 20, sb: 10, ante: 20 } : row,
    );
    const spec = createStructureSpecFromLegacy({
      config,
      customBlindValues: false,
      generationRule,
      rows: changedRows,
    });

    expect(spec.overrides[spec.levelIds[0]]).toEqual({ bb: 20 });
    expect(generateRowsFromStructureSpec(spec)[0]).toMatchObject({
      sb: 10,
      bb: 20,
      ante: 20,
    });
  });

  it("keeps an independently overridden small blind when the big blind changes", () => {
    const generationRule = {
      ...DEFAULT_BLIND_GENERATION_RULE,
      levelCount: 2,
    };
    const generatedRows = generateBlindsGrid(
      config,
      false,
      generationRule,
    ).tempGrid;
    const changedRows = generatedRows.map((row, index) =>
      index === 0 ? { ...row, bb: 20, sb: 7.5, ante: 20 } : row,
    );
    const spec = createStructureSpecFromLegacy({
      config,
      customBlindValues: false,
      generationRule,
      rows: changedRows,
    });

    expect(spec.overrides[spec.levelIds[0]]).toEqual({
      sb: 7.5,
      bb: 20,
    });
    expect(generateRowsFromStructureSpec(spec)[0]).toMatchObject({
      sb: 7.5,
      bb: 20,
      ante: 20,
    });
  });

  it("recalculates rule-derived SB and ante using the overridden BB", () => {
    const generationRule = {
      ...DEFAULT_BLIND_GENERATION_RULE,
      levelCount: 2,
    };
    const generatedRows = generateBlindsGrid(
      config,
      false,
      generationRule,
    ).tempGrid;
    const spec = createStructureSpecFromLegacy({
      config,
      customBlindValues: false,
      generationRule,
      rows: generatedRows,
    });
    const updatedSpec = {
      ...spec,
      overrides: {
        [spec.levelIds[0]]: { bb: 20 },
      },
    };

    expect(generateRowsFromStructureSpec(updatedSpec)[0]).toMatchObject({
      bb: 20,
      sb: 10,
      ante: 20,
    });
  });

  it("handles breaks before the first level and multiple breaks after a level", () => {
    const grid = generateBlindsGrid({ ...config, breakEvery: 0 }, true, {
      ...DEFAULT_BLIND_GENERATION_RULE,
      levelCount: 2,
    }).tempGrid;
    const first = grid[0];
    const second = grid[1];
    const customRows = [
      {
        isBreak: true as const,
        levelNum: "—" as const,
        labelText: "Перед стартом",
        sb: "—" as const,
        bb: "—" as const,
        ante: "—" as const,
        duration: 3,
      },
      first,
      {
        isBreak: true as const,
        levelNum: "—" as const,
        labelText: "Короткий",
        sb: "—" as const,
        bb: "—" as const,
        ante: "—" as const,
        duration: 2,
      },
      {
        isBreak: true as const,
        levelNum: "—" as const,
        labelText: "Длинный",
        sb: "—" as const,
        bb: "—" as const,
        ante: "—" as const,
        duration: 8,
      },
      second,
    ];
    const spec = createStructureSpecFromLegacy({
      config: { ...config, breakEvery: 0 },
      customBlindValues: true,
      generationRule: { ...DEFAULT_BLIND_GENERATION_RULE, levelCount: 2 },
      rows: customRows,
    });

    expect(generateRowsFromStructureSpec(spec)).toEqual(customRows);
  });
});
