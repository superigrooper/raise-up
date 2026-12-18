export const APP_BACKUP_SCHEMA_VERSION = 1;

export const APP_BACKUP_STORAGE_KEYS = [
  "poker-timer",
  "horse-mode",
  "raise-up-tournaments",
  "raise-up-saved-player-lists-v1",
] as const;

export type AppBackupStorageKey = (typeof APP_BACKUP_STORAGE_KEYS)[number];

type PersistedEnvelope = {
  state: Record<string, unknown>;
  version?: number;
};

type BackupStorageValue = PersistedEnvelope | Record<string, unknown>[] | null;

export interface AppBackup {
  app: "twosevencall" | "raise-up";
  schemaVersion: typeof APP_BACKUP_SCHEMA_VERSION;
  createdAt: string;
  data: Record<AppBackupStorageKey, BackupStorageValue>;
}

export interface BackupStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPersistedEnvelope(value: unknown): value is PersistedEnvelope {
  return (
    isRecord(value) &&
    isRecord(value.state) &&
    (value.version === undefined || Number.isSafeInteger(value.version))
  );
}

function isSavedPlayerList(value: unknown): value is Record<string, unknown> {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    !value.name.trim()
  ) {
    return false;
  }

  const players = Array.isArray(value.players)
    ? value.players
    : Array.isArray(value.playerNames)
      ? value.playerNames
      : null;

  if (!players || players.length === 0) return false;

  return players.every(
    (player) =>
      (typeof player === "string" && player.trim().length > 0) ||
      (isRecord(player) &&
        typeof player.name === "string" &&
        player.name.trim().length > 0),
  );
}

function isStorageValue(
  key: AppBackupStorageKey,
  value: unknown,
): value is BackupStorageValue {
  if (value === null) return true;
  if (key === "raise-up-saved-player-lists-v1") {
    return Array.isArray(value) && value.every(isSavedPlayerList);
  }
  return isPersistedEnvelope(value);
}

function validateBackup(value: unknown): AppBackup {
  if (
    !isRecord(value) ||
    (value.app !== "twosevencall" && value.app !== "raise-up") ||
    value.schemaVersion !== APP_BACKUP_SCHEMA_VERSION ||
    typeof value.createdAt !== "string" ||
    !Number.isFinite(Date.parse(value.createdAt)) ||
    !isRecord(value.data)
  ) {
    throw new Error(
      "Файл не является резервной копией TWOSEVENCALL поддерживаемого формата.",
    );
  }

  const data = value.data;
  const keys = Object.keys(data);
  if (
    keys.length !== APP_BACKUP_STORAGE_KEYS.length ||
    APP_BACKUP_STORAGE_KEYS.some(
      (key) => !Object.hasOwn(data, key) || !isStorageValue(key, data[key]),
    )
  ) {
    throw new Error(
      "Структура резервной копии повреждена или содержит неподдерживаемые данные.",
    );
  }

  return value as unknown as AppBackup;
}

function parseStoredValue(
  key: AppBackupStorageKey,
  rawValue: string | null,
): BackupStorageValue {
  if (rawValue === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawValue);
  } catch {
    throw new Error(`Не удалось прочитать локальные данные: ${key}.`);
  }

  if (!isStorageValue(key, parsed)) {
    throw new Error(`Локальные данные имеют неизвестный формат: ${key}.`);
  }

  return parsed;
}

export function createAppBackup(
  storage: BackupStorage,
  createdAt = new Date(),
): AppBackup {
  if (!Number.isFinite(createdAt.getTime())) {
    throw new Error("Указана некорректная дата резервной копии.");
  }

  const data = Object.fromEntries(
    APP_BACKUP_STORAGE_KEYS.map((key) => [
      key,
      parseStoredValue(key, storage.getItem(key)),
    ]),
  ) as Record<AppBackupStorageKey, BackupStorageValue>;

  return {
    app: "twosevencall",
    schemaVersion: APP_BACKUP_SCHEMA_VERSION,
    createdAt: createdAt.toISOString(),
    data,
  };
}

export function parseAppBackup(rawValue: string): AppBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawValue);
  } catch {
    throw new Error("Файл не содержит корректный JSON.");
  }

  return validateBackup(parsed);
}

export function restoreAppBackup(
  storage: BackupStorage,
  backup: AppBackup,
): void {
  const validatedBackup = validateBackup(backup);
  const previousValues = APP_BACKUP_STORAGE_KEYS.map((key) => ({
    key,
    value: storage.getItem(key),
  }));

  try {
    for (const key of APP_BACKUP_STORAGE_KEYS) {
      const value = validatedBackup.data[key];
      if (value === null) {
        storage.removeItem(key);
      } else {
        storage.setItem(key, JSON.stringify(value));
      }
    }
  } catch {
    let rollbackFailed = false;

    for (const item of previousValues) {
      try {
        if (item.value === null) {
          storage.removeItem(item.key);
        } else {
          storage.setItem(item.key, item.value);
        }
      } catch {
        rollbackFailed = true;
      }
    }

    if (rollbackFailed) {
      throw new Error(
        "Не удалось восстановить резервную копию и полностью вернуть прежние данные. Проверьте свободное место в хранилище.",
      );
    }

    throw new Error(
      "Не удалось записать резервную копию. Исходные данные возвращены.",
    );
  }
}
