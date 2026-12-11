import { describe, expect, it } from "vitest";
import getThemeClass from "./getThemeClass";

describe("getThemeClass", () => {
  it("returns the dark theme classes for navy", () => {
    expect(getThemeClass("navy")).toBe("navy bg-[#090916] text-white");
  });

  it("returns the light theme classes for light", () => {
    expect(getThemeClass("light")).toBe("bg-gray-100 text-gray-900");
  });
});
