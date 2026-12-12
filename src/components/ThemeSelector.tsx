"use client";
import { usePokerStore } from "@/store/usePokerStore";
import { Theme } from "@/types/poker";

export function ThemeSelector() {
  const { theme, setTheme, _hasHydrated } = usePokerStore();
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
    <div
      role="group"
      aria-label="Выбор темы"
      aria-busy={!_hasHydrated}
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
    transition-colors"
    >
      {themes.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-label={t.id === "navy" ? "Темно: темная тема" : "Светло: светлая тема"}
          aria-pressed={theme === t.id}
          disabled={!_hasHydrated}
          title={!_hasHydrated ? "Загрузка настроек…" : undefined}
          onClick={() => setTheme(t.id)}
          className={`flex 
            items-center 
            gap-1.5 
            px-3 
            py-1 
            text-xs 
            font-bold 
            rounded-lg 
            border 
            transition-all 
            ${_hasHydrated ? "cursor-pointer" : "cursor-wait opacity-50"}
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
    </div>
  );
}
