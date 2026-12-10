import { create } from "zustand";
import { persist } from "zustand/middleware";
import { defaultPresets } from "@/db/presets";
import type { PokerState, Theme, TournamentRow } from "@/types/poker";
import calcSbFromBb from "@/utils/calcSbFromBb";
import generateBlindsGrid from "@/utils/generateBlindsGrid";
import getSystemTheme from "@/utils/getSystemTheme";
import reindexGrid from "@/utils/reindexGrid";
import {
  calculateBringInAmount,
  getHorseGameForLevel,
  isHorseStudGame,
} from "@/db/horseGames";

const CUSTOM_PRESET_ID = "custom";
const STORE_NAME = "poker-timer";
const STORE_VERSION = 11;
const DEFAULT_THEME = getSystemTheme();

export const usePokerStore = create<PokerState>()(
  persist(
    (set, get) => ({
      // ── Начальное состояние ──
      config: { ...defaultPresets[0].config },
      presets: defaultPresets,
      activePresetId: defaultPresets[0].id,
      grid: [],
      isCustomGrid: false,
      currentIndex: 0,
      secondsLeft: defaultPresets[0].config.levelDuration * 60,
      isPaused: true,
      timerUpdatedAt: 0,
      theme: DEFAULT_THEME,
      _hasHydrated: false,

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

      selectPreset: (presetId) => {
        const preset = get().presets.find((p) => p.id === presetId);

        if (!preset) {
          console.warn(`[usePokerStore] Пресет с id="${presetId}" не найден`);
          return;
        }

        const currentConfig = get().config;
        set({
          config: {
            ...preset.config,
            // Selecting a preset also selects its tournament format.
            horseCyclesPerBlindLevel: currentConfig.horseCyclesPerBlindLevel,
          },
          activePresetId: presetId,
          isCustomGrid: false,
        });
        get().buildTournament();
      },

      buildTournament: () => {
        const { config, isCustomGrid, grid } = get();

        if (isCustomGrid) {
          set({
            currentIndex: 0,
            isPaused: true,
            secondsLeft: grid.length > 0 ? grid[0].duration * 60 : 0,
            timerUpdatedAt: Date.now(),
          });
          return;
        }

        const { tempGrid } = generateBlindsGrid(config);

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
            const elapsed = state.timerUpdatedAt > 0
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

      nextLevel: () => {
        const { currentIndex, grid } = get();
        const nextIndex = currentIndex + 1;

        if (nextIndex < grid.length) {
          set({
            currentIndex: nextIndex,
            secondsLeft: grid[nextIndex].duration * 60,
            timerUpdatedAt: Date.now(),
          });
        } else {
          // Последний уровень завершён: останавливаем таймер ЯВНО,
          // иначе secondsLeft остаётся 0, effect [secondsLeft] не
          // перерендеривается и хук может ещё несколько тиков
          // держать «просроченный» дедлайн.
          set({ isPaused: true, secondsLeft: 0, timerUpdatedAt: Date.now() });
        }
      },

      // Применяем временную структуру из конструктора к основному состоянию.
      saveCustomGrid: (grid) => {
        const config = get().config;
        const savedGrid = reindexGrid(
          grid,
          config.horseCyclesPerBlindLevel,
          config.bringInPercent,
        );
        set({
          grid: savedGrid,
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
            grid: reindexGrid(
              updatedGrid,
              state.config.horseCyclesPerBlindLevel,
              state.config.bringInPercent,
            ),
            isCustomGrid: true,
          };
        });
      },

      removeCustomRow: (index) => {
        set((state) => {
          const updatedGrid = state.grid.filter((_, i) => i !== index);
          return {
            grid: reindexGrid(
              updatedGrid,
              state.config.horseCyclesPerBlindLevel,
              state.config.bringInPercent,
            ),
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
            const newSmallBet = calcSbFromBb(fields.bb);
            updated.sb = newSmallBet;
            if (
              state.config.format === "horse" &&
              isHorseStudGame(updated.horseGame) &&
              !updated.bringInIsCustom
            ) {
              updated.bringIn = calculateBringInAmount(
                newSmallBet,
                state.config.bringInPercent,
              );
              updated.bringInIsCustom = false;
            } else if (
              state.config.format === "horse" &&
              isHorseStudGame(updated.horseGame) &&
              updated.bringIn !== undefined
            ) {
              updated.bringIn = Math.min(
                updated.bringIn,
                Math.max(1, newSmallBet - 1),
              );
            }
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
        if (theme !== "light") root.classList.add(theme);
        set({ theme });
      },

      restoreTimerState: () => {
        const state = get();
        const now = Date.now();
        if (state.isPaused || state.grid.length === 0) {
          set({ timerUpdatedAt: now });
          return;
        }
        let { currentIndex, secondsLeft } = state;
        let elapsed = state.timerUpdatedAt > 0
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

      setHasHydrated: (state) => set({ _hasHydrated: state }),
    }),

    {
      name: STORE_NAME,
      version: STORE_VERSION,

      // Сохраняем структуру турнира и состояние активного таймера.
      partialize: (state) => ({
        config: state.config,
        activePresetId: state.activePresetId,
        theme: state.theme,
        grid: state.grid,
        isCustomGrid: state.isCustomGrid,
        currentIndex: state.currentIndex,
        secondsLeft: state.secondsLeft,
        isPaused: state.isPaused,
        timerUpdatedAt: state.timerUpdatedAt,
      }),

      // Миграции при смене версии схемы
      migrate: (persistedState, version) => {
        console.info(
          `[usePokerStore] Миграция с версии ${version} → ${STORE_VERSION}`,
        );
        const persisted = persistedState as Partial<PokerState>;
        const withAnteMode = (config: PokerState["config"]) => {
          const normalized = {
            ...config,
            anteMode: config.anteMode ?? "standard",
            bringInPercent: config.bringInPercent ?? 50,
            format: config.format ?? "standard",
            horseCyclesPerBlindLevel: config.horseCyclesPerBlindLevel ?? 1,
          } as PokerState["config"] & { horseLevelsPerGame?: number };
          delete normalized.horseLevelsPerGame;
          return normalized;
        };
        const migratedConfig = persisted.config
          ? withAnteMode(persisted.config)
          : defaultPresets[0].config;
        // Built-in presets are code-owned data; refresh them for existing installations.
        const migratedPresets = defaultPresets;
        // Old H.O.R.S.E. grids assigned a new blind level to every discipline.
        // Rebuild generated grids using the new shared-blinds rotation and pause
        // the timer so the new structure starts from a consistent first segment.
        const rebuildHorseGrid =
          version < 9 &&
          migratedConfig.format === "horse" &&
          !persisted.isCustomGrid;
        const migratedGrid = rebuildHorseGrid
          ? generateBlindsGrid(migratedConfig).tempGrid
          : persisted.grid?.map((row) => {
              const normalizedRow =
                typeof row.ante === "number" && row.ante > 0
                  ? { ...row, ante: Math.max(1, Math.round(row.ante)) }
                  : row;
              const horseGame =
                row.horseGame ??
                (!row.isBreak && migratedConfig.format === "horse"
                  ? getHorseGameForLevel(Number(row.levelNum))
                  : undefined);

              if (
                !row.isBreak &&
                migratedConfig.format === "horse" &&
                isHorseStudGame(horseGame) &&
                typeof row.sb === "number"
              ) {
                return {
                  ...normalizedRow,
                  horseGame,
                  bringIn:
                    typeof row.bringIn === "number"
                      ? row.bringIn
                      : calculateBringInAmount(
                          row.sb,
                          migratedConfig.bringInPercent,
                        ),
                  bringInIsCustom: row.bringInIsCustom === true,
                };
              }

              return normalizedRow;
            });

        return {
          ...persisted,
          config: migratedConfig,
          presets: migratedPresets,
          grid: migratedGrid,
          ...(rebuildHorseGrid
            ? {
                currentIndex: 0,
                secondsLeft: migratedGrid?.[0]?.duration
                  ? migratedGrid[0].duration * 60
                  : 0,
                isPaused: true,
                timerUpdatedAt: Date.now(),
              }
            : {}),
        } as PokerState;
      },

      onRehydrateStorage: () => (state) => {
        state?.restoreTimerState();
        state?.setHasHydrated(true);
      },
    },
  ),
);
