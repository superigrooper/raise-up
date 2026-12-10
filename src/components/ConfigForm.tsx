"use client";

import { usePokerStore } from "@/store/usePokerStore";
import type { TournamentConfig } from "@/types/poker";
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
    activePresetId,
    selectPreset,
  } = usePokerStore();

  const handleChange = <K extends keyof TournamentConfig>(
    key: K,
    value: TournamentConfig[K],
  ) => {
    setConfigValue(key, value);
  };

  const handleApply = () => {
    buildTournament();
    onClose();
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
    return (
      <section className="w-full rounded-xl border border-gray-200 bg-white p-5 shadow-lg navy:border-slate-800 navy:bg-[#121224]">
        {panelHeader}
        <p className="mb-5 text-xs text-gray-500 navy:text-slate-400">
          Выбери пресет классического турнира.
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {presets.map((preset) => {
            const isActive = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  selectPreset(preset.id);
                  onClose();
                }}
                aria-pressed={isActive}
                className={`min-h-16 rounded-lg border px-3 py-3 text-xs font-bold transition-all ${isActive ? "border-[#e94560] bg-[#e94560] text-white shadow-md" : "border-gray-200 bg-gray-50 text-gray-600 hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-800 navy:bg-[#0b0b14] navy:text-slate-300"}`}
              >
                {preset.name.trim()}
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section className="w-full rounded-xl border border-gray-200 bg-white p-5 shadow-lg navy:border-slate-800 navy:bg-[#121224]">
      {panelHeader}

      <div className="mb-4 border-t border-gray-100 pt-4 navy:border-slate-900/50">
        <div className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400 navy:text-slate-500">
          Основные параметры
        </div>

        <div className="space-y-3.5">
          <NumberField
            id="startBB"
            label="Стартовый ББ:"
            value={config.startBB}
            min={1}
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
            <label htmlFor="useAnte" className="text-sm font-medium text-gray-600 navy:text-slate-400">
              Использовать анте:
            </label>
            <input
              id="useAnte"
              type="checkbox"
              checked={config.useAnte}
              onChange={(event) => handleChange("useAnte", event.target.checked)}
              className="h-5 w-5 cursor-pointer accent-[#e94560]"
            />
          </div>

          {config.useAnte && (
            <>
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="anteMode" className="text-sm font-medium text-gray-600 navy:text-slate-400">
                  Режим анте:
                </label>
                <select
                  id="anteMode"
                  value={config.anteMode}
                  onChange={(event) =>
                    handleChange("anteMode", event.target.value as TournamentConfig["anteMode"])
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
                min={1}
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
          Применение параметров пересоздаст расписание и сбросит таймер к первому блоку.
          Ручные изменения структуры сохраняются отдельной кнопкой ниже.
        </p>
      </div>

      <TournamentStructureEditor onSaved={onClose} />
    </section>
  );
}
