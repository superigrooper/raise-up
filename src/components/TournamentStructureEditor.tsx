"use client";

import { useEffect, useRef, useState } from "react";
import ValidatedNumberInput from "@/components/ValidatedNumberInput";
import { usePokerStore } from "@/store/usePokerStore";
import type {
  BlindGenerationRule,
  StructureSpec,
  TournamentConfig,
  TournamentRow,
} from "@/types/poker";
import { calculateAnte, calculateSmallBlind } from "@/utils/blindRules";
import calcSbFromBb from "@/utils/calcSbFromBb";
import downloadBlob from "@/utils/downloadBlob";
import generateBlindsGrid, {
  getNearestStandardBigBlind,
  getNextBlindValue,
} from "@/utils/generateBlindsGrid";
import reindexGrid from "@/utils/reindexGrid";
import {
  cloneStructureSpec,
  createStructureSpecFromLegacy,
  insertStructureBreak,
  insertStructureLevel,
  removeStructureBreak,
  removeStructureLevel,
} from "@/utils/structureSpec";
import {
  createTournamentStructureJson,
  parseTournamentStructureJson,
} from "@/utils/tournamentStructureJson";

interface TournamentStructureEditorProps {
  rows: TournamentRow[];
  config: TournamentConfig;
  customBlindValues: boolean;
  generationRule: BlindGenerationRule;
  structureSpec: StructureSpec;
  onSave: (
    rows: TournamentRow[],
    config: TournamentConfig,
    customBlindValues: boolean,
    generationRule: BlindGenerationRule,
    structureSpec: StructureSpec,
  ) => void;
}

export default function TournamentStructureEditor({
  rows,
  config,
  customBlindValues,
  generationRule,
  structureSpec,
  onSave,
}: TournamentStructureEditorProps) {
  const saveUserPreset = usePokerStore((state) => state.saveUserPreset);
  const [draftGrid, setDraftGrid] = useState<TournamentRow[]>(rows);
  const [draftConfig, setDraftConfig] = useState<TournamentConfig>(config);
  const [draftCustomBlindValues, setDraftCustomBlindValues] =
    useState(customBlindValues);
  const [draftGenerationRule, setDraftGenerationRule] =
    useState<BlindGenerationRule>({ ...generationRule });
  const [draftStructureSpec, setDraftStructureSpec] = useState<StructureSpec>(
    () => cloneStructureSpec(structureSpec),
  );
  const [activeMobileMenuIndex, setActiveMobileMenuIndex] = useState<
    number | null
  >(null);
  const [presetName, setPresetName] = useState("");
  const [savedPresetName, setSavedPresetName] = useState("");
  const [structureFileMessage, setStructureFileMessage] = useState<{
    kind: "info" | "success" | "error";
    text: string;
  }>({
    kind: "info",
    text: "JSON включает сетку уровней, перерывы, параметры турнира и режим блайндов.",
  });
  const structureFileInputRef = useRef<HTMLInputElement | null>(null);
  const mobileMenuFirstActionRef = useRef<HTMLButtonElement | null>(null);
  const bigBlindInputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const durationInputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const rowRemoveButtonRefs = useRef<Record<number, HTMLButtonElement | null>>(
    {},
  );
  const addLevelAtEndButtonRef = useRef<HTMLButtonElement | null>(null);
  const pendingEditorFocusRef = useRef<
    | { kind: "bigBlind"; index: number }
    | { kind: "duration"; index: number }
    | { kind: "row"; index: number }
    | { kind: "end" }
    | null
  >(null);

  useEffect(() => {
    setDraftGrid(rows.map((row) => ({ ...row })));
    setDraftConfig({ ...config });
    setDraftCustomBlindValues(customBlindValues);
    setDraftGenerationRule({ ...generationRule });
    setDraftStructureSpec(cloneStructureSpec(structureSpec));
  }, [rows, config, customBlindValues, generationRule, structureSpec]);

  useEffect(() => {
    if (activeMobileMenuIndex === null) return;

    const frameId = window.requestAnimationFrame(() => {
      mobileMenuFirstActionRef.current?.focus();
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [activeMobileMenuIndex]);

  // draftGrid changes are the signal that inserted/removed rows are ready for focus restoration.
  // biome-ignore lint/correctness/useExhaustiveDependencies: draftGrid must retrigger focus restoration after row edits.
  useEffect(() => {
    const pendingFocus = pendingEditorFocusRef.current;
    if (!pendingFocus) return;

    const frameId = window.requestAnimationFrame(() => {
      if (pendingFocus.kind === "bigBlind") {
        bigBlindInputRefs.current[pendingFocus.index]?.focus();
      } else if (pendingFocus.kind === "duration") {
        durationInputRefs.current[pendingFocus.index]?.focus();
      } else if (pendingFocus.kind === "row") {
        rowRemoveButtonRefs.current[pendingFocus.index]?.focus();
      } else {
        addLevelAtEndButtonRef.current?.focus();
      }

      pendingEditorFocusRef.current = null;
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [draftGrid]);

  useEffect(() => {
    if (!draftCustomBlindValues && draftGenerationRule.mode === "standard") {
      setDraftGrid((current) =>
        current.map((row) => {
          if (row.isBreak || typeof row.bb !== "number") return row;
          const previousBB = row.bb;
          const bb = getNearestStandardBigBlind(previousBB);
          const hasManualSB =
            row.sb !==
            calculateSmallBlind(previousBB, draftStructureSpec.rules.sb);
          const hasManualAnte =
            row.ante !== calculateAnte(previousBB, draftStructureSpec.rules);
          return {
            ...row,
            bb,
            sb: hasManualSB
              ? row.sb
              : calculateSmallBlind(bb, draftStructureSpec.rules.sb),
            ante: hasManualAnte
              ? row.ante
              : calculateAnte(bb, draftStructureSpec.rules),
          };
        }),
      );
    }
  }, [draftCustomBlindValues, draftGenerationRule.mode, draftStructureSpec.rules]);

  const recalculateFollowingBlinds = (index: number) => {
    setDraftGrid((current) => {
      const selectedRow = current[index];
      if (
        !selectedRow ||
        selectedRow.isBreak ||
        typeof selectedRow.bb !== "number"
      ) {
        return current;
      }

      let previousBB = selectedRow.bb;

      return current.map((row, rowIndex) => {
        if (
          rowIndex <= index ||
          row.isBreak ||
          typeof row.bb !== "number"
        ) {
          return row;
        }

        const previousRowBB = row.bb;
        const hasManualSB =
          row.sb !==
          calculateSmallBlind(previousRowBB, draftStructureSpec.rules.sb);
        const hasManualAnte =
          row.ante !== calculateAnte(previousRowBB, draftStructureSpec.rules);
        const bb = getNextBlindValue(previousBB, draftGenerationRule);
        previousBB = bb;

        return {
          ...row,
          bb,
          sb: hasManualSB
            ? row.sb
            : calculateSmallBlind(bb, draftStructureSpec.rules.sb),
          ante: hasManualAnte
            ? row.ante
            : calculateAnte(bb, draftStructureSpec.rules),
        };
      });
    });
  };

  const updateDraftRow = (index: number, fields: Partial<TournamentRow>) => {
    setDraftGrid((current) => {
      const updatedGrid = [...current];
      const sourceRow = updatedGrid[index];
      if (!sourceRow) return current;

      const updatedRow = { ...sourceRow, ...fields };
      if (fields.bb !== undefined && typeof fields.bb === "number") {
        const previousBB =
          typeof sourceRow.bb === "number" ? sourceRow.bb : fields.bb;
        const hasManualSB =
          sourceRow.sb !==
          calculateSmallBlind(previousBB, draftStructureSpec.rules.sb);
        const hasManualAnte =
          sourceRow.ante !== calculateAnte(previousBB, draftStructureSpec.rules);

        updatedRow.sb = hasManualSB
          ? sourceRow.sb
          : calculateSmallBlind(fields.bb, draftStructureSpec.rules.sb);
        updatedRow.ante = hasManualAnte
          ? sourceRow.ante
          : calculateAnte(fields.bb, draftStructureSpec.rules);
      }

      updatedGrid[index] = updatedRow;
      return updatedGrid;
    });
  };

  const insertDraftRow = (index: number, isBreak: boolean) => {
    pendingEditorFocusRef.current = {
      kind: isBreak ? "duration" : "bigBlind",
      index,
    };
    const levelsBefore = draftGrid
      .slice(0, index)
      .filter((row) => !row.isBreak).length;
    const breaksBefore = draftGrid
      .slice(0, index)
      .filter((row) => row.isBreak).length;
    setDraftStructureSpec((current) =>
      isBreak
        ? insertStructureBreak(
            current,
            breaksBefore,
            current.levelIds[levelsBefore - 1] ?? null,
            draftConfig.breakDuration,
          )
        : insertStructureLevel(current, levelsBefore),
    );
    setDraftGrid((current) => {
      const updatedGrid = [...current];
      const newRow: TournamentRow = isBreak
        ? {
            isBreak: true,
            levelNum: "—",
            labelText: "Перерыв",
            sb: "—",
            bb: "—",
            ante: "—",
            duration: draftConfig.breakDuration,
          }
        : {
            isBreak: false,
            levelNum: 1,
            labelText: "Уровень 1",
            sb: calcSbFromBb(draftConfig.startBB),
            bb: draftConfig.startBB,
            ante: 0,
            duration: draftConfig.levelDuration,
          };
      updatedGrid.splice(index, 0, newRow);
      return reindexGrid(updatedGrid);
    });
  };

  const removeDraftRow = (index: number) => {
    pendingEditorFocusRef.current =
      draftGrid.length > 1
        ? { kind: "row", index: Math.min(index, draftGrid.length - 2) }
        : { kind: "end" };
    const removedRow = draftGrid[index];
    const levelsBefore = draftGrid
      .slice(0, index)
      .filter((row) => !row.isBreak).length;
    if (removedRow?.isBreak) {
      const breaksBefore = draftGrid
        .slice(0, index)
        .filter((row) => row.isBreak).length;
      setDraftStructureSpec((current) =>
        removeStructureBreak(current, breaksBefore),
      );
    } else {
      setDraftStructureSpec((current) =>
        removeStructureLevel(current, levelsBefore),
      );
    }
    setDraftGrid((current) =>
      reindexGrid(current.filter((_, rowIndex) => rowIndex !== index)),
    );
  };

  const resetDraftGrid = () => {
    pendingEditorFocusRef.current = { kind: "bigBlind", index: 0 };
    const generatedRows = generateBlindsGrid(
      draftConfig,
      draftCustomBlindValues,
      draftGenerationRule,
    ).tempGrid;
    setDraftStructureSpec((current) =>
      createStructureSpecFromLegacy({
        config: draftConfig,
        customBlindValues: draftCustomBlindValues,
        generationRule: draftGenerationRule,
        rows: generatedRows,
        existingSpec: current,
      }),
    );
    setDraftGrid(generatedRows);
  };

  const buildDraftStructureSpec = () =>
    createStructureSpecFromLegacy({
      config: draftConfig,
      customBlindValues: draftCustomBlindValues,
      generationRule: draftGenerationRule,
      rows: draftGrid,
      existingSpec: draftStructureSpec,
    });

  const handleSaveUserPreset = () => {
    const trimmedName = presetName.trim();
    if (!trimmedName) return;

    saveUserPreset(
      trimmedName,
      draftGrid,
      draftConfig,
      draftCustomBlindValues,
      draftGenerationRule,
      buildDraftStructureSpec(),
    );
    setSavedPresetName(trimmedName);
    setPresetName("");
  };

  const exportStructureJson = () => {
    try {
      const file = createTournamentStructureJson({
        name: presetName.trim() || "Моя структура",
        config: draftConfig,
        customBlindValues: draftCustomBlindValues,
        generationRule: draftGenerationRule,
        structureSpec: buildDraftStructureSpec(),
        grid: draftGrid,
      });
      const json = `${JSON.stringify(file, null, 2)}\n`;
      parseTournamentStructureJson(json);
      const blob = new Blob([json], {
        type: "application/json;charset=utf-8",
      });
      const safeName =
        file.name
          .toLowerCase()
          .replace(/[^a-zа-яё0-9]+/gi, "-")
          .replace(/^-|-$/g, "") || "structure";
      const exportDate = new Date().toISOString().slice(0, 10);
      downloadBlob(blob, `raise-up-${safeName}-${exportDate}.json`);

      setStructureFileMessage({
        kind: "success",
        text: "JSON-файл подготовлен. В нём сохранены текущая сетка и параметры редактора.",
      });
    } catch (error) {
      setStructureFileMessage({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "Не удалось подготовить JSON-файл.",
      });
    }
  };

  const importStructureJson = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    try {
      if (!file.name.toLowerCase().endsWith(".json")) {
        throw new Error("Выбери файл с расширением .json.");
      }
      if (file.size > 1024 * 1024) {
        throw new Error("Файл слишком большой. Максимальный размер — 1 МБ.");
      }

      const imported = parseTournamentStructureJson(await file.text());

      setDraftConfig(imported.config);
      setDraftCustomBlindValues(imported.customBlindValues);
      setDraftGenerationRule({ ...imported.generationRule });
      setDraftStructureSpec(cloneStructureSpec(imported.structureSpec));
      setDraftGrid(imported.grid.map((row) => ({ ...row })));
      setPresetName(imported.name);
      setSavedPresetName("");
      setActiveMobileMenuIndex(null);
      setStructureFileMessage({
        kind: "success",
        text: `Загружено: ${imported.grid.filter((row) => !row.isBreak).length} уровней и ${imported.grid.filter((row) => row.isBreak).length} перерывов. Проверь сетку и нажми «Сохранить сетку для турнира».`,
      });
    } catch (error) {
      setStructureFileMessage({
        kind: "error",
        text:
          error instanceof Error
            ? error.message
            : "Не удалось прочитать JSON-файл.",
      });
    } finally {
      input.value = "";
    }
  };

  const InsertionBar = ({ index }: { index: number }) => {
    const isOpen = activeMobileMenuIndex === index;
    const positionLabel =
      index === 0
        ? "перед первым блоком"
        : index >= draftGrid.length
          ? "после последнего блока"
          : `перед ${draftGrid[index]?.labelText ?? "следующим блоком"}`;
    const menuId = `insertion-options-${index}`;

    return (
      <div className="relative z-20 -my-3 flex h-6 items-center justify-center">
        <div className="pointer-events-none absolute inset-x-4 h-[2px] bg-gradient-to-r from-transparent via-[#e94560]/30 to-transparent opacity-0 transition-opacity md:group-hover:opacity-100" />
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setActiveMobileMenuIndex(isOpen ? null : index);
          }}
          className={`inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-xs font-bold shadow transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e94560] md:hidden ${isOpen ? "rotate-45 bg-[#e94560] text-white" : "border border-gray-200 bg-white text-gray-400 navy:border-slate-800 navy:bg-[#121224]"}`}
          aria-label={`Открыть меню добавления строк ${positionLabel}`}
          aria-expanded={isOpen}
          aria-controls={isOpen ? menuId : undefined}
        >
          ＋
        </button>
        <div className="hidden items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 shadow-md transition-all md:flex md:scale-95 md:opacity-0 md:group-hover:scale-100 md:group-hover:opacity-100 md:focus-within:scale-100 md:focus-within:opacity-100 navy:border-slate-800 navy:bg-[#121224]">
          <button
            type="button"
            onClick={() => insertDraftRow(index, false)}
            aria-label={`Добавить уровень ${positionLabel}`}
            className="cursor-pointer text-[10px] font-black uppercase text-emerald-500 hover:text-emerald-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e94560]"
          >
            ➕ Уровень
          </button>
          <span className="select-none text-[10px] text-gray-300">|</span>
          <button
            type="button"
            onClick={() => insertDraftRow(index, true)}
            aria-label={`Добавить перерыв ${positionLabel}`}
            className="cursor-pointer text-[10px] font-black uppercase text-amber-500 hover:text-amber-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e94560]"
          >
            ➕ Перерыв
          </button>
        </div>
        {isOpen && (
          <fieldset
            id={menuId}
            aria-label={`Добавить блок ${positionLabel}`}
            className="absolute top-6 z-30 flex gap-4 rounded-xl border border-gray-200 bg-white px-2 py-1.5 shadow-xl navy:border-slate-800 navy:bg-[#121224]"
          >
            <legend className="sr-only">Добавить блок {positionLabel}</legend>
            <button
              ref={mobileMenuFirstActionRef}
              type="button"
              onClick={() => {
                insertDraftRow(index, false);
                setActiveMobileMenuIndex(null);
              }}
              aria-label={`Добавить уровень ${positionLabel}`}
              className="flex cursor-pointer items-center gap-1 text-xs font-bold text-emerald-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e94560]"
            >
              🟢 + Уровень
            </button>
            <span className="text-gray-200">|</span>
            <button
              type="button"
              onClick={() => {
                insertDraftRow(index, true);
                setActiveMobileMenuIndex(null);
              }}
              aria-label={`Добавить перерыв ${positionLabel}`}
              className="flex cursor-pointer items-center gap-1 text-xs font-bold text-amber-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e94560]"
            >
              🟡 + Перерыв
            </button>
          </fieldset>
        )}
      </div>
    );
  };

  return (
    <section
      data-testid="tournament-structure-editor"
      className="mt-6 border-t border-gray-100 pt-5 navy:border-slate-900/50"
    >
      <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-gray-800 navy:text-slate-100">
            Ручная настройка структуры
          </h4>
          <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
            Настраивай правило роста, количество уровней, длительность, анте и
            перерывы. Любой пересчёт выполняется только по твоей команде.
          </p>
        </div>
      </div>

      <div className="mb-4 grid min-w-0 grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3 navy:border-slate-800 navy:bg-[#0b0b14] sm:grid-cols-2 lg:grid-cols-4">
        <label className="min-w-0">
          <span className="mb-1 block text-[11px] font-bold uppercase text-gray-500 navy:text-slate-400">
            Правило роста ББ
          </span>
          <select
            value={draftGenerationRule.mode}
            onChange={(event) => {
              const mode = event.target.value as BlindGenerationRule["mode"];
              setDraftGenerationRule((current) => ({
                ...current,
                mode,
                value:
                  mode === "multiplier"
                    ? 1.5
                    : mode === "increment" || mode === "percentage"
                      ? 50
                      : current.value,
              }));
              if (mode !== "standard") setDraftCustomBlindValues(true);
            }}
            className="w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-xs text-gray-900 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-100"
          >
            <option value="standard">Стандартная лестница</option>
            <option value="increment">Фиксированный шаг</option>
            <option value="percentage">Рост в процентах</option>
            <option value="multiplier">Множитель</option>
          </select>
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-[11px] font-bold uppercase text-gray-500 navy:text-slate-400">
            {draftGenerationRule.mode === "increment"
              ? "Добавлять к ББ"
              : draftGenerationRule.mode === "percentage"
                ? "Рост, %"
                : draftGenerationRule.mode === "multiplier"
                  ? "Умножать на"
                  : "Параметр роста"}
          </span>
          <input
            type="number"
            min={draftGenerationRule.mode === "multiplier" ? 1.01 : 1}
            step={draftGenerationRule.mode === "multiplier" ? 0.05 : 1}
            disabled={draftGenerationRule.mode === "standard"}
            value={draftGenerationRule.value}
            onChange={(event) =>
              setDraftGenerationRule((current) => ({
                ...current,
                value: Math.max(
                  current.mode === "multiplier" ? 1.01 : 1,
                  Number(event.target.value) || 1,
                ),
              }))
            }
            className="w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-xs text-gray-900 disabled:opacity-40 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-100"
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-[11px] font-bold uppercase text-gray-500 navy:text-slate-400">
            Игровых уровней
          </span>
          <input
            type="number"
            min={1}
            max={100}
            step={1}
            value={draftGenerationRule.levelCount}
            onChange={(event) =>
              setDraftGenerationRule((current) => ({
                ...current,
                levelCount: Math.max(
                  1,
                  Math.min(100, Math.floor(Number(event.target.value) || 1)),
                ),
              }))
            }
            className="w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-xs text-gray-900 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-100"
          />
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-[11px] font-bold uppercase text-gray-500 navy:text-slate-400">
            Округлять до
          </span>
          <input
            type="number"
            min={1}
            step={1}
            value={draftGenerationRule.roundTo}
            onChange={(event) =>
              setDraftGenerationRule((current) => ({
                ...current,
                roundTo: Math.max(
                  1,
                  Math.floor(Number(event.target.value) || 1),
                ),
              }))
            }
            className="w-full rounded-lg border border-gray-300 bg-white px-2 py-2 text-xs text-gray-900 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-100"
          />
        </label>
        <div className="sm:col-span-2 lg:col-span-4">
          <button
            type="button"
            onClick={resetDraftGrid}
            className="w-full rounded-lg bg-[#e94560] px-3 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#d63b55]"
          >
            Сформировать сетку по выбранному правилу
          </button>
          <p className="mt-2 text-[11px] text-gray-500 navy:text-slate-400">
            Сетка пересоздаётся только по нажатию кнопки. Ручные изменения не
            пересчитываются автоматически.
          </p>
        </div>
      </div>

      <label className="mb-3 flex cursor-pointer items-center gap-2 text-xs font-semibold text-gray-600 navy:text-slate-300">
        <input
          type="checkbox"
          checked={draftCustomBlindValues}
          onChange={(event) => {
            setDraftCustomBlindValues(event.target.checked);
            if (!event.target.checked) {
              setDraftGenerationRule((current) => ({
                ...current,
                mode: "standard",
              }));
            }
          }}
          className="h-4 w-4 accent-[#e94560]"
        />
        Разрешить нестандартные значения блайндов
      </label>

      <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-500 navy:border-slate-900/50 navy:bg-[#0b0b14]/40">
        <span>
          Всего блоков:{" "}
          <strong className="text-gray-900 navy:text-slate-100">
            {draftGrid.length}
          </strong>
        </span>
        <span>
          {draftCustomBlindValues
            ? "Нестандартные значения"
            : "Стандартная сетка"}
        </span>
      </div>

      <div
        data-testid="tournament-structure-list"
        className="max-h-[500px] min-w-0 space-y-1 overflow-x-hidden overflow-y-auto overscroll-contain rounded-xl border border-gray-100 bg-gray-50/50 p-2 navy:border-slate-900/50 navy:bg-[#0b0b14]/20 sm:p-3 lg:p-4"
      >
        <InsertionBar index={0} />
        {draftGrid.map((row, index) => {
          const breakNumber = row.isBreak
            ? draftGrid
                .slice(0, index + 1)
                .filter((draftRow) => draftRow.isBreak).length
            : null;
          const durationControlLabel = row.isBreak
            ? `Длительность, Перерыв ${breakNumber}`
            : `Длительность, ${row.labelText}`;
          const removeControlLabel = row.isBreak
            ? `Удалить перерыв ${breakNumber}`
            : `Удалить строку ${row.labelText}`;

          return (
            <div
              key={
                row.isBreak
                  ? `break-${draftGrid.slice(0, index + 1).filter((item) => item.isBreak).length}`
                  : `level-${row.levelNum}`
              }
              data-testid="tournament-structure-row"
              data-row-kind={row.isBreak ? "break" : "level"}
              className="group space-y-1"
            >
              <div
                className={`grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-3 rounded-xl border p-3 transition-colors ${row.isBreak ? "border-amber-500/20 bg-amber-500/5 text-amber-500" : "border-gray-200 bg-white navy:border-slate-850 navy:bg-[#0b0b14]"}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="max-w-full truncate rounded-md bg-gray-100 px-2 py-1 text-xs font-black uppercase text-gray-700 navy:bg-slate-900 navy:text-slate-300">
                    {row.labelText}
                  </span>
                </div>

                <button
                  ref={(element) => {
                    rowRemoveButtonRefs.current[index] = element;
                  }}
                  type="button"
                  onClick={() => removeDraftRow(index)}
                  className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent bg-gray-100 text-xs font-bold text-gray-400 transition-all hover:border-red-500/20 hover:text-[#e94560] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e94560] navy:bg-slate-900"
                  title="Удалить эту строку"
                  aria-label={removeControlLabel}
                >
                  ✕
                </button>

                {row.isBreak ? (
                  <div className="col-span-2 grid min-w-0 grid-cols-1 items-end gap-3 sm:grid-cols-2">
                    <div className="flex min-h-9 min-w-0 items-center rounded-md bg-amber-500/10 px-3 text-xs font-bold uppercase tracking-wider text-amber-500/80">
                      ☕ Перерыв
                    </div>
                    <div className="min-w-0">
                      <span className="mb-1 block text-[11px] font-bold uppercase text-gray-400">
                        Мин:
                      </span>
                      <ValidatedNumberInput
                        inputRef={(element) => {
                          durationInputRefs.current[index] = element;
                        }}
                        controlLabel={durationControlLabel}
                        value={row.duration}
                        min={1}
                        onChange={(duration) =>
                          updateDraftRow(index, { duration })
                        }
                        className="w-14 rounded-md border border-gray-200 bg-gray-50 py-1 text-center text-xs text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-800 navy:bg-slate-900 navy:text-slate-100"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="col-span-2 grid min-w-0 grid-cols-1 gap-x-3 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="min-w-0">
                      <span className="mb-1 block text-[11px] font-bold uppercase text-gray-400">
                        ББ:
                      </span>
                      <ValidatedNumberInput
                        inputRef={(element) => {
                          bigBlindInputRefs.current[index] = element;
                        }}
                        controlLabel={`Большой блайнд, ${row.labelText}`}
                        value={Number(row.bb)}
                        min={draftCustomBlindValues ? 1 : 2}
                        blindScale
                        customValues={draftCustomBlindValues}
                        onChange={(bb) => updateDraftRow(index, { bb })}
                        className="w-16 rounded-md border border-gray-200 bg-gray-50 py-1 text-center text-xs font-extrabold text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-800 navy:bg-slate-900 navy:text-slate-100"
                      />
                    </div>

                    <div className="min-w-0">
                      <span className="mb-1 block text-[11px] font-bold uppercase text-gray-400">
                        МБ:
                      </span>
                      <ValidatedNumberInput
                        controlLabel={`Малый блайнд, ${row.labelText}`}
                        value={Number(row.sb)}
                        min={0.5}
                        step={0.5}
                        allowDecimal
                        onChange={(sb) => updateDraftRow(index, { sb })}
                        className="w-16 rounded-md border border-gray-200 bg-gray-50 py-1 text-center text-xs text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-800 navy:bg-slate-900 navy:text-slate-100"
                      />
                    </div>

                    <div className="min-w-0">
                      <span className="mb-1 block text-[11px] font-bold uppercase text-gray-400">
                        {draftConfig.anteMode === "bb" ? "BB Ante:" : "Анте:"}
                      </span>
                      <ValidatedNumberInput
                        controlLabel={`Анте, ${row.labelText}`}
                        value={Number(row.ante)}
                        min={0}
                        disabled={!draftConfig.useAnte}
                        onChange={(ante) => updateDraftRow(index, { ante })}
                        className="w-14 rounded-md border border-gray-200 bg-gray-50 py-1 text-center text-xs text-gray-900 outline-none focus:border-amber-500 disabled:cursor-not-allowed disabled:opacity-30 navy:border-slate-800 navy:bg-slate-900 navy:text-slate-100"
                      />
                    </div>

                    <div className="min-w-0">
                      <span className="mb-1 block text-[11px] font-bold uppercase text-gray-400">
                        Мин:
                      </span>
                      <ValidatedNumberInput
                        inputRef={(element) => {
                          durationInputRefs.current[index] = element;
                        }}
                        controlLabel={durationControlLabel}
                        value={row.duration}
                        min={1}
                        onChange={(duration) =>
                          updateDraftRow(index, { duration })
                        }
                        className="w-14 rounded-md border border-gray-200 bg-gray-50 py-1 text-center text-xs text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-800 navy:bg-slate-900 navy:text-slate-100"
                      />
                    </div>

                    <div className="col-span-1 flex justify-start sm:col-span-2 lg:col-span-4 lg:justify-end">
                      <button
                        type="button"
                        disabled={
                          !draftGrid
                            .slice(index + 1)
                            .some((nextRow) => !nextRow.isBreak)
                        }
                        onClick={() => recalculateFollowingBlinds(index)}
                        aria-label={`Пересчитать ниже: последующие ББ, начиная с ${row.labelText}`}
                        title={
                          draftCustomBlindValues
                            ? "Пересчитать последующие ББ с шагом 1"
                            : "Пересчитать последующие ББ по стандартной сетке"
                        }
                        className="min-h-8 w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-1 text-[10px] font-bold text-gray-500 transition-colors hover:border-[#e94560] hover:text-[#e94560] disabled:cursor-not-allowed disabled:opacity-30 navy:border-slate-800 navy:bg-slate-900 navy:text-slate-400 sm:w-auto"
                      >
                        Пересчитать ниже
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <InsertionBar index={index + 1} />
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <button
          ref={addLevelAtEndButtonRef}
          type="button"
          onClick={() => insertDraftRow(draftGrid.length, false)}
          className="flex-1 cursor-pointer rounded-xl border border-gray-300 bg-gray-100 py-3 text-xs font-bold uppercase tracking-wider text-gray-700 transition-all hover:border-emerald-500 hover:text-emerald-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e94560] navy:border-slate-800 navy:bg-slate-900 navy:text-slate-300"
        >
          ➕ Уровень в конец списка
        </button>
        <button
          type="button"
          onClick={() => insertDraftRow(draftGrid.length, true)}
          className="flex-1 cursor-pointer rounded-xl border border-gray-300 bg-gray-100 py-3 text-xs font-bold uppercase tracking-wider text-gray-700 transition-all hover:border-amber-500 hover:text-amber-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e94560] navy:border-slate-800 navy:bg-slate-900 navy:text-slate-300"
        >
          ➕ Перерыв в конец списка
        </button>
      </div>

      <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-3 navy:border-slate-800 navy:bg-[#0b0b14]">
        <h5 className="text-xs font-bold uppercase tracking-wider text-gray-600 navy:text-slate-300">
          Перенос структуры
        </h5>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={exportStructureJson}
            disabled={draftGrid.length === 0 || draftGrid.length > 200}
            className="min-h-10 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-700 transition-colors hover:border-[#e94560] hover:text-[#e94560] disabled:cursor-not-allowed disabled:opacity-40 navy:border-slate-700 navy:bg-[#121224] navy:text-slate-200"
          >
            ↓ Скачать JSON
          </button>
          <button
            type="button"
            onClick={() => structureFileInputRef.current?.click()}
            className="min-h-10 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-700 transition-colors hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700 navy:bg-[#121224] navy:text-slate-200"
          >
            ↑ Загрузить JSON
          </button>
        </div>
        <input
          ref={structureFileInputRef}
          data-testid="tournament-structure-json-input"
          type="file"
          accept=".json,application/json"
          aria-label="Файл JSON структуры турнира"
          onChange={importStructureJson}
          className="sr-only"
          tabIndex={-1}
        />
        <p
          data-testid="tournament-structure-json-status"
          role={
            structureFileMessage.kind === "info"
              ? undefined
              : structureFileMessage.kind === "error"
                ? "alert"
                : "status"
          }
          aria-live="polite"
          className={`mt-3 min-h-16 text-xs leading-relaxed ${
            structureFileMessage.kind === "error"
              ? "text-red-600 navy:text-red-400"
              : structureFileMessage.kind === "success"
                ? "text-emerald-700 navy:text-emerald-400"
                : "text-gray-500 navy:text-slate-400"
          }`}
        >
          {structureFileMessage.text}
        </p>
        <p className="text-[11px] leading-relaxed text-gray-500 navy:text-slate-500">
          Импорт заменит черновик сетки и параметры редактора. Для применения
          нажми «Сохранить сетку для турнира».
        </p>
      </div>

      <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-3 navy:border-slate-800 navy:bg-[#0b0b14]">
        <label
          htmlFor="userPresetName"
          className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-500 navy:text-slate-400"
        >
          Сохранить структуру в «Мои структуры»
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="userPresetName"
            type="text"
            value={presetName}
            maxLength={50}
            onChange={(event) => {
              setPresetName(event.target.value);
              setSavedPresetName("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") handleSaveUserPreset();
            }}
            placeholder="Название структуры"
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-[#121224] navy:text-slate-100"
          />
          <button
            type="button"
            onClick={handleSaveUserPreset}
            disabled={!presetName.trim()}
            className="rounded-lg border border-[#e94560] px-4 py-2 text-xs font-bold text-[#e94560] transition-colors hover:bg-[#e94560] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Сохранить пресет
          </button>
        </div>
        <p className="mt-2 text-[11px] text-gray-500 navy:text-slate-500">
          Сохраняется копия всей структуры вместе с параметрами турнира. Текущий
          таймер не изменяется.
        </p>
        {savedPresetName && (
          <output className="mt-2 block text-xs font-semibold text-emerald-600 navy:text-emerald-400">
            Структура «{savedPresetName}» сохранена.
          </output>
        )}
      </div>

      <button
        type="button"
        onClick={() =>
          onSave(
            draftGrid,
            draftConfig,
            draftCustomBlindValues,
            draftGenerationRule,
            buildDraftStructureSpec(),
          )
        }
        className="mt-4 w-full cursor-pointer rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-emerald-500"
      >
        💾 Сохранить сетку для турнира
      </button>
    </section>
  );
}
