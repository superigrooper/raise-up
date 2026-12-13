export type PayoutProfileId =
  | "home"
  | "standard"
  | "flat"
  | "top-heavy"
  | "custom";

export interface PayoutRow {
  place: number;
  percentage: number;
}

export interface TournamentPlayer {
  id: string;
  name: string;
  rebuys: number;
  hasAddon: boolean;
}

export interface EntryPrices {
  buyIn: number;
  rebuy: number;
  addon: number;
}

export const payoutProfiles: Array<{
  id: Exclude<PayoutProfileId, "custom">;
  label: string;
  description: string;
}> = [
  {
    id: "home",
    label: "Домашняя",
    description: "До 4 игроков — победитель забирает всё; с 5 игроков — 70/30.",
  },
  {
    id: "standard",
    label: "Стандартная",
    description: "Классические турнирные пропорции.",
  },
  {
    id: "flat",
    label: "Ровная",
    description: "Более равномерные выплаты между призовыми местами.",
  },
  {
    id: "top-heavy",
    label: "В пользу победителя",
    description: "Больше призовых получает первое место.",
  },
];

const homePercentages: number[][] = [
  [100],
  [100],
  [70, 30],
  [50, 30, 20],
  [45, 25, 18, 12],
  [40, 25, 18, 10, 7],
  [37, 23, 16, 11, 8, 5],
  [35, 22, 15, 11, 8, 5, 4],
  [33, 21, 14, 11, 8, 5, 4, 4],
  [30, 20, 14, 10, 8, 6, 5, 4, 3],
  [30, 18, 13, 10, 8, 6, 5, 4, 3, 3],
];

const payoutPercentages: Record<
  Exclude<PayoutProfileId, "custom">,
  number[][]
> = {
  home: homePercentages,
  standard: [
    [100],
    [100],
    [65, 35],
    [50, 30, 20],
    [45, 25, 18, 12],
    [40, 25, 18, 10, 7],
    [37, 23, 16, 11, 8, 5],
    [35, 22, 15, 11, 8, 5, 4],
    [33, 21, 14, 11, 8, 5, 4, 4],
    [30, 20, 14, 10, 8, 6, 5, 4, 3],
    [30, 18, 13, 10, 8, 6, 5, 4, 3, 3],
  ],
  flat: [
    [100],
    [100],
    [60, 40],
    [45, 33, 22],
    [40, 30, 20, 10],
    [34, 24, 18, 14, 10],
    [30, 22, 17, 13, 10, 8],
    [28, 20, 16, 12, 10, 8, 6],
    [26, 18, 14, 12, 10, 8, 7, 5],
    [24, 17, 13, 11, 9, 8, 7, 6, 5],
    [22, 16, 13, 11, 9, 8, 7, 6, 5, 3],
  ],
  "top-heavy": [
    [100],
    [100],
    [70, 30],
    [60, 30, 10],
    [50, 25, 15, 10],
    [45, 25, 15, 10, 5],
    [42, 24, 14, 10, 6, 4],
    [40, 22, 14, 9, 7, 5, 3],
    [38, 21, 13, 9, 7, 5, 4, 3],
    [36, 20, 13, 9, 7, 5, 4, 3, 3],
    [35, 19, 12, 9, 7, 5, 4, 3, 3, 3],
  ],
};

export function getDefaultPaidPlaces(playerCount: number): number {
  const count = Math.max(0, Math.floor(playerCount));

  if (count <= 4) return 1;
  if (count <= 7) return 2;
  if (count <= 9) return 3;
  if (count <= 12) return 4;
  if (count <= 15) return 5;
  if (count <= 20) return 6;
  if (count <= 25) return 7;
  if (count <= 30) return 8;
  if (count <= 35) return 9;
  return 10;
}

export function getPayoutRows(
  playerCount: number,
  profile: Exclude<PayoutProfileId, "custom">,
): PayoutRow[] {
  const places = getDefaultPaidPlaces(playerCount);
  const percentages = payoutPercentages[profile][places];

  return percentages.map((percentage, index) => ({
    place: index + 1,
    percentage,
  }));
}


function distributePercentages(total: number, weights: number[]): number[] {
  if (weights.length === 0) return [];

  const safeWeights = weights.map((weight) =>
    Number.isFinite(weight) ? Math.max(0, weight) : 0,
  );
  const weightTotal = safeWeights.reduce((sum, weight) => sum + weight, 0);
  const effectiveWeights =
    weightTotal > 0 ? safeWeights : safeWeights.map(() => 1);
  const effectiveTotal = effectiveWeights.reduce(
    (sum, weight) => sum + weight,
    0,
  );
  const exactShares = effectiveWeights.map(
    (weight) => (total * weight) / effectiveTotal,
  );
  const shares = exactShares.map((share) => Math.floor(share));
  const remainder = total - shares.reduce((sum, share) => sum + share, 0);
  const remainderOrder = exactShares
    .map((share, index) => ({
      index,
      fraction: share - shares[index],
    }))
    .sort(
      (left, right) =>
        right.fraction - left.fraction || left.index - right.index,
    );

  for (let index = 0; index < remainder; index += 1) {
    shares[remainderOrder[index % remainderOrder.length].index] += 1;
  }

  return shares;
}

export function normalizePayoutRows(rows: PayoutRow[]): PayoutRow[] {
  if (rows.length === 0) return [];

  const percentages = distributePercentages(
    100,
    rows.map((row) => row.percentage),
  );

  return rows.map((row, index) => ({
    ...row,
    place: index + 1,
    percentage: percentages[index],
  }));
}

export function rebalancePayoutRows(
  rows: PayoutRow[],
  changedIndex: number,
  requestedPercentage: number,
): PayoutRow[] {
  if (rows.length === 0) return [];
  if (changedIndex < 0 || changedIndex >= rows.length) {
    return normalizePayoutRows(rows);
  }
  if (rows.length === 1) {
    return [{ ...rows[0], place: 1, percentage: 100 }];
  }

  const fixedPercentage = Math.min(
    100,
    Math.max(0, Math.round(requestedPercentage)),
  );
  const otherIndexes = rows.flatMap((_, index) =>
    index === changedIndex ? [] : [index],
  );
  const redistributed = distributePercentages(
    100 - fixedPercentage,
    otherIndexes.map((index) => rows[index].percentage),
  );
  let redistributedIndex = 0;

  return rows.map((row, index) => ({
    ...row,
    place: index + 1,
    percentage:
      index === changedIndex
        ? fixedPercentage
        : redistributed[redistributedIndex++],
  }));
}

export function calculatePlayerInvestment(
  player: TournamentPlayer,
  prices: EntryPrices,
): number {
  return (
    Math.max(0, prices.buyIn) +
    Math.max(0, player.rebuys) * Math.max(0, prices.rebuy) +
    (player.hasAddon ? Math.max(0, prices.addon) : 0)
  );
}

export function calculatePrizePool(
  players: TournamentPlayer[],
  prices: EntryPrices,
): number {
  return players.reduce(
    (total, player) => total + calculatePlayerInvestment(player, prices),
    0,
  );
}

export function calculatePayoutAmounts(
  prizePool: number,
  rows: PayoutRow[],
): number[] {
  if (rows.length === 0) return [];

  const totalPercentage = rows.reduce(
    (total, row) => total + Math.max(0, row.percentage),
    0,
  );
  const pool = Math.max(0, Math.round(prizePool));

  if (Math.abs(totalPercentage - 100) < 0.001) {
    const amounts = rows.map((row) =>
      Math.floor((pool * Math.max(0, row.percentage)) / 100),
    );
    const remainder =
      pool - amounts.reduce((total, amount) => total + amount, 0);
    amounts[0] += remainder;
    return amounts;
  }

  return rows.map((row) =>
    Math.round((pool * Math.max(0, row.percentage)) / 100),
  );
}
