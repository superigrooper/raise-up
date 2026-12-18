import { describe, expect, it } from "vitest";
import {
  APP_BACKUP_STORAGE_KEYS,
  createAppBackup,
  parseAppBackup,
  restoreAppBackup,
} from "./appBackup";

function createMemoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
}

function createValidBackup() {
  return {
    app: "twosevencall",
    schemaVersion: 1,
    createdAt: "2026-12-15T12:00:00.000Z",
    data: {
      "poker-timer": { state: { theme: "navy" }, version: 13 },
      "horse-mode": { state: { isStarted: true }, version: 5 },
      "raise-up-tournaments": {
        state: { templates: [], sessions: [], activeSessionId: null },
        version: 1,
      },
      "raise-up-saved-player-lists-v1": [
        {
          id: "list-1",
          name: "Домашняя игра",
          players: [{ id: "player-1", name: "Анна" }],
          updatedAt: 1,
        },
      ],
    },
  };
}

describe("резервная копия приложения", () => {
  it("собирает все хранилища в один файл и включает отсутствующие ключи как null", () => {
    const storage = createMemoryStorage({
      "poker-timer": JSON.stringify({
        state: { theme: "light" },
        version: 13,
      }),
      "raise-up-saved-player-lists-v1": "[]",
    });

    const backup = createAppBackup(
      storage,
      new Date("2026-12-15T12:00:00.000Z"),
    );

    expect(backup.app).toBe("twosevencall");
    expect(backup.schemaVersion).toBe(1);
    expect(backup.createdAt).toBe("2026-12-15T12:00:00.000Z");
    expect(Object.keys(backup.data)).toEqual([...APP_BACKUP_STORAGE_KEYS]);
    expect(backup.data["poker-timer"]).toEqual({
      state: { theme: "light" },
      version: 13,
    });
    expect(backup.data["horse-mode"]).toBeNull();
    expect(backup.data["raise-up-tournaments"]).toBeNull();
    expect(backup.data["raise-up-saved-player-lists-v1"]).toEqual([]);
  });

  it("отклоняет повреждённые или неизвестные локальные данные вместо тихого пропуска", () => {
    const storage = createMemoryStorage({
      "poker-timer": "{broken",
    });

    expect(() => createAppBackup(storage)).toThrow(
      "Не удалось прочитать локальные данные: poker-timer.",
    );
  });

  it("разбирает резервную копию и сохраняет старый формат списков playerNames", () => {
    const backup = {
      ...createValidBackup(),
      data: {
        ...createValidBackup().data,
        "raise-up-saved-player-lists-v1": [
          {
            id: "legacy-list",
            name: "Старый список",
            playerNames: ["Анна", "Борис"],
          },
        ],
      },
    };

    const parsed = parseAppBackup(JSON.stringify(backup));

    expect(parsed.data["raise-up-saved-player-lists-v1"]).toEqual(
      backup.data["raise-up-saved-player-lists-v1"],
    );
  });

  it("сохраняет совместимость со старыми резервными копиями Raise Up", () => {
    const legacyBackup = {
      ...createValidBackup(),
      app: "raise-up",
    };

    expect(parseAppBackup(JSON.stringify(legacyBackup)).app).toBe("raise-up");
  });

  it.each([
    ["чужое приложение", { ...createValidBackup(), app: "other" }],
    ["неподдерживаемая версия", { ...createValidBackup(), schemaVersion: 2 }],
    [
      "отсутствующее хранилище",
      {
        ...createValidBackup(),
        data: { "poker-timer": null },
      },
    ],
    [
      "некорректная версия Zustand",
      {
        ...createValidBackup(),
        data: {
          ...createValidBackup().data,
          "poker-timer": { state: {}, version: 1.5 },
        },
      },
    ],
    [
      "повреждённый список игроков",
      {
        ...createValidBackup(),
        data: {
          ...createValidBackup().data,
          "raise-up-saved-player-lists-v1": [
            { id: "list", name: "Список", players: [null] },
          ],
        },
      },
    ],
  ])("не принимает резервную копию с ошибкой: %s", (_label, backup) => {
    expect(() => parseAppBackup(JSON.stringify(backup))).toThrow();
  });

  it("полностью заменяет данные и удаляет ключи, которых не было в резервной копии", () => {
    const storage = createMemoryStorage({
      "poker-timer": JSON.stringify({ state: { theme: "navy" }, version: 13 }),
      "horse-mode": JSON.stringify({ state: { isStarted: true }, version: 5 }),
      "raise-up-tournaments": JSON.stringify({
        state: {
          templates: [],
          sessions: [{ id: "old" }],
          activeSessionId: "old",
        },
        version: 1,
      }),
      "raise-up-saved-player-lists-v1": "[]",
    });
    const incoming = parseAppBackup(JSON.stringify(createValidBackup()));
    incoming.data["poker-timer"] = {
      state: { theme: "light" },
      version: 13,
    };
    incoming.data["horse-mode"] = null;
    incoming.data["raise-up-tournaments"] = null;
    incoming.data["raise-up-saved-player-lists-v1"] = null;

    restoreAppBackup(storage, incoming);

    expect(JSON.parse(storage.getItem("poker-timer") ?? "null")).toEqual({
      state: { theme: "light" },
      version: 13,
    });
    expect(storage.getItem("horse-mode")).toBeNull();
    expect(storage.getItem("raise-up-tournaments")).toBeNull();
    expect(storage.getItem("raise-up-saved-player-lists-v1")).toBeNull();
  });

  it("возвращает исходные данные при ошибке записи", () => {
    const initial = {
      "poker-timer": JSON.stringify({ state: { theme: "navy" }, version: 13 }),
      "horse-mode": JSON.stringify({ state: { isStarted: true }, version: 5 }),
    };
    const storage = createMemoryStorage(initial);
    const originalSetItem = storage.setItem;
    let shouldFail = true;
    storage.setItem = (key, value) => {
      if (key === "raise-up-tournaments" && shouldFail) {
        shouldFail = false;
        throw new Error("quota exceeded");
      }
      originalSetItem(key, value);
    };

    expect(() =>
      restoreAppBackup(
        storage,
        parseAppBackup(JSON.stringify(createValidBackup())),
      ),
    ).toThrow("Исходные данные возвращены.");
    expect(storage.getItem("poker-timer")).toBe(initial["poker-timer"]);
    expect(storage.getItem("horse-mode")).toBe(initial["horse-mode"]);
    expect(storage.getItem("raise-up-tournaments")).toBeNull();
  });
});
