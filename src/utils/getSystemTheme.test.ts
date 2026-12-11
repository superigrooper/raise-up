import { afterEach, describe, expect, it, vi } from "vitest";
import getSystemTheme from "./getSystemTheme";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("getSystemTheme", () => {
  it("falls back to light when window is unavailable", () => {
    vi.stubGlobal("window", undefined);

    expect(getSystemTheme()).toBe("light");
  });

  it("returns navy when the system prefers dark mode", () => {
    vi.stubGlobal("window", {
      matchMedia: vi.fn().mockReturnValue({ matches: true }),
    });

    expect(getSystemTheme()).toBe("navy");
    expect(window.matchMedia).toHaveBeenCalledWith(
      "(prefers-color-scheme: dark)",
    );
  });

  it("returns light when the system prefers light mode", () => {
    vi.stubGlobal("window", {
      matchMedia: vi.fn().mockReturnValue({ matches: false }),
    });

    expect(getSystemTheme()).toBe("light");
  });
});
