"use client";

import { useEffect } from "react";
import { usePokerStore } from "@/store/usePokerStore";
import { Theme } from "@/types/poker";

function hasStoredThemePreference(): boolean {
  try {
    const serialized = localStorage.getItem("poker-timer");
    if (!serialized) return false;

    const parsed: unknown = JSON.parse(serialized);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("state" in parsed) ||
      typeof parsed.state !== "object" ||
      parsed.state === null ||
      !("theme" in parsed.state)
    ) {
      return false;
    }

    return parsed.state.theme === "light" || parsed.state.theme === "navy";
  } catch {
    return false;
  }
}

function getSystemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "navy"
    : "light";
}

export function HydrationProvider({ children }: { children: React.ReactNode }) {
  const hasHydrated = usePokerStore((state) => state._hasHydrated);

  useEffect(() => {
    if (hasHydrated) return;

    const hasStoredTheme = hasStoredThemePreference();

    // Persist hydration is intentionally deferred until after the first
    // React render so server and browser start from the same deterministic state.
    const hydrate = async () => {
      try {
        await usePokerStore.persist.rehydrate();
      } catch (error) {
        console.error("[HydrationProvider] Не удалось восстановить настройки.", error);
      } finally {
        // Keep the theme controls usable even if browser storage fails.
        usePokerStore.getState().setHasHydrated(true);

        const state = usePokerStore.getState();
        if (!hasStoredTheme && !state._themeSelectedManually) {
          state.setTheme(getSystemTheme());
        }
      }
    };

    void hydrate();
  }, [hasHydrated]);

  // Подписка на изменение системной темы во время сессии
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const handleChange = (e: MediaQueryListEvent) => {
      const currentTheme = usePokerStore.getState().theme;
      const prevSystemTheme: Theme = e.matches ? "light" : "navy";
      const newSystemTheme: Theme = e.matches ? "navy" : "light";

      // Меняем тему только если пользователь не выбирал её вручную
      // (признак: текущая тема совпадает с предыдущей системной)
      if (currentTheme === prevSystemTheme) {
        usePokerStore.getState().setTheme(newSystemTheme);
      }
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  return <>{children}</>;
}
