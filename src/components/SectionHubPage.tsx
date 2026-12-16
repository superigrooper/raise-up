"use client";

import Link from "next/link";
import AppIcon, { type AppIconName } from "@/components/AppIcon";
import Footer from "@/components/Footer";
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
}

const cardClass =
  "group flex min-h-40 flex-col justify-between rounded-xl border border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] p-5 transition-colors hover:border-[var(--ru-color-accent)] sm:p-6";

function CardContent({ item }: { item: SectionHubItem }) {
  return (
    <>
      <div>
        <div className="mb-4 flex size-10 items-center justify-center rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface-muted)] text-[var(--ru-color-text-muted)] transition-colors group-hover:text-[var(--ru-color-accent)]">
          <AppIcon name={item.icon ?? "app"} size={20} />
        </div>
        <h2 className="text-base font-semibold text-[var(--ru-color-text)] transition-colors group-hover:text-[var(--ru-color-accent)] sm:text-lg">
          {item.title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-[var(--ru-color-text-muted)]">
          {item.description}
        </p>
      </div>
      <span className="mt-5 text-xs font-semibold text-[var(--ru-color-accent)]">
        {item.actionLabel ??
          (item.external ? "Открыть ссылку ↗" : "Открыть раздел →")}
      </span>
    </>
  );
}

export default function SectionHubPage({
  eyebrow,
  title,
  description,
  items,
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

        <main className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) =>
            item.external ? (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className={cardClass}
              >
                <CardContent item={item} />
              </a>
            ) : (
              <Link key={item.href} href={item.href} className={cardClass}>
                <CardContent item={item} />
              </Link>
            ),
          )}
        </main>
        <Footer />
      </div>
    </div>
  );
}
