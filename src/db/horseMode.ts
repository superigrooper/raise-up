import type { HorseDiscipline } from "@/types/horse";

export const HORSE_DISCIPLINES: {
  id: HorseDiscipline;
  letter: string;
  name: string;
}[] = [
  { id: "holdem", letter: "H", name: "Fixed Limit Hold’em" },
  { id: "omahaHiLo", letter: "O", name: "Fixed Limit Omaha Hi-Lo" },
  { id: "razz", letter: "R", name: "Razz" },
  { id: "stud", letter: "S", name: "Seven Card Stud" },
  { id: "studHiLo", letter: "E", name: "Stud Hi-Lo 8-or-Better" },
];

/**
 * Small Bet ladder retained from the pre-separation H.O.R.S.E. structure.
 * This list is owned by the standalone mode and can be edited in its settings.
 */
export const HORSE_SMALL_BET_LEVELS: number[] = [
  2, 5, 10, 20, 30, 40, 50, 60, 80, 100, 150, 200, 250, 300, 400, 500,
  600, 800, 1000, 1200, 1400, 1600, 2000, 2500, 3000, 4000, 5000, 6000,
  8000, 10000, 12000, 15000, 20000, 25000, 30000, 40000, 50000, 60000,
  80000, 100000, 120000, 150000, 200000, 300000, 400000, 500000, 600000,
  800000, 1000000,
];
