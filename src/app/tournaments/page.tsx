"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import AppDialog from "@/components/AppDialog";
import Footer from "@/components/Footer";
import { calculateTournamentPrizePool } from "@/lib/tournamentModel";
import { usePokerStore } from "@/store/usePokerStore";
import { useTournamentStore } from "@/store/useTournamentStore";
import getThemeClass from "@/utils/getThemeClass";

const statusLabels = {
  draft: "Черновик",
  running: "Идёт",
  completed: "Завершён",
} as const;

const statusClasses = {
  draft: "bg-amber-100 text-amber-800 navy:bg-amber-950/50 navy:text-amber-300",
  running:
    "bg-emerald-100 text-emerald-800 navy:bg-emerald-950/50 navy:text-emerald-300",
  completed: "bg-gray-100 text-gray-600 navy:bg-slate-800 navy:text-slate-300",
} as const;

function formatNumber(value: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(
    value,
  );
}

function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(timestamp);
}

export default function TournamentsPage() {
  const router = useRouter();
  const theme = usePokerStore((state) => state.theme);
  const hasHydrated = useTournamentStore((state) => state._hasHydrated);
  const sessions = useTournamentStore((state) => state.sessions);
  const templates = useTournamentStore((state) => state.templates);
  const createDraftFromTemplate = useTournamentStore(
    (state) => state.createDraftFromTemplate,
  );
  const deleteSession = useTournamentStore((state) => state.deleteSession);
  const renameTemplate = useTournamentStore((state) => state.renameTemplate);
  const deleteTemplate = useTournamentStore((state) => state.deleteTemplate);
  const [dialog, setDialog] = useState<{
    kind: "delete-session" | "delete-template" | "rename-template";
    id: string;
  } | null>(null);
  const [templateName, setTemplateName] = useState("");

  const sortedSessions = useMemo(
    () => [...sessions].sort((a, b) => b.updatedAt - a.updatedAt),
    [sessions],
  );

  const startFromTemplate = (templateId: string, name: string) => {
    const id = createDraftFromTemplate(templateId, name);
    if (id) router.push(`/tournaments/new?draft=${encodeURIComponent(id)}`);
  };

  if (!hasHydrated) {
    return (
      <main className={`min-h-[70vh] p-5 md:p-8 ${getThemeClass(theme)}`}>
        <p className="mx-auto max-w-5xl text-sm text-gray-500 navy:text-slate-400">
          Загружаем турниры…
        </p>
      </main>
    );
  }

  return (
    <div
      data-testid="tournaments-page"
      className={`min-h-[calc(100dvh-4rem)] w-full px-3 py-6 md:px-5 md:py-8 ${getThemeClass(theme)}`}
    >
      <main
          data-testid="app-content-container"
          className="mx-auto flex w-full max-w-[1920px] flex-col gap-7"
        >
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e94560]">
              Турнирный менеджер
            </p>
            <h1 className="mt-2 text-3xl font-black text-gray-900 navy:text-slate-100">
              Мои турниры
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-500 navy:text-slate-400">
              Создавайте турниры, возвращайтесь к черновикам и используйте
              сохранённые настройки повторно.
            </p>
          </div>
          <Link
            href="/tournaments/new"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#e94560] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#d63b55]"
          >
            + Создать турнир
          </Link>
        </header>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 navy:text-slate-100">
              Турниры
            </h2>
            <span className="text-xs text-gray-500 navy:text-slate-400">
              {sessions.length}
            </span>
          </div>

          {sortedSessions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white/70 p-8 text-center navy:border-slate-700 navy:bg-[#121224]/70">
              <p className="text-base font-bold text-gray-800 navy:text-slate-200">
                Пока нет сохранённых турниров
              </p>
              <p className="mt-2 text-sm text-gray-500 navy:text-slate-400">
                Первый турнир можно создать поэтапно — настройки будут
                сохраняться автоматически.
              </p>
              <Link
                href="/tournaments/new"
                className="mt-5 inline-flex rounded-xl border border-[#e94560] px-4 py-2.5 text-sm font-bold text-[#e94560] hover:bg-[#e94560] hover:text-white"
              >
                Создать первый турнир
              </Link>
            </div>
          ) : (
            <div className="grid gap-3">
              {sortedSessions.map((session) => (
                <article
                  key={session.id}
                  className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm navy:border-slate-800 navy:bg-[#121224] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-base font-bold text-gray-900 navy:text-slate-100">
                        {session.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          session.status === "running" && session.timer.isPaused
                            ? "bg-amber-100 text-amber-800 navy:bg-amber-950/50 navy:text-amber-300"
                            : statusClasses[session.status]
                        }`}
                      >
                        {session.status === "running" && session.timer.isPaused
                          ? "На паузе"
                          : statusLabels[session.status]}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                      Игроков: {session.participants.length} · Бай-ин:{" "}
                      {session.settings.buyIn.price}
                    </p>
                    {session.status === "completed" && (
                      <p
                        data-testid="completed-tournament-summary"
                        className="mt-1 text-xs font-semibold text-gray-700 navy:text-slate-300"
                      >
                        {session.icmSettlement ? (
                          <>
                            Завершён по ICM · Выплачено:{" "}
                            {formatNumber(session.icmSettlement.totalPayout)}
                          </>
                        ) : (
                          <>
                            Победитель:{" "}
                            {session.participants.find(
                              (participant) => participant.finishPlace === 1,
                            )?.name ?? "не определён"}
                            {" · "}Призовой фонд:{" "}
                            {formatNumber(
                              calculateTournamentPrizePool(
                                session.participants,
                              ),
                            )}
                          </>
                        )}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-gray-400 navy:text-slate-500">
                      Изменён: {formatDate(session.updatedAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {session.status === "draft" ? (
                      <Link
                        href={`/tournaments/new?draft=${encodeURIComponent(session.id)}`}
                        className="rounded-lg bg-[#e94560] px-3 py-2 text-xs font-bold text-white hover:bg-[#d63b55]"
                      >
                        Продолжить
                      </Link>
                    ) : (
                      <Link
                        href={`/tournaments/session?id=${encodeURIComponent(session.id)}`}
                        className="rounded-lg bg-[#e94560] px-3 py-2 text-xs font-bold text-white hover:bg-[#d63b55]"
                      >
                        {session.status === "completed"
                          ? "Результаты"
                          : "Открыть"}
                      </Link>
                    )}
                    {session.status !== "running" && (
                      <button
                        type="button"
                        onClick={() =>
                          setDialog({ kind: "delete-session", id: session.id })
                        }
                        className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-600 hover:border-red-400 hover:text-red-600 navy:border-slate-700 navy:text-slate-300"
                      >
                        Удалить
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 navy:text-slate-100">
              Шаблоны настроек
            </h2>
            <span className="text-xs text-gray-500 navy:text-slate-400">
              {templates.length}
            </span>
          </div>
          {templates.length === 0 ? (
            <p className="rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-500 navy:bg-slate-900 navy:text-slate-400">
              Здесь появятся шаблоны, которые вы сохраните при настройке
              турнира.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {templates.map((template) => (
                <article
                  key={template.id}
                  className="rounded-2xl border border-gray-200 bg-white p-4 navy:border-slate-800 navy:bg-[#121224]"
                >
                  <h3 className="font-bold text-gray-900 navy:text-slate-100">
                    {template.name}
                  </h3>
                  <p className="mt-1 text-xs text-gray-500 navy:text-slate-400">
                    Бай-ин: {template.settings.buyIn.price} Структура:{" "}
                    {
                      template.settings.blindStructure.rows.filter(
                        (row) => !row.isBreak,
                      ).length
                    }{" "}
                    уровней
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        startFromTemplate(template.id, template.name)
                      }
                      className="rounded-lg bg-[#e94560] px-3 py-2 text-xs font-bold text-white hover:bg-[#d63b55]"
                    >
                      Использовать
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTemplateName(template.name);
                        setDialog({ kind: "rename-template", id: template.id });
                      }}
                      className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-600 navy:border-slate-700 navy:text-slate-300"
                    >
                      Переименовать
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDialog({ kind: "delete-template", id: template.id })
                      }
                      className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-bold text-gray-600 hover:text-red-600 navy:border-slate-700 navy:text-slate-300"
                    >
                      Удалить
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
        <Footer />
      </main>
      {dialog && (
        <AppDialog
          title={
            dialog.kind === "delete-session"
              ? "Удалить турнир?"
              : dialog.kind === "delete-template"
                ? "Удалить шаблон?"
                : "Переименовать шаблон"
          }
          description={
            dialog.kind === "delete-session"
              ? "Турнир и все связанные с ним результаты будут удалены без возможности восстановления."
              : dialog.kind === "delete-template"
                ? "Сохранённый шаблон будет удалён. Уже созданные турниры не изменятся."
                : "Укажите новое название сохранённого шаблона."
          }
          confirmLabel={
            dialog.kind === "rename-template" ? "Сохранить" : "Удалить"
          }
          cancelLabel="Отмена"
          danger={dialog.kind !== "rename-template"}
          inputValue={
            dialog.kind === "rename-template" ? templateName : undefined
          }
          inputLabel="Название шаблона"
          inputPlaceholder="Название шаблона"
          onInputChange={setTemplateName}
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            if (dialog.kind === "delete-session") deleteSession(dialog.id);
            if (dialog.kind === "delete-template") deleteTemplate(dialog.id);
            if (dialog.kind === "rename-template" && templateName.trim()) {
              renameTemplate(dialog.id, templateName.trim());
            }
            setDialog(null);
          }}
        />
      )}
    </div>
  );
}
