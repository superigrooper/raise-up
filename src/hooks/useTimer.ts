import { useEffect, useRef } from "react";
import type { UseTimerOptions } from "@/types/poker";

export function useTimer({
  secondsLeft,
  isPaused,
  onTick,
  onComplete,
}: UseTimerOptions): void {
  const endTimeRef = useRef<number | null>(null);
  const secondsRef = useRef<number>(secondsLeft);
  const isPausedRef = useRef<boolean>(isPaused);
  // Флаг «завершение уже обработано» — гарантирует, что onComplete
  // будет вызван ровно один раз за отрезок, даже если store по какой-то
  // причине не остановил таймер (например, nextLevel на последнем уровне
  // не меняет secondsLeft, и интервал переживает ещё несколько тиков).
  const completedRef = useRef<boolean>(false);

  // Синхронизируем isPausedRef
  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  // При внешнем изменении secondsLeft (смена уровня / сброс):
  // — обновляем ref;
  // — пересчитываем точку окончания только если таймер реально запущен
  //   (endTimeRef !== null), чтобы на паузе не создавать «живой» дедлайн.
  useEffect(() => {
    secondsRef.current = secondsLeft;

    // Любая внешняя смена секунд — это новый отрезок, разрешаем onComplete
    completedRef.current = false;

    if (!isPausedRef.current && endTimeRef.current !== null) {
      endTimeRef.current = Date.now() + secondsLeft * 1000;
    }
  }, [secondsLeft]);

  useEffect(() => {
    if (isPaused) {
      endTimeRef.current = null;
      return;
    }

    // Инициализируем точку окончания при снятии с паузы
    endTimeRef.current = Date.now() + secondsRef.current * 1000;
    completedRef.current = false;

    const intervalId = setInterval(() => {
      if (!endTimeRef.current) return;

      const msLeft = endTimeRef.current - Date.now();
      const newSeconds = Math.max(0, Math.ceil(msLeft / 1000));

      if (newSeconds !== secondsRef.current) {
        secondsRef.current = newSeconds;
        onTick(newSeconds);
      }

      if (newSeconds === 0 && !completedRef.current) {
        // Сбрасываем состояние ДО вызова onComplete —
        // чтобы следующий тик не увидел старое прошедшее время.
        completedRef.current = true;
        endTimeRef.current = null;
        onComplete();
      }
    }, 100);

    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPaused]);
}
