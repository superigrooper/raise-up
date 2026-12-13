"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Footer from "@/components/Footer";
import NumberStepper from "@/components/NumberStepper";
import {
  calculatePayoutAmounts,
  calculatePlayerInvestment,
  calculatePrizePool,
  type EntryPrices,
  getDefaultPaidPlaces,
  getPayoutRows,
  normalizePayoutRows,
  type PayoutProfileId,
  type PayoutRow,
  payoutProfiles,
  rebalancePayoutRows,
  type TournamentPlayer,
} from "@/lib/tournamentPayouts";
import { usePokerStore } from "@/store/usePokerStore";
import getThemeClass from "@/utils/getThemeClass";

const STORAGE_KEY = "raise-up-tournament-registration-v1";
const SAVED_PLAYER_LISTS_KEY = "raise-up-saved-player-lists-v1";
const DEFAULT_PRICES: EntryPrices = {
  buyIn: 1000,
  rebuy: 1000,
  addon: 1000,
};

interface SavedRegistration {
  isStarted: boolean;
  players: TournamentPlayer[];
  prices: EntryPrices;
  currency: string;
  payoutProfile: PayoutProfileId;
  autoPayouts: boolean;
  payouts: PayoutRow[];
}

interface SavedPlayerEntry {
  id: string;
  name: string;
}

interface SavedPlayerList {
  id: string;
  name: string;
  players: SavedPlayerEntry[];
  updatedAt: number;
}

function createLocalId(prefix: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseSavedPlayerLists(raw: string): SavedPlayerList[] {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];

  return parsed.flatMap((item): SavedPlayerList[] => {
    if (!item || typeof item !== "object") return [];
    const list = item as Record<string, unknown>;
    const rawPlayers = Array.isArray(list.players)
      ? list.players
      : Array.isArray(list.playerNames)
        ? list.playerNames
        : [];
    const players = rawPlayers.flatMap((entry): SavedPlayerEntry[] => {
      if (typeof entry === "string" && entry.trim()) {
        return [{ id: createLocalId("saved-player"), name: entry.trim() }];
      }
      if (!entry || typeof entry !== "object") return [];
      const player = entry as Record<string, unknown>;
      if (typeof player.name !== "string" || !player.name.trim()) return [];
      return [
        {
          id:
            typeof player.id === "string"
              ? player.id
              : createLocalId("saved-player"),
          name: player.name.trim(),
        },
      ];
    });

    if (
      typeof list.id !== "string" ||
      typeof list.name !== "string" ||
      !list.name.trim() ||
      players.length === 0
    ) {
      return [];
    }

    return [
      {
        id: list.id,
        name: list.name.trim(),
        players,
        updatedAt:
          typeof list.updatedAt === "number" && Number.isFinite(list.updatedAt)
            ? list.updatedAt
            : Date.now(),
      },
    ];
  });
}

function readAmount(value: string, fallback = 0): number {
  if (!value.trim()) return fallback;
  const amount = Number(value);
  return Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : fallback;
}

function readPercentage(value: string): number {
  const percentage = Number(value);
  if (!Number.isFinite(percentage)) return 0;
  return Math.min(100, Math.max(0, Math.round(percentage)));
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
                percentage: Math.min(100, Math.max(0, Math.round(percentage))),
              },
            ]
          : [];
      })
    : [];

  return {
    isStarted: parsed.isStarted === true,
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
        ? normalizePayoutRows(payouts)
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
  const [isStarted, setIsStarted] = useState(false);
  const [isFinishDialogOpen, setIsFinishDialogOpen] = useState(false);
  const [players, setPlayers] = useState<TournamentPlayer[]>([]);
  const [prices, setPrices] = useState<EntryPrices>(DEFAULT_PRICES);
  const [currency, setCurrency] = useState("₽");
  const [payoutProfile, setPayoutProfile] = useState<PayoutProfileId>("home");
  const [autoPayouts, setAutoPayouts] = useState(true);
  const [payouts, setPayouts] = useState<PayoutRow[]>(getPayoutRows(0, "home"));
  const [savedPlayerLists, setSavedPlayerLists] = useState<SavedPlayerList[]>(
    [],
  );
  const [activeSavedListId, setActiveSavedListId] = useState<string | null>(
    null,
  );
  const [isSavingPlayerList, setIsSavingPlayerList] = useState(false);
  const [newPlayerListName, setNewPlayerListName] = useState("");
  const [editingSavedListId, setEditingSavedListId] = useState<string | null>(
    null,
  );
  const [editingSavedListName, setEditingSavedListName] = useState("");
  const [editingSavedListPlayers, setEditingSavedListPlayers] = useState<
    SavedPlayerEntry[]
  >([]);
  const [playerListFeedback, setPlayerListFeedback] = useState("");
  const finishDialogRef = useRef<HTMLDivElement>(null);
  const finishDialogCancelRef = useRef<HTMLButtonElement>(null);
  const finishTournamentButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isFinishDialogOpen) return;

    finishDialogCancelRef.current?.focus();

    const handleDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsFinishDialogOpen(false);
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements =
        finishDialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
      if (!focusableElements?.length) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    window.addEventListener("keydown", handleDialogKeyDown);
    return () => {
      window.removeEventListener("keydown", handleDialogKeyDown);
      finishTournamentButtonRef.current?.focus();
    };
  }, [isFinishDialogOpen]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const registration = parseSavedRegistration(saved);
        if (registration) {
          setIsStarted(registration.isStarted);
          setPlayers(registration.players);
          setPrices(registration.prices);
          setCurrency(registration.currency);
          setPayoutProfile(registration.payoutProfile);
          setAutoPayouts(registration.autoPayouts);
          setPayouts(registration.payouts);
        }
      }

      const savedLists = window.localStorage.getItem(SAVED_PLAYER_LISTS_KEY);
      if (savedLists) {
        setSavedPlayerLists(parseSavedPlayerLists(savedLists));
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

    try {
      window.localStorage.setItem(
        SAVED_PLAYER_LISTS_KEY,
        JSON.stringify(savedPlayerLists),
      );
    } catch {
      // The current registration remains usable if storage is unavailable.
    }
  }, [hasLoaded, savedPlayerLists]);

  useEffect(() => {
    if (!hasLoaded) return;

    const registration: SavedRegistration = {
      isStarted,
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
    isStarted,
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
  const canStartTournament =
    players.length >= 2 && players.every((player) => player.name.trim());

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

  const saveCurrentPlayerList = () => {
    const name = newPlayerListName.trim();
    const playerEntries = players
      .map((player) => player.name.trim())
      .filter(Boolean)
      .map((playerName) => ({
        id: createLocalId("saved-player"),
        name: playerName,
      }));
    if (!name || playerEntries.length === 0) return;

    const existing = savedPlayerLists.find(
      (list) =>
        list.name.toLocaleLowerCase("ru") === name.toLocaleLowerCase("ru"),
    );

    if (existing) {
      setSavedPlayerLists((current) =>
        current.map((list) =>
          list.id === existing.id
            ? { ...list, name, players: playerEntries, updatedAt: Date.now() }
            : list,
        ),
      );
      setActiveSavedListId(existing.id);
      setPlayerListFeedback(`Список «${name}» обновлён.`);
    } else {
      const id = createLocalId("player-list");
      setSavedPlayerLists((current) => [
        ...current,
        { id, name, players: playerEntries, updatedAt: Date.now() },
      ]);
      setActiveSavedListId(id);
      setPlayerListFeedback(`Список «${name}» сохранён.`);
    }

    setIsSavingPlayerList(false);
    setNewPlayerListName("");
  };

  const updateActivePlayerList = () => {
    if (!activeSavedListId) return;
    const playerEntries = players
      .map((player) => player.name.trim())
      .filter(Boolean)
      .map((playerName) => ({
        id: createLocalId("saved-player"),
        name: playerName,
      }));
    if (playerEntries.length === 0) return;

    setSavedPlayerLists((current) =>
      current.map((list) =>
        list.id === activeSavedListId
          ? { ...list, players: playerEntries, updatedAt: Date.now() }
          : list,
      ),
    );
    const activeList = savedPlayerLists.find(
      (list) => list.id === activeSavedListId,
    );
    setPlayerListFeedback(
      activeList
        ? `Список «${activeList.name}» обновлён текущим составом.`
        : "Список игроков обновлён.",
    );
  };

  const loadSavedPlayerList = (list: SavedPlayerList) => {
    setPlayers(
      list.players.map((player) => ({
        id: createLocalId("player"),
        name: player.name,
        rebuys: 0,
        hasAddon: false,
      })),
    );
    setActiveSavedListId(list.id);
    setPlayerListFeedback(
      `Загружен список «${list.name}». Ребаи и аддоны очищены для нового турнира.`,
    );
  };

  const startEditingSavedPlayerList = (list: SavedPlayerList) => {
    setEditingSavedListId(list.id);
    setEditingSavedListName(list.name);
    setEditingSavedListPlayers(list.players.map((player) => ({ ...player })));
  };

  const saveEditedPlayerList = () => {
    if (!editingSavedListId) return;
    const name = editingSavedListName.trim();
    const playerEntries = editingSavedListPlayers
      .map((player) => ({ ...player, name: player.name.trim() }))
      .filter((player) => player.name);
    if (!name || playerEntries.length === 0) return;

    setSavedPlayerLists((current) =>
      current.map((list) =>
        list.id === editingSavedListId
          ? { ...list, name, players: playerEntries, updatedAt: Date.now() }
          : list,
      ),
    );
    setPlayerListFeedback(`Сохранённый список «${name}» изменён.`);
    setEditingSavedListId(null);
    setEditingSavedListName("");
    setEditingSavedListPlayers([]);
  };

  const deleteSavedPlayerList = (list: SavedPlayerList) => {
    setSavedPlayerLists((current) =>
      current.filter((item) => item.id !== list.id),
    );
    if (activeSavedListId === list.id) setActiveSavedListId(null);
    if (editingSavedListId === list.id) setEditingSavedListId(null);
    setPlayerListFeedback(`Список «${list.name}» удалён.`);
  };

  const startTournament = () => {
    if (!canStartTournament) return;
    setPlayers((current) =>
      current.map((player) => ({ ...player, name: player.name.trim() })),
    );
    setIsStarted(true);
  };

  const finishTournament = () => {
    setIsStarted(false);
    setPlayers([]);
    setPrices(DEFAULT_PRICES);
    setCurrency("₽");
    setPayoutProfile("home");
    setAutoPayouts(true);
    setPayouts(getPayoutRows(0, "home"));
    setActiveSavedListId(null);
    setIsSavingPlayerList(false);
    setNewPlayerListName("");
    setEditingSavedListId(null);
    setEditingSavedListName("");
    setEditingSavedListPlayers([]);
    setPlayerListFeedback("");
    setIsFinishDialogOpen(false);
  };

  const selectPayoutProfile = (profile: Exclude<PayoutProfileId, "custom">) => {
    setPayoutProfile(profile);
    setAutoPayouts(true);
    setPayouts(getPayoutRows(players.length, profile));
  };

  const setManualPayouts = (nextPayouts: PayoutRow[]) => {
    setPayoutProfile("custom");
    setAutoPayouts(false);
    setPayouts(normalizePayoutRows(nextPayouts));
  };

  const updatePayoutPercentage = (index: number, value: string) => {
    const percentage = readPercentage(value);
    setManualPayouts(rebalancePayoutRows(payouts, index, percentage));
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
            {isStarted ? "Турнир идёт" : "Регистрация турнира"}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-gray-500 navy:text-slate-400">
            {isStarted
              ? "Текущий состав, взносы участников и распределение призового фонда."
              : "Состав участников, стоимость входов и сохранённые списки игроков."}
          </p>
        </header>

        {isStarted && (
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
        )}

        {!isStarted && (
          <>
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
                  <NumberStepper
                    id="registration-buy-in"
                    disabled={isStarted}
                    label="Бай-ин"
                    min={0}
                    step={1}
                    value={prices.buyIn}
                    onChange={(value) => updatePrice("buyIn", value)}
                    className="bg-gray-50 navy:bg-[#0b0b14]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="registration-rebuy"
                    className="mb-1.5 block text-xs font-bold text-gray-600 navy:text-slate-300"
                  >
                    Ребай
                  </label>
                  <NumberStepper
                    id="registration-rebuy"
                    disabled={isStarted}
                    label="Ребай"
                    min={0}
                    step={1}
                    value={prices.rebuy}
                    onChange={(value) => updatePrice("rebuy", value)}
                    className="bg-gray-50 navy:bg-[#0b0b14]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="registration-addon"
                    className="mb-1.5 block text-xs font-bold text-gray-600 navy:text-slate-300"
                  >
                    Аддон
                  </label>
                  <NumberStepper
                    id="registration-addon"
                    disabled={isStarted}
                    label="Аддон"
                    min={0}
                    step={1}
                    value={prices.addon}
                    onChange={(value) => updatePrice("addon", value)}
                    className="bg-gray-50 navy:bg-[#0b0b14]"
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
                    disabled={isStarted}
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
                    {isStarted
                      ? "Турнир начался. Здесь ведётся учёт ребаев, аддонов и вложений каждого участника."
                      : "Добавь участников и задай стоимость входов. После старта появятся учёт ребаев, аддонов и распределение призовых мест."}
                  </p>
                </div>
                {!isStarted && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsSavingPlayerList((current) => !current);
                        setPlayerListFeedback("");
                      }}
                      disabled={players.length === 0}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:border-[#e94560] disabled:cursor-not-allowed disabled:opacity-40 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200"
                    >
                      Сохранить список игроков
                    </button>
                    {activeSavedListId && (
                      <button
                        type="button"
                        onClick={updateActivePlayerList}
                        disabled={players.every(
                          (player) => !player.name.trim(),
                        )}
                        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40 navy:border-emerald-900 navy:bg-emerald-950/30 navy:text-emerald-200"
                      >
                        Обновить сохранённый список
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={addPlayer}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#e94560] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#d93652]"
                    >
                      + Добавить игрока
                    </button>
                  </div>
                )}
              </div>

              {!isStarted && isSavingPlayerList && (
                <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50/60 p-4 navy:border-rose-900 navy:bg-rose-950/20">
                  <label
                    htmlFor="saved-player-list-name"
                    className="mb-1.5 block text-xs font-bold text-gray-700 navy:text-slate-200"
                  >
                    Название списка игроков
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      id="saved-player-list-name"
                      type="text"
                      value={newPlayerListName}
                      onChange={(event) =>
                        setNewPlayerListName(event.target.value)
                      }
                      placeholder="Например, Пятничная игра"
                      className="min-h-11 min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-[#121224] navy:text-white"
                    />
                    <button
                      type="button"
                      onClick={saveCurrentPlayerList}
                      disabled={
                        !newPlayerListName.trim() ||
                        players.every((player) => !player.name.trim())
                      }
                      className="min-h-11 rounded-lg bg-[#e94560] px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Сохранить список
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSavingPlayerList(false)}
                      className="min-h-11 rounded-lg border border-gray-300 bg-white px-4 text-sm font-bold text-gray-700 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200"
                    >
                      Отмена
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-gray-500 navy:text-slate-400">
                    Сохраняются только имена. При загрузке нового списка
                    счётчики ребаев и аддонов будут сброшены.
                  </p>
                </div>
              )}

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
                    const playerLabel =
                      player.name.trim() || `игрока ${index + 1}`;

                    return (
                      <article
                        key={player.id}
                        className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 navy:border-slate-800 navy:bg-[#0b0b14]/50"
                      >
                        {isStarted ? (
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-black text-gray-500 navy:bg-slate-900 navy:text-slate-300">
                              {String(index + 1).padStart(2, "0")}
                            </span>
                            <p className="min-w-0 flex-1 truncate py-2.5 text-sm font-bold text-gray-900 navy:text-white">
                              {player.name}
                            </p>
                          </div>
                        ) : (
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
                                updatePlayer(player.id, {
                                  name: event.target.value,
                                })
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
                        )}

                        {isStarted && (
                          <>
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
                          </>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              {!isStarted && playerListFeedback && (
                <output className="mt-4 block rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-600 navy:bg-[#0b0b14] navy:text-slate-300">
                  {playerListFeedback}
                </output>
              )}

              {!isStarted && savedPlayerLists.length > 0 && (
                <div className="mt-6 border-t border-gray-100 pt-5 navy:border-slate-800">
                  <div className="mb-3">
                    <h3 className="text-base font-extrabold text-gray-900 navy:text-white">
                      Сохранённые списки игроков
                    </h3>
                    <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                      Выбери готовый состав или отредактируй сохранённые имена.
                    </p>
                  </div>
                  <div className="grid gap-3 lg:grid-cols-2">
                    {savedPlayerLists.map((list) => (
                      <article
                        key={list.id}
                        className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 navy:border-slate-800 navy:bg-[#0b0b14]/50"
                      >
                        {editingSavedListId === list.id ? (
                          <div className="space-y-3">
                            <div>
                              <label
                                htmlFor={`edit-player-list-title-${list.id}`}
                                className="mb-1 block text-xs font-bold text-gray-600 navy:text-slate-300"
                              >
                                Название списка
                              </label>
                              <input
                                id={`edit-player-list-title-${list.id}`}
                                type="text"
                                value={editingSavedListName}
                                onChange={(event) =>
                                  setEditingSavedListName(event.target.value)
                                }
                                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-bold text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-[#121224] navy:text-white"
                              />
                            </div>
                            <div className="space-y-2">
                              {editingSavedListPlayers.map((player, index) => (
                                <div
                                  key={player.id}
                                  className="flex min-w-0 items-center gap-2"
                                >
                                  <label
                                    className="sr-only"
                                    htmlFor={`edit-player-${player.id}`}
                                  >
                                    Игрок {index + 1} в списке {list.name}
                                  </label>
                                  <input
                                    id={`edit-player-${player.id}`}
                                    type="text"
                                    value={player.name}
                                    onChange={(event) =>
                                      setEditingSavedListPlayers((current) =>
                                        current.map((item) =>
                                          item.id === player.id
                                            ? {
                                                ...item,
                                                name: event.target.value,
                                              }
                                            : item,
                                        ),
                                      )
                                    }
                                    className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-[#121224] navy:text-white"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingSavedListPlayers((current) =>
                                        current.filter(
                                          (item) => item.id !== player.id,
                                        ),
                                      )
                                    }
                                    disabled={
                                      editingSavedListPlayers.length <= 1
                                    }
                                    aria-label={`Удалить игрока ${index + 1} из списка ${list.name}`}
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:border-rose-300 hover:text-rose-600 disabled:opacity-30 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-300"
                                  >
                                    ×
                                  </button>
                                </div>
                              ))}
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingSavedListPlayers((current) => [
                                    ...current,
                                    {
                                      id: createLocalId("saved-player"),
                                      name: "",
                                    },
                                  ])
                                }
                                className="min-h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-bold text-gray-700 hover:border-[#e94560] navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200"
                              >
                                + Добавить игрока
                              </button>
                              <button
                                type="button"
                                onClick={saveEditedPlayerList}
                                disabled={
                                  !editingSavedListName.trim() ||
                                  editingSavedListPlayers.every(
                                    (player) => !player.name.trim(),
                                  )
                                }
                                className="min-h-9 rounded-lg bg-[#e94560] px-3 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Сохранить изменения
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingSavedListId(null)}
                                className="min-h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-bold text-gray-700 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200"
                              >
                                Отмена
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="font-bold text-gray-900 navy:text-white">
                                    {list.name}
                                  </h4>
                                  {activeSavedListId === list.id && (
                                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 navy:bg-emerald-950/50 navy:text-emerald-200">
                                      Текущий список
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                                  {list.players.length} игроков · обновлён{" "}
                                  {new Date(list.updatedAt).toLocaleDateString(
                                    "ru-RU",
                                  )}
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => loadSavedPlayerList(list)}
                                  aria-label={`Загрузить список ${list.name}`}
                                  className="min-h-9 rounded-lg bg-[#e94560] px-3 text-xs font-bold text-white"
                                >
                                  Загрузить
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    startEditingSavedPlayerList(list)
                                  }
                                  aria-label={`Редактировать список ${list.name}`}
                                  className="min-h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-bold text-gray-700 hover:border-[#e94560] navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200"
                                >
                                  Изменить
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteSavedPlayerList(list)}
                                  aria-label={`Удалить список ${list.name}`}
                                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 hover:border-rose-300 hover:text-rose-600 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-300"
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                            <ul className="mt-3 flex flex-wrap gap-1.5">
                              {list.players.map((player) => (
                                <li
                                  key={player.id}
                                  className="rounded-md bg-white px-2 py-1 text-xs text-gray-600 navy:bg-slate-900 navy:text-slate-300"
                                >
                                  {player.name}
                                </li>
                              ))}
                            </ul>
                          </>
                        )}
                      </article>
                    ))}
                  </div>
                </div>
              )}
              {!isStarted && (
                <div className="mt-5 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50/60 p-4 navy:border-rose-900 navy:bg-rose-950/20 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-bold text-gray-900 navy:text-white">
                      Регистрация участников завершена?
                    </h3>
                    <p className="mt-1 text-sm text-gray-600 navy:text-slate-300">
                      Для старта нужно указать не менее двух игроков и заполнить
                      все имена.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startTournament}
                    disabled={!canStartTournament}
                    className="min-h-11 shrink-0 rounded-xl bg-[#e94560] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#d93652] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Начать турнир
                  </button>
                </div>
              )}
            </section>
          </>
        )}

        {isStarted && (
          <section
            aria-labelledby="active-players-title"
            className="rounded-2xl border border-gray-200 bg-white p-4 shadow-lg navy:border-slate-800 navy:bg-[#121224] md:p-5"
          >
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="active-players-title"
                  className="text-lg font-extrabold text-gray-900 navy:text-white"
                >
                  Участники турнира
                </h2>
                <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                  Взносы обновляются автоматически при изменении ребаев и
                  аддонов.
                </p>
              </div>
              <p className="text-xs font-semibold text-gray-500 navy:text-slate-400">
                {players.length} участников
              </p>
            </div>

            <div className="overflow-x-auto">
              <table
                aria-label="Участники турнира"
                className="w-full min-w-[680px] border-collapse text-sm"
              >
                <thead>
                  <tr className="border-b border-gray-200 text-left text-xs font-bold uppercase tracking-wide text-gray-500 navy:border-slate-800 navy:text-slate-400">
                    <th scope="col" className="px-3 py-2">
                      Участник
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Бай-ин
                    </th>
                    <th scope="col" className="px-3 py-2 text-center">
                      Ребаи
                    </th>
                    <th scope="col" className="px-3 py-2 text-center">
                      Аддон
                    </th>
                    <th scope="col" className="px-3 py-2 text-right">
                      Всего вложено
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {players.map((player) => {
                    const playerInvestment = calculatePlayerInvestment(
                      player,
                      prices,
                    );
                    const playerLabel = player.name.trim() || "игрока";

                    return (
                      <tr
                        key={player.id}
                        className="border-b border-gray-100 last:border-0 navy:border-slate-800"
                      >
                        <th
                          scope="row"
                          className="max-w-[220px] truncate px-3 py-2.5 text-left font-bold text-gray-900 navy:text-white"
                        >
                          {player.name}
                        </th>
                        <td className="px-3 py-2.5 text-right tabular-nums text-gray-600 navy:text-slate-300">
                          {formatMoney(prices.buyIn)}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                updatePlayer(player.id, {
                                  rebuys: Math.max(0, player.rebuys - 1),
                                })
                              }
                              disabled={player.rebuys === 0}
                              aria-label={`Уменьшить число ребаев ${playerLabel}`}
                              className="flex h-7 w-7 items-center justify-center rounded-md border border-gray-200 text-sm font-bold text-gray-700 disabled:cursor-not-allowed disabled:opacity-40 navy:border-slate-700 navy:text-slate-200"
                            >
                              −
                            </button>
                            <span className="min-w-5 text-center font-bold tabular-nums text-gray-900 navy:text-white">
                              {player.rebuys}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updatePlayer(player.id, {
                                  rebuys: player.rebuys + 1,
                                })
                              }
                              aria-label={`Добавить ребай ${playerLabel}`}
                              className="flex h-7 w-7 items-center justify-center rounded-md bg-rose-50 text-sm font-bold text-rose-700 hover:bg-rose-100 navy:bg-rose-950/40 navy:text-rose-200"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-center">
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
                              "min-w-20 rounded-md px-2.5 py-1.5 text-xs font-bold transition-colors",
                              player.hasAddon
                                ? "bg-emerald-100 text-emerald-800 navy:bg-emerald-950/50 navy:text-emerald-200"
                                : "bg-gray-100 text-gray-600 hover:bg-emerald-50 navy:bg-slate-900 navy:text-slate-300",
                            ].join(" ")}
                          >
                            {player.hasAddon ? "Да ✓" : "Нет"}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-right font-extrabold tabular-nums text-gray-900 navy:text-white">
                          {formatMoney(playerInvestment)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {isStarted && (
          <>
            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-lg navy:border-slate-800 navy:bg-[#121224] md:p-6">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3 navy:border-slate-800">
                <h2 className="text-lg font-extrabold text-gray-900 navy:text-white">
                  Распределение призового фонда
                </h2>
                <span className="text-xs font-semibold text-gray-500 navy:text-slate-400">
                  {payouts.length} призовых мест
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {payoutProfiles.map((profile) => (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => selectPayoutProfile(profile.id)}
                    aria-pressed={autoPayouts && payoutProfile === profile.id}
                    className={[
                      "rounded-lg border px-3 py-2 text-xs font-bold transition-colors",
                      autoPayouts && payoutProfile === profile.id
                        ? "border-[#e94560] bg-rose-50 text-rose-700 navy:bg-rose-950/30 navy:text-rose-200"
                        : "border-gray-200 bg-gray-50 text-gray-700 hover:border-gray-400 navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-300",
                    ].join(" ")}
                  >
                    {profile.label}
                  </button>
                ))}
              </div>

              <div
                data-testid="payout-mode-actions"
                className="mt-4 flex flex-col gap-3 rounded-xl bg-gray-50 p-3 navy:bg-[#0b0b14] sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="flex min-h-12 items-center text-sm text-gray-600 navy:text-slate-300">
                  {autoPayouts
                    ? players.length > 0
                      ? `Автоподбор: ${players.length} игроков — ${getDefaultPaidPlaces(players.length)} призовых мест.`
                      : "Добавь игроков — количество призовых мест подберётся автоматически."
                    : "Ручная настройка: изменения сохраняются при добавлении игроков."}
                </p>
                <button
                  data-testid="restore-automatic-payouts"
                  type="button"
                  disabled={autoPayouts}
                  aria-hidden={autoPayouts}
                  tabIndex={autoPayouts ? -1 : 0}
                  onClick={restoreAutomaticPayouts}
                  className={`min-h-9 shrink-0 rounded-lg border border-gray-300 bg-white px-3 text-xs font-bold text-gray-700 hover:border-[#e94560] navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200 ${autoPayouts ? "invisible" : "visible"}`}
                >
                  Вернуть автоматическую сетку
                </button>
              </div>

              <div className="mt-4 space-y-2">
                {payouts.map((payout, index) => (
                  <div
                    key={payout.place}
                    className="grid grid-cols-[minmax(0,1fr)_minmax(6rem,0.7fr)_minmax(6.5rem,auto)_2rem] items-center gap-2 rounded-lg border border-gray-200 px-2 py-2 navy:border-slate-800"
                  >
                    <div>
                      <p className="text-sm font-bold text-gray-900 navy:text-white">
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
                      <NumberStepper
                        id={`payout-percentage-${payout.place}`}
                        label="Доля, %"
                        min={0}
                        max={100}
                        step={1}
                        value={payout.percentage}
                        onChange={(value) =>
                          updatePayoutPercentage(index, value)
                        }
                        className="bg-gray-50 navy:bg-[#0b0b14]"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-xs text-gray-500 navy:text-slate-400">
                        Выплата
                      </p>
                      <p className="text-sm font-extrabold tabular-nums text-gray-900 navy:text-white">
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
            </section>
            <section className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50/60 p-5 navy:border-rose-900 navy:bg-rose-950/20 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-extrabold text-gray-900 navy:text-white">
                  Завершение турнира
                </h2>
                <p className="mt-1 text-sm text-gray-600 navy:text-slate-300">
                  Текущий турнир будет очищен. Сохранённые списки игроков
                  останутся.
                </p>
              </div>
              <button
                ref={finishTournamentButtonRef}
                type="button"
                onClick={() => setIsFinishDialogOpen(true)}
                className="min-h-11 shrink-0 rounded-xl border border-rose-300 bg-white px-5 py-2.5 text-sm font-bold text-rose-700 transition-colors hover:bg-rose-100 navy:border-rose-800 navy:bg-[#121224] navy:text-rose-200"
              >
                Закончить турнир
              </button>
            </section>
          </>
        )}
      </div>
      <div className="mx-auto w-full max-w-screen-2xl">
        <Footer />
      </div>

      {isFinishDialogOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]">
          <div
            ref={finishDialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="finish-tournament-title"
            aria-describedby="finish-tournament-description"
            className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl navy:border-slate-700 navy:bg-[#121224]"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 text-xl font-black text-rose-700 navy:bg-rose-950/50 navy:text-rose-300">
              !
            </div>
            <h2
              id="finish-tournament-title"
              className="mt-4 text-xl font-black text-gray-900 navy:text-white"
            >
              Завершить турнир?
            </h2>
            <p
              id="finish-tournament-description"
              className="mt-2 text-sm leading-relaxed text-gray-600 navy:text-slate-300"
            >
              Текущие участники, ребаи, аддоны, суммы и настройки выплат будут
              очищены. Сохранённые шаблоны списков игроков останутся доступны.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                ref={finishDialogCancelRef}
                type="button"
                onClick={() => setIsFinishDialogOpen(false)}
                className="min-h-11 rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-100 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200 navy:hover:bg-slate-800"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={finishTournament}
                className="min-h-11 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-rose-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
              >
                Да, закончить турнир
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
