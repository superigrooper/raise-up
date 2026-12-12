"use client";

import { useEffect, useRef, useState } from "react";
import { usePokerStore } from "@/store/usePokerStore";
import type { TournamentConfig } from "@/types/poker";
import generateBlindsGrid, {
  getNearestStandardBigBlind,
} from "@/utils/generateBlindsGrid";
import NumberField from "./NumberField";
import TournamentStructureEditor from "./TournamentStructureEditor";

interface ConfigFormProps {
  mode: "presets" | "settings";
  onClose: () => void;
}

export default function ConfigForm({ mode, onClose }: ConfigFormProps) {
  const {
    config,
    setConfigValue,
    buildTournament,
    presets,
    customPresets,
    customBlindValues,
    setCustomBlindValues,
    activePresetId,
    selectPreset,
    selectUserPreset,
    renameUserPreset,
    deleteUserPreset,
  } = usePokerStore();

  const [presetView, setPresetView] = useState<"standard" | "mine">("standard");
  const [previewCustomPresetId, setPreviewCustomPresetId] = useState("");
  const [editingCustomPresetId, setEditingCustomPresetId] = useState<
    string | null
  >(null);
  const [editingCustomPresetName, setEditingCustomPresetName] = useState("");
  const [confirmDeleteCustomPresetId, setConfirmDeleteCustomPresetId] =
    useState<string | null>(null);
  const [previewPresetId, setPreviewPresetId] = useState(
    () =>
      presets.find((preset) => preset.id === "regular")?.id ??
      presets[0]?.id ??
      "",
  );
  const renameButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const deleteButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const cancelDeleteButtonRefs = useRef<
    Record<string, HTMLButtonElement | null>
  >({});
  const myStructuresTabRef = useRef<HTMLButtonElement | null>(null);
  const editingCustomPresetInputRef = useRef<HTMLInputElement | null>(null);

  const previewPreset = presets.find((preset) => preset.id === previewPresetId);
  const previewSchedule = previewPreset
    ? generateBlindsGrid(previewPreset.config)
    : null;
  const previewCustomPreset =
    customPresets.find((preset) => preset.id === previewCustomPresetId) ??
    customPresets[0];
  const customPreviewRows = previewCustomPreset?.grid ?? [];
  const customPreviewGameLevels = customPreviewRows.filter(
    (row) => !row.isBreak,
  ).length;
  const customPreviewBreakCount = customPreviewRows.filter(
    (row) => row.isBreak,
  ).length;
  const customPreviewTotalMinutes = customPreviewRows.reduce(
    (total, row) => total + row.duration,
    0,
  );
  const formatNumber = (value: number) =>
    new Intl.NumberFormat("ru-RU").format(value);
  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (hours === 0) return `${remainingMinutes} мин`;
    if (remainingMinutes === 0) return `${hours} ч`;
    return `${hours} ч ${remainingMinutes} мин`;
  };

  const handleChange = <K extends keyof TournamentConfig>(
    key: K,
    value: TournamentConfig[K],
  ) => {
    setConfigValue(key, value);
  };

  const handleCustomBlindValuesChange = (enabled: boolean) => {
    setCustomBlindValues(enabled);
    if (!enabled) {
      handleChange("startBB", getNearestStandardBigBlind(config.startBB));
      handleChange(
        "anteStartBB",
        getNearestStandardBigBlind(config.anteStartBB),
      );
    }
  };

  const handleApply = () => {
    buildTournament();
    onClose();
  };

  const finishCustomPresetRename = (presetId: string, save: boolean) => {
    if (save && editingCustomPresetName.trim()) {
      renameUserPreset(presetId, editingCustomPresetName);
    }
    setEditingCustomPresetId(null);
    requestAnimationFrame(() => renameButtonRefs.current[presetId]?.focus());
  };

  useEffect(() => {
    if (editingCustomPresetId) editingCustomPresetInputRef.current?.focus();
  }, [editingCustomPresetId]);

  useEffect(() => {
    if (confirmDeleteCustomPresetId) {
      cancelDeleteButtonRefs.current[confirmDeleteCustomPresetId]?.focus();
    }
  }, [confirmDeleteCustomPresetId]);

  const cancelCustomPresetDelete = (presetId: string) => {
    setConfirmDeleteCustomPresetId(null);
    requestAnimationFrame(() => deleteButtonRefs.current[presetId]?.focus());
  };

  const confirmCustomPresetDelete = (presetId: string) => {
    const nextPreset = customPresets.find((preset) => preset.id !== presetId);
    deleteUserPreset(presetId);
    setConfirmDeleteCustomPresetId(null);

    requestAnimationFrame(() => {
      if (nextPreset) {
        deleteButtonRefs.current[nextPreset.id]?.focus();
      } else {
        myStructuresTabRef.current?.focus();
      }
    });
  };

  const panelHeader = (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h3 className="text-sm font-bold uppercase tracking-wider text-gray-700 navy:text-slate-100">
        {mode === "presets" ? "Выбор пресета" : "Настройки турнира"}
      </h3>
      <button
        type="button"
        onClick={onClose}
        className="cursor-pointer rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold text-gray-500 transition-colors hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700"
      >
        ← К таймеру
      </button>
    </div>
  );

  if (mode === "presets") {
    const previewConfig = previewPreset?.config;
    const scheduleRows = previewSchedule?.tempGrid ?? [];
    const gameLevels = scheduleRows.filter((row) => !row.isBreak).length;
    const breakCount = scheduleRows.filter((row) => row.isBreak).length;
    const previewIsActive = previewPreset?.id === activePresetId;

    return (
      <section className="w-full rounded-xl border border-gray-200 bg-white p-5 shadow-lg navy:border-slate-800 navy:bg-[#121224]">
        {panelHeader}
        <div className="mb-5 flex gap-2 border-b border-gray-200 navy:border-slate-800">
          <button
            type="button"
            onClick={() => setPresetView("standard")}
            aria-pressed={presetView === "standard"}
            className={`border-b-2 px-3 py-2 text-xs font-bold transition-colors ${presetView === "standard" ? "border-[#e94560] text-[#e94560]" : "border-transparent text-gray-500 hover:text-gray-800 navy:text-slate-400 navy:hover:text-slate-200"}`}
          >
            Стандартные
          </button>
          <button
            ref={myStructuresTabRef}
            type="button"
            onClick={() => setPresetView("mine")}
            aria-pressed={presetView === "mine"}
            className={`border-b-2 px-3 py-2 text-xs font-bold transition-colors ${presetView === "mine" ? "border-[#e94560] text-[#e94560]" : "border-transparent text-gray-500 hover:text-gray-800 navy:text-slate-400 navy:hover:text-slate-200"}`}
          >
            Мои структуры ({customPresets.length})
          </button>
        </div>
        {presetView === "standard" ? (
          <>
            <p className="mb-5 text-xs text-gray-500 navy:text-slate-400">
              Выбери пресет, чтобы посмотреть его параметры и полную структуру
              уровней.
            </p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {presets.map((preset) => {
                const isPreviewed = previewPresetId === preset.id;
                const isActive = activePresetId === preset.id;

                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setPreviewPresetId(preset.id)}
                    aria-pressed={isPreviewed}
                    className={`min-h-16 rounded-lg border px-3 py-3 text-xs font-bold transition-all ${isPreviewed ? "border-[#e94560] bg-[#e94560] text-white shadow-md" : "border-gray-200 bg-gray-50 text-gray-600 hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-800 navy:bg-[#0b0b14] navy:text-slate-300"}`}
                  >
                    <span className="block">{preset.name.trim()}</span>
                    {isActive && (
                      <span
                        className={`mt-1 block text-[9px] font-semibold ${isPreviewed ? "text-white/80" : "text-emerald-600 navy:text-emerald-400"}`}
                      >
                        Уже применён
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {previewPreset && previewConfig && previewSchedule && (
              <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50 p-4 navy:border-slate-800 navy:bg-[#0b0b14] sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="text-lg font-extrabold text-gray-900 navy:text-slate-100">
                      {previewPreset.name.trim()}
                    </h4>
                    <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                      {previewIsActive
                        ? "Этот пресет сейчас используется в турнире."
                        : "Предварительный просмотр. Настройки турнира пока не изменены."}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      selectPreset(previewPreset.id);
                      onClose();
                    }}
                    disabled={previewIsActive}
                    className="rounded-lg bg-[#e94560] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#ff5270] disabled:cursor-default disabled:bg-gray-300 disabled:text-gray-600 navy:disabled:bg-slate-700 navy:disabled:text-slate-400"
                  >
                    {previewIsActive ? "Пресет уже выбран" : "Выбрать пресет"}
                  </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  <div className="rounded-lg bg-white p-3 navy:bg-[#121224]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 navy:text-slate-500">
                      Стартовые блайнды
                    </p>
                    <p className="mt-1 text-base font-extrabold text-gray-900 navy:text-slate-100">
                      {formatNumber(
                        Number(
                          scheduleRows.find((row) => !row.isBreak)?.sb ?? 0,
                        ),
                      )}{" "}
                      /{" "}
                      {formatNumber(
                        Number(
                          scheduleRows.find((row) => !row.isBreak)?.bb ?? 0,
                        ),
                      )}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white p-3 navy:bg-[#121224]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 navy:text-slate-500">
                      Время уровня
                    </p>
                    <p className="mt-1 text-base font-extrabold text-gray-900 navy:text-slate-100">
                      {previewConfig.levelDuration} мин
                    </p>
                  </div>
                  <div className="rounded-lg bg-white p-3 navy:bg-[#121224]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 navy:text-slate-500">
                      Игровые уровни
                    </p>
                    <p className="mt-1 text-base font-extrabold text-gray-900 navy:text-slate-100">
                      {gameLevels}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white p-3 navy:bg-[#121224]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 navy:text-slate-500">
                      Общее время
                    </p>
                    <p className="mt-1 text-base font-extrabold text-gray-900 navy:text-slate-100">
                      {formatDuration(previewSchedule.totalMinutes)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg bg-white p-3 navy:bg-[#121224]">
                    <p className="text-xs font-bold text-gray-700 navy:text-slate-200">
                      Анте
                    </p>
                    <p className="mt-1 text-xs text-gray-600 navy:text-slate-400">
                      {previewConfig.useAnte
                        ? `${previewConfig.anteMode === "bb" ? "BB Ante — 1 ББ" : "Обычное — 10% ББ"}, начиная с ${formatNumber(previewConfig.anteStartBB)} ББ`
                        : "Не используется"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white p-3 navy:bg-[#121224]">
                    <p className="text-xs font-bold text-gray-700 navy:text-slate-200">
                      Перерывы
                    </p>
                    <p className="mt-1 text-xs text-gray-600 navy:text-slate-400">
                      Каждые {previewConfig.breakEvery} уровня ·{" "}
                      {previewConfig.breakDuration} мин · {breakCount}{" "}
                      {breakCount === 1
                        ? "перерыв"
                        : breakCount >= 2 && breakCount <= 4
                          ? "перерыва"
                          : "перерывов"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white p-3 navy:bg-[#121224]">
                    <p className="text-xs font-bold text-gray-700 navy:text-slate-200">
                      Предупреждение
                    </p>
                    <p className="mt-1 text-xs text-gray-600 navy:text-slate-400">
                      За {previewConfig.warningTime} сек. до конца уровня
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h5 className="text-xs font-bold uppercase tracking-wider text-gray-600 navy:text-slate-300">
                      Полная структура блайндов
                    </h5>
                    <span className="text-[10px] text-gray-400 navy:text-slate-500">
                      {gameLevels} уровней · {breakCount} перерывов
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto rounded-lg border border-gray-200 bg-white navy:border-slate-800 navy:bg-[#121224]">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="sticky top-0 bg-gray-100 text-[10px] uppercase tracking-wider text-gray-500 navy:bg-slate-900 navy:text-slate-400">
                        <tr>
                          <th className="px-3 py-2 font-bold">Уровень</th>
                          <th className="px-3 py-2 font-bold">SB</th>
                          <th className="px-3 py-2 font-bold">BB</th>
                          <th className="px-3 py-2 font-bold">Анте</th>
                          <th className="px-3 py-2 text-right font-bold">
                            Время
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {scheduleRows.map((row, index) => (
                          <tr
                            key={
                              row.isBreak
                                ? `break-${scheduleRows.slice(0, index + 1).filter((item) => item.isBreak).length}`
                                : `level-${row.levelNum}`
                            }
                            className={
                              row.isBreak
                                ? "bg-amber-50 text-amber-800 navy:bg-amber-500/10 navy:text-amber-300"
                                : "border-t border-gray-100 text-gray-700 navy:border-slate-800 navy:text-slate-300"
                            }
                          >
                            <td className="px-3 py-2 font-semibold">
                              {row.labelText}
                            </td>
                            <td className="px-3 py-2">
                              {row.isBreak ? "—" : formatNumber(Number(row.sb))}
                            </td>
                            <td className="px-3 py-2">
                              {row.isBreak ? "—" : formatNumber(Number(row.bb))}
                            </td>
                            <td className="px-3 py-2">
                              {row.isBreak || !row.ante
                                ? "—"
                                : formatNumber(Number(row.ante))}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {row.duration} мин
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div>
            <div className="mb-4 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-3 text-xs leading-relaxed text-blue-900 navy:border-slate-800 navy:bg-slate-900/50 navy:text-slate-300">
              <p className="font-bold">Ваша библиотека турнирных структур</p>
              <p className="mt-1">
                В редакторе настроек можно сохранить любую настроенную сетку под
                своим названием. Сохранение добавляет её в библиотеку, но не
                меняет текущий таймер. Выберите структуру здесь, чтобы
                просмотреть её и применить: восстановятся все уровни, блайнды,
                анте и перерывы, а таймер начнётся с первого блока на паузе.
              </p>
              <p className="mt-1">
                Активное название отображается в таймере. Изменения редактора
                вступают в силу только после сохранения ручной структуры; чтобы
                сохранить отдельную версию, добавьте её в библиотеку под новым
                названием.
              </p>
            </div>
            {customPresets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-10 text-center navy:border-slate-700 navy:bg-[#0b0b14]">
                <p className="text-sm font-bold text-gray-700 navy:text-slate-200">
                  Пока нет сохранённых структур
                </p>
                <p className="mx-auto mt-2 max-w-md text-xs text-gray-500 navy:text-slate-400">
                  Создай структуру в редакторе настроек и сохрани её под своим
                  названием. Она появится здесь.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  {customPresets.map((preset) => {
                    const isPreviewed = previewCustomPreset?.id === preset.id;
                    const isEditing = editingCustomPresetId === preset.id;
                    const isConfirmingDelete =
                      confirmDeleteCustomPresetId === preset.id;
                    const gameLevels = preset.grid.filter(
                      (row) => !row.isBreak,
                    ).length;

                    return (
                      <div
                        key={preset.id}
                        className={`rounded-lg border p-3 transition-colors ${isPreviewed ? "border-[#e94560] bg-[#e94560]/5" : "border-gray-200 bg-white navy:border-slate-800 navy:bg-[#0b0b14]"}`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          {isEditing ? (
                            <div className="flex min-w-0 flex-1 flex-wrap gap-2">
                              <input
                                ref={editingCustomPresetInputRef}
                                type="text"
                                aria-label={`Название структуры «${preset.name}»`}
                                value={editingCustomPresetName}
                                maxLength={50}
                                onChange={(event) =>
                                  setEditingCustomPresetName(event.target.value)
                                }
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.preventDefault();
                                    finishCustomPresetRename(preset.id, true);
                                  }
                                  if (event.key === "Escape") {
                                    finishCustomPresetRename(preset.id, false);
                                  }
                                }}
                                className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-[#121224] navy:text-slate-100"
                              />
                              <button
                                type="button"
                                disabled={!editingCustomPresetName.trim()}
                                onClick={() =>
                                  finishCustomPresetRename(preset.id, true)
                                }
                                className="rounded-md bg-[#e94560] px-3 py-2 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Сохранить
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  finishCustomPresetRename(preset.id, false)
                                }
                                className="rounded-md border border-gray-300 px-3 py-2 text-xs font-bold text-gray-500 navy:border-slate-700 navy:text-slate-300"
                              >
                                Отмена
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewCustomPresetId(preset.id);
                                setConfirmDeleteCustomPresetId(null);
                              }}
                              aria-pressed={isPreviewed}
                              className="min-w-0 flex-1 text-left"
                            >
                              <span className="block truncate text-sm font-bold text-gray-800 navy:text-slate-100">
                                {preset.name}
                              </span>
                              <span className="mt-1 block text-[11px] text-gray-500 navy:text-slate-400">
                                {gameLevels} уровней ·{" "}
                                {
                                  preset.grid.filter((row) => row.isBreak)
                                    .length
                                }{" "}
                                перерывов
                              </span>
                            </button>
                          )}

                          {!isEditing && (
                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                              <button
                                ref={(element) => {
                                  renameButtonRefs.current[preset.id] = element;
                                }}
                                type="button"
                                onClick={() => {
                                  setEditingCustomPresetId(preset.id);
                                  setEditingCustomPresetName(preset.name);
                                  setConfirmDeleteCustomPresetId(null);
                                }}
                                className="rounded-md border border-gray-300 px-2.5 py-1.5 text-[10px] font-bold text-gray-500 transition-colors hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700 navy:text-slate-300"
                              >
                                Переименовать
                              </button>
                              {isConfirmingDelete ? (
                                <fieldset
                                  aria-label={`Подтверждение удаления структуры «${preset.name}»`}
                                  onKeyDown={(event) => {
                                    if (event.key === "Escape") {
                                      event.preventDefault();
                                      cancelCustomPresetDelete(preset.id);
                                    }
                                  }}
                                  className="flex items-center gap-2"
                                >
                                  <legend className="sr-only">
                                    Подтверждение удаления структуры «
                                    {preset.name}»
                                  </legend>
                                  <span className="text-[10px] font-semibold text-red-600 navy:text-red-400">
                                    Удалить?
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      confirmCustomPresetDelete(preset.id)
                                    }
                                    className="rounded-md bg-red-600 px-2.5 py-1.5 text-[10px] font-bold text-white"
                                  >
                                    Да
                                  </button>
                                  <button
                                    ref={(element) => {
                                      cancelDeleteButtonRefs.current[
                                        preset.id
                                      ] = element;
                                    }}
                                    type="button"
                                    onClick={() =>
                                      cancelCustomPresetDelete(preset.id)
                                    }
                                    className="rounded-md border border-gray-300 px-2.5 py-1.5 text-[10px] font-bold text-gray-500 navy:border-slate-700 navy:text-slate-300"
                                  >
                                    Нет
                                  </button>
                                </fieldset>
                              ) : (
                                <button
                                  ref={(element) => {
                                    deleteButtonRefs.current[preset.id] =
                                      element;
                                  }}
                                  type="button"
                                  onClick={() => {
                                    setConfirmDeleteCustomPresetId(preset.id);
                                    setEditingCustomPresetId(null);
                                  }}
                                  className="rounded-md border border-gray-300 px-2.5 py-1.5 text-[10px] font-bold text-gray-500 transition-colors hover:border-red-500 hover:text-red-600 navy:border-slate-700 navy:text-slate-300"
                                >
                                  Удалить
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {previewCustomPreset && (
                  <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50 p-4 navy:border-slate-800 navy:bg-[#0b0b14] sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h4 className="text-lg font-extrabold text-gray-900 navy:text-slate-100">
                          {previewCustomPreset.name}
                        </h4>
                        <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                          Предварительный просмотр сохранённой структуры.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          selectUserPreset(previewCustomPreset.id);
                          onClose();
                        }}
                        className="rounded-lg bg-[#e94560] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#ff5270]"
                      >
                        Выбрать структуру
                      </button>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      <div className="rounded-lg bg-white p-3 navy:bg-[#121224]">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 navy:text-slate-500">
                          Стартовые блайнды
                        </p>
                        <p className="mt-1 text-base font-extrabold text-gray-900 navy:text-slate-100">
                          {formatNumber(
                            Number(
                              customPreviewRows.find((row) => !row.isBreak)
                                ?.sb ?? 0,
                            ),
                          )}{" "}
                          /{" "}
                          {formatNumber(
                            Number(
                              customPreviewRows.find((row) => !row.isBreak)
                                ?.bb ?? 0,
                            ),
                          )}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white p-3 navy:bg-[#121224]">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 navy:text-slate-500">
                          Игровые уровни
                        </p>
                        <p className="mt-1 text-base font-extrabold text-gray-900 navy:text-slate-100">
                          {customPreviewGameLevels}
                        </p>
                      </div>
                      <div className="rounded-lg bg-white p-3 navy:bg-[#121224]">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 navy:text-slate-500">
                          Общее время
                        </p>
                        <p className="mt-1 text-base font-extrabold text-gray-900 navy:text-slate-100">
                          {formatDuration(customPreviewTotalMinutes)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 rounded-lg bg-white p-3 navy:bg-[#121224]">
                      <p className="text-xs font-bold text-gray-700 navy:text-slate-200">
                        Анте
                      </p>
                      <p className="mt-1 text-xs text-gray-600 navy:text-slate-400">
                        {previewCustomPreset.config.useAnte
                          ? `${previewCustomPreset.config.anteMode === "bb" ? "BB Ante — 1 ББ" : "Обычное — 10% ББ"}, начиная с ${formatNumber(previewCustomPreset.config.anteStartBB)} ББ`
                          : "Не используется"}
                      </p>
                    </div>

                    <div className="mt-3 rounded-lg bg-white p-3 navy:bg-[#121224]">
                      <p className="text-xs font-bold text-gray-700 navy:text-slate-200">
                        Режим блайндов
                      </p>
                      <p className="mt-1 text-xs text-gray-600 navy:text-slate-400">
                        {previewCustomPreset.customBlindValues
                          ? "Разрешены любые целые значения"
                          : "Только значения стандартной сетки"}
                      </p>
                    </div>

                    <div className="mt-5">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <h5 className="text-xs font-bold uppercase tracking-wider text-gray-600 navy:text-slate-300">
                          Полная структура блайндов
                        </h5>
                        <span className="text-[10px] text-gray-400 navy:text-slate-500">
                          {customPreviewGameLevels} уровней ·{" "}
                          {customPreviewBreakCount} перерывов
                        </span>
                      </div>
                      <div className="max-h-72 overflow-y-auto rounded-lg border border-gray-200 bg-white navy:border-slate-800 navy:bg-[#121224]">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead className="sticky top-0 bg-gray-100 text-[10px] uppercase tracking-wider text-gray-500 navy:bg-slate-900 navy:text-slate-400">
                            <tr>
                              <th className="px-3 py-2 font-bold">Уровень</th>
                              <th className="px-3 py-2 font-bold">SB</th>
                              <th className="px-3 py-2 font-bold">BB</th>
                              <th className="px-3 py-2 font-bold">Анте</th>
                              <th className="px-3 py-2 text-right font-bold">
                                Время
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {customPreviewRows.map((row, index) => (
                              <tr
                                key={
                                  row.isBreak
                                    ? `break-${customPreviewRows.slice(0, index + 1).filter((item) => item.isBreak).length}`
                                    : `level-${row.levelNum}`
                                }
                                className={
                                  row.isBreak
                                    ? "bg-amber-50 text-amber-800 navy:bg-amber-500/10 navy:text-amber-300"
                                    : "border-t border-gray-100 text-gray-700 navy:border-slate-800 navy:text-slate-300"
                                }
                              >
                                <td className="px-3 py-2 font-semibold">
                                  {row.labelText}
                                </td>
                                <td className="px-3 py-2">
                                  {row.isBreak
                                    ? "—"
                                    : formatNumber(Number(row.sb))}
                                </td>
                                <td className="px-3 py-2">
                                  {row.isBreak
                                    ? "—"
                                    : formatNumber(Number(row.bb))}
                                </td>
                                <td className="px-3 py-2">
                                  {row.isBreak || !row.ante
                                    ? "—"
                                    : formatNumber(Number(row.ante))}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums">
                                  {row.duration} мин
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="w-full rounded-xl border border-gray-200 bg-white p-5 shadow-lg navy:border-slate-800 navy:bg-[#121224]">
      {panelHeader}

      <div className="mb-4 border-t border-gray-100 pt-4 navy:border-slate-900/50">
        <label className="mb-4 flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-600 navy:text-slate-300">
          <input
            type="checkbox"
            checked={customBlindValues}
            onChange={(event) =>
              handleCustomBlindValuesChange(event.target.checked)
            }
            className="h-4 w-4 cursor-pointer accent-[#e94560]"
          />
          Кастомные значения блайндов
        </label>
        <div className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400 navy:text-slate-500">
          Основные параметры
        </div>

        <div className="space-y-3.5">
          <NumberField
            id="startBB"
            label="Стартовый ББ:"
            value={config.startBB}
            min={customBlindValues ? 1 : 2}
            blindScale
            customValues={customBlindValues}
            onChange={(value) => handleChange("startBB", value)}
          />

          <NumberField
            id="levelDuration"
            label="Время игрового отрезка (мин):"
            value={config.levelDuration}
            min={1}
            onChange={(value) => handleChange("levelDuration", value)}
          />

          <div className="flex items-center justify-between py-1">
            <label
              htmlFor="useAnte"
              className="text-sm font-medium text-gray-600 navy:text-slate-400"
            >
              Использовать анте:
            </label>
            <input
              id="useAnte"
              type="checkbox"
              checked={config.useAnte}
              onChange={(event) =>
                handleChange("useAnte", event.target.checked)
              }
              className="h-5 w-5 cursor-pointer accent-[#e94560]"
            />
          </div>

          {config.useAnte && (
            <>
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="anteMode"
                  className="text-sm font-medium text-gray-600 navy:text-slate-400"
                >
                  Режим анте:
                </label>
                <select
                  id="anteMode"
                  value={config.anteMode}
                  onChange={(event) =>
                    handleChange(
                      "anteMode",
                      event.target.value as TournamentConfig["anteMode"],
                    )
                  }
                  className="max-w-[220px] rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-800 navy:bg-[#0b0b14] navy:text-slate-100"
                >
                  <option value="standard">Обычное (10% ББ)</option>
                  <option value="bb">BB Ante (1 ББ)</option>
                </select>
              </div>

              <NumberField
                id="anteStartBB"
                label="Анте начиная с ББ ≥:"
                value={config.anteStartBB}
                min={customBlindValues ? 1 : 2}
                blindScale
                customValues={customBlindValues}
                onChange={(value) => handleChange("anteStartBB", value)}
              />
            </>
          )}

          <NumberField
            id="breakEvery"
            label="Перерыв каждые (ур.):"
            value={config.breakEvery}
            min={1}
            onChange={(value) => handleChange("breakEvery", value)}
          />

          <NumberField
            id="breakDuration"
            label="Длина перерыва (мин):"
            value={config.breakDuration}
            min={1}
            onChange={(value) => handleChange("breakDuration", value)}
          />
        </div>

        <button
          type="button"
          onClick={handleApply}
          className="mt-5 w-full cursor-pointer rounded-lg bg-[#e94560] py-3 text-sm font-bold text-white transition-colors hover:bg-[#ff5270]"
        >
          Применить настройки и вернуться к таймеру
        </button>
        <p className="mt-2 text-xs text-gray-500 navy:text-slate-400">
          Применение параметров пересоздаст расписание и сбросит таймер к
          первому блоку. Ручные изменения структуры сохраняются отдельной
          кнопкой ниже.
        </p>
      </div>

      <TournamentStructureEditor
        onSaved={onClose}
        customBlindValues={customBlindValues}
      />
    </section>
  );
}
