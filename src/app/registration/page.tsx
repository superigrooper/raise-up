"use client";

import { useEffect, useMemo, useState } from "react";
import Footer from "@/components/Footer";
import {
  calculatePayoutAmounts,
  calculatePlayerInvestment,
  calculatePrizePool,
  type EntryPrices,
  getDefaultPaidPlaces,
  getPayoutRows,
  type PayoutProfileId,
  type PayoutRow,
  payoutProfiles,
  type TournamentPlayer,
} from "@/lib/tournamentPayouts";
import { usePokerStore } from "@/store/usePokerStore";
import getThemeClass from "@/utils/getThemeClass";

const STORAGE_KEY = "raise-up-tournament-registration-v1";
const DEFAULT_PRICES: EntryPrices = {
  buyIn: 1000,
  rebuy: 1000,
  addon: 1000,
};

interface SavedRegistration {
  players: TournamentPlayer[];
  prices: EntryPrices;
  currency: string;
  payoutProfile: PayoutProfileId;
  autoPayouts: boolean;
  payouts: PayoutRow[];
}

function readAmount(value: string, fallback = 0): number {
  if (!value.trim()) return fallback;
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : fallback;
}

function readPercentage(value: string): number {
  const percentage = Number(value);
  if (!Number.isFinite(percentage)) return 0;
  return Math.min(100, Math.max(0, Math.round(percentage * 10) / 10));
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: 0,
  }).format(value);
}

function isPayoutProfile(value: unknown): value is PayoutProfileId {
  return (
    value === "home" ||
    value === "standard" ||
    value === "flat" ||
    value === "top-heavy" ||
    value === "custom"
  );
}

function parseSavedRegistration(raw: string): SavedRegistration | null {
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  if (!Array.isArray(parsed.players)) return null;

  const players = parsed.players.flatMap((item, index) => {
    if (!item || typeof item !== "object") return [];
    const player = item as Record<string, unknown>;
    return [
      {
        id: typeof player.id === "string" ? player.id : `player-${index + 1}`,
        name:
          typeof player.name === "string" ? player.name : `Игрок ${index + 1}`,
        rebuys:
          typeof player.rebuys === "number" && Number.isFinite(player.rebuys)
            ? Math.max(0, Math.floor(player.rebuys))
            : 0,
        hasAddon: player.hasAddon === true,
      },
    ];
  });

  const savedPrices =
    parsed.prices && typeof parsed.prices === "object"
      ? (parsed.prices as Record<string, unknown>)
      : {};

  const payoutProfile = isPayoutProfile(parsed.payoutProfile)
    ? parsed.payoutProfile
    : "home";
  const payouts = Array.isArray(parsed.payouts)
    ? parsed.payouts.flatMap((item, index) => {
        if (!item || typeof item !== "object") return [];
        const row = item as Record<string, unknown>;
        const percentage = Number(row.percentage);
        return Number.isFinite(percentage)
          ? [
              {
                place: index + 1,
                percentage: Math.min(100, Math.max(0, percentage)),
              },
            ]
          : [];
      })
    : [];

  return {
    players,
    prices: {
      buyIn: readAmount(String(savedPrices.buyIn ?? ""), DEFAULT_PRICES.buyIn),
      rebuy: readAmount(String(savedPrices.rebuy ?? ""), DEFAULT_PRICES.rebuy),
      addon: readAmount(String(savedPrices.addon ?? ""), DEFAULT_PRICES.addon),
    },
    currency:
      typeof parsed.currency === "string" ? parsed.currency.slice(0, 6) : "₽",
    payoutProfile,
    autoPayouts: parsed.autoPayouts !== false && payoutProfile !== "custom",
    payouts:
      payouts.length > 0
        ? payouts
        : getPayoutRows(
            players.length,
            payoutProfile === "custom" ? "home" : payoutProfile,
          ),
  };
}

export default function TournamentRegistrationPage() {
  const theme = usePokerStore((state) => state.theme);
  const hasThemeHydrated = usePokerStore((state) => state._hasHydrated);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [players, setPlayers] = useState<TournamentPlayer[]>([]);
  const [prices, setPrices] = useState<EntryPrices>(DEFAULT_PRICES);
  const [currency, setCurrency] = useState("₽");
  const [payoutProfile, setPayoutProfile] = useState<PayoutProfileId>("home");
  const [autoPayouts, setAutoPayouts] = useState(true);
  const [payouts, setPayouts] = useState<PayoutRow[]>(getPayoutRows(0, "home"));

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const registration = parseSavedRegistration(saved);
        if (registration) {
          setPlayers(registration.players);
          setPrices(registration.prices);
          setCurrency(registration.currency);
          setPayoutProfile(registration.payoutProfile);
          setAutoPayouts(registration.autoPayouts);
          setPayouts(registration.payouts);
        }
      }
    } catch {
      // Ignore damaged or unavailable local storage and start with an empty sheet.
    } finally {
      setHasLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!hasLoaded || !autoPayouts || payoutProfile === "custom") return;
    setPayouts(getPayoutRows(players.length, payoutProfile));
  }, [autoPayouts, hasLoaded, payoutProfile, players.length]);

  useEffect(() => {
    if (!hasLoaded) return;

    const registration: SavedRegistration = {
      players,
      prices,
      currency,
      payoutProfile,
      autoPayouts,
      payouts,
    };

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(registration));
    } catch {
      // The page remains usable when storage is disabled or full.
    }
  }, [
    autoPayouts,
    currency,
    hasLoaded,
    payouts,
    payoutProfile,
    players,
    prices,
  ]);

  const prizePool = useMemo(
    () => calculatePrizePool(players, prices),
    [players, prices],
  );
  const payoutAmounts = useMemo(
    () => calculatePayoutAmounts(prizePool, payouts),
    [prizePool, payouts],
  );
  const totalPercentage = payouts.reduce(
    (total, payout) => total + payout.percentage,
    0,
  );
  const splitIsValid = Math.abs(totalPercentage - 100) < 0.001;
  const totalRebuys = players.reduce(
    (total, player) => total + player.rebuys,
    0,
  );
  const totalAddons = players.filter((player) => player.hasAddon).length;
  const totalEntries = players.length + totalRebuys;
  const maximumPayoutPlaces = Math.min(10, Math.max(1, players.length));
  const formattedCurrency = currency.trim();

  const formatMoney = (amount: number) =>
    `${formatNumber(amount)}${formattedCurrency ? ` ${formattedCurrency}` : ""}`;

  const addPlayer = () => {
    setPlayers((current) => [
      ...current,
      {
        id:
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `player-${Date.now()}-${current.length}`,
        name: `Игрок ${current.length + 1}`,
        rebuys: 0,
        hasAddon: false,
      },
    ]);
  };

  const updatePlayer = (
    playerId: string,
    updates: Partial<TournamentPlayer>,
  ) => {
    setPlayers((current) =>
      current.map((player) =>
        player.id === playerId ? { ...player, ...updates } : player,
      ),
    );
  };

  const removePlayer = (playerId: string) => {
    setPlayers((current) => current.filter((player) => player.id !== playerId));
  };

  const updatePrice = (key: keyof EntryPrices, value: string) => {
    setPrices((current) => ({ ...current, [key]: readAmount(value) }));
  };

  const selectPayoutProfile = (profile: Exclude<PayoutProfileId, "custom">) => {
    setPayoutProfile(profile);
    setAutoPayouts(true);
    setPayouts(getPayoutRows(players.length, profile));
  };

  const setManualPayouts = (nextPayouts: PayoutRow[]) => {
    setPayoutProfile("custom");
    setAutoPayouts(false);
    setPayouts(nextPayouts.map((row, index) => ({ ...row, place: index + 1 })));
  };

  const updatePayoutPercentage = (index: number, value: string) => {
    const percentage = readPercentage(value);
    setManualPayouts(
      payouts.map((row, rowIndex) =>
        rowIndex === index ? { ...row, percentage } : row,
      ),
    );
  };

  const addPayoutPlace = () => {
    if (payouts.length >= maximumPayoutPlaces) return;
    setManualPayouts([
      ...payouts,
      { place: payouts.length + 1, percentage: 0 },
    ]);
  };

  const removePayoutPlace = (index: number) => {
    if (payouts.length <= 1) return;
    setManualPayouts(payouts.filter((_, rowIndex) => rowIndex !== index));
  };

  const restoreAutomaticPayouts = () => {
    setPayoutProfile("home");
    setAutoPayouts(true);
    setPayouts(getPayoutRows(players.length, "home"));
  };

  if (!hasThemeHydrated || !hasLoaded) return null;

  return (
    <div
      className={`min-h-screen p-4 font-sans transition-colors duration-200 md:p-8 ${getThemeClass(theme)}`}
    >
      <div className="mx-auto w-full max-w-screen-2xl space-y-6">
        <header className="rounded-2xl border border-gray-200 bg-white p-5 shadow-lg navy:border-slate-800 navy:bg-[#121224] md:p-6">
          <h1 className="text-2xl font-black text-gray-900 navy:text-white md:text-3xl">
            Регистрация турнира
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-500 navy:text-slate-400">
            Список участников, учёт бай-инов, ребаев и аддонов, расчёт призового
            фонда и выплат по местам.
          </p>
        </header>

        <section
          aria-label="Сводка турнира"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <article className="rounded-xl border border-gray-200 bg-white p-4 navy:border-slate-800 navy:bg-[#121224]">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-500 navy:text-slate-400">
              Игроки
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums text-gray-900 navy:text-white">
              {players.length}
            </p>
          </article>
          <article className="rounded-xl border border-gray-200 bg-white p-4 navy:border-slate-800 navy:bg-[#121224]">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-500 navy:text-slate-400">
              Ребаи
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums text-gray-900 navy:text-white">
              {totalRebuys}
            </p>
          </article>
          <article className="rounded-xl border border-gray-200 bg-white p-4 navy:border-slate-800 navy:bg-[#121224]">
            <p className="text-xs font-bold uppercase tracking-wide text-gray-500 navy:text-slate-400">
              Аддоны
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums text-gray-900 navy:text-white">
              {totalAddons}
            </p>
          </article>
          <article className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 navy:border-emerald-900 navy:bg-emerald-950/30">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-800 navy:text-emerald-300">
              Призовой фонд
            </p>
            <p className="mt-1 text-2xl font-black tabular-nums text-emerald-950 navy:text-emerald-100">
              {formatMoney(prizePool)}
            </p>
            <p className="mt-1 text-xs text-emerald-800/80 navy:text-emerald-300/80">
              {totalEntries} входов с учётом ребаев
            </p>
          </article>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-lg navy:border-slate-800 navy:bg-[#121224] md:p-6">
          <div className="mb-4">
            <h2 className="text-xl font-extrabold text-gray-900 navy:text-white">
              Стоимость входов
            </h2>
            <p className="mt-1 text-sm text-gray-500 navy:text-slate-400">
              Укажи суммы один раз — они автоматически применяются ко всем
              зарегистрированным игрокам.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label
                htmlFor="registration-buy-in"
                className="mb-1.5 block text-xs font-bold text-gray-600 navy:text-slate-300"
              >
                Бай-ин
              </label>
              <input
                id="registration-buy-in"
                type="number"
                min="0"
                step="1"
                value={prices.buyIn}
                onChange={(event) => updatePrice("buyIn", event.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-bold text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-[#0b0b14] navy:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="registration-rebuy"
                className="mb-1.5 block text-xs font-bold text-gray-600 navy:text-slate-300"
              >
                Ребай
              </label>
              <input
                id="registration-rebuy"
                type="number"
                min="0"
                step="1"
                value={prices.rebuy}
                onChange={(event) => updatePrice("rebuy", event.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-bold text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-[#0b0b14] navy:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="registration-addon"
                className="mb-1.5 block text-xs font-bold text-gray-600 navy:text-slate-300"
              >
                Аддон
              </label>
              <input
                id="registration-addon"
                type="number"
                min="0"
                step="1"
                value={prices.addon}
                onChange={(event) => updatePrice("addon", event.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-bold text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-[#0b0b14] navy:text-white"
              />
            </div>
            <div>
              <label
                htmlFor="registration-currency"
                className="mb-1.5 block text-xs font-bold text-gray-600 navy:text-slate-300"
              >
                Валюта
              </label>
              <input
                id="registration-currency"
                type="text"
                maxLength={6}
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                placeholder="₽"
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-bold text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-[#0b0b14] navy:text-white"
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-lg navy:border-slate-800 navy:bg-[#121224] md:p-6">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900 navy:text-white">
                Участники турнира
              </h2>
              <p className="mt-1 text-sm text-gray-500 navy:text-slate-400">
                Ребай можно учитывать несколько раз, аддон — один раз на игрока.
              </p>
            </div>
            <button
              type="button"
              onClick={addPlayer}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#e94560] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#d93652]"
            >
              + Добавить игрока
            </button>
          </div>

          {players.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center navy:border-slate-700">
              <p className="font-bold text-gray-700 navy:text-slate-200">
                Пока нет зарегистрированных игроков
              </p>
              <p className="mt-1 text-sm text-gray-500 navy:text-slate-400">
                Добавь первого участника, чтобы начать вести призовой фонд.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {players.map((player, index) => {
                const playerInvestment = calculatePlayerInvestment(
                  player,
                  prices,
                );
                const playerLabel = player.name.trim() || `игрока ${index + 1}`;

                return (
                  <article
                    key={player.id}
                    className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 navy:border-slate-800 navy:bg-[#0b0b14]/50"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-black text-gray-500 navy:bg-slate-900 navy:text-slate-300">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <label
                        className="sr-only"
                        htmlFor={`player-name-${player.id}`}
                      >
                        Имя игрока {index + 1}
                      </label>
                      <input
                        id={`player-name-${player.id}`}
                        type="text"
                        value={player.name}
                        onChange={(event) =>
                          updatePlayer(player.id, { name: event.target.value })
                        }
                        placeholder="Имя игрока"
                        className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm font-bold text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-[#121224] navy:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => removePlayer(player.id)}
                        aria-label={`Удалить ${playerLabel}`}
                        title="Удалить игрока"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition-colors hover:border-rose-300 hover:text-rose-600 navy:border-slate-700 navy:bg-[#121224] navy:text-slate-300"
                      >
                        ×
                      </button>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <div className="rounded-lg border border-gray-200 bg-white p-3 navy:border-slate-800 navy:bg-[#121224]">
                        <p className="text-xs text-gray-500 navy:text-slate-400">
                          Бай-ин
                        </p>
                        <p className="mt-1 text-sm font-bold tabular-nums text-gray-900 navy:text-white">
                          {formatMoney(prices.buyIn)}
                        </p>
                      </div>

                      <div className="rounded-lg border border-gray-200 bg-white p-3 navy:border-slate-800 navy:bg-[#121224]">
                        <p className="mb-2 text-xs text-gray-500 navy:text-slate-400">
                          Ребаи:{" "}
                          <strong className="text-gray-900 navy:text-white">
                            {player.rebuys}
                          </strong>
                        </p>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updatePlayer(player.id, {
                                rebuys: Math.max(0, player.rebuys - 1),
                              })
                            }
                            disabled={player.rebuys === 0}
                            aria-label={`Уменьшить число ребаев ${playerLabel}`}
                            className="h-8 w-8 rounded-lg border border-gray-200 text-sm font-bold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40 navy:border-slate-700 navy:text-slate-200"
                          >
                            −
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updatePlayer(player.id, {
                                rebuys: player.rebuys + 1,
                              })
                            }
                            aria-label={`Добавить ребай ${playerLabel}`}
                            className="min-h-8 flex-1 rounded-lg bg-rose-50 px-2 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100 navy:bg-rose-950/40 navy:text-rose-200"
                          >
                            + Ребай
                          </button>
                        </div>
                      </div>

                      <div className="rounded-lg border border-gray-200 bg-white p-3 navy:border-slate-800 navy:bg-[#121224]">
                        <p className="mb-2 text-xs text-gray-500 navy:text-slate-400">
                          Аддон
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            updatePlayer(player.id, {
                              hasAddon: !player.hasAddon,
                            })
                          }
                          aria-pressed={player.hasAddon}
                          aria-label={
                            player.hasAddon
                              ? `Убрать аддон ${playerLabel}`
                              : `Добавить аддон ${playerLabel}`
                          }
                          className={[
                            "min-h-8 w-full rounded-lg px-2 text-xs font-bold transition-colors",
                            player.hasAddon
                              ? "bg-emerald-100 text-emerald-800 navy:bg-emerald-950/50 navy:text-emerald-200"
                              : "bg-gray-100 text-gray-700 hover:bg-emerald-50 navy:bg-slate-900 navy:text-slate-200",
                          ].join(" ")}
                        >
                          {player.hasAddon ? "Учтён ✓" : "+ Аддон"}
                        </button>
                      </div>

                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 navy:border-emerald-900 navy:bg-emerald-950/30">
                        <p className="text-xs text-emerald-800 navy:text-emerald-300">
                          Всего вложено
                        </p>
                        <p className="mt-1 text-sm font-black tabular-nums text-emerald-950 navy:text-emerald-100">
                          {formatMoney(playerInvestment)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 text-right text-xs text-gray-500 navy:text-slate-500">
                      Ребаи: {formatMoney(player.rebuys * prices.rebuy)}
                      {player.hasAddon
                        ? ` · Аддон: ${formatMoney(prices.addon)}`
                        : ""}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-lg navy:border-slate-800 navy:bg-[#121224] md:p-6">
          <div className="flex flex-col gap-3 border-b border-gray-100 pb-5 navy:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-gray-900 navy:text-white">
                Распределение призового фонда
              </h2>
              <p className="mt-1 text-sm text-gray-500 navy:text-slate-400">
                Выбери готовую сетку или настрой каждое призовое место вручную.
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-500 navy:text-slate-400">
                Общий призовой фонд
              </p>
              <p className="text-3xl font-black tabular-nums text-emerald-700 navy:text-emerald-300">
                {formatMoney(prizePool)}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {payoutProfiles.map((profile) => (
              <button
                key={profile.id}
                type="button"
                onClick={() => selectPayoutProfile(profile.id)}
                aria-pressed={autoPayouts && payoutProfile === profile.id}
                className={[
                  "rounded-xl border p-3 text-left transition-colors",
                  autoPayouts && payoutProfile === profile.id
                    ? "border-[#e94560] bg-rose-50 navy:bg-rose-950/30"
                    : "border-gray-200 bg-gray-50 hover:border-gray-400 navy:border-slate-700 navy:bg-[#0b0b14]",
                ].join(" ")}
              >
                <span className="block text-sm font-bold text-gray-900 navy:text-white">
                  {profile.label}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-gray-500 navy:text-slate-400">
                  {profile.description}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-3 rounded-xl bg-gray-50 p-3 navy:bg-[#0b0b14] sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-600 navy:text-slate-300">
              {autoPayouts
                ? players.length > 0
                  ? `Автоподбор: ${players.length} игроков — ${getDefaultPaidPlaces(players.length)} призовых мест.`
                  : "Добавь игроков — количество призовых мест подберётся автоматически."
                : "Ручная настройка: изменения сохраняются при добавлении игроков."}
            </p>
            {!autoPayouts && (
              <button
                type="button"
                onClick={restoreAutomaticPayouts}
                className="min-h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-bold text-gray-700 hover:border-[#e94560] navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200"
              >
                Вернуть автоматическую сетку
              </button>
            )}
          </div>

          <div className="mt-4 space-y-2">
            {payouts.map((payout, index) => (
              <div
                key={payout.place}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-gray-200 p-3 navy:border-slate-800 sm:grid-cols-[minmax(8rem,1fr)_minmax(7rem,0.7fr)_minmax(9rem,1fr)_2.5rem]"
              >
                <div>
                  <p className="text-xs text-gray-500 navy:text-slate-400">
                    Призовое место
                  </p>
                  <p className="font-bold text-gray-900 navy:text-white">
                    {payout.place}-е место
                  </p>
                </div>
                <div>
                  <label
                    htmlFor={`payout-percentage-${payout.place}`}
                    className="mb-1 block text-xs text-gray-500 navy:text-slate-400"
                  >
                    Доля, %
                  </label>
                  <input
                    id={`payout-percentage-${payout.place}`}
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={payout.percentage}
                    onChange={(event) =>
                      updatePayoutPercentage(index, event.target.value)
                    }
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-bold tabular-nums text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-[#0b0b14] navy:text-white"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs text-gray-500 navy:text-slate-400">
                    Выплата
                  </p>
                  <p className="text-lg font-black tabular-nums text-gray-900 navy:text-white">
                    {formatMoney(payoutAmounts[index] ?? 0)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removePayoutPlace(index)}
                  disabled={payouts.length <= 1}
                  aria-label={`Удалить ${payout.place} призовое место`}
                  className="col-start-2 row-start-1 flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:border-rose-300 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30 sm:col-start-4 sm:row-start-1 navy:border-slate-700 navy:text-slate-300"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={addPayoutPlace}
              disabled={payouts.length >= maximumPayoutPlaces}
              className="min-h-10 rounded-xl border border-gray-300 bg-white px-4 text-sm font-bold text-gray-700 transition-colors hover:border-[#e94560] disabled:cursor-not-allowed disabled:opacity-40 navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-200"
            >
              + Добавить призовое место
            </button>
            <div
              aria-live="polite"
              className={[
                "rounded-xl border px-4 py-2 text-sm font-bold tabular-nums",
                splitIsValid
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 navy:border-emerald-900 navy:bg-emerald-950/30 navy:text-emerald-200"
                  : "border-amber-200 bg-amber-50 text-amber-900 navy:border-amber-900 navy:bg-amber-950/30 navy:text-amber-200",
              ].join(" ")}
            >
              Распределено: {Number(totalPercentage.toFixed(1))}% из 100%
            </div>
          </div>

          {!splitIsValid && (
            <p className="mt-3 text-sm text-amber-800 navy:text-amber-200">
              {totalPercentage < 100
                ? `Не распределено ${Number((100 - totalPercentage).toFixed(1))}% призового фонда.`
                : `Сумма долей превышает 100% на ${Number((totalPercentage - 100).toFixed(1))}%.`}{" "}
              Сумма долей должна составлять ровно 100%.
            </p>
          )}

          <p className="mt-4 text-xs leading-relaxed text-gray-500 navy:text-slate-400">
            Автоматическая домашняя сетка учитывает число уникальных игроков:
            ребаи и аддоны увеличивают призовой фонд, но не меняют количество
            призовых мест. В разных клубах правила подсчёта поля могут
            отличаться — согласуй их до начала турнира.
          </p>
        </section>
      </div>
      <div className="mx-auto w-full max-w-screen-2xl">
        <Footer />
      </div>
    </div>
  );
}
