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
      className="
    flex 
    gap-1.5
    bg-gray-200/50 
    navy:bg-[#0b0b14] 
    p-1 
    rounded-xl 
    border 
    border-gray-300 
    navy:border-slate-800 
    transition-colors min-w-0"
    >
      <legend className="sr-only">Выбор темы</legend>
    >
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
          className={`theme-choice flex 
            items-center 
            gap-1.5 
            px-3 
            py-1 
            text-xs 
            font-bold 
            rounded-lg 
            border 
            transition-all 
            cursor-pointer
            ${
              theme === t.id
                ? "bg-[#e94560] text-white border-[#e94560] shadow-sm"
                : "bg-transparent text-gray-600 navy:text-slate-400 border-transparent hover:text-gray-900 navy:hover:text-slate-200"
            }`}
        >
          <span>{t.icon}</span>
          <span className="hidden sm:inline">{t.name}</span>
        </button>
      ))}
    </fieldset>
  );
}
