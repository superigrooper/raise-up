"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import PwaControls from "@/components/PwaControls";
import { ThemeSelector } from "@/components/ThemeSelector";

export default function AppTopBar() {
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const isInfoPage = pathname === "/info";

  return (
    <div
      data-testid="app-top-bar"
      className="sticky top-0 z-40 w-full border-b border-gray-200 bg-white/90 shadow-sm backdrop-blur-xl navy:border-slate-800 navy:bg-[#090916]/90"
    >
      <div className="mx-auto grid min-h-16 w-full max-w-screen-2xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 px-3 py-2 lg:flex lg:justify-between lg:gap-4 lg:px-8 lg:py-0">
        <div
          data-testid="app-top-bar-primary"
          className="flex min-w-0 items-center gap-2 lg:gap-5"
        >
          <span className="shrink-0 text-base font-black tracking-tight text-gray-900 navy:text-slate-100 sm:text-lg">
            RAISE-UP
          </span>
          {!isHomePage && (
            <Link
              href="/"
              aria-label="На главную"
              className="inline-flex min-h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-0 text-sm font-bold text-gray-700 transition-colors hover:border-violet-500 hover:text-violet-600 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200 navy:hover:text-violet-300 lg:min-h-10 lg:w-auto lg:gap-2 lg:px-3"
            >
              <span aria-hidden="true" className="text-base">
                ⌂
              </span>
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
              aria-label="Инфо — информация RAISE-UP"
              className="inline-flex min-h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-0 text-sm font-bold text-gray-700 transition-colors hover:border-cyan-500 hover:text-cyan-700 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200 navy:hover:text-cyan-300 lg:min-h-10 lg:w-auto lg:gap-2 lg:px-3"
            >
              <span
                aria-hidden="true"
                className="inline-flex size-4 shrink-0 items-center justify-center"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="none"
                  className="size-4"
                  focusable="false"
                >
                  <title>Информация</title>
                  <circle
                    cx="10"
                    cy="10"
                    r="8"
                    stroke="currentColor"
                    strokeWidth="1.7"
                  />
                  <path
                    d="M10 9v5m0-7.5h.01"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span className="hidden lg:inline">Инфо</span>
            </Link>
          )}
          <ThemeSelector />
        </div>
      </div>
    </div>
  );
}
