"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AppIcon from "@/components/AppIcon";
import PwaControls from "@/components/PwaControls";
import { ThemeSelector } from "@/components/ThemeSelector";

export default function AppTopBar() {
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const isInfoPage = pathname === "/info";

  return (
    <div
      data-testid="app-top-bar"
      className="sticky top-0 z-40 w-full border-b border-[var(--ru-color-border)] bg-[var(--ru-color-surface)]/95 backdrop-blur-xl"
    >
      <div className="mx-auto grid min-h-16 w-full max-w-[1920px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 px-3 py-2 md:px-5 lg:flex lg:justify-between lg:gap-4 lg:px-6 lg:py-0">
        <div
          data-testid="app-top-bar-primary"
          className="flex min-w-0 items-center gap-2 lg:gap-5"
        >
          <span className="inline-flex shrink-0 items-center gap-2 text-sm font-bold tracking-[0.16em] text-[var(--ru-color-text)] sm:text-base">
            <AppIcon name="brand" size={28} />
            <span>TWOSEVENCALL</span>
          </span>
          {!isHomePage && (
            <Link
              href="/"
              aria-label="На главную"
              className="inline-flex min-h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface-muted)] px-0 text-sm font-semibold text-[var(--ru-color-text-muted)] transition-colors hover:border-[var(--ru-color-accent)] hover:text-[var(--ru-color-accent)] lg:min-h-10 lg:w-auto lg:gap-2 lg:px-3"
            >
              <AppIcon name="home" size={16} />
              <span className="hidden lg:inline">На главную</span>
            </Link>
          )}
        </div>

        <div
          data-testid="app-top-bar-actions"
          className="col-span-2 flex min-w-0 items-center justify-end gap-1 sm:gap-2 lg:col-span-1 lg:shrink-0 lg:gap-3"
        >
          <PwaControls showInstallButton={!isHomePage} />
          {!isInfoPage && (
            <Link
              href="/info"
              aria-label="Инфо — информация TWOSEVENCALL"
              className="inline-flex min-h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface-muted)] px-0 text-sm font-semibold text-[var(--ru-color-text-muted)] transition-colors hover:border-[var(--ru-color-accent)] hover:text-[var(--ru-color-accent)] lg:min-h-10 lg:w-auto lg:gap-2 lg:px-3"
            >
              <AppIcon name="info" size={16} />
              <span className="hidden lg:inline">Инфо</span>
            </Link>
          )}
          <ThemeSelector />
        </div>
      </div>
    </div>
  );
}
