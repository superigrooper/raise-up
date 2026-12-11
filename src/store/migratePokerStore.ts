import { defaultPresets } from "@/db/presets";
import type { PokerState, Theme, TournamentConfig } from "@/types/poker";

type MigratedPokerState = Pick<
  PokerState,
  | "config"
  | "activePresetId"
  | "customPresets"
  | "customBlindValues"
  | "theme"
  | "grid"
  | "isCustomGrid"
  | "currentIndex"
  | "secondsLeft"
  | "isPaused"
  | "timerUpdatedAt"
>;

type PersistedPokerState = Partial<
  Pick<
    PokerState,
    | "activePresetId"
    | "customPresets"
    | "customBlindValues"
    | "grid"
    | "isCustomGrid"
    | "currentIndex"
    | "secondsLeft"
    | "isPaused"
    | "timerUpdatedAt"
    | "theme"
  >
> & {
  config?: Partial<TournamentConfig>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export default function migratePokerStore(
  persistedState: unknown,
  version: number,
  defaultTheme: Theme,
  now = Date.now(),
): MigratedPokerState {
  const persisted = (
    isRecord(persistedState) ? persistedState : {}
  ) as PersistedPokerState;

  // Version 12 contains the current classic timer state. Keep it intact
  // while filling in fields that may be absent from older saved records.
  if (version === 12) {
    return {
      config: { ...defaultPresets[0].config, ...persisted.config },
      activePresetId: persisted.activePresetId ?? defaultPresets[0].id,
      customPresets: persisted.customPresets ?? [],
      customBlindValues: persisted.customBlindValues ?? false,
      grid: persisted.grid ?? [],
      isCustomGrid: persisted.isCustomGrid ?? false,
      currentIndex: persisted.currentIndex ?? 0,
      secondsLeft:
        persisted.secondsLeft ?? defaultPresets[0].config.levelDuration * 60,
      isPaused: persisted.isPaused ?? true,
      timerUpdatedAt: persisted.timerUpdatedAt ?? now,
      theme: persisted.theme ?? defaultTheme,
    };
  }

  // Older schemas may contain the retired timed H.O.R.S.E. state.
  return {
    config: { ...defaultPresets[0].config },
    activePresetId: defaultPresets[0].id,
    customPresets: [],
    customBlindValues: false,
    grid: [],
    isCustomGrid: false,
    currentIndex: 0,
    secondsLeft: defaultPresets[0].config.levelDuration * 60,
    isPaused: true,
    timerUpdatedAt: now,
    theme: persisted.theme ?? defaultTheme,
  };
}
