"use client";

import { useCallback, useEffect, useRef } from "react";
import { useTimer } from "@/hooks/useTimer";
import { useWakeLock } from "@/hooks/useWakeLock";
import { usePokerStore } from "@/store/usePokerStore";
import { ThemeSelector } from "@/components/ThemeSelector";

interface TimerDisplayProps {
  isTheaterMode: boolean;
  onToggleTheater: () => void;
  isTvMode: boolean;
  onToggleTv: () => void;
  onExitTvMode: () => void;
}

export function TimerDisplay({
  isTheaterMode,
  onToggleTheater,
  isTvMode,
  onToggleTv,
  onExitTvMode,
}: TimerDisplayProps) {
  // Единый AudioContext на компонент — браузеры лимитируют количество
  // контекстов, а создание нового на каждый сигнал ненадёжно и течёт.
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioCtx = useCallback((): AudioContext | null => {
    if (typeof window === "undefined") return null;
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new Ctor();
      }
      // Если контекст «спит» (создан без жеста пользователя или после
      // перехода вкладки в фон) — пытаемся разбудить.
      if (audioCtxRef.current.state === "suspended") {
        void audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch (e) {
      console.error(e);
      return null;
    }
  }, []);

  // Навигация по страницам внутри приложения тоже считается жестом —
  // подписываемся один раз и снимаем блокировку autoplay.
  useEffect(() => {
    const unlock = () => {
      getAudioCtx();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [getAudioCtx]);

  useEffect(() => {
    return () => {
      void audioCtxRef.current?.close();
      audioCtxRef.current = null;
    };
  }, []);

  const playTone = useCallback(
    (
      frequency: number,
      startDelay: number,
      duration: number,
      volume: number,
    ) => {
      const audioCtx = getAudioCtx();
      if (!audioCtx) return;
      try {
        const t0 = audioCtx.currentTime + startDelay;
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, t0);
        gainNode.gain.setValueAtTime(volume, t0);
        // Короткий фейд в конце, чтобы не было щелчка
        gainNode.gain.setValueAtTime(volume, t0 + duration - 0.02);
        gainNode.gain.linearRampToValueAtTime(0.0001, t0 + duration);

        oscillator.start(t0);
        oscillator.stop(t0 + duration);
      } catch (e) {
        console.error(e);
      }
    },
    [getAudioCtx],
  );

  const playFinalBeep = useCallback(
    () => playTone(580, 0, 0.8, 0.6),
    [playTone],
  );

  const playWarningBeep = useCallback(() => {
    playTone(980, 0, 0.15, 0.4);
    playTone(980, 0.25, 0.15, 0.4);
  }, [playTone]);

  const {
    grid,
    currentIndex,
    secondsLeft,
    isPaused,
    timerUpdatedAt,
    setIsPaused,
    setSecondsLeft,
    nextLevel,
    previousLevel,
    config,
    activePresetId,
    presets,
    customPresets,
  } = usePokerStore();

  const { isActive: isWakeLockActive } = useWakeLock(!isPaused && secondsLeft > 0);

  const onTickRef = useRef(setSecondsLeft);

  const onCompleteRef = useRef(() => {
    playFinalBeep();
    nextLevel(true);
  });

  // Сколько секунд осталось на ТЕКУЩЕМ уровне при последнем рендере —
  // нужно, чтобы понять, был ли пороги предупреждения пройден «снизу вверх»
  // (т.е. реально досчитан), а не задан извне.
  const prevSecondsRef = useRef<number>(secondsLeft);
  const prevTimerKeyRef = useRef<number>(currentIndex);
  // Предупреждение играет один раз за уровень.
  const warningPlayedRef = useRef<boolean>(false);

  useEffect(() => {
    onTickRef.current = setSecondsLeft;
  }, [setSecondsLeft]);

  useEffect(() => {
    onCompleteRef.current = () => {
      playFinalBeep();
      nextLevel(true);
    };
  }, [nextLevel, playFinalBeep]);

  useEffect(() => {
    const prev = prevSecondsRef.current;
    const levelChanged = prevTimerKeyRef.current !== currentIndex;

    prevSecondsRef.current = secondsLeft;
    prevTimerKeyRef.current = currentIndex;

    // Новый уровень / перерыв — разрешаем предупреждение заново,
    // даже если его длительность меньше предыдущей.
    if (levelChanged || secondsLeft > prev) {
      warningPlayedRef.current = false;
    }

    if (isPaused) return;

    const warningTime = config?.warningTime ?? 0;
    if (warningTime <= 0) return;

    // Играем, если порог был ПЕРЕСЕЧЕН на этом тике:
    // раньше было строго больше warningTime, стало <= warningTime.
    // Это защищает и от ложного срабатывания на старте уровня
    // (когда secondsLeft сразу равен warningTime из конфига),
    // и от молчания, когда шаг тика «перепрыгнул» точное значение.
    if (
      !warningPlayedRef.current &&
      prev > warningTime &&
      secondsLeft <= warningTime
    ) {
      warningPlayedRef.current = true;
      playWarningBeep();
    }
  }, [
    secondsLeft,
    isPaused,
    config?.warningTime,
    currentIndex,
    playWarningBeep,
  ]);

  useTimer({
    secondsLeft,
    isPaused,
    timerKey: currentIndex,
    timerUpdatedAt,
    onTick: (s) => {
      if (s > 0) onTickRef.current(s);
    },
    onComplete: () => onCompleteRef.current(),
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat) return;

      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest(
            "button, a[href], input, select, textarea, [role='button'], [role='link']",
          ))
      ) {
        return;
      }

      e.preventDefault();
      setIsPaused(!isPaused);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPaused, setIsPaused]);

  const formatTime = (totalSeconds: number): string => {
    const m = Math.floor(totalSeconds / 60)
      .toString()
      .padStart(2, "0");
    const s = (totalSeconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const currentData = grid[currentIndex] ?? null;
  const structureName = activePresetId.startsWith("user:")
    ? customPresets.find((preset) => preset.id === activePresetId.slice(5))?.name ??
      "Пользовательская структура"
    : presets.find((preset) => preset.id === activePresetId)?.name.trim() ??
      "Пользовательская структура";

  if (!currentData) {
    return (
      <div
        className="
        w-full p-6 text-center text-gray-400
        bg-white navy:bg-[#121224]
        rounded-xl border border-gray-800"
      >
        Генерация сетки...
      </div>
    );
  }

  // Для нижней строки важно ближайшее событие, включая перерыв.
  const immediateNextData = grid[currentIndex + 1] ?? null;
  const theater = isTheaterMode;

  if (isTvMode) {
    return (
      <section
        data-testid="timer-tv-card"
        className="flex h-full min-h-0 w-full flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-gray-200 bg-white p-4 shadow-xl navy:border-slate-800 navy:bg-[#121224] sm:gap-5 sm:p-6 lg:p-8"
      >
        <header className="flex shrink-0 items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-semibold tracking-wide text-gray-500 navy:text-slate-500 sm:text-sm lg:text-base">
              {structureName}
            </div>
            <div
              data-testid="timer-level"
              className="mt-1 text-sm font-bold uppercase tracking-[0.16em] text-gray-500 navy:text-slate-400 sm:text-lg lg:text-xl"
            >
              {currentData.isBreak
                ? "СЕЙЧАС ПЕРЕРЫВ"
                : `УРОВЕНЬ ${currentData.levelNum}`}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <ThemeSelector />
            <span
              data-testid="timer-tv-wake-lock-indicator"
              role={isWakeLockActive ? "status" : undefined}
              aria-label="Блокировка засыпания экрана активна"
              aria-hidden={!isWakeLockActive}
              className={`hidden min-w-[156px] items-center justify-end gap-1 text-xs font-semibold text-emerald-700 navy:text-emerald-400 lg:text-sm sm:inline-flex ${
                isWakeLockActive ? "visible" : "invisible"
              }`}
            >
              <span aria-hidden="true">☀</span>
              Экран не засыпает
            </span>
            <button
              type="button"
              onClick={onExitTvMode}
              className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-bold text-gray-600 transition-colors hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700 navy:text-slate-300 sm:px-4 sm:text-sm"
            >
              Выйти из ТВ-режима
            </button>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 items-center gap-3 py-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)_minmax(0,1fr)] sm:gap-5 lg:gap-8">
          <div className="flex min-w-0 flex-col items-center justify-center">
            <span className="text-[clamp(0.7rem,1.5vw,1.4rem)] font-bold tracking-[0.16em] text-gray-500 navy:text-slate-400">
              МАЛЫЙ БЛАЙНД
            </span>
            <span
              data-testid="timer-tv-small-blind"
              className="mt-1 text-[clamp(3rem,8vw,9rem)] font-black leading-none tracking-tight text-gray-900 navy:text-slate-100"
            >
              {currentData.isBreak ? "—" : currentData.sb}
            </span>
          </div>

          <div className="flex min-w-0 flex-col items-center justify-center text-center">
            <div
              data-testid="timer-tv-clock"
              className="select-none whitespace-nowrap font-mono text-[clamp(5rem,15vw,17rem)] font-black leading-none tracking-[-0.06em] text-[#e94560] drop-shadow-[0_0_35px_rgba(233,69,96,0.35)]"
            >
              {formatTime(secondsLeft)}
            </div>
            <div className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-gray-500 navy:text-slate-400 sm:text-sm lg:text-base">
              {currentData.isBreak
                ? `ПЕРЕРЫВ · ${currentData.duration} МИН`
                : typeof currentData.ante === "number" && currentData.ante > 0
                  ? config.anteMode === "bb"
                    ? `BB ANTE: ${currentData.ante}`
                    : `АНТЕ: ${currentData.ante}`
                  : "БЕЗ АНТЕ"}
            </div>
          </div>

          <div className="flex min-w-0 flex-col items-center justify-center">
            <span className="text-[clamp(0.7rem,1.5vw,1.4rem)] font-bold tracking-[0.16em] text-gray-500 navy:text-slate-400">
              БОЛЬШОЙ БЛАЙНД
            </span>
            <span
              data-testid="timer-tv-big-blind"
              className="mt-1 text-[clamp(3rem,8vw,9rem)] font-black leading-none tracking-tight text-gray-900 navy:text-slate-100"
            >
              {currentData.isBreak ? "—" : currentData.bb}
            </span>
          </div>
        </div>

        <footer className="flex shrink-0 flex-col items-center gap-4 sm:gap-5">
          <div
            data-testid="timer-tv-next"
            className="flex w-full max-w-5xl flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-gray-200 pt-3 text-center navy:border-slate-800 sm:pt-4"
          >
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 navy:text-slate-400 sm:text-sm lg:text-base">
              Следующий уровень
            </span>
            <span className="text-xl font-extrabold text-gray-900 navy:text-slate-100 sm:text-2xl lg:text-4xl">
              {immediateNextData?.isBreak
                ? "ПЕРЕРЫВ"
                : immediateNextData
                  ? `${immediateNextData.sb} / ${immediateNextData.bb}`
                  : "Финальный раунд"}
            </span>
          </div>

          <div
            data-testid="timer-tv-controls"
            className="grid w-full max-w-3xl grid-cols-3 gap-2 sm:gap-4"
          >
            <button
              type="button"
              aria-label="Предыдущий уровень"
              disabled={currentIndex === 0}
              onClick={previousLevel}
              className="min-w-0 rounded-xl bg-gray-200 px-2 py-3 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-300 disabled:cursor-not-allowed disabled:opacity-40 navy:bg-[#521929] navy:text-slate-200 navy:hover:bg-[#6e2137] sm:py-4 sm:text-base lg:text-lg"
            >
              Пред. уровень
            </button>
            <button
              type="button"
              onClick={() => setIsPaused(!isPaused)}
              className={`min-w-0 rounded-xl px-2 py-3 text-base font-bold text-white transition-colors sm:py-4 sm:text-lg lg:text-xl ${
                isPaused
                  ? "bg-emerald-600 hover:bg-emerald-500"
                  : "bg-amber-600 hover:bg-amber-500"
              }`}
            >
              {isPaused ? "Старт" : "Пауза"}
            </button>
            <button
              type="button"
              aria-label="Следующий уровень"
              onClick={() => nextLevel(false)}
              className="min-w-0 rounded-xl bg-gray-200 px-2 py-3 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-300 navy:bg-[#521929] navy:text-slate-200 navy:hover:bg-[#6e2137] sm:py-4 sm:text-base lg:text-lg"
            >
              След. уровень
            </button>
          </div>
        </footer>
      </section>
    );
  }

  return (
    <div
      data-testid="timer-card"
      className={`
      w-full min-w-0 p-6 rounded-xl flex flex-col items-center shadow-lg border
      transition-all duration-300
      bg-white bg-[#161625] navy:bg-[#121224]
      border-gray-200 navy:border-slate-800
      ${theater
        ? "min-h-0 flex-1 justify-between py-4 px-4 sm:px-6"
        : "py-6"}`}
    >
      <div className="mb-3 flex flex-col items-center gap-1">
        <div className="text-xs font-semibold tracking-wide text-gray-500 navy:text-slate-500">
          {structureName}
        </div>
        <a
          href="/handbook"
          target="_blank"
          rel="noopener noreferrer"
          title="Открыть справочник игрока в новой вкладке"
          className="inline-flex items-center rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-bold text-gray-600 transition-colors hover:border-indigo-500 hover:text-indigo-600 navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-300 navy:hover:text-indigo-300"
        >
          📚 Открыть справочник в новой вкладке ↗
        </a>
        {!theater && (
          <div
            data-testid="timer-display-actions"
            className="flex items-center justify-center gap-2 pt-1"
          >
            <button
              type="button"
              aria-label="Режим для телевизора"
              title="Открыть отдельный режим для телевизора"
              className="inline-flex items-center rounded-lg border border-gray-300 bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-600 transition-colors hover:border-violet-500 hover:text-violet-600 navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-300 navy:hover:text-violet-300"
              onClick={onToggleTv}
            >
              📺 ТВ-режим
            </button>
            <button
              type="button"
              aria-label="Перейти в полноэкранный режим"
              title="Открыть обычный полноэкранный режим"
              className="inline-flex items-center rounded-lg border border-gray-300 bg-gray-100 px-3 py-1.5 text-xs font-bold text-gray-600 transition-colors hover:border-violet-500 hover:text-violet-600 navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-300 navy:hover:text-violet-300"
              onClick={onToggleTheater}
            >
              ⛶ Полный экран
            </button>
          </div>
        )}
        <span
          data-testid="timer-wake-lock-indicator"
          role={isWakeLockActive ? "status" : undefined}
          aria-label="Блокировка засыпания экрана активна"
          aria-hidden={!isWakeLockActive}
          className={`inline-flex min-h-[18px] items-center gap-1 text-[11px] font-semibold text-emerald-700 navy:text-emerald-400 ${
            isWakeLockActive ? "visible" : "invisible"
          }`}
        >
          <span aria-hidden="true">☀</span>
          Экран не засыпает
        </span>
      </div>

      <div
        data-testid="timer-level"
        className={`
        font-bold tracking-widest uppercase
        text-gray-400 navy:text-slate-500
        ${theater ? "text-lg tracking-[0.2em]" : "text-sm"}`}
      >
        {currentData.isBreak ? "⏱️ СЕЙЧАС ПЕРЕРЫВ" : `🎯 Уровень ${currentData.levelNum}`}
      </div>

      <div
        className={`
        font-extrabold my-4 tracking-tight leading-none text-center
        text-gray-900 navy:text-slate-100
        ${theater ? "text-5xl sm:text-6xl lg:text-7xl my-3" : "text-4xl md:text-5xl"}`}
      >
        {currentData.isBreak
          ? "ОТДЫХ"
          : `${currentData.sb} / ${currentData.bb}`}
      </div>

      {/* Анте / длительность перерыва */}
      <div
        className={`
        flex min-h-[24px] flex-wrap items-center justify-center gap-x-4 gap-y-1
        font-semibold
        ${theater ? "text-lg sm:text-xl mb-3" : "text-base mb-6"}
        `}
      >
        <span className="text-yellow-600 navy:text-amber-500">
          {currentData.isBreak
            ? `Длительность: ${currentData.duration} мин`
            : typeof currentData.ante === "number" && currentData.ante > 0
              ? config.anteMode === "bb"
                ? `BB Ante: ${currentData.ante}`
                : `Обычное анте: ${currentData.ante}`
              : "Без анте"}
        </span>
      </div>

      {/* Таймер */}
      <div
        data-testid="timer-clock"
        className={`
        font-mono text-[#e94560] font-black select-none leading-none
        drop-shadow-[0_0_35px_rgba(233,69,96,0.4)]
        transition-all
        ${theater ? "text-7xl sm:text-8xl lg:text-[10rem] mb-5" : "text-7xl md:text-8xl mb-6"}`}
      >
        {formatTime(secondsLeft)}
      </div>

      {/* Кнопки управления */}
      <div
        data-testid="timer-control-buttons"
        className={`flex gap-2 sm:gap-4 w-full ${theater ? "max-w-2xl" : "max-w-xl"}`}
      >
        <button
          type="button"
          aria-label="Предыдущий уровень"
          aria-description="Возвращает к предыдущей строке структуры, включая перерыв"
          disabled={currentIndex === 0}
          className={`
            flex-1 min-w-0 whitespace-nowrap px-1 ${theater ? "py-3" : "py-4"} font-bold rounded-xl transition-colors
            text-xs md:text-sm uppercase tracking-wider shadow-md
            disabled:cursor-not-allowed disabled:opacity-40
            ${currentIndex === 0
              ? "bg-gray-100 text-gray-400 navy:bg-[#0b0b14] navy:text-slate-600"
              : "bg-gray-300 navy:bg-[#521929] text-gray-800 navy:text-slate-200 hover:bg-gray-400 navy:hover:bg-[#6e2137] cursor-pointer"}`}
          onClick={previousLevel}
        >
          Пред. Ур.
        </button>

        <button
          type="button"
          className={`
            flex-1 ${theater ? "py-3" : "py-4"} font-bold rounded-xl transition-colors
            text-sm md:text-base uppercase tracking-wider cursor-pointer shadow-md
            ${
              isPaused
                ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                : "bg-amber-600 hover:bg-amber-500 text-white"
            }`}
          onClick={() => setIsPaused(!isPaused)}
        >
          {isPaused ? "Старт" : "Пауза"}
        </button>

        <button
          type="button"
          aria-description="Переходит к следующему уровню ставок"
          className={`
            flex-1 ${theater ? "py-3" : "py-4"} font-bold rounded-xl transition-colors
            text-xs md:text-sm uppercase tracking-wider cursor-pointer shadow-md
            bg-gray-300 navy:bg-[#521929]
            text-gray-800 navy:text-slate-200
            hover:bg-gray-400 navy:hover:bg-[#6e2137]`}
          onClick={() => nextLevel(false)}
        >
          След. Ур.
        </button>

      </div>

      {/* Следующий уровень */}
      <div
        className={`
        w-full border-t pt-5 space-y-3 transition-all max-w-xl
        border-gray-200 navy:border-slate-900/60
        text-gray-500 navy:text-slate-400
        ${theater ? "mt-4 text-base" : "mt-8 text-sm"}`}
      >
        <div
          className={`
          flex justify-between items-center rounded-xl border
          ${theater ? "p-2" : "p-3"}
          bg-gray-50 navy:bg-[#0b0b14]/40
          border-gray-100 navy:border-slate-900/30`}
        >
          <span className="font-medium tracking-wide">
            Следующий уровень:
          </span>
          <span
            className={`
            font-extrabold transition-all
            text-gray-900 navy:text-slate-200
            ${theater ? "text-2xl sm:text-3xl tracking-tight text-[#e94560]" : "text-xl"}`}
          >
            {immediateNextData?.isBreak
              ? "ПЕРЕРЫВ"
              : immediateNextData
                ? `${immediateNextData.sb} / ${immediateNextData.bb}`
                : "Финальный раунд"}
          </span>
        </div>
      </div>
    </div>
  );
}
