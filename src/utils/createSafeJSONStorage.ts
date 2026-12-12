import { createJSONStorage } from "zustand/middleware";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidEnvelope(value: unknown): boolean {
  return (
    isRecord(value) &&
    isRecord(value.state) &&
    (value.version === undefined || Number.isSafeInteger(value.version))
  );
}

export default function createSafeJSONStorage<State>(
  shouldPersist: () => boolean = () => true,
) {
  return createJSONStorage<State>(() => ({
    getItem(name) {
      let rawValue: string | null;

      try {
        rawValue = localStorage.getItem(name);
      } catch {
        return null;
      }

      if (rawValue === null) return null;

      try {
        const parsed: unknown = JSON.parse(rawValue);
        if (!isValidEnvelope(parsed)) {
          localStorage.removeItem(name);
          return null;
        }
      } catch {
        try {
          localStorage.removeItem(name);
        } catch {
          // Storage may be unavailable or read-only in a restricted browser.
        }
        return null;
      }

      return rawValue;
    },
    setItem(name, value) {
      if (!shouldPersist()) return;

      try {
        localStorage.setItem(name, value);
      } catch {
        // Keep the application usable when browser storage is unavailable.
      }
    },
    removeItem(name) {
      try {
        localStorage.removeItem(name);
      } catch {
        // Ignore storage access failures.
      }
    },
  }));
}
