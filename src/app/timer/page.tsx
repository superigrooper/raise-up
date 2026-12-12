"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ConfigForm from "@/components/ConfigForm";
import Footer from "@/components/Footer";
import { ThemeSelector } from "@/components/ThemeSelector";
import { TimerDisplay } from "@/components/TimerDisplay";
import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";
import getThemeClass from "@/utils/getThemeClass";

export default function Home() {
  const theme: Theme = usePokerStore((state) => state.theme);
  const hasHydrated = usePokerStore((state) => state._hasHydrated);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [isTvMode, setIsTvMode] = useState(false);
  const [activePanel, setActivePanel] = useState<"presets" | "settings" | null>(
    null,
  );
  const buildTournament = usePokerStore((state) => state.buildTournament);
  const timerPageRef = useRef<HTMLDivElement>(null);
  const presetsButtonRef = useRef<HTMLButtonElement>(null);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const previousActivePanelRef = useRef<typeof activePanel>(null);

  useEffect(() => {
    if (!hasHydrated) return;
    if (usePokerStore.getState().grid.length === 0) {
      buildTournament();
    }
  }, [buildTournament, hasHydrated]);

  useEffect(() => {
    const previousPanel = previousActivePanelRef.current;
    if (previousPanel !== null && activePanel === null) {
      const trigger =
        previousPanel === "presets"
          ? presetsButtonRef.current
          : settingsButtonRef.current;
      trigger?.focus();
    }
    previousActivePanelRef.current = activePanel;
  }, [activePanel]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsTheaterMode(false);
        setIsTvMode(false);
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
    if (element && document.fullscreenEnabled && !document.fullscreenElement) {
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

  const enterTvMode = () => {
    setIsTheaterMode(false);
    setIsTvMode(true);

    const element = timerPageRef.current;
    if (element && document.fullscreenEnabled && !document.fullscreenElement) {
      void element.requestFullscreen().catch(() => {});
    }
  };

  const exitTvMode = () => {
    setIsTvMode(false);
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
  };

  if (!hasHydrated) return null;

  return (
    <div
      data-testid="timer-page"
      ref={timerPageRef}
      className={`${isTvMode ? "h-dvh w-full min-h-0 min-w-0 overflow-hidden p-2 md:p-3 items-stretch" : isTheaterMode ? "h-dvh w-full min-h-0 min-w-0 overflow-y-auto p-2 md:p-4 items-stretch" : "min-h-screen w-full px-4 py-5 md:px-8 md:py-7 items-center"}
      flex
      flex-col transition-colors duration-200 ${getThemeClass(theme)}`}
    >
      {isTheaterMode && (
        <div className="mb-2 flex w-full min-w-0 max-w-none items-center justify-between gap-3 border-b border-gray-200 pb-2 navy:border-slate-850">
          <Link
            href="/"
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-bold text-gray-600 hover:border-violet-500 hover:text-violet-600 navy:border-slate-700 navy:text-slate-300"
          >
            ⌂ На главную
          </Link>
          <div className="flex items-center gap-3">
            <ThemeSelector />
            <button
              type="button"
              onClick={exitTheaterMode}
              className="rounded-lg border border-[#e94560] px-4 py-1.5 text-xs font-bold text-[#e94560] transition-all hover:bg-[#e94560] hover:text-white"
            >
              ↩ Выйти из полноэкранного режима
            </button>
          </div>
        </div>
      )}

      <main
        className={`w-full min-w-0
        flex
        flex-col
        ${isTvMode ? "h-full min-h-0 flex-1 gap-0 max-w-none" : isTheaterMode ? "min-h-0 flex-1 gap-2 max-w-none" : "gap-6 max-w-screen-2xl"}
        transition-colors
        duration-200`}
      >
        <h1 className="sr-only">Турнирный таймер</h1>
        {!isTheaterMode && !isTvMode && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <button
                ref={presetsButtonRef}
                type="button"
                onClick={() =>
                  setActivePanel((current) =>
                    current === "presets" ? null : "presets",
                  )
                }
                aria-pressed={activePanel === "presets"}
                className={`rounded-xl border px-4 py-3 text-sm font-bold transition-all ${activePanel === "presets" ? "border-[#e94560] bg-[#e94560] text-white shadow-md" : "border-gray-200 bg-white text-gray-700 hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-800 navy:bg-[#121224] navy:text-slate-200"}`}
              >
                🎯 Пресеты
              </button>
              <button
                ref={settingsButtonRef}
                type="button"
                onClick={() =>
                  setActivePanel((current) =>
                    current === "settings" ? null : "settings",
                  )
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

        <div
          className={
            isTheaterMode || isTvMode
              ? "flex h-full w-full min-w-0 min-h-0 flex-1 flex-col"
              : activePanel
                ? "hidden"
                : undefined
          }
        >
          <TimerDisplay
            isTheaterMode={isTheaterMode}
            onToggleTheater={enterTheaterMode}
            isTvMode={isTvMode}
            onToggleTv={enterTvMode}
            onExitTvMode={exitTvMode}
          />
        </div>
      </main>

      {!isTheaterMode && !isTvMode && activePanel === null && <Footer />}
    </div>
  );
}
