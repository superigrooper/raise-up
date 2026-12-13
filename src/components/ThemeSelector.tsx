"use client";

import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";

export function ThemeSelector() {
  const { theme, setTheme } = usePokerStore();
  const themes: { id: Theme; name: string; icon: string }[] = [
    {
      id: "navy",
      name: "Темно",
      icon: "🌌",
    },
    {
      id: "light",
      name: "Светло",
      icon: "☀️",
    },
  ];

  return (
    <fieldset
      aria-label="Выбор темы"
      className="flex shrink-0 items-center gap-1 rounded-xl border border-gray-300 bg-gray-200/50 p-0.5 transition-colors navy:border-slate-800 navy:bg-[#0b0b14] sm:gap-1.5 sm:p-1"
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
          className={`theme-choice flex min-h-8 items-center justify-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold transition-all ${theme === t.id ? "border-[#e94560] bg-[#e94560] text-white shadow-sm" : "border-transparent bg-transparent text-gray-600 hover:text-gray-900 navy:text-slate-400 navy:hover:text-slate-200"} lg:gap-1.5 lg:px-3`}
        >
          <span aria-hidden="true">{t.icon}</span>
          <span className="hidden lg:inline">{t.name}</span>
        </button>
      ))}
    </fieldset>
  );
}
