"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import AppDialog from "@/components/AppDialog";
import Footer from "@/components/Footer";
import { useWakeLock } from "@/hooks/useWakeLock";
import type { TournamentMZone } from "@/lib/tournamentModel";
import {
  calculateEffectiveTournamentMRatio,
  calculateTournamentAverageMRatio,
  calculateTournamentAverageStack,
  calculateTournamentAverageStackInBigBlinds,
  calculateTournamentChipTotal,
  calculateTournamentMRatio,
  calculateTournamentPrizePool,
  canParticipantPurchaseAddon,
  canParticipantRebuy,
  getParticipantRebuyCount,
  getTournamentActionAvailability,
  getTournamentMZone,
  getTournamentStatsBlindRow,
  participantHasAddon,
} from "@/lib/tournamentModel";
import { calculatePayoutAmounts } from "@/lib/tournamentPayouts";
import {
  buildTournamentResultsCsv,
  getTournamentResultsFilename,
} from "@/lib/tournamentResults";
import { getTournamentRemainingSeconds } from "@/lib/tournamentTimer";
import { usePokerStore } from "@/store/usePokerStore";
import { useTournamentStore } from "@/store/useTournamentStore";
import downloadBlob from "@/utils/downloadBlob";
import getThemeClass from "@/utils/getThemeClass";

function formatNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(
    value,
  );
}

function formatRatio(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

function formatMultiplier(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

const mZoneDetails: Record<
  TournamentMZone,
  { label: string; bbHint: string; description: string; className: string }
> = {
  green: {
    label: "Зелёная зона",
    bbHint: "ориентир: 50+ BB",
    description:
      "Полная свобода действий: можно играть постфлоп и разыгрывать спекулятивные руки.",
    className:
      "border-emerald-300 bg-emerald-50 text-emerald-900 navy:border-emerald-900 navy:bg-emerald-950/30 navy:text-emerald-200",
  },
  yellow: {
    label: "Жёлтая зона",
    bbHint: "ориентир: 25–49 BB",
    description:
      "Сужайте диапазоны колд-коллов и чаще выбирайте 3-бет или рестил.",
    className:
      "border-amber-300 bg-amber-50 text-amber-900 navy:border-amber-900 navy:bg-amber-950/30 navy:text-amber-200",
  },
  orange: {
    label: "Оранжевая зона",
    bbHint: "ориентир: 15–24 BB",
    description:
      "Постфлоп становится дорогим: основной фокус — кража блайндов и олл-ины.",
    className:
      "border-orange-300 bg-orange-50 text-orange-900 navy:border-orange-900 navy:bg-orange-950/30 navy:text-orange-200",
  },
  red: {
    label: "Красная зона",
    bbHint: "ориентир: менее 15 BB",
    description: "Режим пуш-фолд: либо олл-ин, либо пас.",
    className:
      "border-rose-300 bg-rose-50 text-rose-900 navy:border-rose-900 navy:bg-rose-950/30 navy:text-rose-200",
  },
};

function getMZoneDetails(zone: TournamentMZone | null) {
  return zone ? mZoneDetails[zone] : null;
}

function formatTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const remaining = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

export default function TournamentSessionPage({
  sessionId,
}: {
  sessionId: string;
}) {
  const router = useRouter();
  const theme = usePokerStore((state) => state.theme);
  const hasHydrated = useTournamentStore((state) => state._hasHydrated);
  const session = useTournamentStore((state) =>
    state.sessions.find((item) => item.id === sessionId),
  );
  const pauseTournament = useTournamentStore((state) => state.pauseTournament);
  const resumeTournament = useTournamentStore(
    (state) => state.resumeTournament,
  );
  const advanceTournamentRow = useTournamentStore(
    (state) => state.advanceTournamentRow,
  );
  const restoreRunningSessions = useTournamentStore(
    (state) => state.restoreRunningSessions,
  );
  const previousTournamentRow = useTournamentStore(
    (state) => state.previousTournamentRow,
  );
  const registerLateParticipant = useTournamentStore(
    (state) => state.registerLateParticipant,
  );
  const purchaseRebuy = useTournamentStore((state) => state.purchaseRebuy);
  const purchaseAddon = useTournamentStore((state) => state.purchaseAddon);
  const setParticipantStack = useTournamentStore(
    (state) => state.setParticipantStack,
  );
  const eliminateParticipant = useTournamentStore(
    (state) => state.eliminateParticipant,
  );
  const reinstateParticipant = useTournamentStore(
    (state) => state.reinstateParticipant,
  );
  const [now, setNow] = useState(0);
  const [latePlayerName, setLatePlayerName] = useState("");
  const [editingStackParticipantId, setEditingStackParticipantId] = useState<
    string | null
  >(null);
  const [stackDraft, setStackDraft] = useState("");
  const [message, setMessage] = useState("");
  const [finishDialog, setFinishDialog] = useState(false);
  const [isTvMode, setIsTvMode] = useState(false);
  const [playersAtTableOverride, setPlayersAtTableOverride] = useState<
    number | null
  >(null);
  const timerPageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const syncRunningTimer = () => {
      if (document.visibilityState !== "visible") return;
      const timestamp = Date.now();
      restoreRunningSessions(timestamp);
      setNow(timestamp);
    };

    document.addEventListener("visibilitychange", syncRunningTimer);
    window.addEventListener("pageshow", syncRunningTimer);
    window.addEventListener("focus", syncRunningTimer);
    return () => {
      document.removeEventListener("visibilitychange", syncRunningTimer);
      window.removeEventListener("pageshow", syncRunningTimer);
      window.removeEventListener("focus", syncRunningTimer);
    };
  }, [restoreRunningSessions]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) setIsTvMode(false);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const timer = session?.timer;
  const remainingSeconds = useMemo(() => {
    if (!session || !timer) return 0;
    if (timer.isPaused || now === 0) return timer.secondsRemaining;
    return getTournamentRemainingSeconds(
      timer.secondsRemaining,
      timer.updatedAt,
      now,
    );
  }, [now, session, timer]);

  const timerIsActive = Boolean(
    session &&
      session.status === "running" &&
      !session.timer.isPaused &&
      remainingSeconds > 0,
  );
  const { isActive: isWakeLockActive } = useWakeLock(timerIsActive);

  useEffect(() => {
    if (
      !session ||
      session.status !== "running" ||
      session.timer.isPaused ||
      now === 0 ||
      remainingSeconds > 0
    ) {
      return;
    }
    restoreRunningSessions(now);
  }, [now, remainingSeconds, restoreRunningSessions, session]);

  if (!hasHydrated) {
    return (
      <main className={`min-h-[70vh] p-5 md:p-8 ${getThemeClass(theme)}`}>
        <p className="mx-auto max-w-5xl text-sm text-gray-500 navy:text-slate-400">
          Загружаем турнир…
        </p>
      </main>
    );
  }

  if (!session) {
    return (
      <main className={`min-h-[70vh] p-5 md:p-8 ${getThemeClass(theme)}`}>
        <div className="mx-auto max-w-5xl">
          <p className="text-sm text-gray-600 navy:text-slate-300">
            Турнир не найден или был удалён.
          </p>
          <Link
            href="/tournaments"
            className="mt-3 inline-block text-sm font-bold text-[#e94560]"
          >
            ← К списку турниров
          </Link>
        </div>
      </main>
    );
  }

  const rows = session.settings.blindStructure.rows;
  const currentRow = rows[session.timer.currentRowIndex];
  const nextRow = rows[session.timer.currentRowIndex + 1];
  const previousRow = rows[session.timer.currentRowIndex - 1];
  const activePlayers = session.participants.filter(
    (player) => player.status === "active",
  );
  const totalChips = calculateTournamentChipTotal(session.participants);
  const averageStack = calculateTournamentAverageStack(session.participants);
  const statsBlindRow = getTournamentStatsBlindRow(
    rows,
    session.timer.currentRowIndex,
  );
  const statsBigBlind =
    statsBlindRow && typeof statsBlindRow.bb === "number"
      ? statsBlindRow.bb
      : 0;
  const averageStackInBigBlinds = calculateTournamentAverageStackInBigBlinds(
    averageStack,
    statsBigBlind,
  );
  const maxPlayersAtTable = Math.min(9, Math.max(2, activePlayers.length));
  const playersAtTable = Math.min(
    playersAtTableOverride ?? maxPlayersAtTable,
    maxPlayersAtTable,
  );
  const anteMode = session.settings.blindStructure.config.anteMode;
  const averageMRatio = calculateTournamentAverageMRatio(
    averageStack,
    statsBlindRow,
    playersAtTable,
    anteMode,
  );
  const effectiveAverageMRatio = calculateEffectiveTournamentMRatio(
    averageMRatio,
    playersAtTable,
  );
  const averageMZone = getTournamentMZone(effectiveAverageMRatio);
  const averageMZoneDetails = getMZoneDetails(averageMZone);
  const paidPlaces = session.settings.payouts.rows.length;
  const isBubble = paidPlaces > 0 && activePlayers.length === paidPlaces + 1;
  const isInTheMoney =
    paidPlaces > 0 &&
    activePlayers.length > 0 &&
    activePlayers.length <= paidPlaces;
  const isFinalTable = activePlayers.length > 0 && activePlayers.length <= 9;
  const tournamentStageLabel =
    paidPlaces === 0
      ? "Призовые места не заданы"
      : isBubble
        ? "Баббл"
        : isInTheMoney
          ? "В призах"
          : activePlayers.length > paidPlaces + 1
            ? `${activePlayers.length - paidPlaces - 1} до баббла`
            : "—";
  const exactPrizePool = calculateTournamentPrizePool(session.participants);
  const payoutAmounts = calculatePayoutAmounts(
    exactPrizePool,
    session.settings.payouts.rows,
  );
  const payoutByPlace = new Map(
    session.settings.payouts.rows.map(
      (row, index) => [row.place, payoutAmounts[index] ?? 0] as const,
    ),
  );
  const icmPayoutByParticipant = new Map(
    session.icmSettlement?.payouts.map((payout) => [
      payout.participantId,
      payout.amount,
    ]) ?? [],
  );
  const resultParticipants = [...session.participants].sort(
    (left, right) =>
      (left.finishPlace ?? Number.MAX_SAFE_INTEGER) -
        (right.finishPlace ?? Number.MAX_SAFE_INTEGER) ||
      left.registeredAt - right.registeredAt,
  );
  const winner = resultParticipants.find(
    (participant) => participant.finishPlace === 1,
  );
  const hasUnassignedResults =
    !session.icmSettlement &&
    resultParticipants.some((participant) => participant.finishPlace === null);
  const availability =
    session.status === "running"
      ? getTournamentActionAvailability(
          session.settings,
          session.timer.currentRowIndex,
        )
      : {
          canRegisterLate: false,
          canRebuy: false,
          canPurchaseAddon: false,
        };

  const addonLevel = session.settings.addon.availableDuringBreakAfterLevel;
  const addonLevelIndex =
    addonLevel === null
      ? -1
      : rows.findIndex((row) => !row.isBreak && row.levelNum === addonLevel);
  const addonBreakIndex =
    addonLevelIndex >= 0 && rows[addonLevelIndex + 1]?.isBreak
      ? addonLevelIndex + 1
      : -1;
  const nextLevelAfterAddonBreak =
    addonBreakIndex >= 0
      ? rows.findIndex((row, index) => index > addonBreakIndex && !row.isBreak)
      : -1;
  const addonBreakEndIndex =
    addonBreakIndex < 0
      ? -1
      : nextLevelAfterAddonBreak < 0
        ? rows.length - 1
        : nextLevelAfterAddonBreak - 1;
  const rebuyCutoffLabel =
    session.settings.rebuy.availableThroughLevel === null
      ? "ДО КОНЦА ТУРНИРА"
      : `ДО УРОВНЯ ${formatNumber(session.settings.rebuy.availableThroughLevel)}`;
  const rebuyStatus = !session.settings.rebuy.enabled
    ? "РЕБАИ НЕ ПРЕДУСМОТРЕНЫ"
    : availability.canRebuy
      ? `РЕБАИ ДОСТУПНЫ ${rebuyCutoffLabel}`
      : session.status === "running"
        ? "РЕБАЕВ НЕТ"
        : "РЕБАИ НЕДОСТУПНЫ · ТУРНИР ЗАВЕРШЁН";
  const addonIsUpcoming =
    session.status === "running" &&
    session.settings.addon.enabled &&
    addonBreakIndex >= 0 &&
    session.timer.currentRowIndex < addonBreakIndex;
  const addonStatus = !session.settings.addon.enabled
    ? "АДДОН НЕ ПРЕДУСМОТРЕН"
    : session.status === "running" && availability.canPurchaseAddon
      ? "АДДОН ДОСТУПЕН"
      : session.status !== "running" ||
          (addonBreakEndIndex >= 0 &&
            session.timer.currentRowIndex > addonBreakEndIndex)
        ? "АДДОН УЖЕ НЕДОСТУПЕН"
        : addonIsUpcoming
          ? `АДДОН В ПЕРЕРЫВЕ ПОСЛЕ УРОВНЯ ${addonLevel}`
          : "АДДОН НЕДОСТУПЕН";
  const rebuyDetails = session.settings.rebuy.enabled
    ? `+${formatNumber(session.settings.rebuy.chips)} фишек · ${session.settings.rebuy.maxPerPlayer === null ? "без лимита на игрока" : `до ${session.settings.rebuy.maxPerPlayer} на игрока`}`
    : "Дополнительные фишки не предусмотрены";
  const addonDetails = session.settings.addon.enabled
    ? `+${formatNumber(session.settings.addon.chips)} фишек · один раз на игрока`
    : "Дополнительные фишки не предусмотрены";

  const fieldClass =
    "min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-slate-900 navy:text-slate-100";
  const panelClass =
    "rounded-2xl border border-gray-200 bg-white p-4 shadow-sm navy:border-slate-800 navy:bg-[#121224]";

  const addLatePlayer = () => {
    const name = latePlayerName.trim();
    if (!name) return;
    const id = registerLateParticipant(session.id, name);
    setMessage(
      id ? `Игрок «${name}» добавлен.` : "Поздняя регистрация уже закрыта.",
    );
    if (id) setLatePlayerName("");
  };

  const finish = () => {
    setFinishDialog(true);
  };

  const pauseAndExit = () => {
    pauseTournament(session.id, Date.now());
    setFinishDialog(false);
    router.push("/tournaments");
  };

  const openIcmCalculator = () => {
    pauseTournament(session.id, Date.now());
    setFinishDialog(false);
    router.push(`/calculator?tournamentId=${encodeURIComponent(session.id)}`);
  };

  const enterTvMode = () => {
    setIsTvMode(true);
    const pageElement = timerPageRef.current;
    if (
      pageElement &&
      document.fullscreenEnabled &&
      !document.fullscreenElement
    ) {
      void pageElement.requestFullscreen().catch(() => {
        // Keep the immersive layout as a fallback if native fullscreen is blocked.
      });
    }
  };

  const exitTvMode = () => {
    setIsTvMode(false);
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <div
      ref={timerPageRef}
      data-testid="tournament-page"
      className={`${isTvMode ? "flex h-dvh w-full min-h-0 min-w-0 flex-col overflow-hidden p-2 md:p-3" : "min-h-screen w-full px-3 py-4 md:px-6 md:py-6"} ${getThemeClass(theme)}`}
    >
      <main
        className={
          isTvMode
            ? "mx-auto flex h-full w-full max-w-none min-h-0 flex-1 flex-col gap-0"
            : "mx-auto flex w-full max-w-[1920px] flex-col gap-4"
        }
      >
        {!isTvMode && (
          <header
            data-testid="tournament-page-header"
            className="flex items-center justify-between gap-3 sm:gap-4"
          >
            <div className="min-w-0">
              <Link
                href="/tournaments"
                className="text-xs font-bold text-gray-500 hover:text-[#e94560] navy:text-slate-400"
              >
                ← К турнирам
              </Link>
              <h1 className="mt-1 truncate text-base font-black text-gray-900 navy:text-slate-100 sm:text-xl">
                {session.name}
              </h1>
              <p className="text-xs text-gray-500 navy:text-slate-400">
                {session.status === "running"
                  ? session.timer.isPaused
                    ? "Турнир на паузе"
                    : "Турнир идёт"
                  : "Турнир завершён"}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                aria-label="Режим для телевизора"
                title="Открыть полноэкранный режим для телевизора"
                data-testid="tournament-tv-mode-toggle"
                onClick={enterTvMode}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-gray-300 bg-gray-100 px-3 py-2.5 text-xs font-bold text-gray-700 transition-colors hover:border-violet-500 hover:text-violet-600 navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-200 navy:hover:text-violet-300 sm:px-4 sm:text-sm"
              >
                <span aria-hidden="true">📺</span>
                ТВ-режим
              </button>
              {session.status === "running" && (
                <button
                  type="button"
                  onClick={finish}
                  className="min-h-11 rounded-xl border border-red-300 px-3 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 navy:border-red-900 navy:text-red-300 sm:px-4 sm:text-sm"
                >
                  Завершить турнир
                </button>
              )}
            </div>
          </header>
        )}

        <div
          className={
            isTvMode
              ? "grid h-full min-h-0 w-full flex-1 grid-cols-1 gap-0 min-[2560px]:grid-cols-[minmax(0,2.4fr)_minmax(560px,0.9fr)] min-[2560px]:gap-6"
              : "grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)] lg:gap-5 2xl:grid-cols-[minmax(0,1.65fr)_minmax(480px,0.9fr)] 2xl:gap-6"
          }
        >
          <section
            data-testid="timer-card"
            data-tv-mode={isTvMode ? "true" : "false"}
            className={`flex w-full min-w-0 flex-col items-center rounded-xl border border-gray-200 bg-white p-5 shadow-lg transition-all duration-300 navy:border-slate-800 navy:bg-[#121224] ${isTvMode ? "h-full min-h-0 flex-1 justify-between overflow-hidden p-4 sm:p-6 lg:p-8" : "sm:p-6 2xl:min-h-[650px] 2xl:justify-between 2xl:p-8"}`}
          >
            <div
              className={`mb-3 flex w-full flex-col items-center gap-2 ${
                isTvMode
                  ? "shrink-0 flex-row justify-between"
                  : "2xl:flex-row 2xl:items-center 2xl:justify-between"
              }`}
            >
              <div
                className={`max-w-full truncate text-xs font-semibold tracking-wide text-gray-500 navy:text-slate-500 2xl:text-left ${
                  isTvMode ? "text-sm sm:text-base" : "hidden"
                }`}
              >
                {session.name}
              </div>
              <div className="flex shrink-0 items-center justify-end gap-2 sm:gap-3">
                <output
                  data-testid="timer-wake-lock-indicator"
                  aria-label="Блокировка засыпания экрана активна"
                  aria-hidden={!isWakeLockActive}
                  className={`hidden min-h-[18px] items-center gap-1 text-[11px] font-semibold text-emerald-700 navy:text-emerald-400 sm:inline-flex ${
                    isWakeLockActive ? "visible" : "invisible"
                  }`}
                >
                  <span aria-hidden="true">☀</span>
                  Экран не засыпает
                </output>
                {isTvMode && (
                  <button
                    type="button"
                    aria-label="Выйти из ТВ-режима"
                    title="Вернуться к управлению турниром"
                    onClick={exitTvMode}
                    className="inline-flex shrink-0 items-center rounded-lg border border-gray-300 bg-gray-100 px-3 py-2 text-xs font-bold text-gray-600 transition-colors hover:border-violet-500 hover:text-violet-600 navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-300 navy:hover:text-violet-300 sm:px-4"
                  >
                    Выйти из ТВ-режима
                  </button>
                )}
              </div>
            </div>

            <div
              data-testid="timer-level"
              className={`shrink-0 text-center text-sm font-bold uppercase tracking-widest text-gray-400 navy:text-slate-500 ${isTvMode ? "text-base sm:text-lg lg:text-xl" : ""}`}
            >
              {currentRow
                ? currentRow.isBreak
                  ? "⏱️ СЕЙЧАС ПЕРЕРЫВ"
                  : `🎯 Уровень ${currentRow.levelNum}`
                : "СТРУКТУРА ЗАВЕРШЕНА"}
            </div>

            <div
              className={`w-full ${
                isTvMode
                  ? "grid min-h-0 flex-1 grid-cols-1 items-center gap-3 py-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)_minmax(0,1fr)] sm:gap-5 lg:gap-8"
                  : "2xl:grid 2xl:min-h-[300px] 2xl:flex-1 2xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)_minmax(0,0.85fr)] 2xl:items-center 2xl:gap-5"
              }`}
            >
              <div
                data-testid="timer-wide-small-blind"
                className={`min-w-0 flex-col items-center justify-center ${
                  isTvMode ? "flex" : "hidden 2xl:flex"
                }`}
              >
                <span
                  className={`font-bold uppercase tracking-[0.16em] text-gray-500 navy:text-slate-400 ${
                    isTvMode ? "text-[clamp(0.7rem,1.5vw,1.4rem)]" : "text-sm"
                  }`}
                >
                  Малый блайнд
                </span>
                <span
                  className={`mt-2 font-black leading-none tracking-tight text-gray-900 navy:text-slate-100 ${
                    isTvMode
                      ? "text-[clamp(3rem,8vw,9rem)]"
                      : "text-[clamp(3.5rem,4vw,6.5rem)]"
                  }`}
                >
                  {currentRow && !currentRow.isBreak
                    ? formatNumber(Number(currentRow.sb))
                    : "—"}
                </span>
              </div>

              <div className="flex min-w-0 flex-col items-center justify-center text-center">
                <div
                  className={`my-4 text-center text-4xl font-extrabold leading-tight tracking-tight text-gray-900 navy:text-slate-100 sm:text-5xl ${
                    isTvMode ? "hidden" : "2xl:hidden"
                  }`}
                >
                  {currentRow
                    ? currentRow.isBreak
                      ? "ОТДЫХ"
                      : `${formatNumber(Number(currentRow.sb))} / ${formatNumber(Number(currentRow.bb))}`
                    : "—"}
                </div>

                <div className="mb-6 flex min-h-6 flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-base font-semibold 2xl:mb-3">
                  <span className="text-yellow-600 navy:text-amber-500 2xl:text-lg">
                    {currentRow
                      ? currentRow.isBreak
                        ? `Длительность: ${currentRow.duration} мин`
                        : Number(currentRow.ante) > 0
                          ? `Анте: ${formatNumber(Number(currentRow.ante))}`
                          : "Без анте"
                      : ""}
                  </span>
                </div>

                <div
                  data-testid="timer-clock"
                  className={`w-[6ch] shrink-0 select-none whitespace-nowrap text-center font-mono tabular-nums font-black leading-none text-[#e94560] drop-shadow-[0_0_35px_rgba(233,69,96,0.4)] ${
                    isTvMode
                      ? "text-[clamp(5rem,15vw,17rem)] tracking-[-0.06em]"
                      : "mb-6 text-7xl md:text-8xl 2xl:mb-0 2xl:text-[clamp(6rem,7vw,10rem)]"
                  }`}
                >
                  {formatTime(remainingSeconds)}
                </div>
              </div>

              <div
                data-testid="timer-wide-big-blind"
                className={`min-w-0 flex-col items-center justify-center ${
                  isTvMode ? "flex" : "hidden 2xl:flex"
                }`}
              >
                <span
                  className={`font-bold uppercase tracking-[0.16em] text-gray-500 navy:text-slate-400 ${
                    isTvMode ? "text-[clamp(0.7rem,1.5vw,1.4rem)]" : "text-sm"
                  }`}
                >
                  Большой блайнд
                </span>
                <span
                  className={`mt-2 font-black leading-none tracking-tight text-gray-900 navy:text-slate-100 ${
                    isTvMode
                      ? "text-[clamp(3rem,8vw,9rem)]"
                      : "text-[clamp(3.5rem,4vw,6.5rem)]"
                  }`}
                >
                  {currentRow && !currentRow.isBreak
                    ? formatNumber(Number(currentRow.bb))
                    : "—"}
                </span>
              </div>
            </div>

            <div
              data-testid="timer-next-level"
              className={`mb-5 w-full space-y-3 border-t border-gray-200 pt-5 text-sm text-gray-500 transition-all navy:border-slate-900/60 navy:text-slate-400 ${
                isTvMode
                  ? "mt-3 max-w-6xl shrink-0 pt-3 sm:mt-4 sm:pt-4 min-[2560px]:max-w-none"
                  : "mt-8 max-w-3xl 2xl:mt-5 2xl:max-w-none"
              }`}
            >
              <div
                className={`flex gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3 navy:border-slate-900/30 navy:bg-[#0b0b14]/40 ${
                  isTvMode
                    ? "flex-col items-center justify-center py-4 text-center sm:py-5"
                    : "items-center justify-between"
                }`}
              >
                <span
                  className={`font-semibold tracking-wide ${
                    isTvMode
                      ? "text-xs uppercase tracking-[0.16em] sm:text-sm lg:text-base"
                      : "text-sm"
                  }`}
                >
                  Следующий уровень:
                </span>
                <span
                  className={`text-right font-extrabold text-gray-900 transition-all navy:text-slate-200 ${
                    isTvMode
                      ? "text-2xl sm:text-3xl lg:text-5xl"
                      : "text-2xl sm:text-3xl"
                  }`}
                >
                  {nextRow
                    ? nextRow.isBreak
                      ? "ПЕРЕРЫВ"
                      : `${formatNumber(Number(nextRow.sb))} / ${formatNumber(Number(nextRow.bb))}`
                    : "Финальный раунд"}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div
                  data-testid="timer-rebuy-status"
                  className={`rounded-xl border p-3 sm:p-4 ${
                    availability.canRebuy
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 navy:border-emerald-900 navy:bg-emerald-950/30 navy:text-emerald-300"
                      : "border-gray-200 bg-gray-50 text-gray-600 navy:border-slate-800 navy:bg-slate-900/60 navy:text-slate-400"
                  }`}
                >
                  <p className="text-xs font-black tracking-wide sm:text-sm">
                    {rebuyStatus}
                  </p>
                  <p className="mt-1 text-[11px] opacity-80 sm:text-xs">
                    {rebuyDetails}
                  </p>
                </div>

                <div
                  data-testid="timer-addon-status"
                  className={`rounded-xl border p-3 sm:p-4 ${
                    availability.canPurchaseAddon
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 navy:border-emerald-900 navy:bg-emerald-950/30 navy:text-emerald-300"
                      : addonIsUpcoming
                        ? "border-amber-200 bg-amber-50 text-amber-800 navy:border-amber-900 navy:bg-amber-950/30 navy:text-amber-300"
                        : "border-gray-200 bg-gray-50 text-gray-600 navy:border-slate-800 navy:bg-slate-900/60 navy:text-slate-400"
                  }`}
                >
                  <p className="text-xs font-black tracking-wide sm:text-sm">
                    {addonStatus}
                  </p>
                  <p className="mt-1 text-[11px] opacity-80 sm:text-xs">
                    {addonDetails}
                  </p>
                </div>
              </div>
            </div>

            <div
              data-testid="timer-control-buttons"
              className="flex w-full max-w-xl gap-2 sm:gap-4 2xl:max-w-3xl"
            >
              <button
                type="button"
                aria-label="Предыдущий уровень"
                disabled={session.status !== "running" || !previousRow}
                onClick={() => previousTournamentRow(session.id)}
                className="min-w-0 flex-1 whitespace-nowrap rounded-xl bg-gray-300 px-1 py-4 text-xs font-bold uppercase tracking-wider text-gray-800 shadow-md transition-colors hover:bg-gray-400 disabled:cursor-not-allowed disabled:opacity-40 navy:bg-[#521929] navy:text-slate-200 navy:hover:bg-[#6e2137] md:text-sm"
              >
                Пред. Ур.
              </button>
              <button
                type="button"
                onClick={() =>
                  session.timer.isPaused
                    ? resumeTournament(session.id)
                    : pauseTournament(session.id)
                }
                disabled={session.status !== "running"}
                className={`min-w-0 flex-1 rounded-xl px-1 py-4 text-sm font-bold uppercase tracking-wider text-white shadow-md transition-colors disabled:cursor-not-allowed disabled:opacity-40 md:text-base ${
                  session.timer.isPaused
                    ? "bg-emerald-600 hover:bg-emerald-500"
                    : "bg-amber-600 hover:bg-amber-500"
                }`}
              >
                {session.timer.isPaused ? "Старт" : "Пауза"}
              </button>
              <button
                type="button"
                aria-label="Следующий уровень"
                disabled={session.status !== "running" || !nextRow}
                onClick={() => advanceTournamentRow(session.id)}
                className="min-w-0 flex-1 rounded-xl bg-gray-300 px-1 py-4 text-xs font-bold uppercase tracking-wider text-gray-800 shadow-md transition-colors hover:bg-gray-400 disabled:cursor-not-allowed disabled:opacity-40 navy:bg-[#521929] navy:text-slate-200 navy:hover:bg-[#6e2137] md:text-sm"
              >
                След. Ур.
              </button>
            </div>
          </section>

          <aside
            data-testid="tournament-management-sidebar"
            className={
              isTvMode
                ? "hidden min-w-0 flex-col gap-3 min-[2560px]:flex"
                : "flex min-w-0 flex-col gap-3"
            }
          >
            <div
              data-testid="tournament-summary-stats"
              className="grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:gap-3"
            >
              <div className={panelClass}>
                <p className="text-[11px] text-gray-500 navy:text-slate-400">
                  Призовой фонд
                </p>
                <p className="mt-1 break-words text-xl font-black text-gray-900 navy:text-slate-100">
                  {formatNumber(exactPrizePool)}
                </p>
              </div>
              <div className={panelClass}>
                <p className="text-[11px] text-gray-500 navy:text-slate-400">
                  Осталось игроков
                </p>
                <p className="mt-1 text-xl font-black text-gray-900 navy:text-slate-100">
                  {activePlayers.length}/{session.participants.length}
                </p>
              </div>
              <div className={panelClass}>
                <p className="text-[11px] text-gray-500 navy:text-slate-400">
                  Средний стек
                </p>
                <p className="mt-1 text-xl font-black text-gray-900 navy:text-slate-100">
                  {averageStack === null ? "—" : formatNumber(averageStack)}
                </p>
              </div>
              <div className={panelClass}>
                <p className="text-[11px] text-gray-500 navy:text-slate-400">
                  Средний стек, BB
                </p>
                <p
                  data-testid="tournament-average-stack-bb"
                  className="mt-1 text-xl font-black text-gray-900 navy:text-slate-100"
                >
                  {averageStackInBigBlinds === null
                    ? "—"
                    : `${formatRatio(averageStackInBigBlinds)} BB`}
                </p>
              </div>
              <div className={panelClass}>
                <p className="text-[11px] text-gray-500 navy:text-slate-400">
                  Средний M-ratio
                </p>
                <p
                  data-testid="tournament-average-m-ratio"
                  className="mt-1 text-xl font-black text-gray-900 navy:text-slate-100"
                >
                  {averageMRatio === null
                    ? "—"
                    : `M ${formatRatio(averageMRatio)}`}
                </p>
                <p
                  data-testid="tournament-average-effective-m"
                  className="mt-1 text-xs font-semibold text-gray-600 navy:text-slate-300"
                >
                  {effectiveAverageMRatio === null
                    ? "Эффективное M: —"
                    : `Mэфф. ${formatRatio(effectiveAverageMRatio)}`}
                </p>
              </div>
              <div className={panelClass}>
                <p className="text-[11px] text-gray-500 navy:text-slate-400">
                  Фишек в турнире
                </p>
                <p className="mt-1 text-xl font-black text-gray-900 navy:text-slate-100">
                  {formatNumber(totalChips)}
                </p>
              </div>
              <div className={panelClass}>
                <p className="text-[11px] text-gray-500 navy:text-slate-400">
                  Оплачивается мест
                </p>
                <p className="mt-1 text-xl font-black text-gray-900 navy:text-slate-100">
                  {paidPlaces}
                </p>
              </div>
              <div
                data-testid="tournament-stage-stat"
                className={`${panelClass} ${isBubble ? "border-rose-300 bg-rose-50 navy:border-rose-900 navy:bg-rose-950/30" : isInTheMoney ? "border-emerald-300 bg-emerald-50 navy:border-emerald-900 navy:bg-emerald-950/30" : ""}`}
              >
                <p className="text-[11px] text-gray-500 navy:text-slate-400">
                  Стадия турнира
                </p>
                <p className="mt-1 text-base font-black text-gray-900 navy:text-slate-100">
                  {tournamentStageLabel}
                </p>
                {isFinalTable && (
                  <span
                    data-testid="tournament-final-table-indicator"
                    className="mt-1 inline-flex rounded-full bg-[#e94560]/10 px-2 py-0.5 text-[10px] font-bold text-[#e94560]"
                  >
                    Финальный стол · 9 игроков или меньше
                  </span>
                )}
              </div>
            </div>

            <section
              data-testid="tournament-m-guidance"
              className={`rounded-2xl border p-4 ${averageMZoneDetails?.className ?? panelClass}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wide opacity-75">
                    Среднее M по турниру
                  </p>
                  <p
                    data-testid="tournament-m-zone"
                    className="mt-1 text-lg font-black"
                  >
                    {averageMZoneDetails?.label ?? "Зона M не определена"}
                  </p>
                  <p className="mt-1 text-sm leading-5">
                    {averageMZoneDetails?.description ??
                      "Недостаточно данных для оценки M-ratio."}
                  </p>
                  {averageMZoneDetails && (
                    <p className="mt-1 text-xs font-semibold opacity-80">
                      {averageMZoneDetails.bbHint} · зона определяется по
                      эффективному M
                    </p>
                  )}
                </div>
                {activePlayers.length > 1 && (
                  <label className="flex flex-col gap-1 text-xs font-semibold">
                    Игроков за столом для поправки M
                    <select
                      aria-label="Игроков за столом для поправки M"
                      data-testid="tournament-m-table-size"
                      value={playersAtTable}
                      onChange={(event) =>
                        setPlayersAtTableOverride(Number(event.target.value))
                      }
                      className="min-h-10 rounded-lg border border-current/30 bg-white/80 px-3 text-sm text-gray-900 outline-none focus:border-[#e94560] navy:bg-slate-950/80 navy:text-slate-100"
                    >
                      {Array.from(
                        { length: maxPlayersAtTable - 1 },
                        (_, index) => index + 2,
                      ).map((count) => (
                        <option key={count} value={count}>
                          {count}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <p className="mt-3 border-t border-current/15 pt-2 text-[11px] leading-5 opacity-75">
                Mэфф. = M × (игроков за столом / 9). При нескольких столах
                укажите число игроков именно за своим столом. Пересчёт
                поправляет базовый M; эквивалент в BB — приблизительный и
                зависит от анте.
              </p>
              <p className="mt-2 text-[11px] leading-5 opacity-80">
                Сравнивайте свой M со средним по турниру: если ваш показатель
                заметно ниже, вы короткий стек относительно поля — избегайте
                маргинальных столкновений с крупными стеками.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[10px] font-bold sm:grid-cols-4">
                <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-emerald-900 navy:border-emerald-900 navy:bg-emerald-950/30 navy:text-emerald-200">
                  M ≥ 20 · 50+ BB
                </span>
                <span className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-amber-900 navy:border-amber-900 navy:bg-amber-950/30 navy:text-amber-200">
                  M 10–19 · 25–49 BB
                </span>
                <span className="rounded-lg border border-orange-300 bg-orange-50 px-2 py-1 text-orange-900 navy:border-orange-900 navy:bg-orange-950/30 navy:text-orange-200">
                  M 6–9 · 15–24 BB
                </span>
                <span className="rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-rose-900 navy:border-rose-900 navy:bg-rose-950/30 navy:text-rose-200">
                  M 1–5 · менее 15 BB
                </span>
              </div>
            </section>

            <section
              data-testid="tournament-payouts-panel"
              className={panelClass}
            >
              <h2 className="font-bold text-gray-900 navy:text-slate-100">
                Призовые места
              </h2>
              <div className="mt-2 divide-y divide-gray-100 navy:divide-slate-800">
                {session.settings.payouts.rows.map((row, index) => (
                  <div
                    key={row.place}
                    className="flex items-center justify-between py-1.5 text-xs"
                  >
                    <span>
                      {row.place} место · {row.percentage}%
                    </span>
                    <strong className="tabular-nums">
                      {formatNumber(payoutAmounts[index] ?? 0)}
                    </strong>
                  </div>
                ))}
              </div>
            </section>

            {availability.canRegisterLate && (
              <section className={panelClass}>
                <h2 className="font-bold text-gray-900 navy:text-slate-100">
                  Поздняя регистрация
                </h2>
                <form
                  className="mt-3 flex gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    addLatePlayer();
                  }}
                >
                  <input
                    className={`${fieldClass} min-w-0 flex-1`}
                    value={latePlayerName}
                    onChange={(event) => setLatePlayerName(event.target.value)}
                    placeholder="Имя нового игрока"
                    aria-label="Имя нового игрока"
                  />
                  <button
                    type="submit"
                    disabled={!latePlayerName.trim()}
                    className="min-h-10 min-w-10 rounded-lg bg-gray-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-40 navy:bg-slate-700"
                  >
                    +
                  </button>
                </form>
              </section>
            )}

            <section
              data-testid="tournament-participants-panel"
              className={`${panelClass} min-h-0 flex-1`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-gray-900 navy:text-slate-100">
                  Участники
                </h2>
                <span className="text-xs text-gray-500 navy:text-slate-400">
                  {session.participants.length} зарегистрировано
                </span>
              </div>
              <div className="mt-2 max-h-[42vh] divide-y divide-gray-100 overflow-y-auto navy:divide-slate-800">
                {session.participants.map((player) => {
                  const rebuyCount = getParticipantRebuyCount(player);
                  const hasAddon = participantHasAddon(player);
                  const isWinner =
                    session.status === "completed" && player.finishPlace === 1;
                  const isInPlay =
                    session.status === "running" && player.status === "active";
                  const isIcmSettled = icmPayoutByParticipant.has(player.id);
                  const participantStatusLabel =
                    session.status === "completed"
                      ? isIcmSettled
                        ? "Выплата по ICM"
                        : player.finishPlace === 1
                          ? "Победитель · 1 место"
                          : player.finishPlace !== null
                            ? `Выбыл · ${player.finishPlace} место`
                            : "Место не определено"
                      : player.status === "active"
                        ? "В игре"
                        : `Выбыл · ${player.finishPlace ?? "—"} место`;
                  const canRebuy =
                    session.status === "running" &&
                    player.status === "active" &&
                    canParticipantRebuy(
                      session.settings,
                      player,
                      session.timer.currentRowIndex,
                    );
                  const canAddon =
                    session.status === "running" &&
                    player.status === "active" &&
                    canParticipantPurchaseAddon(
                      session.settings,
                      player,
                      session.timer.currentRowIndex,
                    );
                  const playerMRatio =
                    typeof player.currentStack === "number"
                      ? calculateTournamentMRatio(
                          player.currentStack,
                          statsBlindRow,
                          playersAtTable,
                          anteMode,
                        )
                      : null;
                  const playerEffectiveMRatio =
                    calculateEffectiveTournamentMRatio(
                      playerMRatio,
                      playersAtTable,
                    );
                  const playerMZone = getTournamentMZone(
                    playerEffectiveMRatio,
                  );
                  const playerMZoneDetails = getMZoneDetails(playerMZone);
                  const stackToAverage =
                    typeof player.currentStack === "number" &&
                    averageStack !== null &&
                    averageStack > 0
                      ? player.currentStack / averageStack
                      : null;
                  return (
                    <div key={player.id} className="flex flex-col gap-2 py-2.5">
                      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-sm font-semibold text-gray-900 navy:text-slate-100">
                          {player.name}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isInPlay || isWinner
                              ? "bg-emerald-100 text-emerald-800 navy:bg-emerald-950/50 navy:text-emerald-300"
                              : "bg-gray-100 text-gray-500 navy:bg-slate-800 navy:text-slate-400"
                          }`}
                        >
                          {participantStatusLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 navy:text-slate-400">
                        Ребаи: {rebuyCount} · Аддон: {hasAddon ? "да" : "нет"}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-gray-600 navy:text-slate-300">
                          Стек:{" "}
                          {typeof player.currentStack === "number"
                            ? formatNumber(player.currentStack)
                            : "не указан"}
                        </span>
                        {isInPlay &&
                          (editingStackParticipantId === player.id ? (
                            <form
                              className="flex min-w-0 flex-wrap items-center gap-1.5"
                              onSubmit={(event) => {
                                event.preventDefault();
                                const normalized = stackDraft.trim();
                                const stack = Number(normalized);
                                if (
                                  !normalized ||
                                  !Number.isSafeInteger(stack) ||
                                  stack < 0
                                ) {
                                  setMessage(
                                    "Укажите целое неотрицательное количество фишек.",
                                  );
                                  return;
                                }
                                if (
                                  setParticipantStack(
                                    session.id,
                                    player.id,
                                    stack,
                                  )
                                ) {
                                  setMessage(
                                    `Стек игрока «${player.name}» обновлён.`,
                                  );
                                  setEditingStackParticipantId(null);
                                  setStackDraft("");
                                } else {
                                  setMessage(
                                    "Не удалось обновить стек игрока.",
                                  );
                                }
                              }}
                            >
                              <label
                                className="sr-only"
                                htmlFor={`stack-${player.id}`}
                              >
                                Стек игрока {player.name}
                              </label>
                              <input
                                id={`stack-${player.id}`}
                                className={`${fieldClass} w-28`}
                                type="number"
                                inputMode="numeric"
                                min={0}
                                step={1}
                                required
                                value={stackDraft}
                                onChange={(event) =>
                                  setStackDraft(event.target.value)
                                }
                              />
                              <button
                                type="submit"
                                className="min-h-10 rounded-lg bg-gray-900 px-3 py-2 text-[11px] font-bold text-white navy:bg-slate-700"
                              >
                                Сохранить стек
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingStackParticipantId(null);
                                  setStackDraft("");
                                }}
                                className="min-h-10 rounded-lg border border-gray-300 px-3 py-2 text-[11px] font-bold text-gray-600 navy:border-slate-700 navy:text-slate-300"
                              >
                                Отмена
                              </button>
                            </form>
                          ) : (
                            <button
                              type="button"
                              aria-label={`${typeof player.currentStack === "number" ? "Изменить" : "Указать"} стек ${player.name}`}
                              onClick={() => {
                                setEditingStackParticipantId(player.id);
                                setStackDraft(
                                  typeof player.currentStack === "number"
                                    ? String(player.currentStack)
                                    : "",
                                );
                              }}
                              className="min-h-9 rounded-lg border border-gray-300 px-3 py-1.5 text-[11px] font-bold text-gray-700 hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700 navy:text-slate-200"
                            >
                              {typeof player.currentStack === "number"
                                ? "Изменить стек"
                                : "Указать стек"}
                            </button>
                          ))}
                      </div>
                      {isInPlay && playerEffectiveMRatio !== null && (
                        <div
                          data-testid={`participant-m-stats-${player.id}`}
                          className="flex flex-wrap items-center gap-1.5 text-[11px]"
                        >
                          {playerMZoneDetails && (
                            <span
                              className={`rounded-full border px-2 py-1 font-bold ${playerMZoneDetails.className}`}
                            >
                              M {formatRatio(playerMRatio ?? 0)} · Mэфф.{" "}
                              {formatRatio(playerEffectiveMRatio)} ·{" "}
                              {playerMZoneDetails.label.toLowerCase()}
                            </span>
                          )}
                          {stackToAverage !== null && (
                            <span className="font-semibold text-gray-600 navy:text-slate-300">
                              {stackToAverage < 1
                                ? "Короче среднего"
                                : stackToAverage > 1
                                  ? "Выше среднего"
                                  : "На уровне среднего"}{" "}
                              · {formatMultiplier(stackToAverage)}× среднего M
                            </span>
                          )}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-1.5">
                        {canRebuy && (
                          <button
                            type="button"
                            onClick={() =>
                              setMessage(
                                purchaseRebuy(session.id, player.id)
                                  ? `Ребай записан: ${player.name}.`
                                  : "Ребай недоступен.",
                              )
                            }
                            className="min-h-10 rounded-lg border border-gray-300 px-3 py-2 text-[11px] font-bold text-gray-700 hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700 navy:text-slate-200"
                          >
                            + Ребай
                          </button>
                        )}
                        {canAddon && (
                          <button
                            type="button"
                            onClick={() =>
                              setMessage(
                                purchaseAddon(session.id, player.id)
                                  ? `Аддон записан: ${player.name}.`
                                  : "Аддон недоступен.",
                              )
                            }
                            className="min-h-10 rounded-lg border border-gray-300 px-3 py-2 text-[11px] font-bold text-gray-700 hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700 navy:text-slate-200"
                          >
                            + Аддон
                          </button>
                        )}
                        {session.status === "running" &&
                          player.status === "active" &&
                          activePlayers.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                eliminateParticipant(session.id, player.id)
                              }
                              className="min-h-10 rounded-lg border border-red-200 px-3 py-2 text-[11px] font-bold text-red-600 hover:bg-red-50 navy:border-red-900 navy:text-red-300"
                            >
                              Выбыл
                            </button>
                          )}
                        {session.status === "running" &&
                          player.status === "eliminated" && (
                            <button
                              type="button"
                              onClick={() =>
                                reinstateParticipant(session.id, player.id)
                              }
                              className="min-h-10 rounded-lg border border-gray-300 px-3 py-2 text-[11px] font-bold text-gray-600 navy:border-slate-700 navy:text-slate-300"
                            >
                              Вернуть
                            </button>
                          )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {message && (
              <output className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800 navy:bg-emerald-950/30 navy:text-emerald-300">
                {message}
              </output>
            )}
          </aside>
        </div>

        {session.status === "completed" && (
          <section
            data-testid="tournament-results-panel"
            className={panelClass}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-gray-900 navy:text-slate-100">
                  Итоги турнира
                </h2>
                <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                  Призовой фонд: {formatNumber(exactPrizePool)}
                </p>
                {session.icmSettlement && (
                  <p
                    data-testid="tournament-icm-settlement-summary"
                    className="mt-1 text-xs font-semibold text-emerald-700 navy:text-emerald-300"
                  >
                    Сделка по ICM · распределено:{" "}
                    {formatNumber(session.icmSettlement.totalPayout)}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="tournament-results-export"
                  onClick={() => {
                    const csv = buildTournamentResultsCsv(session);
                    const blob = new Blob([csv], {
                      type: "text/csv;charset=utf-8",
                    });
                    downloadBlob(
                      blob,
                      getTournamentResultsFilename(session.name),
                    );
                  }}
                  className="inline-flex min-h-10 items-center rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold text-gray-700 transition hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700 navy:text-slate-200"
                >
                  Скачать CSV
                </button>
                {winner && (
                  <div
                    data-testid="tournament-winner"
                    className="rounded-xl bg-emerald-50 px-3 py-2 text-sm navy:bg-emerald-950/40"
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wide text-emerald-700 navy:text-emerald-400">
                      Победитель
                    </span>
                    <strong className="text-emerald-900 navy:text-emerald-200">
                      {winner.name}
                    </strong>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 divide-y divide-gray-100 navy:divide-slate-800">
              {resultParticipants.map((player) => {
                const investment = player.entries.reduce(
                  (total, entry) => total + entry.amount,
                  0,
                );
                const hasIcmPayout = icmPayoutByParticipant.has(player.id);
                const payout = hasIcmPayout
                  ? (icmPayoutByParticipant.get(player.id) ?? 0)
                  : player.finishPlace === null
                    ? null
                    : (payoutByPlace.get(player.finishPlace) ?? 0);
                const rebuyCount = getParticipantRebuyCount(player);
                const hasAddon = participantHasAddon(player);

                return (
                  <div
                    key={player.id}
                    data-testid="tournament-result-row"
                    className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-2 py-3"
                  >
                    <span className="text-xs font-bold text-gray-500 navy:text-slate-400">
                      {hasIcmPayout
                        ? "ICM"
                        : player.finishPlace === null
                          ? "—"
                          : `${player.finishPlace} место`}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-gray-900 navy:text-slate-100">
                        {player.name}
                      </p>
                      <p className="mt-0.5 text-[10px] text-gray-500 navy:text-slate-400">
                        Внесено: {formatNumber(investment)} · Ребаи:{" "}
                        {rebuyCount} · Аддон: {hasAddon ? "да" : "нет"}
                      </p>
                      {player.finishPlace === null && !hasIcmPayout && (
                        <p className="mt-0.5 text-[10px] font-semibold text-amber-700 navy:text-amber-300">
                          Место не определено
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="block text-[10px] text-gray-500 navy:text-slate-400">
                        Выигрыш
                      </span>
                      <strong className="text-sm tabular-nums text-gray-900 navy:text-slate-100">
                        {payout === null ? "—" : formatNumber(payout)}
                      </strong>
                    </div>
                  </div>
                );
              })}
            </div>

            {hasUnassignedResults && (
              <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600 navy:bg-slate-900 navy:text-slate-300">
                Турнир завершён досрочно. Места оставшихся игроков не
                определены, поэтому выплаты им не рассчитаны.
              </p>
            )}
          </section>
        )}

        {finishDialog && (
          <AppDialog
            title="Завершить турнир?"
            description="Вы можете вернуться к игре, поставить турнир на паузу и выйти в меню или перейти к ICM-калькулятору. При переходе к расчёту данные турнира сохраняются, а таймер приостанавливается."
            confirmLabel=""
            cancelLabel={undefined}
            onCancel={() => setFinishDialog(false)}
            onConfirm={() => setFinishDialog(false)}
            actions={[
              {
                label: "Вернуться в игру",
                variant: "secondary",
                onClick: () => setFinishDialog(false),
              },
              {
                label: "Пауза и выйти в меню турниров",
                variant: "secondary",
                onClick: pauseAndExit,
              },
              {
                label: "Рассчитать выигрыш по ICM",
                variant: "primary",
                onClick: openIcmCalculator,
              },
            ]}
          />
        )}

        {!isTvMode && (
          <div className="hidden lg:block">
            <Footer />
          </div>
        )}
      </main>
    </div>
  );
}
