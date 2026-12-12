"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Footer from "@/components/Footer";
import HorseHistoryPanel from "@/components/HorseHistoryPanel";
import HorseNumberInput from "@/components/HorseNumberInput";
import HorseStructureEditor from "@/components/HorseStructureEditor";
import { ThemeSelector } from "@/components/ThemeSelector";
import {
  calculateBringInAmount,
  HORSE_DISCIPLINES,
  isBringInDiscipline,
} from "@/db/horseMode";
import { defaultHorsePresets } from "@/db/horsePresets";
import { useWakeLock } from "@/hooks/useWakeLock";
import { useHorseStore } from "@/store/useHorseStore";
import { usePokerStore } from "@/store/usePokerStore";
import getThemeClass from "@/utils/getThemeClass";

function formatNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU").format(value);
}

type PendingHorseAction =
  | { type: "selectPreset"; presetId: string }
  | { type: "resetTournament" }
  | { type: "applySmallBetLevels"; levels: number[] };

export default function HorsePage() {
  const theme = usePokerStore((state) => state.theme);
  const hasThemeHydrated = usePokerStore((state) => state._hasHydrated);

  const config = useHorseStore((state) => state.config);
  const activePresetId = useHorseStore((state) => state.activePresetId);
  const currentDisciplineIndex = useHorseStore(
    (state) => state.currentDisciplineIndex,
  );
  const currentBlindLevelIndex = useHorseStore(
    (state) => state.currentBlindLevelIndex,
  );
  const completedCyclesAtBlindLevel = useHorseStore(
    (state) => state.completedCyclesAtBlindLevel,
  );
  const handsCompleted = useHorseStore((state) => state.handsCompleted);
  const handsTarget = useHorseStore((state) => state.handsTarget);
  const isStarted = useHorseStore((state) => state.isStarted);
  const isOnBreak = useHorseStore((state) => state.isOnBreak);
  const breakEndsAt = useHorseStore((state) => state.breakEndsAt);
  const isFinished = useHorseStore((state) => state.isFinished);
  const { isActive: isWakeLockActive } = useWakeLock(isStarted && !isFinished);
  const hasHorseHydrated = useHorseStore((state) => state._hasHydrated);
  const isAwaitingNextDiscipline = useHorseStore(
    (state) => state.isAwaitingNextDiscipline,
  );
  const disciplineStats = useHorseStore((state) => state.disciplineStats);
  const tournamentHistory = useHorseStore((state) => state.tournamentHistory);

  const selectPreset = useHorseStore((state) => state.selectPreset);
  const setPlayersCount = useHorseStore((state) => state.setPlayersCount);
  const setBringInPercent = useHorseStore((state) => state.setBringInPercent);
  const setCyclesPerBlindLevel = useHorseStore(
    (state) => state.setCyclesPerBlindLevel,
  );
  const setBreakEveryLevels = useHorseStore(
    (state) => state.setBreakEveryLevels,
  );
  const setBreakDurationMinutes = useHorseStore(
    (state) => state.setBreakDurationMinutes,
  );
  const applySmallBetLevels = useHorseStore(
    (state) => state.applySmallBetLevels,
  );
  const startTournament = useHorseStore((state) => state.startTournament);
  const completeHand = useHorseStore((state) => state.completeHand);
  const advanceDiscipline = useHorseStore((state) => state.advanceDiscipline);
  const continueFromBreak = useHorseStore((state) => state.continueFromBreak);
  const resetTournament = useHorseStore((state) => state.resetTournament);

  const [pendingAction, setPendingAction] = useState<PendingHorseAction | null>(
    null,
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const fullscreenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasHorseHydrated) {
      void useHorseStore.persist.rehydrate();
    }
  }, [hasHorseHydrated]);

  useEffect(() => {
    if (!isOnBreak || breakEndsAt === null) {
      setNow(null);
      return;
    }

    const updateTime = () => setNow(Date.now());
    updateTime();
    const intervalId = window.setInterval(updateTime, 1000);
    return () => window.clearInterval(intervalId);
  }, [isOnBreak, breakEndsAt]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === fullscreenRef.current);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!pendingAction) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPendingAction(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendingAction]);

  if (!hasThemeHydrated || !hasHorseHydrated) return null;

  const breakSecondsLeft =
    isOnBreak && breakEndsAt !== null && now !== null
      ? Math.max(0, Math.ceil((breakEndsAt - now) / 1000))
      : null;
  const breakTimeLabel =
    breakSecondsLeft === null
      ? "--:--"
      : String(Math.floor(breakSecondsLeft / 60)).padStart(2, "0") +
        ":" +
        String(breakSecondsLeft % 60).padStart(2, "0");
  const currentDiscipline =
    HORSE_DISCIPLINES[currentDisciplineIndex] ?? HORSE_DISCIPLINES[0];
  const smallBet = config.smallBetLevels[currentBlindLevelIndex];
  const nextSmallBet = config.smallBetLevels[currentBlindLevelIndex + 1];
  const bigBet = smallBet === undefined ? null : smallBet * 2;
  const bringIn =
    smallBet !== undefined && isBringInDiscipline(currentDiscipline.id)
      ? calculateBringInAmount(smallBet, config.bringInPercent)
      : null;
  const progressPercent =
    handsTarget > 0 ? Math.min(100, (handsCompleted / handsTarget) * 100) : 0;
  const currentBlindLevelNumber = currentBlindLevelIndex + 1;
  const currentCycleNumber = Math.min(
    config.cyclesPerBlindLevel,
    completedCyclesAtBlindLevel + 1,
  );
  const isLastBlindLevel =
    currentBlindLevelIndex >= config.smallBetLevels.length - 1;
  const shouldBreakAfterCurrentLevel =
    !isLastBlindLevel &&
    config.breakEveryLevels > 0 &&
    currentBlindLevelNumber % config.breakEveryLevels === 0;
  const upcomingSmallBet = config.smallBetLevels[currentBlindLevelIndex + 1];
  const isFinalCycleAtLevel =
    completedCyclesAtBlindLevel + 1 >= config.cyclesPerBlindLevel;
  const willFinishAfterCurrentLevel =
    currentDisciplineIndex === HORSE_DISCIPLINES.length - 1 &&
    isFinalCycleAtLevel &&
    isLastBlindLevel;
  const willBreakAfterCurrentLevelNow =
    currentDisciplineIndex === HORSE_DISCIPLINES.length - 1 &&
    isFinalCycleAtLevel &&
    shouldBreakAfterCurrentLevel;
  const nextDisciplineForDisplay =
    HORSE_DISCIPLINES[(currentDisciplineIndex + 1) % HORSE_DISCIPLINES.length];
  const advanceButtonLabel =
    currentDisciplineIndex < HORSE_DISCIPLINES.length - 1 ||
    !isFinalCycleAtLevel
      ? "Следующая дисциплина"
      : isLastBlindLevel
        ? "Завершить турнир"
        : shouldBreakAfterCurrentLevel
          ? "Начать перерыв"
          : "Следующий уровень";

  const handleFullscreenToggle = async () => {
    const element = fullscreenRef.current;
    if (!element) return;

    try {
      if (document.fullscreenElement === element) {
        await document.exitFullscreen();
      } else {
        if (document.fullscreenElement) await document.exitFullscreen();
        await element.requestFullscreen();
      }
    } catch {
      // Fullscreen can be unavailable when the browser blocks the request.
    }
  };
  const hasTournamentProgress =
    isStarted ||
    isOnBreak ||
    isFinished ||
    handsCompleted > 0 ||
    currentDisciplineIndex > 0 ||
    currentBlindLevelIndex > 0 ||
    completedCyclesAtBlindLevel > 0;
  const pendingPreset =
    pendingAction?.type === "selectPreset"
      ? defaultHorsePresets.find(
          (preset) => preset.id === pendingAction.presetId,
        )
      : undefined;

  const handlePresetChange = (presetId: string) => {
    if (presetId === activePresetId || presetId === "custom") return;

    if (hasTournamentProgress) {
      setPendingAction({ type: "selectPreset", presetId });
      return;
    }

    selectPreset(presetId);
  };

  const handleResetClick = () => {
    setPendingAction({ type: "resetTournament" });
  };

  const handleApplyStructure = (levels: number[]) => {
    if (hasTournamentProgress) {
      setPendingAction({
        type: "applySmallBetLevels",
        levels,
      });
      return;
    }

    applySmallBetLevels(levels);
  };

  const confirmPendingAction = () => {
    if (!pendingAction) return;

    switch (pendingAction.type) {
      case "selectPreset":
        selectPreset(pendingAction.presetId);
        break;
      case "resetTournament":
        resetTournament();
        break;
      case "applySmallBetLevels":
        applySmallBetLevels(pendingAction.levels);
        break;
    }

    setPendingAction(null);
  };

  const confirmationContent = (() => {
    if (!pendingAction) return null;

    switch (pendingAction.type) {
      case "selectPreset":
        return {
          title: "Сменить пресет?",
          description: `Выбран пресет «${pendingPreset?.name ?? "новый"}». Текущий прогресс H.O.R.S.E. будет сброшен, а настройки заменены выбранным пресетом. Продолжить?`,
          confirmLabel: "Сменить и сбросить",
        };
      case "resetTournament":
        return {
          title: "Сбросить турнир?",
          description:
            "Текущий прогресс и позиция в структуре будут сброшены до первой раздачи. Настройки и структура Small Bet останутся без изменений.",
          confirmLabel: "Сбросить турнир",
        };
      case "applySmallBetLevels":
        return {
          title: "Применить новую структуру?",
          description:
            "Текущий прогресс будет сброшен, а структура Small Bet заменена новыми значениями. Продолжить?",
          confirmLabel: "Применить и сбросить",
        };
    }
  })();

  return (
    <div
      ref={fullscreenRef}
      className={`flex min-h-screen flex-col items-center transition-colors duration-200 ${getThemeClass(theme)} ${isFullscreen ? "h-screen overflow-y-auto p-4 md:p-6" : "px-4 py-5 md:px-8 md:py-7"}`}
    >
      <div className="w-full max-w-screen-2xl">
        <header
          className={`flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center sm:justify-between navy:border-slate-850 ${isFullscreen ? "mb-4" : "mb-8"}`}
        >
          <div className="flex flex-col gap-2">
            <h1
              className={`${isFullscreen ? "text-2xl md:text-3xl" : "text-3xl"} font-black tracking-tight text-gray-900 navy:text-slate-100`}
            >
              H.O.R.S.E.
            </h1>
            {isWakeLockActive && (
              <output
                aria-label="Блокировка засыпания экрана активна"
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 navy:text-emerald-400"
              >
                <span aria-hidden="true">☀</span>
                Экран не засыпает
              </output>
            )}
            {!isFullscreen && (
              <p className="text-sm text-gray-500 navy:text-slate-400">
                Турнирный режим с переходами по количеству раздач
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            {isFullscreen && (
              <Link
                href="/"
                className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold text-gray-600 transition-colors hover:border-violet-500 hover:text-violet-600 navy:border-slate-700 navy:text-slate-300"
              >
                ⌂ На главную
              </Link>
            )}
            <button
              type="button"
              onClick={handleFullscreenToggle}
              aria-pressed={isFullscreen}
              className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold text-gray-600 transition-colors hover:border-violet-500 hover:text-violet-600 navy:border-slate-700 navy:text-slate-300"
            >
              <span aria-hidden="true" className="mr-1 text-base">
                ⛶
              </span>
              {isFullscreen ? "Выйти из полного экрана" : "На весь экран"}
            </button>
            {isFullscreen && <ThemeSelector />}
          </div>
        </header>

        <main className="space-y-6">
          <section
            className={`rounded-2xl border border-violet-500/30 bg-white shadow-sm navy:bg-[#121224] ${isFullscreen ? "p-5 md:p-8" : "p-5 sm:p-6"}`}
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600 navy:text-violet-300">
                  {isFinished
                    ? "Турнир завершён"
                    : isOnBreak
                      ? "Перерыв"
                      : "Текущая дисциплина"}
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-gray-900 navy:text-slate-100 sm:text-2xl">
                  {isOnBreak
                    ? `Перерыв после уровня ${currentBlindLevelNumber}`
                    : currentDiscipline.name}
                </h2>
              </div>
              <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 px-4 py-2 text-center">
                <div className="text-[10px] font-bold uppercase tracking-wider text-violet-500">
                  {isOnBreak ? "Следующий уровень" : "Уровень блайндов"}
                </div>
                <div className="text-2xl font-black text-violet-700 navy:text-violet-200">
                  {isOnBreak
                    ? currentBlindLevelNumber + 1
                    : currentBlindLevelNumber}
                </div>
              </div>
            </div>

            {isOnBreak ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5 text-center">
                <div className="mb-2 text-3xl">☕</div>
                <p className="text-sm text-gray-600 navy:text-slate-300">
                  Все дисциплины текущего уровня завершены.
                </p>
                <p className="mt-2 text-lg font-bold text-gray-900 navy:text-slate-100">
                  {nextSmallBet === undefined
                    ? "Структура завершена"
                    : `Следующий уровень ${currentBlindLevelNumber + 1}: ${formatNumber(nextSmallBet)} / ${formatNumber(nextSmallBet * 2)}`}
                </p>
                <div className="mt-5 rounded-2xl bg-white/80 px-5 py-4 navy:bg-slate-950/50">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-700 navy:text-amber-300">
                    До конца перерыва
                  </p>
                  <p
                    role="timer"
                    aria-label={
                      breakSecondsLeft === 0
                        ? "Перерыв завершён"
                        : "Обратный отсчёт перерыва"
                    }
                    className="my-1 text-5xl font-black tabular-nums tracking-tight text-gray-900 navy:text-slate-100"
                  >
                    {breakTimeLabel}
                  </p>
                  <p className="text-xs font-semibold text-gray-500 navy:text-slate-400">
                    {breakSecondsLeft === 0
                      ? "Перерыв завершён"
                      : "Таймер запущен автоматически"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={continueFromBreak}
                  className="mt-5 w-full rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-500 sm:w-auto"
                >
                  Продолжить турнир
                </button>
                <p className="mt-2 text-xs text-gray-400 navy:text-slate-500">
                  Можно продолжить турнир раньше окончания перерыва.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-5 grid grid-cols-5 gap-2 text-center">
                  {HORSE_DISCIPLINES.map((discipline, index) => {
                    const isCurrent = index === currentDisciplineIndex;
                    const isComplete = index < currentDisciplineIndex;
                    return (
                      <div
                        key={discipline.id}
                        className={`rounded-xl border px-1 py-3 transition-colors ${
                          isCurrent
                            ? "border-violet-500 bg-violet-500 text-white shadow-sm"
                            : isComplete
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 navy:text-emerald-300"
                              : "border-gray-200 bg-gray-50 text-gray-400 navy:border-slate-800 navy:bg-slate-900 navy:text-slate-500"
                        }`}
                      >
                        <div className="text-xl font-black">
                          {discipline.letter}
                        </div>
                        <div className="mt-1 text-[9px] font-semibold leading-tight sm:text-[10px]">
                          {discipline.id === "omahaHiLo"
                            ? "Omaha"
                            : discipline.id === "studHiLo"
                              ? "Stud Hi-Lo"
                              : discipline.id === "holdem"
                                ? "Hold’em"
                                : discipline.name}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-2xl bg-gray-50 p-5 text-center navy:bg-[#0b0b14] sm:p-7">
                  <div className="text-xs font-bold uppercase tracking-[0.18em] text-gray-400 navy:text-slate-500">
                    Small Bet / Big Bet
                  </div>
                  <div
                    className={`my-2 font-black tracking-tight text-gray-900 navy:text-slate-100 ${isFullscreen ? "text-5xl md:text-7xl" : "text-4xl sm:text-5xl"}`}
                  >
                    {smallBet === undefined || bigBet === null
                      ? "—"
                      : `${formatNumber(smallBet)} / ${formatNumber(bigBet)}`}
                  </div>
                  <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs font-semibold text-gray-500 navy:text-slate-400">
                    <span>
                      Круг {currentCycleNumber} из {config.cyclesPerBlindLevel}
                    </span>
                    {bringIn !== null && (
                      <span>Bring-in: {formatNumber(bringIn)}</span>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-3 navy:bg-violet-500/10">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600 navy:text-violet-300">
                      {isFinished || willFinishAfterCurrentLevel
                        ? "Статус турнира"
                        : willBreakAfterCurrentLevelNow
                          ? "Дисциплина после перерыва"
                          : "Следующая дисциплина"}
                    </p>
                    <p className="mt-1 text-sm font-bold text-gray-900 navy:text-slate-100">
                      {isFinished || willFinishAfterCurrentLevel
                        ? "Турнир будет завершён"
                        : nextDisciplineForDisplay.name}
                    </p>
                  </div>
                  <div
                    className={`rounded-xl border p-3 ${shouldBreakAfterCurrentLevel ? "border-amber-500/30 bg-amber-500/5" : "border-gray-200 bg-gray-50 navy:border-slate-800 navy:bg-slate-900/50"}`}
                  >
                    <p
                      className={`text-[10px] font-bold uppercase tracking-wider ${shouldBreakAfterCurrentLevel ? "text-amber-600 navy:text-amber-300" : "text-gray-500 navy:text-slate-400"}`}
                    >
                      {isLastBlindLevel
                        ? "После текущего уровня"
                        : shouldBreakAfterCurrentLevel
                          ? "Следующий этап"
                          : "Следующий уровень ставок"}
                    </p>
                    <p className="mt-1 text-[10px] text-gray-400 navy:text-slate-500">
                      После завершения всех дисциплин и кругов
                    </p>
                    <p className="mt-1 text-sm font-bold text-gray-900 navy:text-slate-100">
                      {isLastBlindLevel
                        ? "Завершение турнира"
                        : shouldBreakAfterCurrentLevel
                          ? `Перерыв после уровня ${currentBlindLevelNumber}`
                          : upcomingSmallBet === undefined
                            ? "Структура завершена"
                            : `${formatNumber(upcomingSmallBet)} / ${formatNumber(upcomingSmallBet * 2)}`}
                    </p>
                    {shouldBreakAfterCurrentLevel &&
                      upcomingSmallBet !== undefined && (
                        <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                          После перерыва: {formatNumber(upcomingSmallBet)} /{" "}
                          {formatNumber(upcomingSmallBet * 2)}
                        </p>
                      )}
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold text-gray-600 navy:text-slate-300">
                      Завершено раздач
                    </span>
                    <span className="font-black tabular-nums text-gray-900 navy:text-slate-100">
                      {handsCompleted} / {handsTarget}
                    </span>
                  </div>
                  <div
                    className="h-3 overflow-hidden rounded-full bg-gray-200 navy:bg-slate-800"
                    role="progressbar"
                    aria-label="Прогресс раздач текущей дисциплины"
                    aria-valuemin={0}
                    aria-valuemax={handsTarget}
                    aria-valuenow={handsCompleted}
                  >
                    <div
                      className="h-full rounded-full bg-violet-500 transition-all"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  {isAwaitingNextDiscipline ? (
                    <button
                      type="button"
                      onClick={advanceDiscipline}
                      className="flex-1 rounded-xl bg-emerald-600 px-5 py-4 text-sm font-bold text-white transition-colors hover:bg-emerald-500"
                    >
                      {advanceButtonLabel}
                    </button>
                  ) : !isStarted ? (
                    <button
                      type="button"
                      onClick={startTournament}
                      className="flex-1 rounded-xl bg-emerald-600 px-5 py-4 text-sm font-bold text-white transition-colors hover:bg-emerald-500"
                    >
                      {isFinished ? "Начать заново" : "Начать турнир"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={completeHand}
                      className="flex-1 rounded-xl bg-violet-600 px-5 py-4 text-sm font-bold text-white transition-colors hover:bg-violet-500"
                    >
                      ✓ Раздача завершена
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleResetClick}
                    className="rounded-xl border border-gray-300 px-5 py-4 text-sm font-bold text-gray-600 transition-colors hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700 navy:text-slate-300 sm:flex-none"
                  >
                    Сбросить
                  </button>
                </div>
                <p className="mt-3 text-center text-xs text-gray-400 navy:text-slate-500">
                  Раздачу отмечает дилер или организатор после её завершения.
                </p>
              </>
            )}
          </section>

          {!isFullscreen && (
            <section className="rounded-2xl border border-gray-200 bg-white p-5 navy:border-slate-800 navy:bg-[#121224] sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-700 navy:text-slate-200">
                  Настройки H.O.R.S.E.
                </h2>
                <select
                  value={activePresetId}
                  onChange={(event) => handlePresetChange(event.target.value)}
                  className="max-w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 outline-none focus:border-violet-500 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200"
                  aria-label="Пресет H.O.R.S.E."
                >
                  <option value="custom" disabled>
                    Пользовательская структура
                  </option>
                  {defaultHorsePresets.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="block">
                  <span className="mb-2 block text-xs font-bold text-gray-500 navy:text-slate-400">
                    Игроков за столом
                  </span>
                  <HorseNumberInput
                    label="Игроков за столом"
                    value={config.playersCount}
                    min={2}
                    max={10}
                    onChange={(value) => setPlayersCount(Number(value))}
                  />
                </div>
                <div className="block">
                  <span className="mb-2 block text-xs font-bold text-gray-500 navy:text-slate-400">
                    Bring-in (% Small Bet)
                  </span>
                  <HorseNumberInput
                    label="Bring-in (% Small Bet)"
                    value={config.bringInPercent}
                    min={1}
                    max={99}
                    onChange={(value) => setBringInPercent(Number(value))}
                  />
                  <span className="mt-1 block text-[10px] text-gray-400">
                    Для Razz, Stud и Stud Hi-Lo; по умолчанию 50%.
                  </span>
                </div>
                <div className="block">
                  <span className="mb-2 block text-xs font-bold text-gray-500 navy:text-slate-400">
                    Кругов на уровень
                  </span>
                  <HorseNumberInput
                    label="Кругов на уровень"
                    value={config.cyclesPerBlindLevel}
                    min={1}
                    max={10}
                    onChange={(value) => setCyclesPerBlindLevel(Number(value))}
                  />
                </div>
                <div className="block">
                  <span className="mb-2 block text-xs font-bold text-gray-500 navy:text-slate-400">
                    Перерыв каждые N уровней
                  </span>
                  <HorseNumberInput
                    label="Перерыв каждые N уровней"
                    value={config.breakEveryLevels}
                    min={0}
                    max={50}
                    onChange={(value) => setBreakEveryLevels(Number(value))}
                  />
                  <span className="mt-1 block text-[10px] text-gray-400">
                    0 — без автоматических перерывов
                  </span>
                </div>
                <div className="block">
                  <span className="mb-2 block text-xs font-bold text-gray-500 navy:text-slate-400">
                    Длительность перерыва (мин)
                  </span>
                  <HorseNumberInput
                    label="Длительность перерыва (мин)"
                    value={config.breakDurationMinutes}
                    min={1}
                    max={60}
                    onChange={(value) => setBreakDurationMinutes(Number(value))}
                  />
                  <span className="mt-1 block text-[10px] text-gray-400">
                    Таймер запускается при начале перерыва
                  </span>
                </div>
              </div>

              <HorseStructureEditor
                levels={config.smallBetLevels}
                onApply={handleApplyStructure}
              />

              <p className="mt-5 rounded-lg bg-violet-500/5 p-3 text-xs leading-relaxed text-gray-600 navy:text-slate-300">
                Количество раздач в текущей дисциплине фиксируется при её
                начале. Если изменить число игроков во время дисциплины, новое
                значение применяется со следующей дисциплины.
              </p>
            </section>
          )}

          {!isFullscreen && (
            <HorseHistoryPanel
              history={tournamentHistory}
              currentStats={disciplineStats}
              isTournamentFinished={isFinished}
            />
          )}
        </main>

        {pendingAction && confirmationContent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <button
              type="button"
              aria-label="Закрыть окно подтверждения"
              className="absolute inset-0 h-full w-full cursor-default bg-black/60"
              onClick={() => setPendingAction(null)}
            />
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="horse-confirm-title"
              aria-describedby="horse-confirm-description"
              className="relative z-10 w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl navy:border-slate-700 navy:bg-[#121224]"
            >
              <h2
                id="horse-confirm-title"
                className="text-lg font-extrabold text-gray-900 navy:text-slate-100"
              >
                {confirmationContent.title}
              </h2>
              <p
                id="horse-confirm-description"
                className="mt-2 text-sm leading-relaxed text-gray-600 navy:text-slate-300"
              >
                {confirmationContent.description}
              </p>
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-50 navy:border-slate-700 navy:text-slate-200 navy:hover:bg-slate-800"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={confirmPendingAction}
                  className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-violet-500"
                >
                  {confirmationContent.confirmLabel}
                </button>
              </div>
            </div>
          </div>
        )}

        {!isFullscreen && <Footer />}
      </div>
    </div>
  );
}
