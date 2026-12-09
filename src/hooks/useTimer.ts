import { useEffect, useRef } from "react";
import type { UseTimerOptions } from "@/types/poker";

export function useTimer({
  secondsLeft,
  isPaused,
  timerKey,
  onTick,
  onComplete,
}: UseTimerOptions): void {
  const endTimeRef = useRef<number | null>(null);
  const secondsRef = useRef<number>(secondsLeft);
  const isPausedRef = useRef<boolean>(isPaused);
  const timerKeyRef = useRef<number>(timerKey);
  // Защищает от повторного вызова onComplete в рамках одного уровня.
  const completedRef = useRef<boolean>(false);
  const onTickRef = useRef(onTick);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    onTickRef.current = onTick;
  }, [onTick]);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Смена timerKey означает новый уровень или перерыв. В отличие от
  // secondsLeft, этот ключ меняется и тогда, когда соседние блоки имеют
  // одинаковую продолжительность.
  useEffect(() => {
    const levelChanged = timerKeyRef.current !== timerKey;
    const secondsChanged = secondsRef.current !== secondsLeft;

    timerKeyRef.current = timerKey;
    if (!levelChanged && !secondsChanged) return;

    secondsRef.current = secondsLeft;

    if (levelChanged) {
      completedRef.current = false;
      endTimeRef.current = isPausedRef.current
        ? null
        : Date.now() + secondsLeft * 1000;
      return;
    }

    // Обычные тики обновляют отображаемое значение, но не двигают
    // дедлайн. Иначе небольшая задержка каждого тика накапливается.
    // Если активный таймер ещё не имеет дедлайна, создаём его.
    if (!isPausedRef.current && endTimeRef.current === null) {
      completedRef.current = false;
      endTimeRef.current = Date.now() + secondsLeft * 1000;
    }
  }, [secondsLeft, timerKey]);

  // Запуск / возобновление и остановка при паузе.
  useEffect(() => {
    if (isPaused) {
      endTimeRef.current = null;
      return;
    }

    endTimeRef.current = Date.now() + secondsRef.current * 1000;
    completedRef.current = false;

    const intervalId = setInterval(() => {
      const endTime = endTimeRef.current;
      if (endTime === null) return;

      const msLeft = endTime - Date.now();
      const newSeconds = Math.max(0, Math.ceil(msLeft / 1000));

      if (newSeconds !== secondsRef.current) {
        secondsRef.current = newSeconds;
        onTickRef.current(newSeconds);
      }

      if (newSeconds === 0 && !completedRef.current) {
        // Сброс до callback предотвращает повторный вызов завершения.
        completedRef.current = true;
        endTimeRef.current = null;
        onCompleteRef.current();
      }
    }, 100);

    return () => clearInterval(intervalId);
  }, [isPaused]);
}
