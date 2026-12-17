"use client";

import AppIcon from "@/components/AppIcon";
import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";

export function ThemeSelector() {
  const { theme, setTheme } = usePokerStore();
  const themes: { id: Theme; name: string }[] = [
    { id: "navy", name: "Темно" },
    { id: "light", name: "Светло" },
  ];

  return (
    <fieldset
      aria-label="Выбор темы"
      className="flex shrink-0 items-center gap-1 rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface-muted)] p-0.5 transition-colors"
    >
      <legend className="sr-only">Выбор темы</legend>
      {themes.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-label={
            t.id === "navy" ? "Темно: темная тема" : "Светло: светлая тема"
          }
          aria-pressed={theme === t.id}
          data-theme-choice={t.id}
          onClick={() => setTheme(t.id)}
          className={`theme-choice flex min-h-8 items-center justify-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${theme === t.id ? "border-[var(--ru-color-accent)] bg-[var(--ru-color-accent)] text-[var(--ru-color-on-accent)]" : "border-transparent bg-transparent text-[var(--ru-color-text-muted)] hover:text-[var(--ru-color-text)]"}`}
        >
          <AppIcon name={t.id === "navy" ? "moon" : "sun"} size={14} />
          <span className="hidden lg:inline">{t.name}</span>
        </button>
      ))}
    </fieldset>
  );
}
