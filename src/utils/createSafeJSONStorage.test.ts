import { afterEach, describe, expect, it, vi } from "vitest";
import createSafeJSONStorage from "./createSafeJSONStorage";

interface TestState {
  count: number;
  label?: string;
}

function installStorage(initialValue: string | null = null) {
  const values = new Map<string, string>();
  if (initialValue !== null) values.set("test-store", initialValue);

  const storage = {
    getItem: vi.fn((name: string) => values.get(name) ?? null),
    setItem: vi.fn((name: string, value: string) => {
      values.set(name, value);
    }),
    removeItem: vi.fn((name: string) => {
      values.delete(name);
    }),
  };

  vi.stubGlobal("localStorage", storage);
  return { storage, values };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

function createTestStorage() {
  const storage = createSafeJSONStorage<TestState>();
  if (!storage) {
    throw new Error("localStorage is unavailable in this test");
  }
  return storage;
}

describe("createSafeJSONStorage", () => {
  it("returns null when no persisted item exists", () => {
    installStorage();
    const storage = createTestStorage();

    expect(storage.getItem("test-store")).toBeNull();
  });

  it("reads a valid Zustand persistence envelope", () => {
    const envelope = { state: { count: 7, label: "saved" }, version: 3 };
    installStorage(JSON.stringify(envelope));
    const storage = createTestStorage();

    expect(storage.getItem("test-store")).toEqual(envelope);
  });

  it("accepts a legacy envelope without an explicit version", () => {
    const envelope = { state: { count: 4 } };
    installStorage(JSON.stringify(envelope));
    const storage = createTestStorage();

    expect(storage.getItem("test-store")).toEqual(envelope);
  });

  it("removes malformed JSON and returns null", () => {
    const { storage, values } = installStorage("{broken-json");
    const safeStorage = createTestStorage();

    expect(safeStorage.getItem("test-store")).toBeNull();
    expect(storage.removeItem).toHaveBeenCalledWith("test-store");
    expect(values.has("test-store")).toBe(false);
  });

  it.each([
    ["null", "null"],
    ["an array", "[]"],
    ["a missing state field", JSON.stringify({ version: 1 })],
    ["an array state", JSON.stringify({ state: [], version: 1 })],
    ["a string state", JSON.stringify({ state: "invalid", version: 1 })],
    ["a fractional version", JSON.stringify({ state: {}, version: 1.5 })],
    ["a string version", JSON.stringify({ state: {}, version: "1" })],
  ])("removes an invalid persistence envelope (%s)", (_description, rawValue) => {
    const { storage, values } = installStorage(rawValue);
    const safeStorage = createTestStorage();

    expect(safeStorage.getItem("test-store")).toBeNull();
    expect(storage.removeItem).toHaveBeenCalledWith("test-store");
    expect(values.has("test-store")).toBe(false);
  });

  it("keeps the application usable when reading storage throws", () => {
    const storage = {
      getItem: vi.fn(() => {
        throw new Error("storage blocked");
      }),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    };
    vi.stubGlobal("localStorage", storage);
    const safeStorage = createTestStorage();

    expect(() => safeStorage.getItem("test-store")).not.toThrow();
    expect(safeStorage.getItem("test-store")).toBeNull();
    expect(storage.removeItem).not.toHaveBeenCalled();
  });

  it("keeps the application usable when removing an invalid item throws", () => {
    const storage = {
      getItem: vi.fn(() => JSON.stringify({ state: [], version: 1 })),
      setItem: vi.fn(),
      removeItem: vi.fn(() => {
        throw new Error("storage is read-only");
      }),
    };
    vi.stubGlobal("localStorage", storage);
    const safeStorage = createTestStorage();

    expect(() => safeStorage.getItem("test-store")).not.toThrow();
    expect(safeStorage.getItem("test-store")).toBeNull();
    expect(storage.removeItem).toHaveBeenCalled();
  });

  it("serializes persisted state into the Zustand envelope", () => {
    const { storage, values } = installStorage();
    const safeStorage = createTestStorage();
    const envelope = { state: { count: 12 }, version: 3 };

    safeStorage.setItem("test-store", envelope);

    expect(storage.setItem).toHaveBeenCalledWith(
      "test-store",
      JSON.stringify(envelope),
    );
    expect(JSON.parse(values.get("test-store") ?? "null")).toEqual(envelope);
  });

  it("ignores storage write failures", () => {
    const storage = {
      getItem: vi.fn(() => null),
      setItem: vi.fn(() => {
        throw new Error("storage quota exceeded");
      }),
      removeItem: vi.fn(),
    };
    vi.stubGlobal("localStorage", storage);
    const safeStorage = createTestStorage();

    expect(() =>
      safeStorage.setItem("test-store", {
        state: { count: 1 },
        version: 3,
      }),
    ).not.toThrow();
  });

  it("ignores storage removal failures", () => {
    const storage = {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(() => {
        throw new Error("storage blocked");
      }),
    };
    vi.stubGlobal("localStorage", storage);
    const safeStorage = createTestStorage();

    expect(() => safeStorage.removeItem("test-store")).not.toThrow();
  });
});
