"use client";

import Link from "next/link";
import AppIcon, { type AppIconName } from "@/components/AppIcon";
import Footer from "@/components/Footer";
import { navigation } from "@/lib/navigation";
import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";
import getThemeClass from "@/utils/getThemeClass";

const navigationIcons: Record<string, AppIconName> = {
  "/tournaments": "tournament",
  "/timer": "timer",
  "/horse": "app",
  "/tools": "tools",
  "/info": "info",
  "/backup": "backup",
  "/contacts": "contacts",
};

export default function MainMenu() {
  const theme: Theme = usePokerStore((state) => state.theme);

  return (
    <div
      className={`min-h-[calc(100dvh-4rem)] w-full px-3 py-6 font-sans transition-colors duration-200 md:px-5 md:py-8 ${getThemeClass(theme)}`}
    >
      <div
          data-testid="app-content-container"
          className="mx-auto flex w-full max-w-[1920px] flex-col"
        >
        <header className="mb-7">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ru-color-accent)]">
            Турнирный инструмент
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--ru-color-text)] sm:text-3xl">
            Панель управления
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--ru-color-text-muted)]">
            Подготовка, проведение и анализ покерных турниров.
          </p>
        </header>

        <main className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {navigation.map((item) => (
            <Link
              href={item.path}
              key={item.path}
              className="group flex min-h-40 flex-col justify-between rounded-xl border border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] p-5 transition-colors hover:border-[var(--ru-color-accent)] sm:p-6"
            >
              <div>
                <div className="mb-4 flex size-10 items-center justify-center rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface-muted)] text-[var(--ru-color-text-muted)] transition-colors group-hover:text-[var(--ru-color-accent)]">
                  <AppIcon name={navigationIcons[item.path]} size={20} />
                </div>
                <h2 className="text-base font-semibold text-[var(--ru-color-text)] transition-colors group-hover:text-[var(--ru-color-accent)] sm:text-lg">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-[var(--ru-color-text-muted)]">
                  {item.desc}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-[var(--ru-color-accent)]">
                Открыть раздел <span aria-hidden="true">→</span>
              </span>
            </Link>
          ))}
        </main>
        <Footer />
      </div>
    </div>
  );
}
