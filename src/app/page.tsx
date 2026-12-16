"use client";

import type { AppIconName } from "@/components/AppIcon";
import Footer from "@/components/Footer";
import SectionNavigationCard from "@/components/SectionNavigationCard";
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
      className={`min-h-[calc(100dvh-4rem)] w-full bg-[var(--ru-color-app-bg)] px-3 py-6 font-sans transition-colors duration-200 md:px-6 md:py-7 ${getThemeClass(theme)}`}
    >
      <div
        data-testid="app-content-container"
        className="mx-auto flex w-full max-w-[1920px] flex-col"
      >
        <header
          data-testid="page-intro"
          className="mb-6 border-b border-[var(--ru-color-border)] pb-5 sm:mb-7 sm:pb-6"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ru-color-text-subtle)]">
            Турнирный инструмент
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--ru-color-text)] sm:text-[28px]">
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
              actionLabel="Перейти"
            />
          ))}
        </main>
        <Footer />
      </div>
    </div>
  );
}
