"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { TournamentTvServerSnapshot } from "@/lib/tournamentTvRepository";

type ViewerStatus = "loading" | "active" | "invalid" | "unavailable";

interface ViewerResponse {
  snapshot: TournamentTvServerSnapshot;
  serverNow: number;
  lastHeartbeatAt: number;
  connectionStatus: "online" | "offline";
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: 0,
  }).format(value);
}

function formatTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remaining = safe % 60;
  const minuteText = String(minutes).padStart(2, "0");
  const secondText = String(remaining).padStart(2, "0");

  return hours > 0
    ? `${hours}:${minuteText}:${secondText}`
    : `${minuteText}:${secondText}`;
}

function formatLastHeartbeat(timestamp: number): string {
  return new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(timestamp);
}

async function parseResponse(
  response: Response,
): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null) {
      return body as Record<string, unknown>;
    }
  } catch {
    // Network proxies may return a non-JSON response.
  }
  return {};
}

export default function TournamentTvViewer({ streamId }: { streamId: string }) {
  const [status, setStatus] = useState<ViewerStatus>("loading");
  const [snapshot, setSnapshot] = useState<TournamentTvServerSnapshot | null>(
    null,
  );
  const [heartbeatStatus, setHeartbeatStatus] = useState<
    "online" | "offline" | null
  >(null);
  const [serverReachable, setServerReachable] = useState(true);
  const [serverOffset, setServerOffset] = useState(0);
  const [lastHeartbeatAt, setLastHeartbeatAt] = useState<number | null>(null);
  const [lastSnapshotReceivedAt, setLastSnapshotReceivedAt] = useState<
    number | null
  >(null);
  const [now, setNow] = useState(0);
  const [fullscreenAvailable, setFullscreenAvailable] = useState(false);
  const viewerRef = useRef<HTMLElement | null>(null);
  const pollingRef = useRef(false);
  const terminalRef = useRef(false);

  const updateSnapshot = (result: ViewerResponse) => {
    setSnapshot(result.snapshot);
    setServerOffset(result.serverNow - Date.now());
    setHeartbeatStatus(result.connectionStatus);
    setServerReachable(true);
    setLastHeartbeatAt(result.lastHeartbeatAt);
    setLastSnapshotReceivedAt(Date.now());
    setStatus("active");
  };
  const updateSnapshotRef = useRef(updateSnapshot);
  updateSnapshotRef.current = updateSnapshot;

  useEffect(() => {
    setFullscreenAvailable(document.fullscreenEnabled);
    setNow(Date.now());
    const clockInterval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(clockInterval);
  }, []);

  useEffect(() => {
    if (!streamId || !/^[A-Za-z0-9_-]{16,64}$/.test(streamId)) {
      setStatus("invalid");
      terminalRef.current = true;
      return;
    }

    let disposed = false;
    let pollInterval: number | null = null;
    let pendingViewerToken: string | null = null;
    let viewerClaimed = false;
    terminalRef.current = false;
    pollingRef.current = false;
    setStatus("loading");
    setSnapshot(null);
    setServerReachable(true);

    const claimViewerAccess = async (): Promise<
      "claimed" | "invalid" | "unavailable" | "offline" | "disposed"
    > => {
      if (!pendingViewerToken) return "invalid";

      const claimResponse = await fetch(
        `/api/tournament-tv/streams/${streamId}/claim`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ viewerToken: pendingViewerToken }),
          cache: "no-store",
          credentials: "same-origin",
        },
      );

      if (disposed) return "disposed";
      if (claimResponse.status === 401 || claimResponse.status === 400) {
        return "invalid";
      }
      if (claimResponse.status === 410) return "unavailable";
      if (!claimResponse.ok) return "offline";

      viewerClaimed = true;
      return "claimed";
    };

    const loadSnapshot = async () => {
      if (disposed || terminalRef.current || pollingRef.current) return;
      pollingRef.current = true;

      try {
        if (pendingViewerToken && !viewerClaimed) {
          const claimStatus = await claimViewerAccess();
          if (claimStatus === "disposed") return;
          if (claimStatus === "invalid") {
            terminalRef.current = true;
            setStatus("invalid");
            return;
          }
          if (claimStatus === "unavailable") {
            terminalRef.current = true;
            setStatus("unavailable");
            return;
          }
          if (claimStatus === "offline") {
            setServerReachable(false);
            return;
          }
        }

        let response = await fetch(`/api/tournament-tv/streams/${streamId}`, {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
        });

        if (disposed) return;

        // A successful claim sets the HttpOnly cookie in the response. Some
        // browsers/dev-server effect replays can still race the first GET
        // against cookie availability. Re-claim once before treating a 401 as
        // an invalid link; keep the fragment until the first snapshot succeeds.
        if (response.status === 401 && pendingViewerToken && viewerClaimed) {
          viewerClaimed = false;
          const retryClaimStatus = await claimViewerAccess();
          if (retryClaimStatus === "disposed") return;
          if (retryClaimStatus === "invalid") {
            terminalRef.current = true;
            setStatus("invalid");
            return;
          }
          if (retryClaimStatus === "unavailable") {
            terminalRef.current = true;
            setStatus("unavailable");
            return;
          }
          if (retryClaimStatus === "offline") {
            setServerReachable(false);
            return;
          }

          response = await fetch(`/api/tournament-tv/streams/${streamId}`, {
            method: "GET",
            cache: "no-store",
            credentials: "same-origin",
          });
          if (disposed) return;
        }

        const body = await parseResponse(response);

        if (disposed) return;

        if (response.status === 401) {
          if (pendingViewerToken) {
            viewerClaimed = false;
            setServerReachable(false);
            return;
          }
          terminalRef.current = true;
          setStatus("invalid");
          setSnapshot(null);
          return;
        }

        if (response.status === 410) {
          terminalRef.current = true;
          setStatus("unavailable");
          setSnapshot(null);
          return;
        }

        if (!response.ok) {
          setServerReachable(false);
          setStatus((current) => (current === "active" ? "active" : "loading"));
          return;
        }

        const result = body as unknown as ViewerResponse;
        if (
          typeof result.serverNow !== "number" ||
          typeof result.lastHeartbeatAt !== "number" ||
          !result.snapshot
        ) {
          setServerReachable(false);
          return;
        }

        if (pendingViewerToken) {
          pendingViewerToken = null;
          window.history.replaceState(
            window.history.state,
            "",
            `${window.location.pathname}${window.location.search}`,
          );
        }

        updateSnapshotRef.current(result);
      } catch {
        if (!disposed) {
          setServerReachable(false);
          setStatus((current) => (current === "active" ? "active" : "loading"));
        }
      } finally {
        pollingRef.current = false;
      }
    };

    const connect = async () => {
      const fragment = window.location.hash.slice(1);
      if (fragment) {
        try {
          pendingViewerToken = decodeURIComponent(fragment);
        } catch {
          terminalRef.current = true;
          setStatus("invalid");
          return;
        }
      }

      if (disposed || terminalRef.current) return;
      await loadSnapshot();
      if (!disposed && !terminalRef.current) {
        pollInterval = window.setInterval(() => {
          void loadSnapshot();
        }, 3000);
      }
    };

    void connect();

    return () => {
      disposed = true;
      if (pollInterval !== null) window.clearInterval(pollInterval);
    };
  }, [streamId]);

  const remainingSeconds = useMemo(() => {
    if (!snapshot) return 0;
    if (snapshot.timer.isPaused || snapshot.serverDeadlineAt === null) {
      return snapshot.timer.remainingSecondsAtCapture;
    }

    const estimatedServerNow = now + serverOffset;
    return Math.max(
      0,
      Math.ceil((snapshot.serverDeadlineAt - estimatedServerNow) / 1000),
    );
  }, [now, serverOffset, snapshot]);

  const enterFullscreen = async () => {
    const element = viewerRef.current;
    if (!element || !document.fullscreenEnabled) return;

    try {
      await element.requestFullscreen();
    } catch {
      setFullscreenAvailable(false);
    }
  };

  if (status === "loading" && !snapshot) {
    return (
      <main className="flex min-h-[calc(100dvh-4rem)] items-center justify-center bg-[#0b111b] px-5 py-10 text-white">
        <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            TWOSEVENCALL · ТВ-ЭКРАН
          </p>
          <h1 className="mt-4 text-2xl font-semibold">Подключаем трансляцию</h1>
          <p className="mt-2 text-sm text-slate-400">
            Проверяем доступ и получаем актуальное состояние турнира.
          </p>
          {!serverReachable && (
            <p className="mt-4 text-sm text-amber-300">
              Нет соединения с сервером трансляции.
            </p>
          )}
        </div>
      </main>
    );
  }

  if (status === "invalid" || status === "unavailable") {
    return (
      <main className="flex min-h-[calc(100dvh-4rem)] items-center justify-center bg-[#0b111b] px-5 py-10 text-white">
        <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            TWOSEVENCALL · ТВ-ЭКРАН
          </p>
          <h1 className="mt-4 text-2xl font-semibold">
            {status === "invalid"
              ? "Не удалось подключиться"
              : "Трансляция остановлена"}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            {status === "invalid"
              ? "Ссылка недействительна или доступ отозван. Попросите организатора показать новый QR-код."
              : "Организатор остановил трансляцию или срок её действия истёк. Попросите организатора включить её заново."}
          </p>
        </div>
      </main>
    );
  }

  if (!snapshot) return null;

  const currentLevel = snapshot.currentLevel;
  const nextLevel = snapshot.nextLevel;
  const connectionWarning = !serverReachable
    ? "Нет соединения с сервером. Показаны последние полученные данные."
    : heartbeatStatus === "offline"
      ? "Нет связи с устройством организатора. Показаны последние полученные данные."
      : null;

  return (
    <main
      ref={viewerRef}
      data-testid="tournament-tv-viewer"
      className="min-h-dvh bg-[#0b111b] px-3 py-4 text-white sm:px-5 sm:py-6 lg:px-8 lg:py-8"
    >
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-[1920px] flex-col gap-5">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
              TWOSEVENCALL · LIVE TOURNAMENT
            </p>
            <h1
              data-testid="tournament-tv-name"
              className="mt-2 truncate text-2xl font-semibold tracking-tight sm:text-3xl lg:text-4xl"
            >
              {snapshot.tournament.name}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span
              data-testid="tournament-tv-live-status"
              className={`inline-flex min-h-8 items-center gap-2 rounded-full border px-3 text-xs font-semibold ${
                connectionWarning
                  ? "border-amber-400/30 bg-amber-400/10 text-amber-200"
                  : "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  connectionWarning ? "bg-amber-300" : "bg-emerald-300"
                }`}
              />
              {connectionWarning ? "Нет связи" : "В эфире"}
            </span>
            {fullscreenAvailable && (
              <button
                type="button"
                onClick={() => void enterFullscreen()}
                className="inline-flex min-h-9 items-center rounded-lg border border-white/15 bg-white/[0.04] px-3 text-xs font-semibold text-slate-300 transition-colors hover:border-white/30 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                На весь экран
              </button>
            )}
          </div>
        </header>

        {connectionWarning && (
          <output
            data-testid="tournament-tv-connection-warning"
            className="block rounded-lg border border-amber-400/25 bg-amber-400/[0.08] px-4 py-3 text-sm text-amber-100"
          >
            {connectionWarning}
            {lastHeartbeatAt && (
              <span className="ml-2 text-amber-200/70">
                Последний сигнал: {formatLastHeartbeat(lastHeartbeatAt)}
              </span>
            )}
          </output>
        )}

        <div className="grid min-h-0 flex-1 gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(360px,0.85fr)]">
          <section className="flex min-h-[390px] min-w-0 flex-col justify-between rounded-2xl border border-white/10 bg-[#121b29] p-5 sm:p-7 lg:p-9">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Текущий уровень
                </p>
                <h2
                  data-testid="tournament-tv-current-level"
                  className="mt-2 text-lg font-semibold text-slate-200 sm:text-2xl"
                >
                  {currentLevel?.isBreak
                    ? "Перерыв"
                    : (currentLevel?.label ?? "Уровень не задан")}
                </h2>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Анте
                </p>
                <p className="mt-2 text-lg font-semibold text-slate-200 sm:text-2xl">
                  {currentLevel?.ante === null ||
                  currentLevel?.ante === undefined
                    ? "—"
                    : formatNumber(currentLevel.ante)}
                </p>
              </div>
            </div>

            <div className="py-8 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 sm:text-sm">
                {currentLevel?.isBreak ? "Перерыв" : "Таймер уровня"}
                {snapshot.timer.isPaused ? " · Пауза" : ""}
              </p>
              <p
                data-testid="tournament-tv-clock"
                className="mt-4 select-none whitespace-nowrap font-mono text-[clamp(4.5rem,15vw,15rem)] font-bold leading-none tracking-tight text-sky-300 tabular-nums"
              >
                {formatTime(remainingSeconds)}
              </p>
              {!currentLevel?.isBreak && currentLevel && (
                <p
                  data-testid="tournament-tv-blinds"
                  className="mt-5 text-2xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl"
                >
                  {formatNumber(currentLevel.smallBlind ?? 0)}
                  <span className="mx-3 text-slate-600">/</span>
                  {formatNumber(currentLevel.bigBlind ?? 0)}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Следующий уровень
                </p>
                <p
                  data-testid="tournament-tv-next-level"
                  className="mt-1 text-sm font-semibold text-slate-200 sm:text-base"
                >
                  {nextLevel?.label ?? "Нет следующего уровня"}
                </p>
                {nextLevel && !nextLevel.isBreak && (
                  <p className="mt-1 text-sm text-slate-400">
                    {formatNumber(nextLevel.smallBlind ?? 0)} /{" "}
                    {formatNumber(nextLevel.bigBlind ?? 0)}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Средний стек
                </p>
                <p
                  data-testid="tournament-tv-average-stack"
                  className="mt-1 text-sm font-semibold text-slate-200 sm:text-base"
                >
                  {snapshot.stats.averageStack === null
                    ? "—"
                    : formatNumber(snapshot.stats.averageStack)}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {snapshot.stats.averageStackInBigBlinds === null
                    ? "—"
                    : `${new Intl.NumberFormat("ru-RU", {
                        maximumFractionDigits: 1,
                      }).format(snapshot.stats.averageStackInBigBlinds)} BB`}
                </p>
              </div>
            </div>
          </section>

          <aside className="flex min-h-0 min-w-0 flex-col rounded-2xl border border-white/10 bg-[#121b29] p-4 sm:p-5">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                  Участники
                </p>
                <h2 className="mt-1 text-xl font-semibold text-white">
                  {snapshot.stats.activePlayers} в игре
                </h2>
              </div>
              <p className="text-xs text-slate-400">
                {snapshot.stats.registeredPlayers} зарегистрировано
              </p>
            </div>

            <div className="mt-3 min-h-0 flex-1 overflow-y-auto">
              <div className="divide-y divide-white/[0.07]">
                {snapshot.participants.map((participant, index) => (
                  <div
                    key={participant.id}
                    data-testid="tournament-tv-participant"
                    className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 py-3"
                  >
                    <span className="text-xs tabular-nums text-slate-600">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-semibold ${
                          participant.status === "active"
                            ? "text-slate-100"
                            : "text-slate-500"
                        }`}
                      >
                        {participant.displayName}
                      </p>
                      {participant.status === "eliminated" && (
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {participant.finishPlace
                            ? `${participant.finishPlace} место`
                            : "Выбыл"}
                        </p>
                      )}
                    </div>
                    <p className="text-right text-sm font-semibold tabular-nums text-slate-200">
                      {participant.status === "eliminated"
                        ? "—"
                        : participant.stack === null
                          ? "—"
                          : formatNumber(participant.stack)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">
                  Выбыли
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-200">
                  {snapshot.stats.registeredPlayers -
                    snapshot.stats.activePlayers}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-[0.12em] text-slate-500">
                  Последнее обновление
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-300">
                  {lastSnapshotReceivedAt
                    ? formatLastHeartbeat(lastSnapshotReceivedAt)
                    : "—"}
                </p>
              </div>
            </div>
          </aside>
        </div>

        <footer className="flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-600">
          <span>TWOSEVENCALL · READ ONLY</span>
          <span>Данные обновляются автоматически</span>
        </footer>
      </div>
    </main>
  );
}
