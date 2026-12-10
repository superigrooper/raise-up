"use client";

import { useEffect, useRef, useState } from "react";
import { usePokerStore } from "@/store/usePokerStore";
import ConfigForm from "@/components/ConfigForm";
import { TimerDisplay } from "@/components/TimerDisplay";
import { ThemeSelector } from "@/components/ThemeSelector";
import Footer from "@/components/Footer";
import Link from "next/link";
import getThemeClass from "@/utils/getThemeClass";
import { Theme } from "@/types/poker";

export default function Home() {
  const theme: Theme = usePokerStore((state) => state.theme);
  const hasHydrated = usePokerStore((state) => state._hasHydrated);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [activePanel, setActivePanel] = useState<"presets" | "settings" | null>(null);
  const buildTournament = usePokerStore((state) => state.buildTournament);
  const timerPageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasHydrated) return;
    if (usePokerStore.getState().grid.length === 0) {
      buildTournament();
    }
  }, [buildTournament, hasHydrated]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsTheaterMode(false);
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const enterTheaterMode = () => {
    setIsTheaterMode(true);

    const element = timerPageRef.current;
    if (
      element &&
      document.fullscreenEnabled &&
      !document.fullscreenElement
    ) {
      // If native fullscreen is unavailable or rejected, keep the
      // existing theater layout as a graceful fallback.
      void element.requestFullscreen().catch(() => {});
    }
  };

  const exitTheaterMode = () => {
    setIsTheaterMode(false);
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
  };

  if (!hasHydrated) return null;

  return (
    <div
      ref={timerPageRef}
      className={`min-h-screen
      transition-colors
      duration-200
${isTheaterMode ? "p-2 md:p-4" : "p-4 md:p-8"}
      flex
      flex-col
      items-center ${getThemeClass(theme)}`}
    >
      <div
        className={`
        w-full border-b border-gray-200 navy:border-slate-850
        flex flex-col sm:flex-row justify-between items-center
        ${isTheaterMode
          ? "mb-2 pb-2 gap-2 max-w-7xl"
          : "mb-6 md:mb-8 pb-4 gap-4 max-w-4xl"}`}
      >
        <div className="text-center sm:text-left">
          <div className="flex items-center gap-2">
            {!isTheaterMode && (
              <Link
                href="/"
                className="text-xs font-bold text-[#e94560] hover:underline mr-1 cursor-pointer"
              >
                ◀ В меню
              </Link>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <ThemeSelector />
          {isTheaterMode && (
            <button
              onClick={exitTheaterMode}
              className="px-4 py-1.5 text-xs font-bold rounded-lg border border-[#e94560] text-[#e94560] hover:bg-[#e94560] hover:text-white transition-all cursor-pointer"
            >
              ↩ Выйти из полноэкранного режима
            </button>
          )}
        </div>
      </div>

      <main
        className={`w-full
        flex
        flex-col
        ${isTheaterMode ? "gap-2" : "gap-6"}
        transition-all
        duration-300 ${isTheaterMode ? "max-w-7xl" : "max-w-4xl"}`}
      >
        {!isTheaterMode && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  setActivePanel((current) => current === "presets" ? null : "presets")
                }
                aria-pressed={activePanel === "presets"}
                className={`rounded-xl border px-4 py-3 text-sm font-bold transition-all ${activePanel === "presets" ? "border-[#e94560] bg-[#e94560] text-white shadow-md" : "border-gray-200 bg-white text-gray-700 hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-800 navy:bg-[#121224] navy:text-slate-200"}`}
              >
                🎯 Пресеты
              </button>
              <button
                type="button"
                onClick={() =>
                  setActivePanel((current) => current === "settings" ? null : "settings")
                }
                aria-pressed={activePanel === "settings"}
                className={`rounded-xl border px-4 py-3 text-sm font-bold transition-all ${activePanel === "settings" ? "border-violet-500 bg-violet-500 text-white shadow-md" : "border-gray-200 bg-white text-gray-700 hover:border-violet-500 hover:text-violet-600 navy:border-slate-800 navy:bg-[#121224] navy:text-slate-200"}`}
              >
                ⚙️ Настройки
              </button>
            </div>

            {activePanel && (
              <ConfigForm
                mode={activePanel}
                onClose={() => setActivePanel(null)}
              />
            )}
          </>
        )}

        <div className={!isTheaterMode && activePanel ? "hidden" : undefined}>
          <TimerDisplay
            isTheaterMode={isTheaterMode}
            onToggleTheater={enterTheaterMode}
          />
        </div>
      </main>

      {!isTheaterMode && activePanel === null && <Footer />}
    </div>
  );
}
