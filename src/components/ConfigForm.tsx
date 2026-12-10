"use client";

import { usePokerStore } from "@/store/usePokerStore";
import { TournamentConfig } from "@/types/poker";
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

  const standardPresets = presets.filter(
    (preset) => preset.config.format === "standard",
  );
  const horsePresets = presets.filter(
    (preset) => preset.config.format === "horse",
  );

  const handleChange = <K extends keyof TournamentConfig>(
    key: K,
    value: TournamentConfig[K],
  ) => {
    setConfigValue(key, value);
  };

  const handleFormatChange = (format: TournamentConfig["format"]) => {
    if (format === config.format) return;
    handleChange("format", format);
    // Changing the game format changes the schedule itself, so regenerate it now.
    buildTournament();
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
          Выбери пресет нужного формата. Формат турнира переключится автоматически.
        </p>

        {[
          { title: "Обычный турнир", items: standardPresets },
          { title: "H.O.R.S.E.", items: horsePresets },
        ].map((group) => (
          <div key={group.title} className="mb-6 last:mb-0">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400 navy:text-slate-500">
              {group.title}
            </h4>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {group.items.map((preset) => {
                const isActive =
                  activePresetId === preset.id &&
                  config.format === preset.config.format;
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
          </div>
        ))}
      </section>
    );
  }

  return (
    <section className="w-full rounded-xl border border-gray-200 bg-white p-5 shadow-lg navy:border-slate-800 navy:bg-[#121224]">
      {panelHeader}

      <div className="mb-5">
        <div className="text-xs font-bold uppercase tracking-wider text-gray-400 navy:text-slate-500">
          Формат турнира
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1 navy:bg-[#0b0b14]">
          <button
            type="button"
            onClick={() => handleFormatChange("standard")}
            aria-pressed={config.format === "standard"}
            className={`rounded-lg px-3 py-2.5 text-sm font-bold transition-all ${config.format === "standard" ? "bg-white text-[#e94560] shadow-sm navy:bg-[#202035]" : "text-gray-500 hover:text-gray-800 navy:text-slate-400 navy:hover:text-slate-100"}`}
          >
            Обычный турнир
          </button>
          <button
            type="button"
            onClick={() => handleFormatChange("horse")}
            aria-pressed={config.format === "horse"}
            className={`rounded-lg px-3 py-2.5 text-sm font-bold transition-all ${config.format === "horse" ? "bg-white text-violet-600 shadow-sm navy:bg-[#202035] navy:text-violet-300" : "text-gray-500 hover:text-gray-800 navy:text-slate-400 navy:hover:text-slate-100"}`}
          >
            H.O.R.S.E.
          </button>
        </div>
      </div>

      <div className="mb-4 border-t border-gray-100 pt-4 navy:border-slate-900/50">
        <div className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400 navy:text-slate-500">
          Основные параметры
        </div>

        {config.format === "horse" && (
          <div className="mb-4 space-y-2 rounded-lg border border-violet-500/20 bg-violet-500/5 p-3">
            <NumberField
              id="horseCyclesPerBlindLevel"
              label="Кругов H.O.R.S.E. на уровне блайндов:"
              value={config.horseCyclesPerBlindLevel}
              min={1}
              onChange={(value) => handleChange("horseCyclesPerBlindLevel", value)}
            />
            <p className="text-xs leading-relaxed text-gray-500 navy:text-slate-400">
              Один круг — H → O → R → S → E. Все дисциплины проходят на одинаковых
              Small Bet / Big Bet; лимиты повышаются после выбранного числа полных кругов.
            </p>
            <NumberField
              id="bringInPercent"
              label="Bring-in (% от Small Bet):"
              value={config.bringInPercent}
              min={1}
              max={99}
              onChange={(value) => handleChange("bringInPercent", value)}
            />
            <p className="text-xs leading-relaxed text-gray-500 navy:text-slate-400">
              Применяется только к Razz, Seven Card Stud и Stud Hi-Lo. По умолчанию —
              половина Small Bet; настрой значение под структуру турнира.
            </p>
          </div>
        )}

        <div className="space-y-3.5">
          <NumberField
            id="startBB"
            label={config.format === "horse" ? "Стартовый Small Bet:" : "Стартовый ББ:"}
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
                  <option value="bb">
                    {config.format === "horse" ? "Big Bet Ante (1 Big Bet)" : "BB Ante (1 ББ)"}
                  </option>
                </select>
              </div>

              <NumberField
                id="anteStartBB"
                label={config.format === "horse" ? "Анте начиная с Small Bet ≥:" : "Анте начиная с ББ ≥:"}
                value={config.anteStartBB}
                min={1}
                onChange={(value) => handleChange("anteStartBB", value)}
              />
            </>
          )}

          <NumberField
            id="breakEvery"
            label={config.format === "horse" ? "Перерыв каждые (ур. блайндов):" : "Перерыв каждые (ур):"}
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
