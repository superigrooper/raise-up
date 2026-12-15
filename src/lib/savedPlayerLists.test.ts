import { describe, expect, it } from "vitest";
import {
  createSavedPlayerEntries,
  parseSavedPlayerLists,
} from "@/lib/savedPlayerLists";

describe("saved player lists", () => {
  it("parses lists created by the former registration page", () => {
    const lists = parseSavedPlayerLists(
      JSON.stringify([
        {
          id: "list-current",
          name: "Пятничная игра",
          players: [
            { id: "player-1", name: " Анна " },
            { id: "player-2", name: "Борис" },
          ],
          updatedAt: 123,
        },
        {
          id: "list-legacy",
          name: "Старый формат",
          playerNames: ["Вера", " Григорий "],
        },
      ]),
    );

    expect(lists).toHaveLength(2);
    expect(lists[0]).toMatchObject({
      id: "list-current",
      name: "Пятничная игра",
      updatedAt: 123,
      players: [
        { id: "player-1", name: "Анна" },
        { id: "player-2", name: "Борис" },
      ],
    });
    expect(lists[1].players.map((player) => player.name)).toEqual([
      "Вера",
      "Григорий",
    ]);
  });

  it("ignores malformed and empty lists", () => {
    const lists = parseSavedPlayerLists(
      JSON.stringify([
        null,
        { id: "missing-name", players: [{ name: "Анна" }] },
        { id: "empty", name: "Пустой", players: [" ", null] },
        { id: "valid", name: "Состав", players: ["Борис"] },
      ]),
    );

    expect(lists).toHaveLength(1);
    expect(lists[0].name).toBe("Состав");
    expect(lists[0].players[0].name).toBe("Борис");
  });

  it("trims player names and excludes empty entries when saving", () => {
    expect(
      createSavedPlayerEntries([" Анна ", "", "  ", "Борис"]).map(
        (player) => player.name,
      ),
    ).toEqual(["Анна", "Борис"]);
  });
});
