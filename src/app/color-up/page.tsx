"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import DraftNumberInput from "@/components/DraftNumberInput";
import Footer from "@/components/Footer";
import { type ColorUpPlayer, calculateColorUp } from "@/lib/colorUp";
import { usePokerStore } from "@/store/usePokerStore";
import { useTournamentStore } from "@/store/useTournamentStore";
import getThemeClass from "@/utils/getThemeClass";

const DEFAULT_DENOMINATIONS = [5, 25, 100, 500, 1000, 5000];

function getDenominationStyle(denomination: number): {
  chip: string;
  label: string;
  input: string;
} {
  const styles: Record<number, { chip: string; label: string; input: string }> =
    {
      1: {
        chip: "bg-white border-gray-400",
        label: "text-gray-700 navy:text-slate-100",
        input: "border-gray-300 bg-gray-50 navy:border-slate-500",
      },
      5: {
        chip: "bg-red-600 border-red-700",
        label: "text-red-700 navy:text-red-300",
        input:
          "border-red-200 bg-red-50/50 navy:border-red-900/70 navy:bg-red-950/20",
      },
      10: {
        chip: "bg-blue-600 border-blue-700",
        label: "text-blue-700 navy:text-blue-300",
        input:
          "border-blue-200 bg-blue-50/50 navy:border-blue-900/70 navy:bg-blue-950/20",
      },
      25: {
        chip: "bg-green-600 border-green-700",
        label: "text-green-700 navy:text-green-300",
        input:
          "border-green-200 bg-green-50/50 navy:border-green-900/70 navy:bg-green-950/20",
      },
      100: {
        chip: "bg-gray-950 border-black",
        label: "text-gray-900 navy:text-slate-100",
        input:
          "border-gray-400 bg-gray-100/70 navy:border-slate-500 navy:bg-slate-800/70",
      },
      500: {
        chip: "bg-purple-600 border-purple-700",
        label: "text-purple-700 navy:text-purple-300",
        input:
          "border-purple-200 bg-purple-50/50 navy:border-purple-900/70 navy:bg-purple-950/20",
      },
      1000: {
        chip: "bg-amber-400 border-amber-500",
        label: "text-amber-700 navy:text-amber-300",
        input:
          "border-amber-200 bg-amber-50/60 navy:border-amber-900/70 navy:bg-amber-950/20",
      },
      5000: {
        chip: "bg-pink-500 border-pink-600",
        label: "text-pink-700 navy:text-pink-300",
        input:
          "border-pink-200 bg-pink-50/50 navy:border-pink-900/70 navy:bg-pink-950/20",
      },
      10000: {
        chip: "bg-cyan-400 border-cyan-500",
        label: "text-cyan-700 navy:text-cyan-300",
        input:
          "border-cyan-200 bg-cyan-50/50 navy:border-cyan-900/70 navy:bg-cyan-950/20",
      },
    };

  return (
    styles[denomination] ?? {
      chip: "bg-slate-500 border-slate-600",
      label: "text-slate-700 navy:text-slate-300",
      input:
        "border-slate-200 bg-slate-50/50 navy:border-slate-700 navy:bg-slate-800/30",
    }
  );
}

const inputClass =
  "min-h-10 w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-[#e94560] focus:ring-2 focus:ring-[#e94560]/15 navy:border-slate-700 navy:bg-[#18182d] navy:text-slate-100";
const secondaryButtonClass =
  "inline-flex min-h-10 items-center justify-center rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition hover:border-[#e94560] hover:text-[#e94560] disabled:cursor-not-allowed disabled:opacity-50 navy:border-slate-700 navy:bg-[#18182d] navy:text-slate-200";

type ColorUpPagePlayer = ColorUpPlayer & { tournamentStack?: number };

function createPlayer(
  id: string,
  name: string,
  tournamentStack?: number,
): ColorUpPagePlayer {
  return {
    id,
    name,
    ...(typeof tournamentStack === "number" ? { tournamentStack } : {}),
    chipCounts: Object.fromEntries(
      DEFAULT_DENOMINATIONS.map((denomination) => [denomination, 0]),
    ),
  };
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: 0,
  }).format(value);
}

function readCount(value: string): number {
  if (value.trim() === "") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : 0;
}

function createId(): string {
  return typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `player-${String(Date.now())}`;
}

export default function ColorUpPage() {
  const theme = usePokerStore((state) => state.theme);
  const activeTournament = useTournamentStore(
    (state) =>
      state.sessions.find(
        (session) =>
          session.id === state.activeSessionId && session.status === "running",
      ) ?? null,
  );
  const [denominations, setDenominations] = useState(DEFAULT_DENOMINATIONS);
  const [targetDenomination, setTargetDenomination] = useState(100);
  const [players, setPlayers] = useState<ColorUpPagePlayer[]>([
    createPlayer("player-1", "Игрок 1"),
    createPlayer("player-2", "Игрок 2"),
  ]);

  const sortedDenominations = useMemo(
    () => [...denominations].sort((a, b) => a - b),
    [denominations],
  );

  const calculation = useMemo(() => {
    try {
      return {
        result: calculateColorUp(
          players,
          sortedDenominations,
          targetDenomination,
        ),
        error: null as string | null,
      };
    } catch (error) {
      return {
        result: null,
        error:
          error instanceof Error
            ? error.message
            : "Не удалось рассчитать обмен фишек.",
      };
    }
  }, [players, sortedDenominations, targetDenomination]);

  const importTournamentPlayers = () => {
    if (!activeTournament) return;

    const activeParticipants = activeTournament.participants.filter(
      (participant) => participant.status === "active",
    );
    setPlayers(
      activeParticipants.map((participant) =>
        createPlayer(
          participant.id,
          participant.name,
          participant.currentStack,
        ),
      ),
    );
  };

  const addPlayer = () => {
    setPlayers((current) => [
      ...current,
      createPlayer(createId(), `Игрок ${String(current.length + 1)}`),
    ]);
  };

  const removePlayer = (id: string) => {
    setPlayers((current) => current.filter((player) => player.id !== id));
  };

  const updatePlayerName = (id: string, name: string) => {
    setPlayers((current) =>
      current.map((player) =>
        player.id === id ? { ...player, name } : player,
      ),
    );
  };

  const updateChipCount = (
    playerId: string,
    denomination: number,
    value: string,
  ) => {
    const count = readCount(value);
    setPlayers((current) =>
      current.map((player) =>
        player.id === playerId
          ? {
              ...player,
              chipCounts: { ...player.chipCounts, [denomination]: count },
            }
          : player,
      ),
    );
  };

  const addDenomination = () => {
    const next = Math.max(...sortedDenominations) * 2;
    if (!Number.isSafeInteger(next) || denominations.includes(next)) return;
    setDenominations((current) => [...current, next].sort((a, b) => a - b));
    setPlayers((current) =>
      current.map((player) => ({
        ...player,
        chipCounts: { ...player.chipCounts, [next]: 0 },
      })),
    );
  };

  const removeDenomination = (denomination: number) => {
    if (denominations.length <= 2) return;
    const remaining = sortedDenominations.filter(
      (value) => value !== denomination,
    );
    setDenominations(remaining);
    setPlayers((current) =>
      current.map((player) => {
        const chipCounts = { ...player.chipCounts };
        delete chipCounts[denomination];
        return { ...player, chipCounts };
      }),
    );

    if (
      !remaining.includes(targetDenomination) ||
      targetDenomination <= remaining[0]
    ) {
      setTargetDenomination(
        remaining.find((value) => value > remaining[0]) ?? remaining[0],
      );
    }
  };

  const targetOptions = sortedDenominations.filter(
    (denomination) => denomination > sortedDenominations[0],
  );

  return (
    <div
      data-testid="color-up-page"
      className={[
        "min-h-screen w-full px-4 py-6 md:px-8 md:py-8",
        getThemeClass(theme),
      ].join(" ")}
    >
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e94560]">
              Инструменты турнира
            </p>
            <h1 className="mt-2 text-3xl font-black text-gray-900 navy:text-slate-100">
              Убрать мелкие фишки
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-500 navy:text-slate-400">
              Рассчитайте обмен всех номиналов ниже выбранного на фишки
              следующего номинала. Остатки для chip race будут показаны
              отдельно.
            </p>
          </div>
          <Link
            href="/"
            className={[secondaryButtonClass, "shrink-0"].join(" ")}
          >
            На главную
          </Link>
        </header>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:p-5 navy:border-slate-800 navy:bg-[#121224]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-gray-900 navy:text-slate-100">
                Номиналы фишек
              </h2>
              <p className="mt-1 text-sm text-gray-500 navy:text-slate-400">
                Удаляются все номиналы меньше выбранного. Выбранный и более
                крупные номиналы остаются в игре.
              </p>
            </div>
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={addDenomination}
            >
              + Добавить следующий номинал
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {sortedDenominations.map((denomination) => (
              <span
                key={denomination}
                className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm font-semibold tabular-nums text-gray-800 navy:border-slate-700 navy:bg-slate-800 navy:text-slate-100"
              >
                <span
                  aria-hidden="true"
                  className={`h-4 w-4 rounded-full border shadow-inner ${getDenominationStyle(denomination).chip}`}
                />
                {formatNumber(denomination)}
                <button
                  type="button"
                  aria-label={`Удалить номинал ${String(denomination)}`}
                  disabled={denominations.length <= 2}
                  onClick={() => removeDenomination(denomination)}
                  className="text-gray-400 transition hover:text-red-600 disabled:opacity-30 navy:text-slate-400"
                >
                  ×
                </button>
              </span>
            ))}
          </div>

          <label className="mt-5 block max-w-sm">
            <span className="mb-1.5 block text-sm font-semibold text-gray-700 navy:text-slate-300">
              Самый маленький остающийся номинал
            </span>
            <select
              aria-label="Самый маленький остающийся номинал"
              className={inputClass}
              value={targetDenomination}
              onChange={(event) =>
                setTargetDenomination(Number(event.target.value))
              }
            >
              {targetOptions.map((denomination) => (
                <option key={denomination} value={denomination}>
                  {formatNumber(denomination)}
                </option>
              ))}
            </select>
          </label>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:p-5 navy:border-slate-800 navy:bg-[#121224]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-gray-900 navy:text-slate-100">
                Стеки игроков
              </h2>
              <p className="mt-1 text-sm text-gray-500 navy:text-slate-400">
                Загрузите игроков и их общие стеки из активного турнира, затем
                вручную укажите количество фишек каждого номинала.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={importTournamentPlayers}
                disabled={!activeTournament}
                data-testid="color-up-import-tournament"
              >
                Загрузить из текущего турнира
              </button>
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={addPlayer}
              >
                + Добавить игрока
              </button>
            </div>
          </div>

          {!activeTournament ? (
            <p className="mb-3 text-xs text-gray-500 navy:text-slate-400">
              Нет активного турнира. Игроков можно добавить вручную.
            </p>
          ) : (
            <p className="mb-3 text-xs text-gray-500 navy:text-slate-400">
              Источник: {activeTournament.name}. При загрузке список игроков
              будет заменён; количество фишек по номиналам нужно заполнить
              вручную.
            </p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-left text-xs text-gray-500 navy:border-slate-700 navy:text-slate-400">
                  <th className="px-2 py-3 font-semibold">Игрок</th>
                  <th className="px-2 py-3 text-right font-semibold">
                    Стек в турнире
                  </th>
                  {sortedDenominations.map((denomination) => (
                    <th
                      key={denomination}
                      className={[
                        "px-2 py-3 text-right font-semibold",
                        getDenominationStyle(denomination).label,
                        denomination < targetDenomination
                          ? "underline decoration-dotted underline-offset-4"
                          : "",
                      ].join(" ")}
                    >
                      {formatNumber(denomination)}
                    </th>
                  ))}
                  <th className="px-2 py-3" />
                </tr>
              </thead>
              <tbody>
                {players.map((player, index) => (
                  <tr
                    key={player.id}
                    className="border-b border-gray-100 last:border-0 navy:border-slate-800"
                  >
                    <th className="min-w-40 px-2 py-2 text-left font-medium">
                      <input
                        aria-label={["Имя игрока ", String(index + 1)].join("")}
                        className={inputClass}
                        value={player.name}
                        onChange={(event) =>
                          updatePlayerName(player.id, event.target.value)
                        }
                        placeholder={["Игрок ", String(index + 1)].join("")}
                      />
                    </th>
                    <td className="px-2 py-2 text-right tabular-nums text-gray-600 navy:text-slate-300">
                      {typeof player.tournamentStack === "number"
                        ? formatNumber(player.tournamentStack)
                        : "—"}
                    </td>
                    {sortedDenominations.map((denomination) => (
                      <td key={denomination} className="min-w-20 px-2 py-2">
                        <DraftNumberInput
                          ariaLabel={[
                            "Количество фишек ",
                            String(denomination),
                            " у игрока ",
                            String(index + 1),
                          ].join("")}
                          className={[
                            inputClass,
                            getDenominationStyle(denomination).input,
                            "text-right tabular-nums",
                          ].join(" ")}
                          min={0}
                          value={player.chipCounts[denomination] ?? 0}
                          onChange={(value) =>
                            updateChipCount(player.id, denomination, value)
                          }
                        />
                      </td>
                    ))}
                    <td className="px-2 py-2">
                      <button
                        type="button"
                        aria-label={["Удалить игрока ", String(index + 1)].join(
                          "",
                        )}
                        disabled={players.length <= 1}
                        onClick={() => removePlayer(player.id)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-lg font-bold text-gray-500 transition hover:border-red-300 hover:text-red-600 disabled:opacity-30 navy:border-slate-700 navy:text-slate-300"
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:p-5 navy:border-slate-800 navy:bg-[#121224]">
          <div className="mb-4">
            <h2 className="text-base font-bold text-gray-900 navy:text-slate-100">
              Результат обмена
            </h2>
            <p className="mt-1 text-sm text-gray-500 navy:text-slate-400">
              Все мелкие номиналы суммируются отдельно у каждого игрока и
              обмениваются на максимально возможное число фишек номиналом{" "}
              {formatNumber(targetDenomination)}.
            </p>
          </div>

          {calculation.error ? (
            <p
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 navy:border-amber-900/60 navy:bg-amber-950/30 navy:text-amber-200"
              role="alert"
              data-testid="color-up-error"
            >
              {calculation.error}
            </p>
          ) : calculation.result ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs text-gray-500 navy:border-slate-700 navy:text-slate-400">
                      <th className="px-2 py-3 font-semibold">Игрок</th>
                      <th className="px-2 py-3 text-right font-semibold">
                        Стек до
                      </th>
                      <th className="px-2 py-3 text-right font-semibold">
                        Стоимость снятых
                      </th>
                      <th className="px-2 py-3 text-right font-semibold">
                        Выдать фишек {formatNumber(targetDenomination)}
                      </th>
                      <th className="px-2 py-3 text-right font-semibold">
                        Остаток для race
                      </th>
                      <th className="px-2 py-3 text-right font-semibold">
                        Стек после обмена
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {calculation.result.players.map((player) => (
                      <tr
                        key={player.id}
                        className="border-b border-gray-100 last:border-0 navy:border-slate-800"
                      >
                        <th className="px-2 py-3 font-semibold text-gray-900 navy:text-slate-100">
                          {player.name}
                        </th>
                        <td className="px-2 py-3 text-right tabular-nums text-gray-700 navy:text-slate-300">
                          {formatNumber(player.originalStackValue)}
                        </td>
                        <td className="px-2 py-3 text-right tabular-nums text-gray-700 navy:text-slate-300">
                          {formatNumber(player.removedChipValue)}
                        </td>
                        <td
                          className="px-2 py-3 text-right font-semibold tabular-nums text-gray-900 navy:text-slate-100"
                          data-testid={`color-up-new-chips-${player.id}`}
                        >
                          {formatNumber(player.newTargetChips)}
                        </td>
                        <td className="px-2 py-3 text-right tabular-nums text-amber-700 navy:text-amber-300">
                          {formatNumber(player.raceRemainder)}
                        </td>
                        <td className="px-2 py-3 text-right font-semibold tabular-nums text-gray-900 navy:text-slate-100">
                          {formatNumber(player.stackValueAfterExchange)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-gray-200 navy:border-slate-700">
                      <th className="px-2 py-3 font-bold text-gray-900 navy:text-slate-100">
                        Всего
                      </th>
                      <td className="px-2 py-3 text-right font-bold tabular-nums">
                        {formatNumber(
                          calculation.result.totalOriginalStackValue,
                        )}
                      </td>
                      <td className="px-2 py-3 text-right font-bold tabular-nums">
                        {formatNumber(calculation.result.totalRemovedChipValue)}
                      </td>
                      <td className="px-2 py-3 text-right font-bold tabular-nums">
                        {formatNumber(calculation.result.totalNewTargetChips)}
                      </td>
                      <td
                        className="px-2 py-3 text-right font-bold tabular-nums text-amber-700 navy:text-amber-300"
                        data-testid="color-up-total-race-remainder"
                      >
                        {formatNumber(calculation.result.totalRaceRemainder)}
                      </td>
                      <td className="px-2 py-3 text-right font-bold tabular-nums">
                        {formatNumber(
                          calculation.result.totalStackValueAfterExchange,
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <p className="mt-4 rounded-xl bg-amber-50 px-3 py-2 text-sm leading-6 text-amber-900 navy:bg-amber-950/30 navy:text-amber-200">
                Остаток для chip race — стоимость мелких фишек, которую нельзя
                обменять на целую фишку нового номинала. Проведите chip race по
                правилам вашего турнира и отдельно зафиксируйте, кому достались
                дополнительные фишки. Калькулятор не назначает победителя race
                автоматически.
              </p>
            </>
          ) : null}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/tournaments" className={secondaryButtonClass}>
            К турнирам
          </Link>
          <span className="text-xs text-gray-400 navy:text-slate-500">
            Расчёт справочный; перед выдачей фишек сверяйте фактические стеки.
          </span>
        </div>
      </main>
      <Footer />
    </div>
  );
}
