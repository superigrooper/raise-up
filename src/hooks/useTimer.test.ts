// @vitest-environment jsdom

import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { UseTimerOptions } from "@/types/poker";
import { useTimer } from "./useTimer";

const FIXED_NOW = new Date("2026-01-01T12:00:00.000Z");

function createOptions(
  overrides: Partial<UseTimerOptions> = {},
): UseTimerOptions {
  return {
    secondsLeft: 3,
    isPaused: false,
    timerKey: 0,
    timerUpdatedAt: FIXED_NOW.getTime(),
    onTick: vi.fn(),
    onComplete: vi.fn(),
    ...overrides,
  };
}

function advanceTime(milliseconds: number) {
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useTimer", () => {
  it("counts down against an absolute deadline and completes only once", () => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);

    const onTick = vi.fn();
    const onComplete = vi.fn();

    renderHook(() =>
      useTimer(createOptions({ secondsLeft: 3, onTick, onComplete })),
    );

    advanceTime(3_000);

    expect(onTick.mock.calls.map(([seconds]) => seconds)).toEqual([2, 1, 0]);
    expect(onComplete).toHaveBeenCalledTimes(1);

    advanceTime(2_000);

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onTick.mock.calls.map(([seconds]) => seconds)).toEqual([2, 1, 0]);
  });

  it("does not tick while paused and resumes from the remaining time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);

    const onTick = vi.fn();
    const onComplete = vi.fn();
    const initialProps = createOptions({
      secondsLeft: 3,
      isPaused: true,
      onTick,
      onComplete,
    });
    const { rerender } = renderHook(
      (props: UseTimerOptions) => useTimer(props),
      { initialProps },
    );

    advanceTime(5_000);
    expect(onTick).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();

    rerender({
      ...initialProps,
      isPaused: false,
      timerUpdatedAt: Date.now(),
    });
    advanceTime(1_000);
    expect(onTick).toHaveBeenLastCalledWith(2);

    rerender({
      ...initialProps,
      secondsLeft: 2,
      isPaused: true,
      timerUpdatedAt: Date.now(),
    });
    advanceTime(5_000);
    expect(onComplete).not.toHaveBeenCalled();

    rerender({
      ...initialProps,
      secondsLeft: 2,
      isPaused: false,
      timerUpdatedAt: Date.now(),
    });
    advanceTime(2_000);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("starts a fresh deadline when timerKey changes, even for equal durations", () => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);

    const onComplete = vi.fn();
    const initialProps = createOptions({
      secondsLeft: 2,
      onComplete,
    });
    const { rerender } = renderHook(
      (props: UseTimerOptions) => useTimer(props),
      { initialProps },
    );

    advanceTime(1_000);
    expect(onComplete).not.toHaveBeenCalled();

    rerender({
      ...initialProps,
      timerKey: 1,
      secondsLeft: 2,
      timerUpdatedAt: Date.now(),
    });
    advanceTime(1_500);
    expect(onComplete).not.toHaveBeenCalled();

    advanceTime(500);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("does not move the deadline when secondsLeft is synchronized by a tick", () => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);

    const onComplete = vi.fn();
    const initialProps = createOptions({
      secondsLeft: 5,
      onComplete,
    });
    const { rerender } = renderHook(
      (props: UseTimerOptions) => useTimer(props),
      { initialProps },
    );

    advanceTime(1_000);
    rerender({ ...initialProps, secondsLeft: 4 });

    advanceTime(3_900);
    expect(onComplete).not.toHaveBeenCalled();

    advanceTime(100);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it("uses the latest callbacks without restarting the interval", () => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);

    const firstTick = vi.fn();
    const firstComplete = vi.fn();
    const latestTick = vi.fn();
    const latestComplete = vi.fn();
    const initialProps = createOptions({
      secondsLeft: 2,
      onTick: firstTick,
      onComplete: firstComplete,
    });
    const { rerender } = renderHook(
      (props: UseTimerOptions) => useTimer(props),
      { initialProps },
    );

    advanceTime(500);
    rerender({
      ...initialProps,
      onTick: latestTick,
      onComplete: latestComplete,
    });
    advanceTime(1_500);

    expect(firstTick).not.toHaveBeenCalled();
    expect(firstComplete).not.toHaveBeenCalled();
    expect(latestTick).toHaveBeenCalledWith(1);
    expect(latestTick).toHaveBeenCalledWith(0);
    expect(latestComplete).toHaveBeenCalledTimes(1);
  });

  it("restores the persisted absolute deadline after the timer component remounts", () => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);

    const onTick = vi.fn();
    renderHook(() =>
      useTimer(
        createOptions({
          secondsLeft: 15 * 60,
          timerUpdatedAt: FIXED_NOW.getTime() - 5 * 60 * 1000,
          onTick,
        }),
      ),
    );

    advanceTime(100);

    expect(onTick).toHaveBeenLastCalledWith(10 * 60);
  });

  it("clears the interval when the hook unmounts", () => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);

    const onTick = vi.fn();
    const onComplete = vi.fn();
    const { unmount } = renderHook(() =>
      useTimer(createOptions({ secondsLeft: 1, onTick, onComplete })),
    );

    unmount();
    advanceTime(2_000);

    expect(onTick).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
