import { describe, expect, it } from "vitest";
import { defaultPresets } from "@/db/presets";
import type {
  SavedTournamentPreset,
  Theme,
  TournamentConfig,
  TournamentRow,
} from "@/types/poker";
import { createStructureSpecFromLegacy } from "@/utils/structureSpec";
import migratePokerStore from "./migratePokerStore";

const DEFAULT_THEME: Theme = "light";

function createGrid(): TournamentRow[] {
  return [
    {
      isBreak: false,
      levelNum: 1,
      labelText: "Уровень 1",
      sb: 5,
      bb: 10,
      ante: 0,
      duration: 12,
    },
    {
      isBreak: false,
      levelNum: 2,
      labelText: "Уровень 2",
      sb: 10,
      bb: 20,
      ante: 2,
      duration: 12,
    },
  ];
}

function createConfig(): TournamentConfig {
  return {
    startBB: 25,
    levelDuration: 12,
    useAnte: true,
    anteMode: "bb",
    anteStartBB: 50,
    breakEvery: 3,
    breakDuration: 7,
    warningTime: 20,
  };
}

describe("migratePokerStore", () => {
  it("preserves the complete version 12 tournament and user presets", () => {
    const grid = createGrid();
    const config = createConfig();
    const customPreset: SavedTournamentPreset = {
      id: "user-legacy",
      name: "Сохранённая структура",
      config,
      grid,
      customBlindValues: true,
      generationRule: {
        mode: "standard",
        levelCount: 45,
        value: 50,
        roundTo: 1,
      },
    };

    const migrated = migratePokerStore(
      {
        config,
        activePresetId: "user:user-legacy",
        customPresets: [customPreset],
        customBlindValues: true,
        theme: "navy",
        grid,
        isCustomGrid: true,
        currentIndex: 1,
        secondsLeft: 247,
        isPaused: false,
        timerUpdatedAt: 123_456,
      },
      12,
      DEFAULT_THEME,
      999_999,
    );

    const expectedStructureSpec = createStructureSpecFromLegacy({
      config,
      customBlindValues: true,
      generationRule: customPreset.generationRule,
      rows: grid,
    });

    expect(migrated).toEqual({
      config,
      activePresetId: "user:user-legacy",
      customPresets: [
        { ...customPreset, structureSpec: expectedStructureSpec },
      ],
      customBlindValues: true,
      theme: "navy",
      grid,
      isCustomGrid: true,
      currentIndex: 1,
      secondsLeft: 247,
      isPaused: false,
      timerUpdatedAt: 123_456,
    });
  });

  it("fills in missing fields in a partially populated version 12 record", () => {
    const migrated = migratePokerStore(
      { config: { startBB: 10 } },
      12,
      "navy",
      777,
    );

    expect(migrated).toMatchObject({
      config: {
        ...defaultPresets[0].config,
        startBB: 10,
      },
      activePresetId: defaultPresets[0].id,
      customPresets: [],
      customBlindValues: false,
      theme: "navy",
      grid: [],
      isCustomGrid: false,
      currentIndex: 0,
      secondsLeft: defaultPresets[0].config.levelDuration * 60,
      isPaused: true,
      timerUpdatedAt: 777,
    });
  });

  it("resets retired schemas while preserving the saved theme", () => {
    const migrated = migratePokerStore(
      {
        config: createConfig(),
        activePresetId: "retired-horse-preset",
        customPresets: [{ id: "old-preset" }],
        customBlindValues: true,
        theme: "navy",
        grid: createGrid(),
        isCustomGrid: true,
        currentIndex: 1,
        secondsLeft: 247,
        isPaused: false,
        timerUpdatedAt: 123_456,
      },
      11,
      DEFAULT_THEME,
      555,
    );

    expect(migrated).toEqual({
      config: { ...defaultPresets[0].config },
      activePresetId: defaultPresets[0].id,
      customPresets: [],
      customBlindValues: false,
      theme: "navy",
      grid: [],
      isCustomGrid: false,
      currentIndex: 0,
      secondsLeft: defaultPresets[0].config.levelDuration * 60,
      isPaused: true,
      timerUpdatedAt: 555,
    });
  });

  it("handles a null persisted record without throwing", () => {
    expect(migratePokerStore(null, 12, DEFAULT_THEME, 888)).toMatchObject({
      config: { ...defaultPresets[0].config },
      activePresetId: defaultPresets[0].id,
      customPresets: [],
      grid: [],
      currentIndex: 0,
      isPaused: true,
      timerUpdatedAt: 888,
      theme: DEFAULT_THEME,
    });
  });
});
