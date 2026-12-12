"use client";

import { useEffect, useState } from "react";

interface WakeLockSentinelLike extends EventTarget {
  readonly released: boolean;
  release: () => Promise<void>;
}

interface WakeLockManagerLike {
  request: (type: "screen") => Promise<WakeLockSentinelLike>;
}

type NavigatorWithWakeLock = Navigator & {
  wakeLock?: WakeLockManagerLike;
};

/**
 * Keeps the device screen awake while enabled.
 * Browsers release the lock when the document becomes hidden; it is requested
 * again when the document becomes visible.
 */
export function useWakeLock(enabled: boolean) {
  const [isSupported, setIsSupported] = useState(false);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let requesting = false;
    let retryWhenVisible = false;
    let sentinel: WakeLockSentinelLike | null = null;

    const wakeLock = (navigator as NavigatorWithWakeLock).wakeLock;
    setIsSupported(Boolean(wakeLock));

    if (!enabled || !wakeLock) {
      setIsActive(false);
      return;
    }

    const releaseCurrentLock = () => {
      const current = sentinel;
      sentinel = null;

      if (current && !current.released) {
        void current.release().catch(() => {
          // Releasing a lock is best-effort; the browser may already have
          // revoked it because the document became hidden.
        });
      }
    };

    const requestLock = async () => {
      if (cancelled || document.visibilityState !== "visible") return;

      if (requesting) {
        retryWhenVisible = true;
        return;
      }

      if (sentinel && !sentinel.released) return;

      requesting = true;
      try {
        const requestedSentinel = await wakeLock.request("screen");

        if (cancelled || document.visibilityState !== "visible") {
          await requestedSentinel.release().catch(() => {});
          return;
        }

        sentinel = requestedSentinel;
        setIsActive(true);

        requestedSentinel.addEventListener(
          "release",
          () => {
            if (sentinel !== requestedSentinel) return;
            sentinel = null;
            setIsActive(false);
          },
          { once: true },
        );
      } catch {
        // Unsupported devices, low battery, or browser policy can deny the
        // request. The timer must keep working without the wake lock.
        setIsActive(false);
      } finally {
        requesting = false;
        if (
          retryWhenVisible &&
          !cancelled &&
          document.visibilityState === "visible"
        ) {
          retryWhenVisible = false;
          void requestLock();
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void requestLock();
        return;
      }

      retryWhenVisible = false;
      releaseCurrentLock();
      setIsActive(false);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    void requestLock();

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      releaseCurrentLock();
    };
  }, [enabled]);

  return { isSupported, isActive };
}
