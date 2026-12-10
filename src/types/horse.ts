export type HorseDiscipline =
  | "holdem"
  | "omahaHiLo"
  | "razz"
  | "stud"
  | "studHiLo";

export interface HorseConfig {
  /** Number of players. Applied when the next discipline begins. */
  playersCount: number;
  /** Bring-in as a percentage of Small Bet in Razz and Stud disciplines. */
  bringInPercent: number;
  /** Number of complete H.O.R.S.E. rotations at one Small Bet level. */
  cyclesPerBlindLevel: number;
  /** Insert a manual break after this many completed blind levels; 0 disables breaks. */
  breakEveryLevels: number;
  /** Duration of each break in minutes. */
  breakDurationMinutes: number;
  /** Ordered Small Bet values. Each value represents one blind level. */
  smallBetLevels: number[];
}

export interface HorsePreset {
  id: string;
  name: string;
  description: string;
  config: HorseConfig;
}

export interface HorseStore {
  config: HorseConfig;
  activePresetId: string;
  currentDisciplineIndex: number;
  currentBlindLevelIndex: number;
  completedCyclesAtBlindLevel: number;
  handsCompleted: number;
  /** Snapshot of playersCount taken when the current discipline begins. */
  handsTarget: number;
  /** The current discipline is complete and awaits an explicit advance. */
  isAwaitingNextDiscipline: boolean;
  isStarted: boolean;
  isOnBreak: boolean;
  /** Absolute timestamp when the current break should end. */
  breakEndsAt: number | null;
  isFinished: boolean;
  _hasHydrated: boolean;

  selectPreset: (presetId: string) => void;
  setPlayersCount: (count: number) => void;
  setBringInPercent: (percent: number) => void;
  setCyclesPerBlindLevel: (count: number) => void;
  setBreakEveryLevels: (count: number) => void;
  setBreakDurationMinutes: (minutes: number) => void;
  applySmallBetLevels: (levels: number[]) => void;
  startTournament: () => void;
  completeHand: () => void;
  advanceDiscipline: () => void;
  continueFromBreak: () => void;
  resetTournament: () => void;
  setHasHydrated: (value: boolean) => void;
}
