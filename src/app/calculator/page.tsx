"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import Footer from "@/components/Footer";
import {
  calculateIcmResults,
  type IcmPlayer,
  type IcmPlayerResult,
  MAX_ICM_PLAYERS,
} from "@/lib/icmCalculator";
import { calculateTournamentPrizePool } from "@/lib/tournamentModel";
import { calculatePayoutAmounts } from "@/lib/tournamentPayouts";
import { usePokerStore } from "@/store/usePokerStore";
import { useTournamentStore } from "@/store/useTournamentStore";
import type { TournamentSession } from "@/types/tournament";
import getThemeClass from "@/utils/getThemeClass";

const inputClass =
  "min-h-11 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-[#e94560] focus:ring-2 focus:ring-[#e94560]/15 navy:border-slate-700 navy:bg-[#18182d] navy:text-slate-100";
const secondaryButtonClass =
  "inline-flex min-h-10 items-center justify-center rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition hover:border-[#e94560] hover:text-[#e94560] disabled:cursor-not-allowed disabled:opacity-50 navy:border-slate-700 navy:bg-[#18182d] navy:text-slate-200";
const initialPlayers: IcmPlayer[] = [
  { id: "player-1", name: "Игрок 1", stack: 0 },
  { id: "player-2", name: "Игрок 2", stack: 0 },
];

function formatNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: 0,
  }).format(value);
}

function formatMoney(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function readNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function getIcmCalculation(
  players: IcmPlayer[],
  payouts: number[],
): { results: IcmPlayerResult[]; error: string | null } {
  try {
    return {
      results: calculateIcmResults(players, payouts),
      error: null,
    };
  } catch (error) {
    return {
      results: [],
      error:
        error instanceof Error
          ? error.message
          : "Не удалось выполнить расчёт ICM.",
    };
  }
}

function getSessionImportPreview(session: TournamentSession | undefined) {
  if (!session) {
    return {
      players: [] as IcmPlayer[],
      payouts: [] as number[],
      error: "Выберите сохранённый турнир.",
    };
  }

  const activeParticipants = session.participants.filter(
    (participant) => participant.status === "active",
  );

  if (activeParticipants.length < 2) {
    return {
      players: [] as IcmPlayer[],
      payouts: [] as number[],
      error: "В турнире должно оставаться не менее двух игроков.",
    };
  }

  if (activeParticipants.length > MAX_ICM_PLAYERS) {
    return {
      players: [] as IcmPlayer[],
      payouts: [] as number[],
      error: `Точный расчёт ICM поддерживает не более ${MAX_ICM_PLAYERS} игроков.`,
    };
  }

  const missingStack = activeParticipants.find(
    (participant) =>
      !Number.isSafeInteger(participant.currentStack) ||
      (participant.currentStack ?? 0) <= 0,
  );

  if (missingStack) {
    return {
      players: [] as IcmPlayer[],
      payouts: [] as number[],
      error:
        "Не заполнен текущий стек игрока «" +
        missingStack.name +
        "». Укажите стеки на экране турнира и повторите импорт.",
    };
  }

  const prizePool = calculateTournamentPrizePool(session.participants);
  if (!Number.isSafeInteger(prizePool) || prizePool <= 0) {
    return {
      players: [] as IcmPlayer[],
      payouts: [] as number[],
      error: "В турнире нет положительного призового фонда.",
    };
  }
  const payoutAmounts = calculatePayoutAmounts(
    prizePool,
    session.settings.payouts.rows,
  );
  const alreadyAssignedPlaces = new Set(
    session.participants.flatMap((participant) =>
      participant.status === "eliminated" && participant.finishPlace !== null
        ? [participant.finishPlace]
        : [],
    ),
  );
  const payouts = session.settings.payouts.rows.flatMap((row, index) =>
    alreadyAssignedPlaces.has(row.place) ? [] : [payoutAmounts[index] ?? 0],
  );

  if (payouts.length === 0 || payouts.every((payout) => payout <= 0)) {
    return {
      players: [] as IcmPlayer[],
      payouts: [] as number[],
      error: "В настройках турнира нет положительных призовых выплат.",
    };
  }

  if (payouts.length > activeParticipants.length) {
    return {
      players: [] as IcmPlayer[],
      payouts: [] as number[],
      error:
        "Оставшихся призовых мест больше, чем игроков. Проверьте уже назначенные места.",
    };
  }

  return {
    players: activeParticipants.map((participant) => ({
      id: participant.id,
      name: participant.name,
      stack: participant.currentStack as number,
    })),
    payouts,
    error: null,
  };
}

export default function CalculatorPage() {
  const router = useRouter();
  const theme = usePokerStore((state) => state.theme);
  const settleTournamentByIcm = useTournamentStore(
    (state) => state.settleTournamentByIcm,
  );
  const sessions = useTournamentStore((state) => state.sessions);
  const activeSessionId = useTournamentStore((state) => state.activeSessionId);
  const hasHydrated = useTournamentStore((state) => state._hasHydrated);
  const [selectedSessionId, setSelectedSessionId] = useState("");

  const [players, setPlayers] = useState<IcmPlayer[]>(initialPlayers);
  const [payouts, setPayouts] = useState<number[]>([0, 0]);
  const [reserveForWinner, setReserveForWinner] = useState(0);
  const [requestedTournamentId, setRequestedTournamentId] = useState<
    string | null
  >(null);
  const [importedTournamentId, setImportedTournamentId] = useState<
    string | null
  >(null);
  const [entryImportError, setEntryImportError] = useState("");
  const autoImportAttempted = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setRequestedTournamentId(params.get("tournamentId"));
  }, []);

  const availableSessions = useMemo(
    () =>
      sessions
        .filter((session) => session.status === "running")
        .sort((left, right) => right.updatedAt - left.updatedAt),
    [sessions],
  );

  const preferredSessionId = availableSessions.some(
    (session) => session.id === activeSessionId,
  )
    ? activeSessionId
    : availableSessions[0]?.id;
  const effectiveSessionId = selectedSessionId || preferredSessionId || "";

  const selectedSession = availableSessions.find(
    (session) => session.id === effectiveSessionId,
  );

  const importPreview = useMemo(
    () => getSessionImportPreview(selectedSession),
    [selectedSession],
  );
  const importedSession = useMemo(
    () => sessions.find((session) => session.id === importedTournamentId),
    [sessions, importedTournamentId],
  );
  const importedPreview = useMemo(
    () => getSessionImportPreview(importedSession),
    [importedSession],
  );

  useEffect(() => {
    if (!hasHydrated || !requestedTournamentId || autoImportAttempted.current)
      return;
    autoImportAttempted.current = true;
    const session = sessions.find((item) => item.id === requestedTournamentId);
    if (!session) {
      setEntryImportError(
        "Не удалось найти сохранённый турнир. Вернитесь к списку турниров и откройте его снова.",
      );
      return;
    }
    if (session.status !== "running") {
      setEntryImportError(
        "Этот турнир уже завершён и не может быть рассчитан повторно.",
      );
      return;
    }
    if (!session.timer.isPaused) {
      setEntryImportError(
        "Сначала поставьте турнир на паузу, затем откройте ICM-калькулятор.",
      );
      return;
    }
    const preview = getSessionImportPreview(session);
    if (preview.error) {
      setEntryImportError(preview.error);
      return;
    }
    setSelectedSessionId(session.id);
    setPlayers(preview.players);
    setPayouts(preview.payouts);
    setReserveForWinner(0);
    setImportedTournamentId(session.id);
    setEntryImportError("");
  }, [hasHydrated, requestedTournamentId, sessions]);

  const totalPrizePool = useMemo(
    () => payouts.reduce((total, payout) => total + payout, 0),
    [payouts],
  );

  const totalStack = useMemo(
    () => players.reduce((total, player) => total + player.stack, 0),
    [players],
  );

  const calculation = useMemo(
    () => getIcmCalculation(players, payouts),
    [players, payouts],
  );

  const reserveIsValid =
    Number.isFinite(reserveForWinner) &&
    reserveForWinner >= 0 &&
    reserveForWinner <= totalPrizePool;

  const canCalculate =
    calculation.error === null && reserveIsValid && totalPrizePool > 0;
  const importedDataIsUnchanged = Boolean(
    importedSession &&
      importedPreview.error === null &&
      JSON.stringify(players) === JSON.stringify(importedPreview.players) &&
      JSON.stringify(payouts) === JSON.stringify(importedPreview.payouts),
  );
  const canSettleImportedTournament = Boolean(
    importedSession &&
      importedSession.status === "running" &&
      importedSession.timer.isPaused &&
      importedDataIsUnchanged &&
      reserveForWinner === 0 &&
      canCalculate,
  );
  const confirmImportedTournamentSettlement = () => {
    if (!importedTournamentId || !canSettleImportedTournament) return;
    if (!settleTournamentByIcm(importedTournamentId, Date.now())) {
      setEntryImportError(
        "Не удалось сохранить ICM-сделку. Проверьте стеки и призовые выплаты турнира.",
      );
      return;
    }
    router.push(
      `/tournaments/session?id=${encodeURIComponent(importedTournamentId)}`,
    );
  };

  const importTournament = () => {
    if (importPreview.error || importPreview.players.length < 2) return;
    setPlayers(importPreview.players);
    setPayouts(importPreview.payouts);
    setReserveForWinner(0);
    setImportedTournamentId(null);
    setEntryImportError("");
  };

  const updatePlayer = (id: string, updates: Partial<IcmPlayer>) => {
    setPlayers((current) =>
      current.map((player) =>
        player.id === id ? { ...player, ...updates } : player,
      ),
    );
  };

  const addPlayer = () => {
    if (players.length >= MAX_ICM_PLAYERS) return;
    const id =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `player-${String(Date.now())}`;
    setPlayers((current) => [
      ...current,
      {
        id,
        name: `Игрок ${String(current.length + 1)}`,
        stack: 0,
      },
    ]);
  };

  const removePlayer = (id: string) => {
    if (players.length <= 2) return;
    setPlayers((current) => current.filter((player) => player.id !== id));
    setPayouts((current) => current.slice(0, players.length - 1));
  };

  const updatePayout = (index: number, value: string) => {
    const amount = readNumber(value);
    setPayouts((current) =>
      current.map((payout, payoutIndex) =>
        payoutIndex === index ? amount : payout,
      ),
    );
  };

  const addPayout = () => {
    if (payouts.length >= players.length) return;
    setPayouts((current) => [...current, 0]);
  };

  const removePayout = (index: number) => {
    if (payouts.length <= 1) return;
    setPayouts((current) =>
      current.filter((_, payoutIndex) => payoutIndex !== index),
    );
  };

  const finalError = calculation.error
    ? calculation.error
    : !reserveIsValid
      ? "Резерв для победителя не может превышать общий призовой фонд."
      : null;

  return (
    <div
      data-testid="calculator-page"
      className={`min-h-screen w-full px-4 py-6 md:px-8 md:py-8 ${getThemeClass(theme)}`}
    >
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e94560]">
              Инструменты турнира
            </p>
            <h1 className="mt-2 text-3xl font-black text-gray-900 navy:text-slate-100">
              ICM-калькулятор
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500 navy:text-slate-400">
              {importedSession
                ? `Данные турнира «${importedSession.name}» загружены автоматически. Таймер приостановлен. После расчёта можно сохранить ICM-сделку или вернуться к турниру.`
                : "Рассчитайте денежную долю каждого участника по текущим стекам и распределению призовых мест. Данные можно ввести вручную или загрузить из активного турнира."}
            </p>
          </div>
          {importedTournamentId ? (
            <Link
              href={`/tournaments/session?id=${encodeURIComponent(importedTournamentId)}`}
              className={`${secondaryButtonClass} shrink-0`}
            >
              Вернуться к турниру
            </Link>
          ) : (
            <Link href="/" className={`${secondaryButtonClass} shrink-0`}>
              На главную
            </Link>
          )}
        </header>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:p-5 navy:border-slate-800 navy:bg-[#121224]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-gray-900 navy:text-slate-100">
                Загрузить данные из турнира
              </h2>
              <p className="mt-1 text-sm text-gray-500 navy:text-slate-400">
                Будут импортированы оставшиеся игроки, их текущие стеки и
                рассчитанные выплаты.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:min-w-72 sm:flex-row">
              <select
                aria-label="Активный турнир"
                className={inputClass}
                value={effectiveSessionId}
                disabled={!hasHydrated || availableSessions.length === 0}
                onChange={(event) => {
                  setSelectedSessionId(event.target.value);
                  setImportedTournamentId(null);
                  setEntryImportError("");
                }}
              >
                {availableSessions.length === 0 ? (
                  <option value="">Нет активных турниров</option>
                ) : (
                  availableSessions.map((session) => (
                    <option key={session.id} value={session.id}>
                      {session.name}
                    </option>
                  ))
                )}
              </select>
              <button
                type="button"
                className={`${secondaryButtonClass} shrink-0`}
                disabled={!hasHydrated || Boolean(importPreview.error)}
                onClick={importTournament}
              >
                Загрузить
              </button>
            </div>
          </div>
          {entryImportError ? (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 navy:bg-amber-950/30 navy:text-amber-200"
            >
              {entryImportError}
            </p>
          ) : !hasHydrated ? (
            <p className="mt-3 text-xs text-gray-500 navy:text-slate-400">
              Загружаем сохранённые турниры…
            </p>
          ) : availableSessions.length === 0 ? (
            <p className="mt-3 text-xs text-gray-500 navy:text-slate-400">
              Активных турниров пока нет. Можно заполнить данные вручную.
            </p>
          ) : importPreview.error ? (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 navy:bg-amber-950/30 navy:text-amber-200">
              {importPreview.error}
            </p>
          ) : (
            <p className="mt-3 text-xs text-emerald-700 navy:text-emerald-300">
              {importedSession
                ? `Загружено: ${importPreview.players.length} игроков. Данные можно проверить и при необходимости изменить.`
                : `${importPreview.players.length} игроков готовы к импорту.`}
            </p>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)]">
          <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:p-5 navy:border-slate-800 navy:bg-[#121224]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-gray-900 navy:text-slate-100">
                  Игроки и стеки
                </h2>
                <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                  {players.length} из {MAX_ICM_PLAYERS} игроков · всего фишек:{" "}
                  {formatNumber(totalStack)}
                </p>
              </div>
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={addPlayer}
                disabled={players.length >= MAX_ICM_PLAYERS}
              >
                + Добавить игрока
              </button>
            </div>

            <div className="grid gap-3">
              <div className="hidden grid-cols-[minmax(0,1fr)_10rem_2.5rem] gap-2 px-1 text-xs font-semibold text-gray-500 sm:grid navy:text-slate-400">
                <span>Имя игрока</span>
                <span>Текущий стек</span>
                <span />
              </div>
              {players.map((player, index) => (
                <div
                  key={player.id}
                  className="grid grid-cols-[minmax(0,1fr)_7rem_2.5rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_2.5rem]"
                >
                  <input
                    aria-label={`Имя игрока ${String(index + 1)}`}
                    className={inputClass}
                    value={player.name}
                    onChange={(event) =>
                      updatePlayer(player.id, { name: event.target.value })
                    }
                    placeholder={`Игрок ${String(index + 1)}`}
                  />
                  <input
                    aria-label={`Стек игрока ${String(index + 1)}`}
                    className={`${inputClass} text-right tabular-nums`}
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    value={player.stack || ""}
                    onChange={(event) =>
                      updatePlayer(player.id, {
                        stack: readNumber(event.target.value),
                      })
                    }
                    onBlur={(event) => {
                      const rawValue = event.currentTarget.value.trim();
                      const stack = Math.max(
                        0,
                        Math.floor(readNumber(rawValue)),
                      );
                      updatePlayer(player.id, { stack });
                    }}
                    placeholder="Фишки"
                  />
                  <button
                    type="button"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-lg font-bold text-gray-500 transition hover:border-red-300 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 navy:border-slate-700 navy:text-slate-300"
                    aria-label={`Удалить игрока ${String(index + 1)}`}
                    disabled={players.length <= 2}
                    onClick={() => removePlayer(player.id)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:p-5 navy:border-slate-800 navy:bg-[#121224]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-gray-900 navy:text-slate-100">
                  Призовые выплаты
                </h2>
                <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                  Введите сумму за каждое оплачиваемое место.
                </p>
              </div>
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={addPayout}
                disabled={payouts.length >= players.length}
              >
                + Добавить место
              </button>
            </div>

            <div className="grid gap-3">
              {payouts.map((payout, index) => (
                <div
                  key={`payout-${String(index)}`}
                  className="grid grid-cols-[minmax(0,1fr)_7rem_2.5rem] items-center gap-2"
                >
                  <label
                    htmlFor={`payout-${String(index)}`}
                    className="text-sm font-medium text-gray-700 navy:text-slate-300"
                  >
                    {index + 1}-е место
                  </label>
                  <input
                    id={`payout-${String(index)}`}
                    aria-label={`Приз за ${String(index + 1)}-е место`}
                    data-testid={`payout-input-${String(index + 1)}`}
                    className={`${inputClass} text-right tabular-nums`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={payout || ""}
                    onChange={(event) =>
                      updatePayout(index, event.target.value)
                    }
                    placeholder="0"
                  />
                  <button
                    type="button"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-lg font-bold text-gray-500 transition hover:border-red-300 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 navy:border-slate-700 navy:text-slate-300"
                    aria-label={`Удалить призовое место ${String(index + 1)}`}
                    disabled={payouts.length <= 1}
                    onClick={() => removePayout(index)}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4 text-sm navy:border-slate-800">
              <span className="font-semibold text-gray-600 navy:text-slate-300">
                Общий призовой фонд
              </span>
              <strong
                className="text-lg tabular-nums text-gray-900 navy:text-slate-100"
                data-testid="icm-total-prize-pool"
              >
                {formatMoney(totalPrizePool)}
              </strong>
            </div>
          </section>
        </div>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:p-5 navy:border-slate-800 navy:bg-[#121224]">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-base font-bold text-gray-900 navy:text-slate-100">
                Условия сделки
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-gray-500 navy:text-slate-400">
                Можно оставить часть фонда за первое место. Остаток будет
                распределён между игроками пропорционально их ICM-эквити.
              </p>
            </div>
            <label className="block w-full md:max-w-xs">
              <span className="mb-1.5 block text-xs font-semibold text-gray-600 navy:text-slate-300">
                Резерв победителю
              </span>
              <input
                aria-label="Резерв победителю"
                className={`${inputClass} text-right tabular-nums`}
                type="number"
                min="0"
                max={totalPrizePool}
                step="0.01"
                value={reserveForWinner || ""}
                onChange={(event) =>
                  setReserveForWinner(readNumber(event.target.value))
                }
                placeholder="0"
              />
            </label>
          </div>
          {reserveForWinner > 0 && reserveIsValid ? (
            <p className="mt-3 rounded-xl bg-blue-50 px-3 py-2 text-xs leading-5 text-blue-800 navy:bg-blue-950/30 navy:text-blue-200">
              Эта сумма не распределяется сейчас и дополнительно достанется
              победителю. Выплаты по сделке в таблице рассчитаны из оставшейся
              части фонда.
            </p>
          ) : null}
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:p-5 navy:border-slate-800 navy:bg-[#121224]">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-gray-900 navy:text-slate-100">
                Результаты расчёта
              </h2>
              <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                ICM учитывает вероятности занять каждое оплачиваемое место, а не
                только долю фишек.
              </p>
            </div>
            <span className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 navy:bg-slate-800 navy:text-slate-300">
              Точный расчёт · до {MAX_ICM_PLAYERS} игроков
            </span>
          </div>

          {finalError ? (
            <p
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 navy:border-amber-900/60 navy:bg-amber-950/30 navy:text-amber-200"
              role="alert"
              data-testid="icm-error"
            >
              {finalError}
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs text-gray-500 navy:border-slate-700 navy:text-slate-400">
                      <th className="px-3 py-3 font-semibold">Игрок</th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Стек
                      </th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Шанс 1-го места
                      </th>
                      <th className="px-3 py-3 text-right font-semibold">
                        ICM
                      </th>
                      <th className="px-3 py-3 text-right font-semibold">
                        Chip chop
                      </th>
                      <th className="px-3 py-3 text-right font-semibold">
                        После сделки
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {canCalculate
                      ? calculation.results.map((result) => {
                          const dealAmount =
                            result.icmEquity *
                            ((totalPrizePool - reserveForWinner) /
                              totalPrizePool);
                          return (
                            <tr
                              key={result.id}
                              className="border-b border-gray-100 last:border-0 navy:border-slate-800"
                            >
                              <th className="px-3 py-3 font-semibold text-gray-900 navy:text-slate-100">
                                {result.name.trim() || "Без имени"}
                              </th>
                              <td className="px-3 py-3 text-right tabular-nums text-gray-700 navy:text-slate-300">
                                {formatNumber(result.stack)}
                              </td>
                              <td className="px-3 py-3 text-right tabular-nums text-gray-700 navy:text-slate-300">
                                {(result.firstPlaceProbability * 100)
                                  .toFixed(1)
                                  .replace(".", ",")}
                                %
                              </td>
                              <td
                                className="px-3 py-3 text-right font-semibold tabular-nums text-gray-900 navy:text-slate-100"
                                data-testid={`icm-result-${result.id}`}
                              >
                                {formatMoney(result.icmEquity)}
                              </td>
                              <td className="px-3 py-3 text-right tabular-nums text-gray-700 navy:text-slate-300">
                                {formatMoney(
                                  totalPrizePool * result.stackShare,
                                )}
                              </td>
                              <td className="px-3 py-3 text-right font-semibold tabular-nums text-emerald-700 navy:text-emerald-300">
                                {formatMoney(dealAmount)}
                              </td>
                            </tr>
                          );
                        })
                      : null}
                  </tbody>
                  {canCalculate ? (
                    <tfoot>
                      <tr className="border-t border-gray-200 navy:border-slate-700">
                        <th className="px-3 py-3 font-bold text-gray-900 navy:text-slate-100">
                          Всего
                        </th>
                        <td className="px-3 py-3" />
                        <td className="px-3 py-3" />
                        <td className="px-3 py-3 text-right font-bold tabular-nums text-gray-900 navy:text-slate-100">
                          {formatMoney(totalPrizePool)}
                        </td>
                        <td className="px-3 py-3 text-right font-bold tabular-nums text-gray-900 navy:text-slate-100">
                          {formatMoney(totalPrizePool)}
                        </td>
                        <td className="px-3 py-3 text-right font-bold tabular-nums text-emerald-700 navy:text-emerald-300">
                          {formatMoney(totalPrizePool - reserveForWinner)}
                        </td>
                      </tr>
                    </tfoot>
                  ) : null}
                </table>
              </div>
              <p className="mt-4 text-xs leading-5 text-gray-500 navy:text-slate-400">
                ICM — математическая оценка доли призового фонда при равной
                стоимости фишек. Chip chop делит фонд строго пропорционально
                стекам и не учитывает структуру выплат.
              </p>
            </>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/tournaments" className={secondaryButtonClass}>
            К турнирам
          </Link>
          <span className="text-xs text-gray-400 navy:text-slate-500">
            Расчёт справочный; условия сделки согласуют сами участники.
          </span>
        </div>
        {importedTournamentId && importedSession && (
          <section
            className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:p-5 navy:border-slate-800 navy:bg-[#121224]"
            data-testid="icm-tournament-settlement"
          >
            <h2 className="text-base font-bold text-gray-900 navy:text-slate-100">
              Завершение турнира по ICM
            </h2>
            <p className="mt-1 text-sm leading-6 text-gray-500 navy:text-slate-400">
              После подтверждения турнир будет завершён, а рассчитанные выплаты
              появятся в его итогах. Сохранить сделку можно только с исходными
              стеками и выплатами турнира, без резерва победителю.
            </p>
            {canSettleImportedTournament ? (
              <button
                type="button"
                data-testid="icm-settle-tournament"
                onClick={confirmImportedTournamentSettlement}
                className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl bg-[#e94560] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#d63853]"
              >
                Завершить турнир и сохранить ICM-выплаты
              </button>
            ) : (
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800 navy:bg-amber-950/30 navy:text-amber-200">
                Чтобы сохранить сделку, восстановите исходные стеки и призовые
                выплаты турнира и установите резерв победителю равным нулю.
              </p>
            )}
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
