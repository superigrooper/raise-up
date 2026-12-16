import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultPresets } from "@/db/presets";
import type {
  SavedTournamentPreset,
  TournamentConfig,
  TournamentRow,
} from "@/types/poker";
import { usePokerStore } from "./usePokerStore";

const persistStorageMock = vi.hoisted(() => ({
  getItem: vi.fn<
    () => { state: Record<string, unknown>; version: number } | null
  >(() => null),
  setItem: vi.fn(),
  removeItem: vi.fn(),
}));

vi.mock("@/utils/createSafeJSONStorage", () => ({
  default: (shouldPersist: () => boolean) => ({
    ...persistStorageMock,
    setItem: (name: string, value: unknown) => {
      if (shouldPersist()) persistStorageMock.setItem(name, value);
    },
  }),
}));

const NOW = new Date("2026-12-11T10:00:00.000Z");

function createGrid(): TournamentRow[] {
  return [
    {
      isBreak: false,
      levelNum: 1,
      labelText: "Уровень 1",
      sb: 1,
      bb: 2,
      ante: 0,
      duration: 1,
    },
    {
      isBreak: true,
      levelNum: "—",
      labelText: "Перерыв",
      sb: "—",
      bb: "—",
      ante: "—",
      duration: 5,
    },
    {
      isBreak: false,
      levelNum: 2,
      labelText: "Уровень 2",
      sb: 2,
      bb: 5,
      ante: 0,
      duration: 2,
    },
  ];
}

function createConfig(
  overrides: Partial<TournamentConfig> = {},
): TournamentConfig {
  return {
    ...defaultPresets[0].config,
    ...overrides,
  };
}

function createSavedPreset(
  overrides: Partial<SavedTournamentPreset> = {},
): SavedTournamentPreset {
  return {
    id: "user-test",
    name: "Моя структура",
    config: createConfig({ startBB: 10, levelDuration: 4 }),
    grid: createGrid(),
    customBlindValues: true,
    generationRule: {
      mode: "standard",
      levelCount: 45,
      value: 50,
      roundTo: 1,
    },
    ...overrides,
  };
}

function resetStore() {
  const initial = usePokerStore.getInitialState();

  usePokerStore.setState(
    {
      ...initial,
      config: { ...defaultPresets[0].config },
      presets: defaultPresets,
      customPresets: [],
      customBlindValues: false,
      activePresetId: defaultPresets[0].id,
      grid: [],
      isCustomGrid: false,
      currentIndex: 0,
      secondsLeft: defaultPresets[0].config.levelDuration * 60,
      isPaused: true,
      timerUpdatedAt: 0,
      theme: "light",
      _hasHydrated: false,
      _themeSelectedManually: false,
    },
    true,
  );
  usePokerStore.getState().setHasHydrated(false);
  persistStorageMock.setItem.mockClear();
  persistStorageMock.removeItem.mockClear();
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  resetStore();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("usePokerStore — configuration and presets", () => {
  it("changes configuration without rebuilding or resetting the active timer", () => {
    const grid = createGrid();
    usePokerStore.setState({
      grid,
      currentIndex: 1,
      secondsLeft: 123,
      isPaused: false,
      timerUpdatedAt: NOW.getTime() - 2_000,
    });

    usePokerStore.getState().setConfigValue("startBB", 25);

    const state = usePokerStore.getState();
    expect(state.config.startBB).toBe(25);
    expect(state.activePresetId).toBe("custom");
    expect(state.isCustomGrid).toBe(false);
    expect(state.grid).toEqual(grid);
    expect(state.currentIndex).toBe(1);
    expect(state.secondsLeft).toBe(123);
    expect(state.isPaused).toBe(false);
  });

  it("selects a built-in preset and builds its tournament grid", () => {
    usePokerStore.setState({ customBlindValues: true });

    usePokerStore.getState().selectPreset("turbo");

    const state = usePokerStore.getState();
    expect(state.activePresetId).toBe("turbo");
    expect(state.config).toEqual(
      defaultPresets.find((preset) => preset.id === "turbo")?.config,
    );
    expect(state.customBlindValues).toBe(false);
    expect(state.isCustomGrid).toBe(false);
    expect(state.grid[0]).toMatchObject({
      isBreak: false,
      levelNum: 1,
      bb: 10,
      duration: 10,
    });
    expect(state.currentIndex).toBe(0);
    expect(state.secondsLeft).toBe(600);
    expect(state.isPaused).toBe(true);
    expect(state.timerUpdatedAt).toBe(NOW.getTime());
  });

  it("does not change state when an unknown built-in preset is selected", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const before = usePokerStore.getState();

    usePokerStore.getState().selectPreset("missing-preset");

    expect(usePokerStore.getState()).toBe(before);
    expect(warn).toHaveBeenCalledWith(
      '[usePokerStore] Пресет с id="missing-preset" не найден',
    );
  });

  it("saves a trimmed user preset as a deep copy with reindexed rows", () => {
    const inputGrid = createGrid();
    usePokerStore.getState().setConfigValue("startBB", 25);
    usePokerStore.getState().setCustomBlindValues(true);

    usePokerStore.getState().saveUserPreset("  Моя структура  ", inputGrid);

    const saved = usePokerStore.getState().customPresets[0];
    expect(saved).toMatchObject({
      name: "Моя структура",
      config: { startBB: 25 },
      customBlindValues: true,
      grid: [
        { isBreak: false, levelNum: 1, labelText: "Уровень 1" },
        { isBreak: true, levelNum: "—", labelText: "Перерыв" },
        { isBreak: false, levelNum: 2, labelText: "Уровень 2" },
      ],
    });
    expect(saved.id).toMatch(/^user-/);

    inputGrid[0].bb = 999;
    inputGrid.pop();
    expect(saved.grid).toHaveLength(3);
    expect(saved.grid[0].bb).toBe(2);
  });

  it("ignores an empty or whitespace-only user preset name", () => {
    usePokerStore.getState().saveUserPreset("   ", createGrid());

    expect(usePokerStore.getState().customPresets).toEqual([]);
  });

  it("selects a user preset and restores its exact configuration and grid", () => {
    const preset = createSavedPreset();
    usePokerStore.setState({
      customPresets: [preset],
      currentIndex: 2,
      secondsLeft: 9,
      isPaused: false,
    });

    usePokerStore.getState().selectUserPreset(preset.id);

    const state = usePokerStore.getState();
    expect(state.config).toEqual(preset.config);
    expect(state.customBlindValues).toBe(true);
    expect(state.activePresetId).toBe("user:user-test");
    expect(state.grid).toEqual(preset.grid);
    expect(state.isCustomGrid).toBe(true);
    expect(state.currentIndex).toBe(0);
    expect(state.secondsLeft).toBe(60);
    expect(state.isPaused).toBe(true);
    expect(state.timerUpdatedAt).toBe(NOW.getTime());
  });

  it("ignores a user preset ID that does not exist", () => {
    const before = usePokerStore.getState();

    usePokerStore.getState().selectUserPreset("missing");

    expect(usePokerStore.getState()).toBe(before);
  });

  it("renames a user preset with trimmed text and ignores empty names", () => {
    usePokerStore.setState({ customPresets: [createSavedPreset()] });

    usePokerStore.getState().renameUserPreset("user-test", "  Новое имя  ");
    expect(usePokerStore.getState().customPresets[0].name).toBe("Новое имя");

    usePokerStore.getState().renameUserPreset("user-test", "   ");
    expect(usePokerStore.getState().customPresets[0].name).toBe("Новое имя");
  });

  it("deletes an active user preset without discarding the loaded grid", () => {
    const preset = createSavedPreset();
    usePokerStore.setState({
      customPresets: [preset],
      activePresetId: "user:user-test",
      grid: preset.grid,
      isCustomGrid: true,
    });

    usePokerStore.getState().deleteUserPreset(preset.id);

    const state = usePokerStore.getState();
    expect(state.customPresets).toEqual([]);
    expect(state.activePresetId).toBe("custom");
    expect(state.grid).toEqual(preset.grid);
    expect(state.isCustomGrid).toBe(true);
  });

  it("keeps the active preset when deleting a different user preset", () => {
    usePokerStore.setState({
      customPresets: [
        createSavedPreset(),
        createSavedPreset({ id: "user-second", name: "Вторая" }),
      ],
      activePresetId: "regular",
    });

    usePokerStore.getState().deleteUserPreset("user-test");

    expect(
      usePokerStore.getState().customPresets.map((preset) => preset.id),
    ).toEqual(["user-second"]);
    expect(usePokerStore.getState().activePresetId).toBe("regular");
  });

  it("toggles custom blind values without changing other timer state", () => {
    const grid = createGrid();
    usePokerStore.setState({
      grid,
      currentIndex: 2,
      secondsLeft: 42,
      isPaused: false,
    });

    usePokerStore.getState().setCustomBlindValues(true);

    expect(usePokerStore.getState().customBlindValues).toBe(true);
    expect(usePokerStore.getState().grid).toEqual(grid);
    expect(usePokerStore.getState().currentIndex).toBe(2);
    expect(usePokerStore.getState().secondsLeft).toBe(42);
    expect(usePokerStore.getState().isPaused).toBe(false);
  });
});

describe("usePokerStore — timer state", () => {
  it("rebuilds the calculated grid and resets the timer to its first row", () => {
    usePokerStore.setState({
      config: createConfig({ startBB: 25, levelDuration: 7 }),
      currentIndex: 2,
      secondsLeft: 17,
      isPaused: false,
    });

    usePokerStore.getState().buildTournament();

    const state = usePokerStore.getState();
    expect(state.grid[0]).toMatchObject({ levelNum: 1, bb: 40, duration: 7 });
    expect(state.currentIndex).toBe(0);
    expect(state.secondsLeft).toBe(420);
    expect(state.isPaused).toBe(true);
    expect(state.timerUpdatedAt).toBe(NOW.getTime());
  });

  it("restarts an existing manual grid instead of regenerating it", () => {
    const grid = createGrid();
    usePokerStore.setState({
      grid,
      isCustomGrid: true,
      currentIndex: 2,
      secondsLeft: 17,
      isPaused: false,
    });

    usePokerStore.getState().buildTournament();

    expect(usePokerStore.getState().grid).toEqual(grid);
    expect(usePokerStore.getState().currentIndex).toBe(0);
    expect(usePokerStore.getState().secondsLeft).toBe(60);
    expect(usePokerStore.getState().isPaused).toBe(true);
  });

  it("subtracts elapsed whole seconds when pausing", () => {
    usePokerStore.setState({
      secondsLeft: 100,
      isPaused: false,
      timerUpdatedAt: NOW.getTime() - 2_900,
    });

    usePokerStore.getState().setIsPaused(true);

    expect(usePokerStore.getState().isPaused).toBe(true);
    expect(usePokerStore.getState().secondsLeft).toBe(98);
    expect(usePokerStore.getState().timerUpdatedAt).toBe(NOW.getTime());
  });

  it("does not subtract time when the timer has no previous timestamp", () => {
    usePokerStore.setState({
      secondsLeft: 40,
      isPaused: false,
      timerUpdatedAt: 0,
    });

    usePokerStore.getState().setIsPaused(true);

    expect(usePokerStore.getState().secondsLeft).toBe(40);
    expect(usePokerStore.getState().timerUpdatedAt).toBe(NOW.getTime());
  });

  it("does not change state when asked to set the current pause state", () => {
    usePokerStore.setState({
      isPaused: false,
      timerUpdatedAt: NOW.getTime() - 5_000,
    });
    const before = usePokerStore.getState();

    usePokerStore.getState().setIsPaused(false);

    expect(usePokerStore.getState()).toBe(before);
  });

  it("updates seconds with either a value or an updater function", () => {
    usePokerStore.getState().setSecondsLeft(90);
    expect(usePokerStore.getState().secondsLeft).toBe(90);

    usePokerStore.getState().setSecondsLeft((previous) => previous - 7);
    expect(usePokerStore.getState().secondsLeft).toBe(83);
    expect(usePokerStore.getState().timerUpdatedAt).toBe(NOW.getTime());
  });

  it("advances to the next row and stops at the end of the grid", () => {
    usePokerStore.setState({
      grid: createGrid(),
      currentIndex: 0,
      secondsLeft: 12,
      isPaused: false,
    });

    usePokerStore.getState().nextLevel();
    expect(usePokerStore.getState().currentIndex).toBe(1);
    expect(usePokerStore.getState().secondsLeft).toBe(300);

    usePokerStore.getState().nextLevel();
    expect(usePokerStore.getState().currentIndex).toBe(2);
    expect(usePokerStore.getState().secondsLeft).toBe(120);

    usePokerStore.getState().nextLevel();
    expect(usePokerStore.getState().currentIndex).toBe(2);
    expect(usePokerStore.getState().secondsLeft).toBe(0);
    expect(usePokerStore.getState().isPaused).toBe(true);
    expect(usePokerStore.getState().timerUpdatedAt).toBe(NOW.getTime());
  });

  it("returns to the previous row, including a break, while preserving timer state", () => {
    usePokerStore.setState({
      grid: createGrid(),
      currentIndex: 2,
      secondsLeft: 75,
      isPaused: false,
      timerUpdatedAt: NOW.getTime() - 10_000,
    });

    usePokerStore.getState().previousLevel();

    expect(usePokerStore.getState()).toMatchObject({
      currentIndex: 1,
      secondsLeft: 300,
      isPaused: false,
      timerUpdatedAt: NOW.getTime(),
    });

    usePokerStore.getState().previousLevel();

    expect(usePokerStore.getState()).toMatchObject({
      currentIndex: 0,
      secondsLeft: 60,
      isPaused: false,
      timerUpdatedAt: NOW.getTime(),
    });
  });

  it("does not move before the first row", () => {
    usePokerStore.setState({
      grid: createGrid(),
      currentIndex: 0,
      secondsLeft: 45,
      isPaused: true,
    });
    const before = usePokerStore.getState();

    usePokerStore.getState().previousLevel();

    expect(usePokerStore.getState()).toBe(before);
  });

  it("catches up multiple expired rows after an automatic deadline", () => {
    usePokerStore.setState({
      grid: createGrid(),
      currentIndex: 0,
      secondsLeft: 30,
      isPaused: false,
      timerUpdatedAt: NOW.getTime() - 390_000,
    });

    usePokerStore.getState().nextLevel(true);

    expect(usePokerStore.getState()).toMatchObject({
      currentIndex: 2,
      secondsLeft: 60,
      isPaused: false,
      timerUpdatedAt: NOW.getTime(),
    });
  });

  it("stops at zero when automatic catch-up passes the final row", () => {
    usePokerStore.setState({
      grid: createGrid(),
      currentIndex: 0,
      secondsLeft: 30,
      isPaused: false,
      timerUpdatedAt: NOW.getTime() - 900_000,
    });

    usePokerStore.getState().nextLevel(true);

    expect(usePokerStore.getState()).toMatchObject({
      currentIndex: 2,
      secondsLeft: 0,
      isPaused: true,
      timerUpdatedAt: NOW.getTime(),
    });
  });

  it("sets a new custom grid, reindexes it and pauses at the first row", () => {
    const inputGrid = createGrid();
    usePokerStore.setState({
      currentIndex: 2,
      secondsLeft: 4,
      isPaused: false,
    });

    usePokerStore.getState().saveCustomGrid(inputGrid);

    const state = usePokerStore.getState();
    expect(state.grid.map((row) => row.levelNum)).toEqual([1, "—", 2]);
    expect(state.activePresetId).toBe("custom");
    expect(state.isCustomGrid).toBe(true);
    expect(state.currentIndex).toBe(0);
    expect(state.secondsLeft).toBe(60);
    expect(state.isPaused).toBe(true);
    expect(inputGrid[2].levelNum).toBe(2);
  });
});

describe("usePokerStore — manual grid editing", () => {
  it("inserts break and game rows and renumbers only game rows", () => {
    usePokerStore.setState({ grid: [createGrid()[0], createGrid()[2]] });

    usePokerStore.getState().insertCustomRow(1, true);
    expect(usePokerStore.getState().grid.map((row) => row.levelNum)).toEqual([
      1,
      "—",
      2,
    ]);

    usePokerStore.getState().insertCustomRow(1, false);
    expect(usePokerStore.getState().grid.map((row) => row.levelNum)).toEqual([
      1,
      2,
      "—",
      3,
    ]);
    expect(usePokerStore.getState().isCustomGrid).toBe(true);
  });

  it("updates a row and recalculates Small Blind when Big Blind changes", () => {
    usePokerStore.setState({ grid: createGrid() });

    usePokerStore.getState().updateCustomRow(0, { bb: 50, duration: 9 });

    expect(usePokerStore.getState().grid[0]).toMatchObject({
      bb: 50,
      sb: 25,
      duration: 9,
    });
    expect(usePokerStore.getState().isCustomGrid).toBe(true);
  });

  it("removes a row and reindexes the remaining game levels", () => {
    usePokerStore.setState({ grid: createGrid() });

    usePokerStore.getState().removeCustomRow(0);

    expect(usePokerStore.getState().grid.map((row) => row.levelNum)).toEqual([
      "—",
      1,
    ]);
    expect(usePokerStore.getState().grid[1].labelText).toBe("Уровень 1");
    expect(usePokerStore.getState().isCustomGrid).toBe(true);
  });

  it("resets a manual grid to a calculated grid from current configuration", () => {
    usePokerStore.setState({
      config: createConfig({ startBB: 25, levelDuration: 8 }),
      grid: createGrid(),
      isCustomGrid: true,
      currentIndex: 2,
      secondsLeft: 5,
      isPaused: false,
    });

    usePokerStore.getState().resetCustomGrid();

    const state = usePokerStore.getState();
    expect(state.isCustomGrid).toBe(false);
    expect(state.grid[0]).toMatchObject({ bb: 40, duration: 8 });
    expect(state.currentIndex).toBe(0);
    expect(state.secondsLeft).toBe(480);
    expect(state.isPaused).toBe(true);
  });
});

describe("usePokerStore — restoration, theme and persistence", () => {
  it("refreshes the timestamp without moving a paused or empty timer", () => {
    usePokerStore.setState({
      grid: createGrid(),
      currentIndex: 1,
      secondsLeft: 100,
      isPaused: true,
      timerUpdatedAt: NOW.getTime() - 10_000,
    });

    usePokerStore.getState().restoreTimerState();

    expect(usePokerStore.getState().currentIndex).toBe(1);
    expect(usePokerStore.getState().secondsLeft).toBe(100);
    expect(usePokerStore.getState().timerUpdatedAt).toBe(NOW.getTime());

    usePokerStore.setState({
      grid: [],
      currentIndex: 0,
      secondsLeft: 100,
      isPaused: false,
      timerUpdatedAt: NOW.getTime() - 10_000,
    });
    usePokerStore.getState().restoreTimerState();

    expect(usePokerStore.getState().secondsLeft).toBe(100);
    expect(usePokerStore.getState().isPaused).toBe(false);
    expect(usePokerStore.getState().timerUpdatedAt).toBe(NOW.getTime());
  });

  it("restores a running timer across elapsed rows", () => {
    usePokerStore.setState({
      grid: createGrid(),
      currentIndex: 0,
      secondsLeft: 30,
      isPaused: false,
      timerUpdatedAt: NOW.getTime() - 390_000,
    });

    usePokerStore.getState().restoreTimerState();

    expect(usePokerStore.getState().currentIndex).toBe(2);
    expect(usePokerStore.getState().secondsLeft).toBe(60);
    expect(usePokerStore.getState().isPaused).toBe(false);
    expect(usePokerStore.getState().timerUpdatedAt).toBe(NOW.getTime());
  });

  it("pauses at zero when all remaining rows have elapsed", () => {
    usePokerStore.setState({
      grid: createGrid(),
      currentIndex: 2,
      secondsLeft: 20,
      isPaused: false,
      timerUpdatedAt: NOW.getTime() - 30_000,
    });

    usePokerStore.getState().restoreTimerState();

    expect(usePokerStore.getState().currentIndex).toBe(2);
    expect(usePokerStore.getState().secondsLeft).toBe(0);
    expect(usePokerStore.getState().isPaused).toBe(true);
    expect(usePokerStore.getState().timerUpdatedAt).toBe(NOW.getTime());
  });

  it("applies the selected theme to the document and store", () => {
    const remove = vi.fn();
    const add = vi.fn();
    vi.stubGlobal("document", {
      documentElement: { classList: { remove, add } },
    });

    usePokerStore.getState().setTheme("navy");

    expect(remove).toHaveBeenCalledWith("dark", "navy", "light");
    expect(add).toHaveBeenCalledWith("navy");
    expect(usePokerStore.getState().theme).toBe("navy");
  });

  it("keeps a theme selected while persisted state is still hydrating", async () => {
    const remove = vi.fn();
    const add = vi.fn();
    vi.stubGlobal("document", {
      documentElement: { classList: { remove, add } },
    });
    persistStorageMock.getItem.mockReturnValueOnce({
      state: { theme: "light" },
      version: 13,
    });

    usePokerStore.getState().setTheme("navy");
    expect(persistStorageMock.setItem).not.toHaveBeenCalled();

    await usePokerStore.persist.rehydrate();

    expect(usePokerStore.getState().theme).toBe("navy");
    expect(usePokerStore.getState()._themeSelectedManually).toBe(true);
    expect(usePokerStore.getState()._hasHydrated).toBe(true);
    expect(persistStorageMock.setItem).toHaveBeenCalled();
    const saved = persistStorageMock.setItem.mock.calls.at(-1)?.[1] as {
      state: Record<string, unknown>;
    };
    expect(saved.state.theme).toBe("navy");
  });

  it("persists only the intended timer state and custom presets", () => {
    usePokerStore.getState().setHasHydrated(true);
    persistStorageMock.setItem.mockClear();
    usePokerStore.getState().setConfigValue("startBB", 25);

    expect(persistStorageMock.setItem).toHaveBeenLastCalledWith(
      "poker-timer",
      expect.objectContaining({
        version: 15,
        state: expect.objectContaining({
          config: expect.objectContaining({ startBB: 25 }),
          activePresetId: "custom",
          customPresets: [],
          customBlindValues: false,
          theme: "light",
          grid: [],
          isCustomGrid: false,
          currentIndex: 0,
          secondsLeft: defaultPresets[0].config.levelDuration * 60,
          isPaused: true,
          timerUpdatedAt: 0,
        }),
      }),
    );

    const lastSaved = persistStorageMock.setItem.mock.calls.at(-1)?.[1] as {
      state: Record<string, unknown>;
    };
    expect(lastSaved.state.presets).toBeUndefined();
    expect(lastSaved.state._hasHydrated).toBeUndefined();
  });
});
