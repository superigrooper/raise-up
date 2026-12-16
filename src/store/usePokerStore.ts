import { create } from "zustand";
import { persist } from "zustand/middleware";
import { defaultPresets } from "@/db/presets";
import migratePokerStore from "@/store/migratePokerStore";
import type {
  PokerState,
  SavedTournamentPreset,
  StructureSpec,
  Theme,
  TournamentRow,
} from "@/types/poker";
import { DEFAULT_BLIND_GENERATION_RULE } from "@/types/poker";
import calcSbFromBb from "@/utils/calcSbFromBb";
import createSafeJSONStorage from "@/utils/createSafeJSONStorage";
import generateBlindsGrid from "@/utils/generateBlindsGrid";
import reindexGrid from "@/utils/reindexGrid";

const CUSTOM_PRESET_ID = "custom";
const STORE_NAME = "poker-timer";
const STORE_VERSION = 15;
const DEFAULT_THEME: Theme = "light";

function cloneSavedStructureSpec(spec: StructureSpec): StructureSpec {
  return {
    ...spec,
    progression: { ...spec.progression },
    levelIds: [...spec.levelIds],
    breaks: spec.breaks.map((item) => ({ ...item })),
    rules: {
      sb: {
        ...spec.rules.sb,
        ...(spec.rules.sb.specialCases
          ? { specialCases: { ...spec.rules.sb.specialCases } }
          : {}),
      },
      ante: { ...spec.rules.ante },
      anteStartBB: spec.rules.anteStartBB,
    },
    overrides: Object.fromEntries(
      Object.entries(spec.overrides).map(([id, value]) => [id, { ...value }]),
    ),
  };
}
let persistenceReady = false;

export const usePokerStore = create<PokerState>()(
  persist(
    (set, get) => ({
      // ── Начальное состояние ──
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
      theme: DEFAULT_THEME,
      _hasHydrated: false,
      _themeSelectedManually: false,

      setConfigValue: (key, value) => {
        // Меняем только конфигурацию — сетку перестраивает явный вызов
        // buildTournament() (кнопка «Применить структуру»). Раньше каждое
        // изменение поля сбрасывало запущенный таймер на уровень 1.
        set((state) => ({
          config: { ...state.config, [key]: value },
          activePresetId: CUSTOM_PRESET_ID,
          isCustomGrid: false,
        }));
      },

      // Импорт обновляет только черновые параметры редактора. Активную
      // структуру и состояние работающего таймера не затрагиваем.
      setEditorSettings: (config, customBlindValues) =>
        set({
          config: { ...config },
          customBlindValues,
        }),

      selectPreset: (presetId) => {
        const preset = get().presets.find((p) => p.id === presetId);

        if (!preset) {
          console.warn(`[usePokerStore] Пресет с id="${presetId}" не найден`);
          return;
        }

        set({
          config: { ...preset.config },
          customBlindValues: false,
          activePresetId: presetId,
          isCustomGrid: false,
        });
        get().buildTournament();
      },

      saveUserPreset: (
        name,
        grid,
        presetConfig,
        presetCustomBlindValues,
        presetGenerationRule,
        presetStructureSpec,
      ) => {
        const trimmedName = name.trim();
        if (!trimmedName) return;

        const preset: SavedTournamentPreset = {
          id: `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
          name: trimmedName,
          config: { ...(presetConfig ?? get().config) },
          grid: reindexGrid(grid.map((row) => ({ ...row }))),
          customBlindValues: presetCustomBlindValues ?? get().customBlindValues,
          generationRule: {
            ...(presetGenerationRule ?? DEFAULT_BLIND_GENERATION_RULE),
          },
          ...(presetStructureSpec
            ? { structureSpec: cloneSavedStructureSpec(presetStructureSpec) }
            : {}),
        };

        set((state) => ({
          customPresets: [...state.customPresets, preset],
        }));
      },

      selectUserPreset: (presetId) => {
        const preset = get().customPresets.find((item) => item.id === presetId);
        if (!preset) return;

        const restoredGrid = reindexGrid(
          preset.grid.map((row) => ({ ...row })),
        );
        set({
          config: { ...preset.config },
          customBlindValues: preset.customBlindValues,
          activePresetId: `user:${preset.id}`,
          grid: restoredGrid,
          isCustomGrid: true,
          currentIndex: 0,
          isPaused: true,
          secondsLeft:
            restoredGrid.length > 0 ? restoredGrid[0].duration * 60 : 0,
          timerUpdatedAt: Date.now(),
        });
      },

      renameUserPreset: (presetId, name) => {
        const trimmedName = name.trim();
        if (!trimmedName) return;

        set((state) => ({
          customPresets: state.customPresets.map((preset) =>
            preset.id === presetId ? { ...preset, name: trimmedName } : preset,
          ),
        }));
      },

      deleteUserPreset: (presetId) => {
        set((state) => ({
          customPresets: state.customPresets.filter(
            (preset) => preset.id !== presetId,
          ),
          activePresetId:
            state.activePresetId === `user:${presetId}`
              ? CUSTOM_PRESET_ID
              : state.activePresetId,
        }));
      },

      setCustomBlindValues: (enabled) => set({ customBlindValues: enabled }),

      buildTournament: () => {
        const { config, isCustomGrid, grid, customBlindValues } = get();

        if (isCustomGrid) {
          set({
            currentIndex: 0,
            isPaused: true,
            secondsLeft: grid.length > 0 ? grid[0].duration * 60 : 0,
            timerUpdatedAt: Date.now(),
          });
          return;
        }

        const { tempGrid } = generateBlindsGrid(config, customBlindValues);

        set({
          grid: tempGrid,
          currentIndex: 0,
          isPaused: true,
          secondsLeft: tempGrid.length > 0 ? tempGrid[0].duration * 60 : 0,
          timerUpdatedAt: Date.now(),
        });
      },

      setIsPaused: (paused) =>
        set((state) => {
          if (paused === state.isPaused) return state;
          const now = Date.now();
          if (paused) {
            const elapsed =
              state.timerUpdatedAt > 0
                ? Math.floor((now - state.timerUpdatedAt) / 1000)
                : 0;
            return {
              isPaused: true,
              secondsLeft: Math.max(0, state.secondsLeft - elapsed),
              timerUpdatedAt: now,
            };
          }
          return { isPaused: false, timerUpdatedAt: now };
        }),

      setSecondsLeft: (seconds) =>
        set((state) => ({
          secondsLeft:
            typeof seconds === "function"
              ? seconds(state.secondsLeft)
              : seconds,
          timerUpdatedAt: Date.now(),
        })),

      nextLevel: (auto = false) => {
        const { currentIndex, grid, secondsLeft, timerUpdatedAt, isPaused } =
          get();
        const now = Date.now();

        if (auto && !isPaused) {
          // The current row is known to have reached its deadline. Calculate
          // any additional elapsed time and carry it through following rows.
          const elapsed =
            timerUpdatedAt > 0
              ? Math.max(0, Math.floor((now - timerUpdatedAt) / 1000))
              : 0;
          let overdue = Math.max(0, elapsed - secondsLeft);
          let targetIndex = currentIndex + 1;

          if (targetIndex >= grid.length) {
            set({ isPaused: true, secondsLeft: 0, timerUpdatedAt: now });
            return;
          }

          let targetSeconds = grid[targetIndex].duration * 60;
          while (targetIndex < grid.length - 1 && overdue >= targetSeconds) {
            overdue -= targetSeconds;
            targetIndex += 1;
            targetSeconds = grid[targetIndex].duration * 60;
          }

          if (overdue >= targetSeconds) {
            set({
              currentIndex: grid.length - 1,
              isPaused: true,
              secondsLeft: 0,
              timerUpdatedAt: now,
            });
            return;
          }

          set({
            currentIndex: targetIndex,
            secondsLeft: targetSeconds - overdue,
            isPaused: false,
            timerUpdatedAt: now,
          });
          return;
        }

        const nextIndex = currentIndex + 1;
        if (nextIndex < grid.length) {
          set({
            currentIndex: nextIndex,
            secondsLeft: grid[nextIndex].duration * 60,
            timerUpdatedAt: now,
          });
        } else {
          // Последний уровень завершён: таймер останавливается на нуле.
          set({ isPaused: true, secondsLeft: 0, timerUpdatedAt: now });
        }
      },

      previousLevel: () => {
        const { currentIndex, grid } = get();
        const previousIndex = currentIndex - 1;
        if (previousIndex < 0 || !grid[previousIndex]) return;

        set({
          currentIndex: previousIndex,
          secondsLeft: grid[previousIndex].duration * 60,
          timerUpdatedAt: Date.now(),
        });
      },

      // Применяем ручную структуру к основному состоянию.
      saveCustomGrid: (grid) => {
        const savedGrid = reindexGrid(grid);
        set({
          grid: savedGrid,
          activePresetId: CUSTOM_PRESET_ID,
          isCustomGrid: true,
          currentIndex: 0,
          isPaused: true,
          secondsLeft: savedGrid.length > 0 ? savedGrid[0].duration * 60 : 0,
          timerUpdatedAt: Date.now(),
        });
      },

      // ── Кастомная сетка ──

      insertCustomRow: (index, isBreak) => {
        set((state) => {
          const updatedGrid = [...state.grid];

          const newRow: TournamentRow = isBreak
            ? {
                isBreak: true,
                levelNum: "—",
                labelText: "Перерыв",
                sb: "—",
                bb: "—",
                ante: "—",
                duration: 10,
              }
            : {
                isBreak: false,
                levelNum: 1,
                labelText: "Уровень 1",
                sb: 100,
                bb: 200,
                ante: 0,
                duration: 15,
              };

          updatedGrid.splice(index, 0, newRow);

          return {
            grid: reindexGrid(updatedGrid),
            isCustomGrid: true,
          };
        });
      },

      removeCustomRow: (index) => {
        set((state) => {
          const updatedGrid = state.grid.filter((_, i) => i !== index);
          return {
            grid: reindexGrid(updatedGrid),
            isCustomGrid: true,
          };
        });
      },

      updateCustomRow: (index, fields) => {
        set((state) => {
          const updatedGrid = [...state.grid];
          const current = updatedGrid[index];
          const updated: TournamentRow = { ...current, ...fields };

          if (fields.bb !== undefined && typeof fields.bb === "number") {
            updated.sb = calcSbFromBb(fields.bb);
          }

          updatedGrid[index] = updated;

          return {
            grid: updatedGrid,
            isCustomGrid: true,
          };
        });
      },

      resetCustomGrid: () => {
        set({
          isCustomGrid: false,
          currentIndex: 0,
          isPaused: true,
        });
        get().buildTournament();
      },

      setTheme: (theme: Theme) => {
        const root = document.documentElement;
        root.classList.remove("dark", "navy", "light");
        root.classList.add(theme);
        set((state) => ({
          theme,
          _themeSelectedManually:
            state._themeSelectedManually || !state._hasHydrated,
        }));
      },

      restoreTimerState: () => {
        const state = get();
        const now = Date.now();
        if (state.isPaused || state.grid.length === 0) {
          set({ timerUpdatedAt: now });
          return;
        }
        let { currentIndex, secondsLeft } = state;
        let elapsed =
          state.timerUpdatedAt > 0
            ? Math.max(0, Math.floor((now - state.timerUpdatedAt) / 1000))
            : 0;
        while (elapsed >= secondsLeft && currentIndex < state.grid.length - 1) {
          elapsed -= Math.max(0, secondsLeft);
          currentIndex += 1;
          secondsLeft = state.grid[currentIndex].duration * 60;
        }
        if (elapsed >= secondsLeft) {
          set({
            currentIndex: state.grid.length - 1,
            secondsLeft: 0,
            isPaused: true,
            timerUpdatedAt: now,
          });
          return;
        }
        set({
          currentIndex,
          secondsLeft: Math.max(0, secondsLeft - elapsed),
          timerUpdatedAt: now,
        });
      },

      setHasHydrated: (state) => {
        persistenceReady = state;
        set({ _hasHydrated: state });
      },
    }),

    {
      name: STORE_NAME,
      version: STORE_VERSION,
      storage: createSafeJSONStorage<ReturnType<typeof migratePokerStore>>(
        () => persistenceReady,
      ),
      // Keep the first client render identical to SSR; hydrate in HydrationProvider.
      skipHydration: true,

      // Сохраняем структуру турнира и состояние активного таймера.
      partialize: (state) => ({
        config: state.config,
        activePresetId: state.activePresetId,
        customPresets: state.customPresets,
        customBlindValues: state.customBlindValues,
        theme: state.theme,
        grid: state.grid,
        isCustomGrid: state.isCustomGrid,
        currentIndex: state.currentIndex,
        secondsLeft: state.secondsLeft,
        isPaused: state.isPaused,
        timerUpdatedAt: state.timerUpdatedAt,
      }),

      migrate: (persistedState, version) =>
        migratePokerStore(persistedState, version, DEFAULT_THEME),
      merge: (persistedState, currentState) => {
        const restoredState = migratePokerStore(
          persistedState,
          12,
          DEFAULT_THEME,
        );

        return {
          ...currentState,
          ...restoredState,
          // A click made during hydration takes precedence over stale storage.
          ...(currentState._themeSelectedManually
            ? { theme: currentState.theme }
            : {}),
        };
      },

      onRehydrateStorage: () => (state) => {
        state?.restoreTimerState();
        state?.setHasHydrated(true);
      },
    },
  ),
);
