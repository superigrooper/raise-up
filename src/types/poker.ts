export type Theme = "navy" | "light";
export type Tab = "combinations" | "charts" | "dictionary";

export type AnteMode = "standard" | "bb";
export type TournamentFormat = "standard" | "horse";
export type HorseGame = "holdem" | "omahaHiLo" | "razz" | "stud" | "studHiLo";

export interface TournamentConfig {
  format: TournamentFormat;
  horseCyclesPerBlindLevel: number;
  anteMode: AnteMode;
  bringInPercent: number;
  startBB: number;
  levelDuration: number;
  useAnte: boolean;
  anteStartBB: number;
  breakEvery: number;
  breakDuration: number;
  warningTime: number;
}

export interface TournamentRow {
  isBreak: boolean;
  levelNum: number | "—";
  labelText: string;
  sb: number | "—";
  bb: number | "—";
  ante: number | "—";
  /** Calculated bring-in or optional per-row amount. */
  bringIn?: number;
  /** True when bringIn was manually set in the structure editor. */
  bringInIsCustom?: boolean;
  duration: number;
  horseGame?: HorseGame;
  blindLevelNum?: number;
}

export interface Preset {
  id: string;
  name: string;
  config: TournamentConfig;
}

export interface UseTimerOptions {
  secondsLeft: number;
  isPaused: boolean;
  /** Changes whenever the active tournament row changes. */
  timerKey: number;
  onTick: (seconds: number) => void;
  onComplete: () => void;
}

export interface PokerState {
  config: TournamentConfig;
  presets: Preset[];
  activePresetId: string;
  grid: TournamentRow[];
  isCustomGrid: boolean;
  currentIndex: number;
  secondsLeft: number;
  isPaused: boolean;
  timerUpdatedAt: number;
  theme: Theme;
  _hasHydrated: boolean;

  setConfigValue: <K extends keyof TournamentConfig>(
    key: K,
    value: TournamentConfig[K],
  ) => void;
  selectPreset: (presetId: string) => void;
  buildTournament: () => void;
  setIsPaused: (paused: boolean) => void;
  restoreTimerState: () => void;
  setSecondsLeft: (seconds: number | ((prev: number) => number)) => void;
  nextLevel: (auto?: boolean) => void;
  saveCustomGrid: (grid: TournamentRow[]) => void;
  insertCustomRow: (index: number, isBreak: boolean) => void;
  removeCustomRow: (index: number) => void;
  updateCustomRow: (index: number, fields: Partial<TournamentRow>) => void;
  resetCustomGrid: () => void;
  setTheme: (theme: Theme) => void;
  setHasHydrated: (state: boolean) => void;
  // setAutoStart: (value: boolean) => void;
}

export interface Navigation {
  title: string;
  desc: string;
  path: string;
  color: string;
}

export interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
}
