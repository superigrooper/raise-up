"use client";

import type { AppIconName } from "@/components/AppIcon";
import SectionNavigationCard from "@/components/SectionNavigationCard";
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
            <SectionNavigationCard
              key={item.path}
              href={item.path}
              title={item.title}
              description={item.desc}
              icon={navigationIcons[item.path]}
              actionLabel="Открыть раздел →"
            />
          ))}
        </main>
        <Footer />
      </div>
    </div>
  );
}
