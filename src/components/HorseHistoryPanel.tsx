"use client";

import { HORSE_DISCIPLINES } from "@/db/horseMode";
import type {
  HorseDisciplineStats,
  HorseTournamentHistoryEntry,
} from "@/types/horse";

interface HorseHistoryPanelProps {
  history: HorseTournamentHistoryEntry[];
  currentStats: HorseDisciplineStats;
  isTournamentFinished: boolean;
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU").format(value);
}

function formatDuration(durationMs: number): string {
  const totalMinutes = Math.floor(Math.max(0, durationMs) / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours === 0 && minutes === 0) return "меньше минуты";
  if (hours === 0) return `${minutes} мин`;
  return minutes === 0 ? `${hours} ч` : `${hours} ч ${minutes} мин`;
}

function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(timestamp);
}

export default function HorseHistoryPanel({
  history,
  currentStats,
  isTournamentFinished,
}: HorseHistoryPanelProps) {
  const totals = HORSE_DISCIPLINES.map((discipline) =>
    history.reduce(
      (total, entry) => ({
        hands: total.hands + entry.disciplineStats[discipline.id].hands,
        completedRuns:
          total.completedRuns +
          entry.disciplineStats[discipline.id].completedRuns,
      }),
      { hands: 0, completedRuns: 0 },
    ),
  );
  const totalHands = history.reduce(
    (total, entry) => total + entry.totalHands,
    0,
  );
  const totalRuns = totals.reduce(
    (total, stat) => total + stat.completedRuns,
    0,
  );
  const currentTotalHands = HORSE_DISCIPLINES.reduce(
    (total, discipline) => total + currentStats[discipline.id].hands,
    0,
  );

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 navy:border-slate-800 navy:bg-[#121224] sm:p-6">
      <div className="mb-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-gray-700 navy:text-slate-200">
          История и статистика H.O.R.S.E.
        </h2>
        <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
          В сводке и истории отображаются последние 20 полностью завершённых
          турниров, сохранённых в этом браузере.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-violet-500/5 p-4 navy:bg-violet-500/10">
          <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600 navy:text-violet-300">
            Турниров в истории
          </p>
          <p
            data-testid="horse-history-count"
            className="mt-1 text-2xl font-black tabular-nums text-gray-900 navy:text-slate-100"
          >
            {history.length}
          </p>
        </div>
        <div className="rounded-xl bg-violet-500/5 p-4 navy:bg-violet-500/10">
          <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600 navy:text-violet-300">
            Всего раздач
          </p>
          <p
            data-testid="horse-history-total-hands"
            className="mt-1 text-2xl font-black tabular-nums text-gray-900 navy:text-slate-100"
          >
            {formatNumber(totalHands)}
          </p>
        </div>
        <div className="rounded-xl bg-violet-500/5 p-4 navy:bg-violet-500/10">
          <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600 navy:text-violet-300">
            Завершено отрезков
          </p>
          <p
            data-testid="horse-history-total-runs"
            className="mt-1 text-2xl font-black tabular-nums text-gray-900 navy:text-slate-100"
          >
            {formatNumber(totalRuns)}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-600 navy:text-slate-300">
          Статистика по дисциплинам
        </h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {HORSE_DISCIPLINES.map((discipline, index) => {
            const stat = totals[index];
            return (
              <div
                key={discipline.id}
                className="rounded-xl border border-gray-200 p-3 navy:border-slate-800"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500 text-xs font-black text-white">
                    {discipline.letter}
                  </span>
                  <p className="min-w-0 text-xs font-bold text-gray-800 navy:text-slate-100">
                    {discipline.name}
                  </p>
                </div>
                <p className="mt-3 text-lg font-black tabular-nums text-gray-900 navy:text-slate-100">
                  {formatNumber(stat.hands)}
                  <span className="ml-1 text-[10px] font-semibold text-gray-400">
                    раздач
                  </span>
                </p>
                <p className="text-[10px] text-gray-500 navy:text-slate-400">
                  Завершено отрезков: {formatNumber(stat.completedRuns)}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {currentTotalHands > 0 && !isTournamentFinished && (
        <div className="mt-4 rounded-xl border border-dashed border-violet-500/30 p-3">
          <p className="text-xs font-bold text-gray-700 navy:text-slate-200">
            Текущий незавершённый турнир
          </p>
          <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
            Уже отмечено раздач: {formatNumber(currentTotalHands)}. Они попадут
            в историю только после полного завершения турнира.
          </p>
        </div>
      )}

      <div className="mt-6">
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-600 navy:text-slate-300">
          Последние завершённые турниры
        </h3>
        {history.length === 0 ? (
          <p className="rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-gray-500 navy:bg-slate-900 navy:text-slate-400">
            Пока нет завершённых турниров. Первый результат появится здесь после
            прохождения всей структуры.
          </p>
        ) : (
          <div className="space-y-2">
            {history.slice(0, 10).map((entry) => (
              <details
                key={entry.id}
                data-testid="horse-history-entry"
                className="group rounded-xl border border-gray-200 navy:border-slate-800"
              >
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 navy:text-slate-100">
                      {entry.presetName}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-500 navy:text-slate-400">
                      {formatDate(entry.completedAt)} ·{" "}
                      {entry.playersCountAtStart} игроков ·{" "}
                      {formatDuration(entry.durationMs)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-black tabular-nums text-violet-700 navy:text-violet-300">
                      {formatNumber(entry.totalHands)} раздач
                    </p>
                    <p className="text-[10px] text-gray-400">
                      {entry.smallBetLevels.length} уровней ставок
                    </p>
                  </div>
                </summary>
                <div className="border-t border-gray-100 px-3 py-3 navy:border-slate-800">
                  <div className="grid gap-2 sm:grid-cols-5">
                    {HORSE_DISCIPLINES.map((discipline) => {
                      const stat = entry.disciplineStats[discipline.id];
                      return (
                        <div
                          key={discipline.id}
                          className="rounded-lg bg-gray-50 p-2 navy:bg-slate-900"
                        >
                          <p className="text-[10px] font-bold text-gray-700 navy:text-slate-200">
                            {discipline.letter} · {discipline.name}
                          </p>
                          <p className="mt-1 text-xs font-black tabular-nums text-gray-900 navy:text-slate-100">
                            {formatNumber(stat.hands)} раздач
                          </p>
                          <p className="text-[10px] text-gray-500 navy:text-slate-400">
                            {formatNumber(stat.completedRuns)} отрезков
                          </p>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-[10px] text-gray-400 navy:text-slate-500">
                    Начало: {formatDate(entry.startedAt)} · Полных кругов на
                    уровень: {entry.cyclesPerBlindLevel}
                  </p>
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
