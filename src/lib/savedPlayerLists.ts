export interface SavedPlayerEntry {
  id: string;
  name: string;
}

export interface SavedPlayerList {
  id: string;
  name: string;
  players: SavedPlayerEntry[];
  updatedAt: number;
}

export const SAVED_PLAYER_LISTS_STORAGE_KEY = "raise-up-saved-player-lists-v1";

export function createSavedPlayerId(prefix = "saved-player"): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createSavedPlayerEntries(names: string[]): SavedPlayerEntry[] {
  return names
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => ({ id: createSavedPlayerId(), name }));
}

/** Reads both the current saved-list format and the legacy playerNames format. */
export function parseSavedPlayerLists(raw: string): SavedPlayerList[] {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];

  return parsed.flatMap((item): SavedPlayerList[] => {
    if (!item || typeof item !== "object") return [];
    const list = item as Record<string, unknown>;
    const rawPlayers = Array.isArray(list.players)
      ? list.players
      : Array.isArray(list.playerNames)
        ? list.playerNames
        : [];
    const players = rawPlayers.flatMap((entry): SavedPlayerEntry[] => {
      if (typeof entry === "string" && entry.trim()) {
        return [{ id: createSavedPlayerId(), name: entry.trim() }];
      }
      if (!entry || typeof entry !== "object") return [];
      const player = entry as Record<string, unknown>;
      if (typeof player.name !== "string" || !player.name.trim()) return [];
      return [
        {
          id: typeof player.id === "string" ? player.id : createSavedPlayerId(),
          name: player.name.trim(),
        },
      ];
    });

    if (
      typeof list.id !== "string" ||
      typeof list.name !== "string" ||
      !list.name.trim() ||
      players.length === 0
    ) {
      return [];
    }

    return [
      {
        id: list.id,
        name: list.name.trim(),
        players,
        updatedAt:
          typeof list.updatedAt === "number" && Number.isFinite(list.updatedAt)
            ? list.updatedAt
            : Date.now(),
      },
    ];
  });
}
