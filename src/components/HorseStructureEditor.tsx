"use client";

import { useEffect, useMemo, useState } from "react";
import {
  generateHorseSmallBetLevels,
  getStandardHorseSmallBetLevels,
  HORSE_MAX_STRUCTURE_LEVELS,
} from "@/db/horseMode";
import type { HorseStructureGenerationMode } from "@/db/horseMode";

interface HorseStructureEditorProps {
  levels: number[];
  onApply: (levels: number[]) => void;
}

const inputClassName =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-bold text-gray-900 outline-none transition-colors focus:border-violet-500 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-100";

function formatNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU").format(value);
}

function parseDraftLevels(values: string[]): number[] | null {
  if (
    values.length === 0 ||
    values.length > HORSE_MAX_STRUCTURE_LEVELS
  ) {
    return null;
  }

  const parsed = values.map(Number);
  const isValid = parsed.every(
    (level, index) =>
      Number.isSafeInteger(level) &&
      level > 0 &&
      Number.isSafeInteger(level * 2) &&
      (index === 0 || level > parsed[index - 1]),
  );

  return isValid ? parsed : null;
}

export default function HorseStructureEditor({
  levels,
  onApply,
}: HorseStructureEditorProps) {
  const [generationMode, setGenerationMode] =
    useState<HorseStructureGenerationMode>("standard");
  const [startSmallBet, setStartSmallBet] = useState(String(levels[0] ?? 2));
  const [levelCount, setLevelCount] = useState(String(levels.length || 1));
  const [step, setStep] = useState("5");
  const [draftValues, setDraftValues] = useState(() => levels.map(String));

  useEffect(() => {
    setDraftValues(levels.map(String));
    setStartSmallBet(String(levels[0] ?? 2));
    setLevelCount(String(levels.length || 1));
  }, [levels]);

  const parsedDraftLevels = useMemo(
    () => parseDraftLevels(draftValues),
    [draftValues],
  );
  const isDraftValid = parsedDraftLevels !== null;
  const isUnchanged =
    isDraftValid &&
    parsedDraftLevels.length === levels.length &&
    parsedDraftLevels.every((level, index) => level === levels[index]);

  const standardLevels = useMemo(() => {
    const start = Number(startSmallBet);
    return getStandardHorseSmallBetLevels(start);
  }, [startSmallBet]);

  const generatedLevels = useMemo(
    () =>
      generateHorseSmallBetLevels(
        Number(startSmallBet),
        Number(levelCount),
        generationMode,
        Number(step),
      ),
    [generationMode, levelCount, startSmallBet, step],
  );

  const validationMessage = (() => {
    if (draftValues.length === 0) return "Добавь хотя бы один уровень.";
    if (draftValues.length > HORSE_MAX_STRUCTURE_LEVELS) {
      return `В структуре может быть не более ${HORSE_MAX_STRUCTURE_LEVELS} уровней.`;
    }

    for (let index = 0; index < draftValues.length; index += 1) {
      const value = draftValues[index]?.trim() ?? "";
      const level = Number(value);

      if (!value || !Number.isSafeInteger(level) || level < 1) {
        return "Small Bet должен быть целым положительным числом.";
      }

      if (!Number.isSafeInteger(level * 2)) {
        return "Получившееся значение Big Bet слишком велико.";
      }

      if (index > 0 && level <= Number(draftValues[index - 1])) {
        return "Значения Small Bet должны строго возрастать сверху вниз.";
      }
    }

    return null;
  })();

  const handleGenerate = () => {
    if (!generatedLevels) return;
    setDraftValues(generatedLevels.map(String));
  };

  const updateLevel = (index: number, value: string) => {
    setDraftValues((current) =>
      current.map((level, levelIndex) =>
        levelIndex === index ? value : level,
      ),
    );
  };

  const removeLevel = (index: number) => {
    setDraftValues((current) =>
      current.filter((_, levelIndex) => levelIndex !== index),
    );
  };

  const addLevel = () => {
    if (draftValues.length >= HORSE_MAX_STRUCTURE_LEVELS) return;

    if (draftValues.length === 0) {
      const first = Number(startSmallBet);
      if (
        Number.isSafeInteger(first) &&
        first > 0 &&
        Number.isSafeInteger(first * 2)
      ) {
        setDraftValues([String(first)]);
      }
      return;
    }

    if (!parsedDraftLevels) return;

    const last = parsedDraftLevels[parsedDraftLevels.length - 1];
    const previous = parsedDraftLevels[parsedDraftLevels.length - 2];
    const increment =
      previous === undefined ? 1 : Math.max(1, last - previous);
    const next = last + increment;

    if (!Number.isSafeInteger(next) || !Number.isSafeInteger(next * 2)) return;
    setDraftValues((current) => [...current, String(next)]);
  };

  const restoreSavedLevels = () => {
    setDraftValues(levels.map(String));
  };

  return (
    <section className="mt-5 border-t border-gray-100 pt-5 navy:border-slate-900/50">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-gray-800 navy:text-slate-100">
          Структура Small Bet
        </h3>
        <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
          Сначала сформируй сетку или отредактируй значения вручную.
          Big Bet автоматически равен двум Small Bet.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-gray-50/80 p-4 navy:border-slate-800 navy:bg-[#0b0b14]/40">
        <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-gray-500 navy:text-slate-400">
          Способ построения
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setGenerationMode("standard")}
            aria-pressed={generationMode === "standard"}
            className={`rounded-lg border px-3 py-2.5 text-xs font-bold transition-colors ${
              generationMode === "standard"
                ? "border-violet-500 bg-violet-600 text-white shadow-sm"
                : "border-gray-200 bg-white text-gray-600 hover:border-violet-400 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-300"
            }`}
          >
            Стандартная лестница
          </button>
          <button
            type="button"
            onClick={() => setGenerationMode("step")}
            aria-pressed={generationMode === "step"}
            className={`rounded-lg border px-3 py-2.5 text-xs font-bold transition-colors ${
              generationMode === "step"
                ? "border-violet-500 bg-violet-600 text-white shadow-sm"
                : "border-gray-200 bg-white text-gray-600 hover:border-violet-400 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-300"
            }`}
          >
            Фиксированный шаг
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-gray-600 navy:text-slate-300">
              Стартовый Small Bet
            </span>
            <input
              type="number"
              min={1}
              step={1}
              value={startSmallBet}
              onChange={(event) => setStartSmallBet(event.target.value)}
              className={inputClassName}
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-gray-600 navy:text-slate-300">
              Количество уровней
            </span>
            <input
              type="number"
              min={1}
              max={HORSE_MAX_STRUCTURE_LEVELS}
              step={1}
              value={levelCount}
              onChange={(event) => setLevelCount(event.target.value)}
              className={inputClassName}
            />
          </label>

          {generationMode === "step" ? (
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-gray-600 navy:text-slate-300">
                Шаг Small Bet
              </span>
              <input
                type="number"
                min={1}
                step={1}
                value={step}
                onChange={(event) => setStep(event.target.value)}
                className={inputClassName}
              />
            </label>
          ) : (
            <div className="flex items-end">
              <p className="pb-2 text-xs leading-relaxed text-gray-500 navy:text-slate-400">
                Следующие значения берутся из стандартной лестницы приложения.
              </p>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-gray-200 pt-3 sm:flex-row sm:items-center sm:justify-between navy:border-slate-800">
          <p className="text-xs leading-relaxed text-gray-500 navy:text-slate-400">
            {generationMode === "standard"
              ? `Для этого старта доступно уровней в стандартной лестнице: ${standardLevels.length}.`
              : "Каждый следующий уровень будет увеличиваться на заданный шаг."}
          </p>
          <button
            type="button"
            onClick={handleGenerate}
            disabled={!generatedLevels}
            className="rounded-lg bg-violet-600 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Сформировать черновик
          </button>
        </div>
        {!generatedLevels && (
          <p className="mt-2 text-xs font-medium text-amber-600 navy:text-amber-400">
            {generationMode === "standard"
              ? "Проверь стартовое значение и количество уровней: стандартная лестница не содержит столько уровней для выбранного старта."
              : "Проверь стартовое значение, количество уровней и шаг. Нужны целые положительные числа."}
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-600 navy:text-slate-300">
            Предпросмотр структуры
          </h4>
          <p className="mt-1 text-[11px] text-gray-400 navy:text-slate-500">
            {draftValues.length} из {HORSE_MAX_STRUCTURE_LEVELS} возможных уровней
          </p>
        </div>
        <button
          type="button"
          onClick={restoreSavedLevels}
          disabled={
          draftValues.length === levels.length &&
          draftValues.every((value, index) => value === String(levels[index]))
        }
          className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold text-gray-500 transition-colors hover:border-violet-500 hover:text-violet-600 disabled:cursor-not-allowed disabled:opacity-40 navy:border-slate-700 navy:text-slate-300"
        >
          Отменить правки
        </button>
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-gray-200 navy:border-slate-800">
        <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,1fr)_2.75rem] items-center gap-2 bg-gray-100 px-3 py-2.5 text-[10px] font-bold uppercase tracking-wider text-gray-500 navy:bg-slate-900 navy:text-slate-400 sm:gap-3 sm:px-4">
          <span>Ур.</span>
          <span>Small Bet</span>
          <span>Big Bet</span>
          <span className="sr-only">Действия</span>
        </div>

        {draftValues.length > 0 ? (
          <div className="max-h-[420px] space-y-1 overflow-y-auto bg-white p-2 navy:bg-[#121224] sm:p-3">
            {draftValues.map((value, index) => {
              const parsedValue = Number(value);
              const bigBet =
                Number.isSafeInteger(parsedValue) &&
                parsedValue > 0 &&
                Number.isSafeInteger(parsedValue * 2)
                  ? formatNumber(parsedValue * 2)
                  : "—";

              return (
                <div
                  key={index}
                  className="grid grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,1fr)_2.75rem] items-center gap-2 rounded-lg border border-gray-100 bg-gray-50/70 px-2 py-2 navy:border-slate-800/80 navy:bg-[#0b0b14]/50 sm:gap-3 sm:px-3"
                >
                  <span className="text-center text-xs font-bold tabular-nums text-gray-400">
                    {index + 1}
                  </span>
                  <label className="min-w-0">
                    <span className="sr-only">{`Small Bet, уровень ${index + 1}`}</span>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={value}
                      onChange={(event) => updateLevel(index, event.target.value)}
                      className="w-full rounded-md border border-gray-200 bg-white px-2 py-2 text-center text-sm font-bold tabular-nums text-gray-900 outline-none focus:border-violet-500 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-100"
                    />
                  </label>
                  <div className="rounded-md bg-violet-500/5 px-2 py-2 text-center text-sm font-semibold tabular-nums text-violet-700 navy:text-violet-200">
                    {bigBet}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLevel(index)}
                    aria-label={`Удалить уровень ${index + 1}`}
                    title="Удалить уровень"
                    className="flex h-9 w-9 items-center justify-center rounded-md text-gray-400 transition-colors hover:bg-red-500/10 hover:text-red-500"
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white px-4 py-8 text-center text-sm text-gray-500 navy:bg-[#121224] navy:text-slate-400">
            В черновике нет уровней. Сформируй сетку или добавь уровень вручную.
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={addLevel}
          disabled={
            draftValues.length >= HORSE_MAX_STRUCTURE_LEVELS ||
            (draftValues.length === 0
              ? !Number.isSafeInteger(Number(startSmallBet)) ||
                Number(startSmallBet) < 1 ||
                !Number.isSafeInteger(Number(startSmallBet) * 2)
              : !isDraftValid)
          }
          className="flex-1 rounded-xl border border-gray-300 bg-gray-50 py-3 text-xs font-bold text-gray-700 transition-colors hover:border-violet-500 hover:text-violet-600 disabled:cursor-not-allowed disabled:opacity-40 navy:border-slate-800 navy:bg-slate-900 navy:text-slate-300"
        >
          + Добавить уровень
        </button>
        <button
          type="button"
          onClick={() => parsedDraftLevels && onApply(parsedDraftLevels)}
          disabled={!isDraftValid || isUnchanged}
          className="flex-1 rounded-xl bg-violet-600 py-3 text-xs font-bold text-white transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Применить структуру и начать заново
        </button>
      </div>

      <p className="mt-2 text-xs text-gray-500 navy:text-slate-400">
        {validationMessage ??
          (isUnchanged
            ? "Структура совпадает с сохранённой."
            : "Черновик ещё не сохранён. Применение новой структуры начнёт турнир заново.")}
      </p>
    </section>
  );
}
