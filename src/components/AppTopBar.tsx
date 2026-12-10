"use client";

import Link from "next/link";
import { ThemeSelector } from "@/components/ThemeSelector";

export default function AppTopBar() {
  return (
    <div className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/90 shadow-sm backdrop-blur-xl navy:border-slate-800 navy:bg-[#090916]/90">
      <div className="mx-auto flex h-16 w-full max-w-screen-2xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="На главную"
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm font-bold text-gray-700 transition-colors hover:border-violet-500 hover:text-violet-600 navy:border-slate-700 navy:bg-slate-900 navy:text-slate-200 navy:hover:text-violet-300"
        >
          <span aria-hidden="true" className="text-base">⌂</span>
          На главную
        </Link>
        <ThemeSelector />
      </div>
    </div>
  );
}
