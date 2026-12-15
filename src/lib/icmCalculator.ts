export interface IcmPlayer {
  id: string;
  name: string;
  stack: number;
}

export interface IcmPlayerResult extends IcmPlayer {
  firstPlaceProbability: number;
  stackShare: number;
  icmEquity: number;
}

export const MAX_ICM_PLAYERS = 15;

/**
 * Calculates exact Independent Chip Model equity.
 *
 * The probability that a given set of players occupies the first k places is
 * calculated with dynamic programming over subsets. This avoids enumerating
 * every finish-order permutation while keeping the result exact.
 */
export function calculateIcmResults(
  players: IcmPlayer[],
  payouts: number[],
): IcmPlayerResult[] {
  if (players.length < 2) {
    throw new Error("Для расчёта необходимо минимум два игрока.");
  }

  if (players.length > MAX_ICM_PLAYERS) {
    throw new Error("Точный расчёт поддерживает не более 15 игроков.");
  }

  if (
    players.some(
      (player) => !Number.isSafeInteger(player.stack) || player.stack <= 0,
    )
  ) {
    throw new Error(
      "Стек каждого игрока должен быть положительным целым числом.",
    );
  }

  if (payouts.length === 0 || payouts.length > players.length) {
    throw new Error(
      "Укажите призы для одного или нескольких мест, но не больше числа игроков.",
    );
  }

  if (payouts.some((payout) => !Number.isFinite(payout) || payout < 0)) {
    throw new Error("Размер каждого приза должен быть неотрицательным числом.");
  }

  const totalPrizePool = payouts.reduce((total, payout) => total + payout, 0);
  if (!Number.isFinite(totalPrizePool) || totalPrizePool <= 0) {
    throw new Error("Общий призовой фонд должен быть больше нуля.");
  }

  const totalStack = players.reduce((total, player) => total + player.stack, 0);
  if (!Number.isSafeInteger(totalStack) || totalStack <= 0) {
    throw new Error("Сумма стеков превышает безопасный диапазон чисел.");
  }

  const stateCount = 1 << players.length;
  const subsetStack = new Float64Array(stateCount);
  const subsetSize = new Uint8Array(stateCount);
  const subsetProbability = new Float64Array(stateCount);
  subsetProbability[0] = 1;

  for (let mask = 1; mask < stateCount; mask += 1) {
    const lowestBit = mask & -mask;
    const playerIndex = 31 - Math.clz32(lowestBit);
    const previousMask = mask ^ lowestBit;

    subsetStack[mask] = subsetStack[previousMask] + players[playerIndex].stack;
    subsetSize[mask] = subsetSize[previousMask] + 1;

    let probability = 0;
    for (let candidates = mask; candidates > 0; candidates &= candidates - 1) {
      const candidateBit = candidates & -candidates;
      const candidateIndex = 31 - Math.clz32(candidateBit);
      const playersBeforeCandidate = mask ^ candidateBit;
      const chipsRemaining = totalStack - subsetStack[playersBeforeCandidate];

      probability +=
        (subsetProbability[playersBeforeCandidate] *
          players[candidateIndex].stack) /
        chipsRemaining;
    }

    subsetProbability[mask] = probability;
  }

  const equities = new Float64Array(players.length);

  for (let placeIndex = 0; placeIndex < payouts.length; placeIndex += 1) {
    const prize = payouts[placeIndex];
    if (prize === 0) continue;

    for (let mask = 0; mask < stateCount; mask += 1) {
      if (subsetSize[mask] !== placeIndex) continue;

      const chipsRemaining = totalStack - subsetStack[mask];
      const probabilityOfPreviousPlaces = subsetProbability[mask];
      if (probabilityOfPreviousPlaces === 0 || chipsRemaining <= 0) continue;

      for (
        let playerIndex = 0;
        playerIndex < players.length;
        playerIndex += 1
      ) {
        const playerBit = 1 << playerIndex;
        if ((mask & playerBit) !== 0) continue;

        const probabilityOfThisPlace =
          (probabilityOfPreviousPlaces * players[playerIndex].stack) /
          chipsRemaining;
        equities[playerIndex] += probabilityOfThisPlace * prize;
      }
    }
  }

  return players.map((player, index) => {
    const stackShare = player.stack / totalStack;
    return {
      ...player,
      firstPlaceProbability: stackShare,
      stackShare,
      icmEquity: equities[index],
    };
  });
}
