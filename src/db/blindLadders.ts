import type { BlindLadder } from "@/types/poker";

/**
 * Первая встроенная лесенка вынесена в данные без изменения прежних значений.
 * Коэффициенты умножаются на referenceBB (2), чтобы лесенку можно было
 * масштабировать в следующем этапе, не смешивая её с параметрами турнира.
 */
export const STANDARD_BLIND_LADDER: BlindLadder = {
  id: "standard",
  name: "Стандартная",
  referenceBB: 2,
  steps: [
    1, 2.5, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 125, 150, 200, 250, 300,
    400, 500, 600, 700, 800, 1000, 1250, 1500, 2000, 2500, 3000, 4000, 5000,
    6000, 7500, 10000, 12500, 15000, 20000, 25000, 30000, 40000, 50000, 60000,
    75000, 100000, 150000, 200000, 250000, 300000, 400000, 500000,
  ],
  continuation: {
    multiplier: 1.5,
    roundTo: 100000,
  },
};

export const BUILT_IN_BLIND_LADDERS: readonly BlindLadder[] = [
  STANDARD_BLIND_LADDER,
];
