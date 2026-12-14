"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Footer from "@/components/Footer";
import {
  canParticipantPurchaseAddon,
  canParticipantRebuy,
  getParticipantRebuyCount,
  getTournamentActionAvailability,
  participantHasAddon,
} from "@/lib/tournamentModel";
import { calculatePayoutAmounts } from "@/lib/tournamentPayouts";
import { usePokerStore } from "@/store/usePokerStore";
import { useTournamentStore } from "@/store/useTournamentStore";
import getThemeClass from "@/utils/getThemeClass";

function formatNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(
    value,
  );
}

function formatTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const remaining = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

export default function TournamentSessionPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const sessionId = decodeURIComponent(params.id);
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
  const completeTournament = useTournamentStore(
    (state) => state.completeTournament,
  );
  const registerLateParticipant = useTournamentStore(
    (state) => state.registerLateParticipant,
  );
  const purchaseRebuy = useTournamentStore((state) => state.purchaseRebuy);
  const purchaseAddon = useTournamentStore((state) => state.purchaseAddon);
  const eliminateParticipant = useTournamentStore(
    (state) => state.eliminateParticipant,
  );
  const reinstateParticipant = useTournamentStore(
    (state) => state.reinstateParticipant,
  );
  const [now, setNow] = useState(0);
  const [latePlayerName, setLatePlayerName] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, []);

  const timer = session?.timer;
  const remainingSeconds = useMemo(() => {
    if (!session || !timer) return 0;
    if (timer.isPaused || now === 0) return timer.secondsRemaining;
    return Math.max(
      0,
      timer.secondsRemaining - Math.floor((now - timer.updatedAt) / 1000),
    );
  }, [now, session, timer]);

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
    advanceTournamentRow(session.id, now);
  }, [advanceTournamentRow, now, remainingSeconds, session]);

  if (!hasHydrated || !session) {
    return (
      <main className={`min-h-[70vh] p-5 md:p-8 ${getThemeClass(theme)}`}>
        <p className="mx-auto max-w-5xl text-sm text-gray-500 navy:text-slate-400">
          Загружаем турнир…
        </p>
      </main>
    );
  }

  const rows = session.settings.blindStructure.rows;
  const currentRow = rows[session.timer.currentRowIndex];
  const nextRow = rows[session.timer.currentRowIndex + 1];
  const activePlayers = session.participants.filter(
    (player) => player.status === "active",
  );
  const exactPrizePool = session.participants.reduce(
    (total, player) =>
      total + player.entries.reduce((sum, entry) => sum + entry.amount, 0),
    0,
  );
  const payoutAmounts = calculatePayoutAmounts(
    exactPrizePool,
    session.settings.payouts.rows,
  );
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
    if (
      !window.confirm(
        "Завершить турнир? Текущая сессия будет сохранена как завершённая.",
      )
    )
      return;
    completeTournament(session.id);
    router.push("/tournaments");
  };

  return (
    <div
      className={`min-h-screen w-full px-4 py-6 md:px-8 md:py-8 ${getThemeClass(theme)}`}
    >
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/tournaments"
              className="text-xs font-bold text-gray-500 hover:text-[#e94560] navy:text-slate-400"
            >
              ← К турнирам
            </Link>
            <h1 className="mt-2 text-2xl font-black text-gray-900 navy:text-slate-100 md:text-3xl">
              {session.name}
            </h1>
            <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
              {session.status === "running" ? "Турнир идёт" : "Турнир завершён"}
            </p>
          </div>
          {session.status === "running" && (
            <button
              type="button"
              onClick={finish}
              className="rounded-xl border border-red-300 px-4 py-2.5 text-sm font-bold text-red-600 hover:bg-red-50 navy:border-red-900 navy:text-red-300"
            >
              Завершить турнир
            </button>
          )}
        </header>

        <section className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm navy:border-slate-800 navy:bg-[#121224] md:p-7">
          <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="text-center text-xs font-black uppercase tracking-[0.2em] text-gray-500 navy:text-slate-400 md:text-left">
                {currentRow?.labelText ?? "Структура завершена"}
              </p>
              <p className="mt-2 text-center text-4xl font-black tracking-tight text-gray-900 navy:text-slate-100 md:text-left md:text-5xl">
                {currentRow && !currentRow.isBreak
                  ? `${formatNumber(Number(currentRow.sb))} / ${formatNumber(Number(currentRow.bb))}`
                  : (currentRow?.labelText ?? "—")}
              </p>
              <p className="mt-1 text-center text-sm text-gray-500 navy:text-slate-400 md:text-left">
                {currentRow &&
                !currentRow.isBreak &&
                Number(currentRow.ante) > 0
                  ? `Анте ${formatNumber(Number(currentRow.ante))}`
                  : currentRow?.isBreak
                    ? "Перерыв"
                    : ""}
              </p>
              <p className="mt-5 text-center text-6xl font-black tabular-nums text-[#e94560] md:text-left md:text-7xl">
                {formatTime(remainingSeconds)}
              </p>
            </div>
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                disabled={session.status !== "running"}
                onClick={() =>
                  session.timer.isPaused
                    ? resumeTournament(session.id)
                    : pauseTournament(session.id)
                }
                className="min-w-40 rounded-xl bg-[#e94560] px-5 py-3 text-sm font-bold text-white disabled:opacity-40"
              >
                {session.timer.isPaused ? "Продолжить" : "Пауза"}
              </button>
              <button
                type="button"
                disabled={session.status !== "running" || !nextRow}
                onClick={() => advanceTournamentRow(session.id)}
                className="min-w-40 rounded-xl border border-gray-300 px-5 py-3 text-sm font-bold text-gray-700 disabled:opacity-40 navy:border-slate-700 navy:text-slate-200"
              >
                Следующий уровень
              </button>
              <p className="max-w-40 text-center text-xs text-gray-500 navy:text-slate-400">
                {nextRow
                  ? `Далее: ${nextRow.labelText}`
                  : "Последняя строка структуры"}
              </p>
            </div>
          </div>
        </section>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className={panelClass}>
            <p className="text-xs text-gray-500 navy:text-slate-400">
              Призовой фонд
            </p>
            <p className="mt-1 text-2xl font-black text-gray-900 navy:text-slate-100">
              {formatNumber(exactPrizePool)} {session.settings.currency}
            </p>
          </div>
          <div className={panelClass}>
            <p className="text-xs text-gray-500 navy:text-slate-400">
              Игроки в игре
            </p>
            <p className="mt-1 text-2xl font-black text-gray-900 navy:text-slate-100">
              {activePlayers.length} / {session.participants.length}
            </p>
          </div>
          <div className={panelClass}>
            <p className="text-xs text-gray-500 navy:text-slate-400">
              Следующий уровень
            </p>
            <p className="mt-1 text-xl font-black text-gray-900 navy:text-slate-100">
              {nextRow && !nextRow.isBreak
                ? `${nextRow.sb} / ${nextRow.bb}`
                : (nextRow?.labelText ?? "—")}
            </p>
          </div>
        </div>

        {availability.canRegisterLate && (
          <section className={panelClass}>
            <h2 className="font-bold text-gray-900 navy:text-slate-100">
              Поздняя регистрация
            </h2>
            <form
              className="mt-3 flex flex-col gap-2 sm:flex-row"
              onSubmit={(event) => {
                event.preventDefault();
                addLatePlayer();
              }}
            >
              <input
                className={`${fieldClass} flex-1`}
                value={latePlayerName}
                onChange={(event) => setLatePlayerName(event.target.value)}
                placeholder="Имя нового игрока"
                aria-label="Имя нового игрока"
              />
              <button
                type="submit"
                disabled={!latePlayerName.trim()}
                className="rounded-lg bg-gray-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-40 navy:bg-slate-700"
              >
                + Добавить игрока
              </button>
            </form>
          </section>
        )}

        <section className={panelClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-gray-900 navy:text-slate-100">
              Участники
            </h2>
            <span className="text-xs text-gray-500 navy:text-slate-400">
              {session.participants.length} зарегистрировано
            </span>
          </div>
          <div className="mt-3 divide-y divide-gray-100 navy:divide-slate-800">
            {session.participants.map((player) => {
              const rebuyCount = getParticipantRebuyCount(player);
              const hasAddon = participantHasAddon(player);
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
              return (
                <div
                  key={player.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-gray-900 navy:text-slate-100">
                        {player.name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${player.status === "active" ? "bg-emerald-100 text-emerald-800 navy:bg-emerald-950/50 navy:text-emerald-300" : "bg-gray-100 text-gray-500 navy:bg-slate-800 navy:text-slate-400"}`}
                      >
                        {player.status === "active"
                          ? "В игре"
                          : `Выбыл · ${player.finishPlace ?? "—"} место`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                      Ребаи: {rebuyCount} · Аддон: {hasAddon ? "да" : "нет"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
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
                        className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold text-gray-700 hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700 navy:text-slate-200"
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
                        className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold text-gray-700 hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700 navy:text-slate-200"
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
                          className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 navy:border-red-900 navy:text-red-300"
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
                          className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold text-gray-600 navy:border-slate-700 navy:text-slate-300"
                        >
                          Вернуть в игру
                        </button>
                      )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className={panelClass}>
          <h2 className="font-bold text-gray-900 navy:text-slate-100">
            Призовые места
          </h2>
          <div className="mt-3 divide-y divide-gray-100 navy:divide-slate-800">
            {session.settings.payouts.rows.map((row, index) => (
              <div
                key={row.place}
                className="flex items-center justify-between py-2 text-sm"
              >
                <span>
                  {row.place} место · {row.percentage}%
                </span>
                <strong>
                  {formatNumber(payoutAmounts[index] ?? 0)}{" "}
                  {session.settings.currency}
                </strong>
              </div>
            ))}
          </div>
        </section>

        {message && (
          <output className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800 navy:bg-emerald-950/30 navy:text-emerald-300">
            {message}
          </output>
        )}
        <Footer />
      </main>
    </div>
  );
}
