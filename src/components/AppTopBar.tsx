"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import PwaControls from "@/components/PwaControls";
import { ThemeSelector } from "@/components/ThemeSelector";

export default function AppTopBar() {
  const pathname = usePathname();
  const isHomePage = pathname === "/";
  const isGuidePage = pathname === "/guide";

  return (
    <div className="sticky top-0 z-40 w-full border-b border-gray-200 bg-white/90 shadow-sm backdrop-blur-xl navy:border-slate-800 navy:bg-[#090916]/90">
      <div className="mx-auto flex h-16 w-full max-w-screen-2xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <span className="shrink-0 text-lg font-black tracking-tight text-gray-900 navy:text-slate-100">
            RAISE-UP
          </span>
          {!isHomePage && (
            <Link
              href="/"
              aria-label="На главную"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm font-bold text-gray-700 transition-colors hover:border-violet-500 hover:text-violet-600 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200 navy:hover:text-violet-300"
            >
              <span aria-hidden="true" className="text-base">
                ⌂
              </span>
              <span className="hidden sm:inline">На главную</span>
            </Link>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <PwaControls />
          {!isGuidePage && (
            <Link
              href="/guide"
              aria-label="Справка и документация"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm font-bold text-gray-700 transition-colors hover:border-cyan-500 hover:text-cyan-700 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200 navy:hover:text-cyan-300"
            >
              <span aria-hidden="true" className="text-base">
                ?
              </span>
              <span className="hidden sm:inline">Справка</span>
            </Link>
          )}
          <ThemeSelector />
        </div>
      </div>
    </div>
  );
}
