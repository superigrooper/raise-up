"use client";

import { useEffect, useState } from "react";
import { calculateBringInAmount, isHorseStudGame } from "@/db/horseGames";
import ValidatedNumberInput from "@/components/ValidatedNumberInput";
import { usePokerStore } from "@/store/usePokerStore";
import type { TournamentRow } from "@/types/poker";
import calcSbFromBb from "@/utils/calcSbFromBb";
import generateBlindsGrid from "@/utils/generateBlindsGrid";
import reindexGrid from "@/utils/reindexGrid";

interface TournamentStructureEditorProps {
  onSaved: () => void;
}

export default function TournamentStructureEditor({
  onSaved,
}: TournamentStructureEditorProps) {
  const { grid, config, saveCustomGrid } = usePokerStore();
  const [draftGrid, setDraftGrid] = useState<TournamentRow[]>(grid);
  const [activeMobileMenuIndex, setActiveMobileMenuIndex] = useState<number | null>(null);

  useEffect(() => {
    setDraftGrid(grid.map((row) => ({ ...row })));
  }, [grid]);

  const updateDraftRow = (index: number, fields: Partial<TournamentRow>) => {
    setDraftGrid((current) => {
      const updatedGrid = [...current];
      const sourceRow = updatedGrid[index];
      if (!sourceRow) return current;

      const updatedRow = { ...sourceRow, ...fields };
      if (fields.bb !== undefined && typeof fields.bb === "number") {
        const newBigBet = fields.bb;
        updatedRow.sb = calcSbFromBb(newBigBet);

        if (config.format === "horse" && sourceRow.blindLevelNum !== undefined) {
          return updatedGrid.map((row) => {
            if (row.isBreak || row.blindLevelNum !== sourceRow.blindLevelNum) {
              return row;
            }
            const newSmallBet = calcSbFromBb(newBigBet);
            if (isHorseStudGame(row.horseGame) && !row.bringInIsCustom) {
              return {
                ...row,
                bb: newBigBet,
                sb: newSmallBet,
                bringIn: calculateBringInAmount(newSmallBet, config.bringInPercent),
                bringInIsCustom: false,
              };
            }
            if (isHorseStudGame(row.horseGame) && row.bringIn !== undefined) {
              return {
                ...row,
                bb: newBigBet,
                sb: newSmallBet,
                bringIn: Math.min(
                  row.bringIn,
                  Math.max(1, newSmallBet - 1),
                ),
              };
            }
            return { ...row, bb: newBigBet, sb: newSmallBet };
          });
        }
      }

      updatedGrid[index] = updatedRow;
      return updatedGrid;
    });
  };

  const insertDraftRow = (index: number, isBreak: boolean) => {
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
            duration: config.breakDuration,
          }
        : {
            isBreak: false,
            levelNum: 1,
            labelText: "Уровень 1",
            sb: config.format === "horse" ? config.startBB : calcSbFromBb(config.startBB),
            bb: config.format === "horse" ? config.startBB * 2 : config.startBB,
            ante: 0,
            duration: config.levelDuration,
          };
      updatedGrid.splice(index, 0, newRow);
      return reindexGrid(
        updatedGrid,
        config.horseCyclesPerBlindLevel,
        config.bringInPercent,
      );
    });
  };

  const removeDraftRow = (index: number) => {
    setDraftGrid((current) =>
      reindexGrid(
        current.filter((_, rowIndex) => rowIndex !== index),
        config.horseCyclesPerBlindLevel,
        config.bringInPercent,
      ),
    );
  };

  const resetDraftGrid = () => {
    setDraftGrid(generateBlindsGrid(config).tempGrid);
  };

  const InsertionBar = ({ index }: { index: number }) => {
    const isOpen = activeMobileMenuIndex === index;

    return (
      <div className="relative z-20 -my-3 flex h-6 items-center justify-center">
        <div className="pointer-events-none absolute inset-x-4 h-[2px] bg-gradient-to-r from-transparent via-[#e94560]/30 to-transparent opacity-0 transition-opacity md:group-hover:opacity-100" />
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            setActiveMobileMenuIndex(isOpen ? null : index);
          }}
          className={`h-5 w-5 cursor-pointer items-center justify-center rounded-full text-xs font-bold shadow transition-all md:hidden ${isOpen ? "rotate-45 bg-[#e94560] text-white" : "border border-gray-200 bg-white text-gray-400 navy:border-slate-800 navy:bg-[#121224]"}`}
          aria-label="Добавить строку"
        >
          ＋
        </button>
        <div className="hidden items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 shadow-md transition-all md:flex md:scale-95 md:opacity-0 md:group-hover:scale-100 md:group-hover:opacity-100 navy:border-slate-800 navy:bg-[#121224]">
          <button
            type="button"
            onClick={() => insertDraftRow(index, false)}
            className="cursor-pointer text-[10px] font-black uppercase text-emerald-500 hover:text-emerald-400"
          >
            ➕ Уровень
          </button>
          <span className="select-none text-[10px] text-gray-300">|</span>
          <button
            type="button"
            onClick={() => insertDraftRow(index, true)}
            className="cursor-pointer text-[10px] font-black uppercase text-amber-500 hover:text-amber-400"
          >
            ➕ Перерыв
          </button>
        </div>
        {isOpen && (
          <div className="absolute top-6 z-30 flex gap-4 rounded-xl border border-gray-200 bg-white px-2 py-1.5 shadow-xl navy:border-slate-800 navy:bg-[#121224]">
            <button
              type="button"
              onClick={() => {
                insertDraftRow(index, false);
                setActiveMobileMenuIndex(null);
              }}
              className="flex cursor-pointer items-center gap-1 text-xs font-bold text-emerald-500"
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
              className="flex cursor-pointer items-center gap-1 text-xs font-bold text-amber-500"
            >
              🟡 + Перерыв
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <section className="mt-6 border-t border-gray-100 pt-5 navy:border-slate-900/50">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-gray-800 navy:text-slate-100">
            Ручная настройка структуры
          </h4>
          <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
            Настрой длительность отдельных уровней, лимиты и перерывы.
          </p>
        </div>
        <button
          type="button"
          onClick={resetDraftGrid}
          className="cursor-pointer rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold text-gray-500 transition-colors hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700"
          title="Сформировать таблицу заново по параметрам выше"
        >
          ↻ Сбросить к расчётной структуре
        </button>
      </div>

      <div className="mb-3 flex justify-between rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-500 navy:border-slate-900/50 navy:bg-[#0b0b14]/40">
        <span>
          Всего блоков:{" "}
          <strong className="text-gray-900 navy:text-slate-100">{draftGrid.length}</strong>
        </span>
        <span>{config.format === "horse" ? "H.O.R.S.E. · Fixed Limit" : "Обычная структура"}</span>
      </div>

      <main className="max-h-[500px] space-y-1 overflow-y-auto rounded-xl border border-gray-100 bg-gray-50/50 p-4 navy:border-slate-900/50 navy:bg-[#0b0b14]/20">
        <InsertionBar index={0} />
        {draftGrid.map((row, index) => {
          const previousRow = draftGrid[index - 1];
          const startsBlindLevel =
            config.format === "horse" &&
            !row.isBreak &&
            row.blindLevelNum !== previousRow?.blindLevelNum;
          const gameRowsBefore = row.isBreak
            ? 0
            : draftGrid
                .slice(0, index)
                .filter(
                  (item) =>
                    !item.isBreak && item.blindLevelNum === row.blindLevelNum,
                ).length;
          const startsCycle =
            config.format === "horse" && !row.isBreak && gameRowsBefore % 5 === 0;
          const bringIn =
            config.format === "horse" &&
            isHorseStudGame(row.horseGame) &&
            typeof row.sb === "number"
              ? row.bringInIsCustom
                ? row.bringIn ?? calculateBringInAmount(row.sb, config.bringInPercent)
                : calculateBringInAmount(row.sb, config.bringInPercent)
              : null;

          return (
            <div key={index} className="group space-y-1">
              {startsBlindLevel && (
                <div className="mb-2 mt-3 rounded-lg border border-violet-500/25 bg-violet-500/10 px-3 py-2 text-xs font-bold text-violet-600 navy:text-violet-300">
                  Уровень блайндов {row.blindLevelNum}
                  <span className="ml-3 font-semibold text-gray-500 navy:text-slate-400">
                    Small Bet {row.sb} / Big Bet {row.bb}
                  </span>
                </div>
              )}
              {startsCycle && (
                <div className="px-2 pt-1 text-[10px] font-black uppercase tracking-wider text-gray-400 navy:text-slate-500">
                  Круг {Math.floor(gameRowsBefore / 5) + 1} · H → O → R → S → E
                </div>
              )}
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 transition-colors lg:flex-nowrap ${row.isBreak ? "border-amber-500/20 bg-amber-500/5 text-amber-500" : "border-gray-200 bg-white navy:border-slate-850 navy:bg-[#0b0b14]"}`}
              >
                <div className="flex min-w-[100px] items-center gap-2">
                  <span className="truncate rounded-md bg-gray-100 px-2 py-1 text-xs font-black uppercase text-gray-700 navy:bg-slate-900 navy:text-slate-300">
                    {row.labelText}
                  </span>
                </div>

                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-start gap-2 lg:flex-nowrap lg:justify-end xl:gap-3">
                  {row.isBreak ? (
                    <div className="flex-1 text-xs font-bold uppercase tracking-wider text-amber-500/80">
                      ☕ Перерыв
                    </div>
                  ) : (
                    <>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="whitespace-nowrap text-[11px] font-bold uppercase text-gray-400">
                          {config.format === "horse" ? "Big Bet:" : "ББ:"}
                        </span>
                        <ValidatedNumberInput
                          value={Number(row.bb)}
                          min={1}
                          onChange={(bb) => updateDraftRow(index, { bb })}
                          className="w-20 rounded-md border border-gray-200 bg-gray-50 py-1 text-center text-xs font-extrabold text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-800 navy:bg-slate-900 navy:text-slate-100"
                        />
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="whitespace-nowrap text-[11px] font-bold uppercase text-gray-400">
                          {config.format === "horse" ? "Small Bet:" : "МБ:"}
                        </span>
                        <span className="w-14 text-center font-mono text-xs font-bold text-gray-400">
                          ({row.sb})
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="whitespace-nowrap text-[11px] font-bold uppercase text-gray-400">
                          {config.anteMode === "bb" ? "BB Ante:" : "Анте:"}
                        </span>
                        <ValidatedNumberInput
                          value={Number(row.ante)}
                          min={0}
                          disabled={!config.useAnte}
                          onChange={(ante) => updateDraftRow(index, { ante })}
                          className="w-16 rounded-md border border-gray-200 bg-gray-50 py-1 text-center text-xs text-gray-900 outline-none focus:border-amber-500 disabled:cursor-not-allowed disabled:opacity-30 navy:border-slate-800 navy:bg-slate-900 navy:text-slate-100"
                        />
                      </div>
                    </>
                  )}

                  {bringIn !== null && (
                    <div className="flex shrink-0 items-center gap-1.5 rounded-md bg-violet-500/5 px-2 py-1">
                      <span className="whitespace-nowrap text-[11px] font-bold uppercase text-violet-500">
                        Bring-in:
                      </span>
                      <ValidatedNumberInput
                        value={bringIn}
                        min={1}
                        max={Math.max(1, Number(row.sb) - 1)}
                        onChange={(value) =>
                          updateDraftRow(index, {
                            bringIn: value,
                            bringInIsCustom: true,
                          })
                        }
                        className="w-16 rounded-md border border-violet-500/20 bg-white py-1 text-center text-xs font-extrabold text-violet-700 outline-none focus:border-violet-500 navy:border-slate-800 navy:bg-slate-900 navy:text-violet-200"
                      />
                    </div>
                  )}
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="whitespace-nowrap text-[11px] font-bold uppercase text-gray-400">Мин:</span>
                    <ValidatedNumberInput
                      value={row.duration}
                      min={1}
                      onChange={(duration) => updateDraftRow(index, { duration })}
                      className="w-14 rounded-md border border-gray-200 bg-gray-50 py-1 text-center text-xs text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-800 navy:bg-slate-900 navy:text-slate-100"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removeDraftRow(index)}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-transparent bg-gray-100 text-xs font-bold text-gray-400 transition-all hover:border-red-500/20 hover:text-[#e94560] navy:bg-slate-900"
                  title="Удалить эту строку"
                  aria-label={`Удалить строку ${row.labelText}`}
                >
                  ✕
                </button>
              </div>
              <InsertionBar index={index + 1} />
            </div>
          );
        })}
      </main>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => insertDraftRow(draftGrid.length, false)}
          className="flex-1 cursor-pointer rounded-xl border border-gray-300 bg-gray-100 py-3 text-xs font-bold uppercase tracking-wider text-gray-700 transition-all hover:border-emerald-500 hover:text-emerald-500 navy:border-slate-800 navy:bg-slate-900 navy:text-slate-300"
        >
          ➕ Уровень в конец списка
        </button>
        <button
          type="button"
          onClick={() => insertDraftRow(draftGrid.length, true)}
          className="flex-1 cursor-pointer rounded-xl border border-gray-300 bg-gray-100 py-3 text-xs font-bold uppercase tracking-wider text-gray-700 transition-all hover:border-amber-500 hover:text-amber-500 navy:border-slate-800 navy:bg-slate-900 navy:text-slate-300"
        >
          ➕ Перерыв в конец списка
        </button>
      </div>

      <button
        type="button"
        onClick={() => {
          saveCustomGrid(draftGrid);
          onSaved();
        }}
        className="mt-4 w-full cursor-pointer rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-emerald-500"
      >
        💾 Сохранить ручную структуру
      </button>
    </section>
  );
}
