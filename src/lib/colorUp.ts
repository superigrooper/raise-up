export interface ColorUpPlayer {
  id: string;
  name: string;
  chipCounts: Record<number, number>;
}

export interface ColorUpPlayerResult {
  id: string;
  name: string;
  originalStackValue: number;
  removedChipValue: number;
  retainedChipValue: number;
  newTargetChips: number;
  raceRemainder: number;
  stackValueAfterExchange: number;
}

export interface ColorUpResult {
  targetDenomination: number;
  removedDenominations: number[];
  totalOriginalStackValue: number;
  totalRemovedChipValue: number;
  totalNewTargetChips: number;
  totalRaceRemainder: number;
  totalStackValueAfterExchange: number;
  players: ColorUpPlayerResult[];
}

/**
 * Converts chips below the selected denomination into whole target chips.
 * Per-player remainders are left for the tournament's chip-race procedure.
 */
export function calculateColorUp(
  players: ColorUpPlayer[],
  denominations: number[],
  targetDenomination: number,
): ColorUpResult {
  const sortedDenominations = [...denominations].sort((a, b) => a - b);
  const uniqueDenominations = new Set(sortedDenominations);

  if (sortedDenominations.length < 2) {
    throw new Error("Добавьте не менее двух номиналов фишек.");
  }

  if (
    sortedDenominations.some(
      (denomination) =>
        !Number.isSafeInteger(denomination) || denomination <= 0,
    ) ||
    uniqueDenominations.size !== sortedDenominations.length
  ) {
    throw new Error(
      "Номиналы должны быть уникальными положительными целыми числами.",
    );
  }

  if (
    !uniqueDenominations.has(targetDenomination) ||
    targetDenomination <= sortedDenominations[0]
  ) {
    throw new Error(
      "Выберите номинал выше самого маленького — он останется в игре.",
    );
  }

  if (players.length === 0) {
    throw new Error("Добавьте хотя бы одного игрока.");
  }

  const removedDenominations = sortedDenominations.filter(
    (denomination) => denomination < targetDenomination,
  );
  const retainedDenominations = sortedDenominations.filter(
    (denomination) => denomination >= targetDenomination,
  );

  const results = players.map((player) => {
    if (!player.name.trim()) {
      throw new Error("У каждого игрока должно быть указано имя.");
    }

    for (const denomination of sortedDenominations) {
      const count = player.chipCounts[denomination] ?? 0;
      if (!Number.isSafeInteger(count) || count < 0) {
        throw new Error(
          [
            "Количество фишек номиналом ",
            String(denomination),
            " у игрока «",
            player.name,
            "» должно быть целым неотрицательным числом.",
          ].join(""),
        );
      }
    }

    const originalStackValue = sortedDenominations.reduce(
      (total, denomination) =>
        total + denomination * (player.chipCounts[denomination] ?? 0),
      0,
    );
    const removedChipValue = removedDenominations.reduce(
      (total, denomination) =>
        total + denomination * (player.chipCounts[denomination] ?? 0),
      0,
    );
    const retainedChipValue = retainedDenominations.reduce(
      (total, denomination) =>
        total + denomination * (player.chipCounts[denomination] ?? 0),
      0,
    );

    if (
      !Number.isSafeInteger(originalStackValue) ||
      !Number.isSafeInteger(removedChipValue) ||
      !Number.isSafeInteger(retainedChipValue)
    ) {
      throw new Error("Сумма стека превышает безопасный диапазон чисел.");
    }

    const newTargetChips = Math.floor(
      removedChipValue / targetDenomination,
    );
    const raceRemainder = removedChipValue % targetDenomination;
    const stackValueAfterExchange =
      retainedChipValue + newTargetChips * targetDenomination;

    return {
      id: player.id,
      name: player.name.trim(),
      originalStackValue,
      removedChipValue,
      retainedChipValue,
      newTargetChips,
      raceRemainder,
      stackValueAfterExchange,
    };
  });

  return {
    targetDenomination,
    removedDenominations,
    totalOriginalStackValue: results.reduce(
      (total, player) => total + player.originalStackValue,
      0,
    ),
    totalRemovedChipValue: results.reduce(
      (total, player) => total + player.removedChipValue,
      0,
    ),
    totalNewTargetChips: results.reduce(
      (total, player) => total + player.newTargetChips,
      0,
    ),
    totalRaceRemainder: results.reduce(
      (total, player) => total + player.raceRemainder,
      0,
    ),
    totalStackValueAfterExchange: results.reduce(
      (total, player) => total + player.stackValueAfterExchange,
      0,
    ),
    players: results,
  };
}
