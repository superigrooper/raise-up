// @vitest-environment jsdom

import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useWakeLock } from "./useWakeLock";

class MockWakeLockSentinel extends EventTarget {
  released = false;
  release = vi.fn(async () => {
    this.released = true;
    this.dispatchEvent(new Event("release"));
  });
}

function installWakeLock() {
  const sentinels: MockWakeLockSentinel[] = [];
  const request = vi.fn(async () => {
    const sentinel = new MockWakeLockSentinel();
    sentinels.push(sentinel);
    return sentinel;
  });

  Object.defineProperty(navigator, "wakeLock", {
    configurable: true,
    value: { request },
  });

  return { request, sentinels };
}

describe("useWakeLock", () => {
  let visibilityState: DocumentVisibilityState;

  beforeEach(() => {
    visibilityState = "visible";
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => visibilityState,
    });
  });

  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(navigator, "wakeLock");
    vi.restoreAllMocks();
  });

  it("requests a screen wake lock when enabled", async () => {
    const { request } = installWakeLock();

    const { result } = renderHook(() => useWakeLock(true));

    await waitFor(() => expect(result.current.isActive).toBe(true));
    expect(result.current.isSupported).toBe(true);
    expect(request).toHaveBeenCalledExactlyOnceWith("screen");
  });

  it("releases the wake lock when disabled and on unmount", async () => {
    const { sentinels } = installWakeLock();
    const { result, rerender, unmount } = renderHook(
      ({ enabled }: { enabled: boolean }) => useWakeLock(enabled),
      { initialProps: { enabled: true } },
    );

    await waitFor(() => expect(result.current.isActive).toBe(true));
    rerender({ enabled: false });

    expect(sentininelReleaseCount(sentinalsOrEmpty(sentinals))).toBe(1);
    expect(result.current.isActive).toBe(false);

    rerender({ enabled: true });
    await waitFor(() => expect(result.current.isActive).toBe(true));
    unmount();

    expect(sentinals[1].release).toHaveBeenCalledOnce();
  });

  it("reacquires the lock after the document becomes visible again", async () => {
    const { request } = installWakeLock();
    const { result } = renderHook(() => useWakeLock(true));

    await waitFor(() => expect(result.current.isActive).toBe(true));

    act(() => {
      visibilityState = "hidden";
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(result.current.isActive).toBe(false);

    act(() => {
      visibilityState = "visible";
      document.dispatchEvent(new Event("visibilitychange"));
    });

    await waitFor(() => expect(result.current.isActive).toBe(true));
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("does not fail when the browser does not support Wake Lock", () => {
    Reflect.deleteProperty(navigator, "wakeLock");

    const { result } = renderHook(() => useWakeLock(true));

    expect(result.current).toEqual({ isSupported: false, isActive: false });
  });

  it("gracefully handles a rejected wake lock request", async () => {
    const request = vi.fn().mockRejectedValue(new Error("NotAllowedError"));
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: { request },
    });

    const { result } = renderHook(() => useWakeLock(true));

    await waitFor(() => expect(request).toHaveBeenCalledOnce());
    expect(result.current.isSupported).toBe(true);
    expect(result.current.isActive).toBe(false);
  });
});

function sentinalsOrEmpty(sentinels: MockWakeLockSentinel[]) {
  return sentinels;
}

function sentininelReleaseCount(sentinels: MockWakeLockSentinel[]) {
  return sentinels[0]?.release.mock.calls.length ?? 0;
}
