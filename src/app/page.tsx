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

const primaryPaths = new Set(["/tournaments", "/timer", "/horse"]);

const actionLabels: Record<string, string> = {
  "/tournaments": "Перейти к созданию",
  "/timer": "Запустить таймер",
  "/horse": "Открыть режим",
};

export default function MainMenu() {
  const theme: Theme = usePokerStore((state) => state.theme);
  const primaryNavigation = navigation.filter((item) =>
    primaryPaths.has(item.path),
  );
  const secondaryNavigation = navigation.filter(
    (item) => !primaryPaths.has(item.path),
  );

  return (
    <div
      className={[
        "min-h-[calc(100dvh-4rem)] w-full bg-[var(--ru-color-app-bg)] px-3 py-6 font-sans transition-colors duration-200 md:px-6 md:py-7",
        getThemeClass(theme),
      ].join(" ")}
    >
      <div
        data-testid="app-content-container"
        className="mx-auto flex w-full max-w-[1920px] flex-col"
      >
        <header
          data-testid="page-intro"
          className="mb-8 border-b border-[var(--ru-color-border)] pb-6 sm:mb-9"
        >
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--ru-color-text-subtle)]">
            TWOSEVENCALL / Рабочая область
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-[var(--ru-color-text)] sm:text-[30px]">
            Панель управления
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--ru-color-text-muted)]">
            Подготовка, проведение и анализ покерных турниров.
          </p>
        </header>

        <main className="flex-1 space-y-8">
          <section aria-labelledby="home-primary-heading">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="home-primary-heading"
                  className="text-base font-semibold tracking-tight text-[var(--ru-color-text)]"
                >
                  Игровые режимы
                </h2>
                <p className="mt-1 text-xs text-[var(--ru-color-text-muted)]">
                  Выберите формат игры или настройте новый турнир.
                </p>
              </div>
              <span className="text-[10px] font-semibold tabular-nums text-[var(--ru-color-text-subtle)]">
                01 — 03
              </span>
            </div>

            <div
              data-testid="home-primary-navigation"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-12"
            >
              {primaryNavigation.map((item) => (
                <div
                  key={item.path}
                  className={
                    item.path === "/tournaments"
                      ? "sm:col-span-2 xl:col-span-6"
                      : "sm:col-span-1 xl:col-span-3"
                  }
                >
                  <SectionNavigationCard
                    href={item.path}
                    title={item.title}
                    description={item.desc}
                    icon={navigationIcons[item.path]}
                    actionLabel={actionLabels[item.path]}
                    variant={
                      item.path === "/tournaments" ? "primary" : "default"
                    }
                  />
                </div>
              ))}
            </div>
          </section>

          <section aria-labelledby="home-secondary-heading">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="home-secondary-heading"
                  className="text-base font-semibold tracking-tight text-[var(--ru-color-text)]"
                >
                  Дополнительные разделы
                </h2>
                <p className="mt-1 text-xs text-[var(--ru-color-text-muted)]">
                  Инструменты, справка и управление данными.
                </p>
              </div>
              <span className="text-[10px] font-semibold tabular-nums text-[var(--ru-color-text-subtle)]">
                04 — 07
              </span>
            </div>

            <div
              data-testid="home-secondary-navigation"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
            >
              {secondaryNavigation.map((item) => (
                <SectionNavigationCard
                  key={item.path}
                  href={item.path}
                  title={item.title}
                  description={item.desc}
                  icon={navigationIcons[item.path]}
                />
              ))}
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </div>
  );
}
