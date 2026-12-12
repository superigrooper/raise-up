"use client";

import { useEffect, useState } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export default function PwaControls() {
  const [isOnline, setIsOnline] = useState(true);
  const [installPrompt, setInstallPrompt] =
    useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    const updateConnection = () => setIsOnline(navigator.onLine);
    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    const handleAppInstalled = () => setInstallPrompt(null);

    const handleOfflineNavigation = (event: MouseEvent) => {
      if (
        navigator.onLine ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) return;

      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (
        !link ||
        link.hasAttribute("download") ||
        (link.target && link.target !== "_self")
      ) {
        return;
      }

      const destination = new URL(link.href, window.location.href);
      if (destination.origin !== window.location.origin) return;
      if (
        destination.pathname === window.location.pathname &&
        destination.search === window.location.search &&
        destination.hash
      ) {
        return;
      }

      // Next.js client navigation requests an RSC payload. While offline,
      // use a full document navigation so the service worker can return
      // the cached HTML page instead.
      event.preventDefault();
      window.location.assign(destination.href);
    };

    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    window.addEventListener("beforeinstallprompt", handleInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    document.addEventListener("click", handleOfflineNavigation, true);

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch((error: unknown) => {
          console.error(
            "Не удалось зарегистрировать Service Worker RAISE-UP:",
            error,
          );
        });
    }

    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
      window.removeEventListener("beforeinstallprompt", handleInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      document.removeEventListener("click", handleOfflineNavigation, true);
    };
  }, []);

  const installApp = async () => {
    if (!installPrompt) return;

    await installPrompt.prompt();
    const result = await installPrompt.userChoice;
    if (result.outcome === "accepted") {
      setInstallPrompt(null);
    }
  };

  return (
    <div className="flex shrink-0 items-center gap-2">
      <span
        role="status"
        aria-label={
          isOnline
            ? "Есть подключение к интернету"
            : "Нет подключения к интернету"
        }
        aria-live="polite"
        className={
          isOnline
            ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700 navy:bg-emerald-950/40 navy:text-emerald-300"
            : "inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2 py-1 text-xs font-bold text-amber-800 navy:bg-amber-950/50 navy:text-amber-300"
        }
      >
        <span aria-hidden="true">●</span>
        <span className="hidden sm:inline">
          {isOnline ? "Онлайн" : "Офлайн"}
        </span>
      </span>

      {installPrompt && (
        <button
          type="button"
          onClick={installApp}
          className="inline-flex min-h-10 items-center rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs font-bold text-gray-700 transition-colors hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200 navy:hover:text-rose-300 sm:text-sm"
        >
          Установить
        </button>
      )}
    </div>
  );
}
