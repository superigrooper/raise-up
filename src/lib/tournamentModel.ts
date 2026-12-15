import type { TournamentRow } from "@/types/poker";
import type {
  TournamentActionAvailability,
  TournamentParticipant,
  TournamentSettings,
} from "@/types/tournament";
import reindexGrid from "@/utils/reindexGrid";

function getLastLevelNumber(
  rows: TournamentRow[],
  currentRowIndex: number,
): number | null {
  for (
    let index = Math.min(currentRowIndex, rows.length - 1);
    index >= 0;
    index -= 1
  ) {
    const row = rows[index];
    if (!row.isBreak && typeof row.levelNum === "number") {
      return row.levelNum;
    }
  }

  return null;
}

function isBreakAfterLevel(
  rows: TournamentRow[],
  currentRowIndex: number,
  levelNumber: number | null,
): boolean {
  if (levelNumber === null || !rows[currentRowIndex]?.isBreak) return false;

  return getLastLevelNumber(rows, currentRowIndex - 1) === levelNumber;
}

/**
 * Inserts a break after the selected add-on level when the structure has none.
 */
export function ensureBreakAfterLevel(
  rows: TournamentRow[],
  levelNumber: number,
  duration: number,
): TournamentRow[] {
  const levelIndex = rows.findIndex(
    (row) => !row.isBreak && row.levelNum === levelNumber,
  );
  if (levelIndex < 0 || rows[levelIndex + 1]?.isBreak) return rows;

  const nextRows = [...rows];
  nextRows.splice(levelIndex + 1, 0, {
    isBreak: true,
    levelNum: "—",
    labelText: "Перерыв",
    sb: "—",
    bb: "—",
    ante: "—",
    duration: Number.isSafeInteger(duration) && duration > 0 ? duration : 1,
  });
  return reindexGrid(nextRows);
}

export function getParticipantRebuyCount(
  participant: TournamentParticipant,
): number {
  return participant.entries.filter((entry) => entry.kind === "rebuy").length;
}

export function participantHasAddon(
  participant: TournamentParticipant,
): boolean {
  return participant.entries.some((entry) => entry.kind === "addon");
}

/**
 * The prize pool is derived from the entry ledger rather than player status.
 * Eliminated participants' entries remain part of the total.
 */
export function calculateTournamentPrizePool(
  participants: TournamentParticipant[],
): number {
  return participants.reduce(
    (total, participant) =>
      total +
      participant.entries.reduce(
        (participantTotal, entry) =>
          participantTotal +
          (Number.isFinite(entry.amount) ? Math.max(0, entry.amount) : 0),
        0,
      ),
    0,
  );
}

/**
 * Total chips issued into the tournament. Eliminated players' entries remain
 * included because their chips are still in circulation.
 */
export function calculateTournamentChipTotal(
  participants: TournamentParticipant[],
): number {
  return participants.reduce(
    (total, participant) =>
      total +
      participant.entries.reduce(
        (participantTotal, entry) =>
          participantTotal +
          (Number.isSafeInteger(entry.chips) ? Math.max(0, entry.chips) : 0),
        0,
      ),
    0,
  );
}

/** Average stack from the conserved chip total and remaining player count. */
export function calculateTournamentAverageStack(
  participants: TournamentParticipant[],
): number | null {
  const activeCount = participants.filter(
    (participant) => participant.status === "active",
  ).length;
  if (activeCount === 0) return null;
  return Math.round(calculateTournamentChipTotal(participants) / activeCount);
}

/**
 * A level's following break remains eligible for level-limited registration
 * and rebuys. An add-on is available only in the break after its configured level.
 */
export function getTournamentActionAvailability(
  settings: TournamentSettings,
  currentRowIndex: number,
): TournamentActionAvailability {
  const rows = settings.blindStructure.rows;
  const currentRow = rows[currentRowIndex];

  if (!currentRow) {
    return {
      canRegisterLate: false,
      canRebuy: false,
      canPurchaseAddon: false,
    };
  }

  const currentLevel = getLastLevelNumber(rows, currentRowIndex);
  const isWithinLevelLimit = (limit: number | null) =>
    currentLevel !== null && (limit === null || currentLevel <= limit);

  return {
    canRegisterLate:
      settings.lateRegistration.enabled &&
      isWithinLevelLimit(settings.lateRegistration.availableThroughLevel),
    canRebuy:
      settings.rebuy.enabled &&
      isWithinLevelLimit(settings.rebuy.availableThroughLevel),
    canPurchaseAddon:
      settings.addon.enabled &&
      isBreakAfterLevel(
        rows,
        currentRowIndex,
        settings.addon.availableDuringBreakAfterLevel,
      ),
  };
}

export function canParticipantRebuy(
  settings: TournamentSettings,
  participant: TournamentParticipant,
  currentRowIndex: number,
): boolean {
  const availability = getTournamentActionAvailability(
    settings,
    currentRowIndex,
  );
  const maximum = settings.rebuy.maxPerPlayer;

  return (
    availability.canRebuy &&
    (maximum === null || getParticipantRebuyCount(participant) < maximum)
  );
}

export function canParticipantPurchaseAddon(
  settings: TournamentSettings,
  participant: TournamentParticipant,
  currentRowIndex: number,
): boolean {
  return (
    getTournamentActionAvailability(settings, currentRowIndex)
      .canPurchaseAddon && !participantHasAddon(participant)
  );
}

/** Returns all blocking issues that should be resolved before starting a tournament. */
export function validateTournamentForStart(
  name: string,
  settings: TournamentSettings,
  participants: Array<Pick<TournamentParticipant, "name">>,
): string[] {
  const errors: string[] = [];
  const normalizedName = name.trim();
  const gameLevels = settings.blindStructure.rows.flatMap((row) =>
    !row.isBreak && typeof row.levelNum === "number" ? [row.levelNum] : [],
  );
  const payoutTotal = settings.payouts.rows.reduce(
    (total, row) => total + row.percentage,
    0,
  );

  if (!normalizedName) errors.push("Укажите название турнира.");
  if (participants.length < 2) {
    errors.push(
      "Для запуска необходимо зарегистрировать минимум двух игроков.",
    );
  }
  if (participants.some((participant) => !participant.name.trim())) {
    errors.push("У каждого игрока должно быть указано имя.");
  }
  if (
    !Number.isFinite(settings.buyIn.price) ||
    settings.buyIn.price < 0 ||
    !Number.isSafeInteger(settings.buyIn.startingStack) ||
    settings.buyIn.startingStack <= 0
  ) {
    errors.push("Проверьте бай-ин и стартовый стек.");
  }
  if (gameLevels.length === 0) {
    errors.push("Добавьте хотя бы один игровой уровень в структуру блайндов.");
  }
  if (
    settings.payouts.rows.length === 0 ||
    settings.payouts.rows.some(
      (row) =>
        !Number.isFinite(row.percentage) ||
        row.percentage < 0 ||
        row.percentage > 100,
    ) ||
    Math.abs(payoutTotal - 100) >= 0.001
  ) {
    errors.push("Распределение призовых мест должно составлять ровно 100%.");
  }
  if (
    settings.rebuy.enabled &&
    (!Number.isFinite(settings.rebuy.price) ||
      settings.rebuy.price < 0 ||
      !Number.isSafeInteger(settings.rebuy.chips) ||
      settings.rebuy.chips <= 0 ||
      (settings.rebuy.availableThroughLevel !== null &&
        (!Number.isSafeInteger(settings.rebuy.availableThroughLevel) ||
          settings.rebuy.availableThroughLevel < 1 ||
          !gameLevels.includes(settings.rebuy.availableThroughLevel))) ||
      (settings.rebuy.maxPerPlayer !== null &&
        (!Number.isSafeInteger(settings.rebuy.maxPerPlayer) ||
          settings.rebuy.maxPerPlayer < 1)))
  ) {
    errors.push("Проверьте настройки ребаев.");
  }
  if (
    settings.addon.enabled &&
    (!Number.isFinite(settings.addon.price) ||
      settings.addon.price < 0 ||
      !Number.isSafeInteger(settings.addon.chips) ||
      settings.addon.chips <= 0 ||
      settings.addon.availableDuringBreakAfterLevel === null ||
      !Number.isSafeInteger(settings.addon.availableDuringBreakAfterLevel) ||
      settings.addon.availableDuringBreakAfterLevel < 1 ||
      !settings.blindStructure.rows.some((_row, index) =>
        isBreakAfterLevel(
          settings.blindStructure.rows,
          index,
          settings.addon.availableDuringBreakAfterLevel,
        ),
      ))
  ) {
    errors.push("Проверьте настройки аддона и уровень его доступности.");
  }
  if (
    settings.lateRegistration.enabled &&
    settings.lateRegistration.availableThroughLevel !== null &&
    (!Number.isSafeInteger(settings.lateRegistration.availableThroughLevel) ||
      settings.lateRegistration.availableThroughLevel < 1 ||
      !gameLevels.includes(settings.lateRegistration.availableThroughLevel))
  ) {
    errors.push(
      "Уровень закрытия поздней регистрации должен быть не меньше 1.",
    );
  }

  return errors;
}
