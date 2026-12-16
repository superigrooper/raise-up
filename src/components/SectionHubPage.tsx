"use client";

import type { ReactNode } from "react";
import type { AppIconName } from "@/components/AppIcon";
import Footer from "@/components/Footer";
import SectionNavigationCard from "@/components/SectionNavigationCard";
import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";
import getThemeClass from "@/utils/getThemeClass";

export interface SectionHubItem {
  title: string;
  description: string;
  href: string;
  external?: boolean;
  actionLabel?: string;
  icon?: AppIconName;
}

interface SectionHubPageProps {
  eyebrow: string;
  title: string;
  description: string;
  items: SectionHubItem[];
  beforeItems?: ReactNode;
}

export default function SectionHubPage({
  eyebrow,
  title,
  description,
  items,
  beforeItems,
}: SectionHubPageProps) {
  const theme: Theme = usePokerStore((state) => state.theme);

  return (
    <div
      className={`min-h-[calc(100dvh-4rem)] w-full px-3 py-6 font-sans transition-colors duration-200 md:px-5 md:py-8 ${getThemeClass(theme)}`}
    >
      <div
        data-testid="app-content-container"
        className="mx-auto flex w-full max-w-[1920px] flex-col"
      >
        <header className="mb-6 rounded-xl border border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] p-5 sm:p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ru-color-accent)]">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--ru-color-text)] sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--ru-color-text-muted)]">
            {description}
          </p>
        </header>

        {beforeItems}

        <main className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <SectionNavigationCard
              key={item.href}
              {...item}
              icon={item.icon ?? "app"}
            />
          ))}
        </main>
        <Footer />
      </div>
    </div>
  );
}
