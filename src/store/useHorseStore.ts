import { create } from "zustand";
import { persist } from "zustand/middleware";
import { defaultHorsePresets, getHorsePreset } from "@/db/horsePresets";
import { HORSE_DISCIPLINES, HORSE_MAX_STRUCTURE_LEVELS } from "@/db/horseMode";
import type { HorseStore } from "@/types/horse";

const STORE_NAME = "horse-mode";
const STORE_VERSION = 2;
const DEFAULT_PRESET = defaultHorsePresets[0];

function initialProgress(playersCount: number) {
  return {
    currentDisciplineIndex: 0,
    currentBlindLevelIndex: 0,
    completedCyclesAtBlindLevel: 0,
    handsCompleted: 0,
    handsTarget: playersCount,
    isStarted: false,
    isOnBreak: false,
    isFinished: false,
  };
}

function isValidSmallBetLevels(levels: number[]): boolean {
  return (
    levels.length > 0 &&
    levels.length <= HORSE_MAX_STRUCTURE_LEVELS &&
    levels.every(
      (level, index) =>
        Number.isSafeInteger(level) &&
        level > 0 &&
        Number.isSafeInteger(level * 2) &&
        (index === 0 || level > levels[index - 1]),
    )
  );
}

export const useHorseStore = create<HorseStore>()(
  persist(
    (set, get) => ({
      config: { ...DEFAULT_PRESET.config },
      activePresetId: DEFAULT_PRESET.id,
      ...initialProgress(DEFAULT_PRESET.config.playersCount),
      _hasHydrated: false,

      selectPreset: (presetId) => {
        const preset = getHorsePreset(presetId);
        if (!preset) return;

        set({
          config: {
            ...preset.config,
            smallBetLevels: [...preset.config.smallBetLevels],
          },
          activePresetId: preset.id,
          ...initialProgress(preset.config.playersCount),
        });
      },

      setPlayersCount: (count) => {
        if (!Number.isInteger(count) || count < 2 || count > 10) return;

        set((state) => ({
          config: { ...state.config, playersCount: count },
          activePresetId: "custom",
          // Before the session starts, the first discipline uses the latest
          // player count. Once started, the current target remains a snapshot.
          ...(!state.isStarted && state.handsCompleted === 0 && !state.isOnBreak
            ? { handsTarget: count }
            : {}),
        }));
      },

      setBringInPercent: (percent) => {
        if (!Number.isInteger(percent) || percent < 1 || percent > 99) return;
        set((state) => ({
          config: { ...state.config, bringInPercent: percent },
          activePresetId: "custom",
        }));
      },

      setCyclesPerBlindLevel: (count) => {
        if (!Number.isInteger(count) || count < 1 || count > 10) return;
        set((state) => ({
          config: { ...state.config, cyclesPerBlindLevel: count },
          activePresetId: "custom",
        }));
      },

      setBreakEveryLevels: (count) => {
        if (!Number.isInteger(count) || count < 0 || count > 50) return;
        set((state) => ({
          config: { ...state.config, breakEveryLevels: count },
          activePresetId: "custom",
        }));
      },

      applySmallBetLevels: (levels) => {
        if (!isValidSmallBetLevels(levels)) return;
        set((state) => ({
          config: { ...state.config, smallBetLevels: [...levels] },
          activePresetId: "custom",
          ...initialProgress(state.config.playersCount),
        }));
      },

      startTournament: () => {
        const state = get();
        if (state.isOnBreak) return;

        if (state.isFinished) {
          set({
            ...initialProgress(state.config.playersCount),
            isStarted: true,
          });
          return;
        }

        set((current) => ({
          isStarted: true,
          // A player-count change made before the first hand takes effect now.
          ...(current.handsCompleted === 0 &&
          current.currentDisciplineIndex === 0 &&
          current.completedCyclesAtBlindLevel === 0
            ? { handsTarget: current.config.playersCount }
            : {}),
        }));
      },

      completeHand: () => {
        const state = get();
        if (!state.isStarted || state.isOnBreak || state.isFinished) return;

        const nextHandsCompleted = state.handsCompleted + 1;
        if (nextHandsCompleted < state.handsTarget) {
          set({ handsCompleted: nextHandsCompleted });
          return;
        }

        const nextDisciplineIndex = state.currentDisciplineIndex + 1;
        const nextDisciplineProgress = {
          currentDisciplineIndex: nextDisciplineIndex,
          handsCompleted: 0,
          handsTarget: state.config.playersCount,
        };

        if (nextDisciplineIndex < HORSE_DISCIPLINES.length) {
          set(nextDisciplineProgress);
          return;
        }

        const nextCompletedCycles = state.completedCyclesAtBlindLevel + 1;
        if (nextCompletedCycles < state.config.cyclesPerBlindLevel) {
          set({
            ...nextDisciplineProgress,
            currentDisciplineIndex: 0,
            completedCyclesAtBlindLevel: nextCompletedCycles,
          });
          return;
        }

        const isLastBlindLevel =
          state.currentBlindLevelIndex >=
          state.config.smallBetLevels.length - 1;

        if (isLastBlindLevel) {
          set({
            handsCompleted: state.handsTarget,
            isStarted: false,
            isFinished: true,
          });
          return;
        }

        const completedBlindLevelNumber = state.currentBlindLevelIndex + 1;
        const shouldBreak =
          state.config.breakEveryLevels > 0 &&
          completedBlindLevelNumber % state.config.breakEveryLevels === 0;

        if (shouldBreak) {
          set({
            currentDisciplineIndex: 0,
            completedCyclesAtBlindLevel: 0,
            handsCompleted: 0,
            handsTarget: state.config.playersCount,
            isOnBreak: true,
          });
          return;
        }

        set({
          ...nextDisciplineProgress,
          currentDisciplineIndex: 0,
          currentBlindLevelIndex: state.currentBlindLevelIndex + 1,
          completedCyclesAtBlindLevel: 0,
        });
      },

      continueFromBreak: () => {
        const state = get();
        if (!state.isOnBreak) return;

        set({
          currentBlindLevelIndex: state.currentBlindLevelIndex + 1,
          currentDisciplineIndex: 0,
          completedCyclesAtBlindLevel: 0,
          handsCompleted: 0,
          handsTarget: state.config.playersCount,
          isOnBreak: false,
          isStarted: true,
        });
      },

      resetTournament: () => {
        set((state) => ({
          ...initialProgress(state.config.playersCount),
        }));
      },

      setHasHydrated: (value) => set({ _hasHydrated: value }),
    }),
    {
      name: STORE_NAME,
      version: STORE_VERSION,
      skipHydration: true,
      partialize: (state) => ({
        config: state.config,
        activePresetId: state.activePresetId,
        currentDisciplineIndex: state.currentDisciplineIndex,
        currentBlindLevelIndex: state.currentBlindLevelIndex,
        completedCyclesAtBlindLevel: state.completedCyclesAtBlindLevel,
        handsCompleted: state.handsCompleted,
        handsTarget: state.handsTarget,
        isStarted: state.isStarted,
        isOnBreak: state.isOnBreak,
        isFinished: state.isFinished,
      }),
      migrate: (persistedState) => {
        const persisted = persistedState as Partial<{
          config: Partial<HorseStore["config"]>;
          activePresetId: string;
          currentDisciplineIndex: number;
          currentBlindLevelIndex: number;
          completedCyclesAtBlindLevel: number;
          handsCompleted: number;
          handsTarget: number;
          isStarted: boolean;
          isOnBreak: boolean;
          isFinished: boolean;
        }>;
        return {
          config: {
            ...DEFAULT_PRESET.config,
            ...persisted.config,
            bringInPercent:
              persisted.config?.bringInPercent ?? DEFAULT_PRESET.config.bringInPercent,
            smallBetLevels: [
              ...(persisted.config?.smallBetLevels ?? DEFAULT_PRESET.config.smallBetLevels),
            ],
          },
          activePresetId: persisted.activePresetId ?? DEFAULT_PRESET.id,
          currentDisciplineIndex: persisted.currentDisciplineIndex ?? 0,
          currentBlindLevelIndex: persisted.currentBlindLevelIndex ?? 0,
          completedCyclesAtBlindLevel: persisted.completedCyclesAtBlindLevel ?? 0,
          handsCompleted: persisted.handsCompleted ?? 0,
          handsTarget: persisted.handsTarget ?? DEFAULT_PRESET.config.playersCount,
          isStarted: persisted.isStarted ?? false,
          isOnBreak: persisted.isOnBreak ?? false,
          isFinished: persisted.isFinished ?? false,
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
