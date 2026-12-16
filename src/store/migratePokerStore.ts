import { defaultPresets } from "@/db/presets";
import type {
  BlindGenerationRule,
  PokerState,
  SavedTournamentPreset,
  Theme,
  TournamentConfig,
  TournamentRow,
} from "@/types/poker";
import { DEFAULT_BLIND_GENERATION_RULE } from "@/types/poker";
import {
  createStructureSpecFromLegacy,
  normalizeStructureSpec,
} from "@/utils/structureSpec";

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

const DEFAULT_CONFIG = defaultPresets[0].config;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isFinitePositiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function normalizeConfig(value: unknown): TournamentConfig {
  const persisted = isRecord(value) ? value : {};

  return {
    startBB: isPositiveInteger(persisted.startBB)
      ? persisted.startBB
      : DEFAULT_CONFIG.startBB,
    levelDuration: isPositiveInteger(persisted.levelDuration)
      ? persisted.levelDuration
      : DEFAULT_CONFIG.levelDuration,
    useAnte:
      typeof persisted.useAnte === "boolean"
        ? persisted.useAnte
        : DEFAULT_CONFIG.useAnte,
    anteMode:
      persisted.anteMode === "standard" || persisted.anteMode === "bb"
        ? persisted.anteMode
        : DEFAULT_CONFIG.anteMode,
    anteStartBB: isPositiveInteger(persisted.anteStartBB)
      ? persisted.anteStartBB
      : DEFAULT_CONFIG.anteStartBB,
    breakEvery: isNonNegativeInteger(persisted.breakEvery)
      ? persisted.breakEvery
      : DEFAULT_CONFIG.breakEvery,
    breakDuration: isPositiveInteger(persisted.breakDuration)
      ? persisted.breakDuration
      : DEFAULT_CONFIG.breakDuration,
    warningTime: isNonNegativeInteger(persisted.warningTime)
      ? persisted.warningTime
      : DEFAULT_CONFIG.warningTime,
  };
}

function normalizeTournamentRow(value: unknown): TournamentRow | null {
  if (
    !isRecord(value) ||
    typeof value.isBreak !== "boolean" ||
    typeof value.labelText !== "string" ||
    !isPositiveInteger(value.duration)
  ) {
    return null;
  }

  if (value.isBreak) {
    if (
      value.levelNum !== "—" ||
      value.sb !== "—" ||
      value.bb !== "—" ||
      value.ante !== "—"
    ) {
      return null;
    }

    return {
      isBreak: true,
      levelNum: "—",
      labelText: value.labelText,
      sb: "—",
      bb: "—",
      ante: "—",
      duration: value.duration,
    };
  }

  if (
    !isPositiveInteger(value.levelNum) ||
    !isFinitePositiveNumber(value.sb) ||
    !isFinitePositiveNumber(value.bb) ||
    typeof value.ante !== "number" ||
    !Number.isFinite(value.ante) ||
    value.ante < 0
  ) {
    return null;
  }

  return {
    isBreak: false,
    levelNum: value.levelNum,
    labelText: value.labelText,
    sb: value.sb,
    bb: value.bb,
    ante: value.ante,
    duration: value.duration,
  };
}

function normalizeGrid(value: unknown): TournamentRow[] {
  if (!Array.isArray(value)) return [];

  return value
    .map(normalizeTournamentRow)
    .filter((row): row is TournamentRow => row !== null);
}

function normalizeBlindGenerationRule(value: unknown): BlindGenerationRule {
  if (!isRecord(value)) return { ...DEFAULT_BLIND_GENERATION_RULE };
  const mode = value.mode;
  if (
    mode !== "standard" &&
    mode !== "increment" &&
    mode !== "percentage" &&
    mode !== "multiplier"
  ) {
    return { ...DEFAULT_BLIND_GENERATION_RULE };
  }
  if (
    !isPositiveInteger(value.levelCount) ||
    value.levelCount > 100 ||
    !isFinitePositiveNumber(value.value) ||
    !isPositiveInteger(value.roundTo)
  ) {
    return { ...DEFAULT_BLIND_GENERATION_RULE };
  }
  return {
    mode: mode as BlindGenerationRule["mode"],
    levelCount: value.levelCount,
    value: value.value,
    roundTo: value.roundTo,
  };
}

function normalizeSavedPreset(value: unknown): SavedTournamentPreset | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    value.id.length === 0 ||
    typeof value.name !== "string" ||
    value.name.trim().length === 0 ||
    !Array.isArray(value.grid)
  ) {
    return null;
  }

  const grid = normalizeGrid(value.grid);
  if (grid.length === 0) return null;

  const config = normalizeConfig(value.config);
  const customBlindValues =
    typeof value.customBlindValues === "boolean"
      ? value.customBlindValues
      : false;
  const generationRule = normalizeBlindGenerationRule(value.generationRule);
  const structureSpec =
    normalizeStructureSpec(value.structureSpec) ??
    createStructureSpecFromLegacy({
      config,
      customBlindValues,
      generationRule,
      rows: grid,
    });

  return {
    id: value.id,
    name: value.name,
    config,
    grid,
    customBlindValues,
    generationRule,
    structureSpec,
  };
}

function normalizeCustomPresets(value: unknown): SavedTournamentPreset[] {
  if (!Array.isArray(value)) return [];

  return value
    .map(normalizeSavedPreset)
    .filter((preset): preset is SavedTournamentPreset => preset !== null);
}

function normalizeTheme(value: unknown, fallback: Theme): Theme {
  return value === "navy" || value === "light" ? value : fallback;
}

function normalizeCurrentState(
  persisted: Record<string, unknown>,
  defaultTheme: Theme,
  now: number,
): MigratedPokerState {
  const config = normalizeConfig(persisted.config);
  const grid = normalizeGrid(persisted.grid);
  const customGridRequested = persisted.isCustomGrid === true;
  const isCustomGrid = customGridRequested && grid.length > 0;
  const maxIndex = Math.max(0, grid.length - 1);
  const currentIndex =
    typeof persisted.currentIndex === "number" &&
    Number.isSafeInteger(persisted.currentIndex) &&
    persisted.currentIndex >= 0
      ? Math.min(persisted.currentIndex, maxIndex)
      : 0;

  return {
    config,
    activePresetId:
      typeof persisted.activePresetId === "string" &&
      persisted.activePresetId.length > 0
        ? persisted.activePresetId
        : defaultPresets[0].id,
    customPresets: normalizeCustomPresets(persisted.customPresets),
    customBlindValues:
      typeof persisted.customBlindValues === "boolean"
        ? persisted.customBlindValues
        : false,
    theme: normalizeTheme(persisted.theme, defaultTheme),
    grid,
    isCustomGrid,
    currentIndex,
    secondsLeft:
      grid.length === 0
        ? config.levelDuration * 60
        : isNonNegativeInteger(persisted.secondsLeft)
          ? persisted.secondsLeft
          : grid[currentIndex].duration * 60,
    isPaused:
      grid.length === 0 || typeof persisted.isPaused !== "boolean"
        ? true
        : persisted.isPaused,
    timerUpdatedAt:
      typeof persisted.timerUpdatedAt === "number" &&
      Number.isFinite(persisted.timerUpdatedAt) &&
      persisted.timerUpdatedAt >= 0
        ? persisted.timerUpdatedAt
        : now,
  };
}

export default function migratePokerStore(
  persistedState: unknown,
  version: number,
  defaultTheme: Theme,
  now = Date.now(),
): MigratedPokerState {
  const persisted = isRecord(persistedState) ? persistedState : {};

  // Version 12 contains the current classic timer state. Keep valid values
  // while filling missing or malformed fields with safe defaults.
  if (version === 12 || version === 13 || version === 14) {
    return normalizeCurrentState(persisted, defaultTheme, now);
  }

  // Older schemas may contain the retired timed H.O.R.S.E. state.
  return {
    ...normalizeCurrentState({ theme: persisted.theme }, defaultTheme, now),
    config: { ...DEFAULT_CONFIG },
    activePresetId: defaultPresets[0].id,
    customPresets: [],
    customBlindValues: false,
    grid: [],
    isCustomGrid: false,
    currentIndex: 0,
    secondsLeft: DEFAULT_CONFIG.levelDuration * 60,
    isPaused: true,
    timerUpdatedAt: now,
  };
}
