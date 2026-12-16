"use client";

import Link from "next/link";
import Footer from "@/components/Footer";
import { navigation } from "@/lib/navigation";
import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";
import getThemeClass from "@/utils/getThemeClass";

export default function MainMenu() {
  const theme: Theme = usePokerStore((state) => state.theme);

  return (
    <div
      className={`flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center px-4 py-6 font-sans transition-colors duration-200 md:px-8 md:py-8 ${getThemeClass(theme)}`}
    >
      <div className="mx-auto w-full max-w-screen-xl">
        <main className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <h1 className="sr-only">Главное меню RAISE-UP</h1>
          {navigation.map((item) => {
            const isHorse = item.path === "/horse";

            return (
              <Link
                href={item.path}
                key={item.path}
                className={`group flex min-h-40 cursor-pointer flex-col justify-between rounded-2xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:p-6 ${
                  isHorse
                    ? "border-violet-200 bg-violet-50/70 hover:border-violet-500 navy:border-violet-900/60 navy:bg-violet-950/20"
                    : "border-gray-200 bg-white hover:border-[#e94560] navy:border-slate-800 navy:bg-[#121224]"
                }`}
              >
                <div>
                  <h2
                    className={`mb-2 text-lg font-bold transition-colors sm:text-xl ${
                      isHorse
                        ? "text-gray-900 group-hover:text-violet-700 navy:text-slate-100 navy:group-hover:text-violet-300"
                        : "text-gray-900 group-hover:text-[#e94560] navy:text-slate-100"
                    }`}
                  >
                    {item.title}
                  </h2>
                  <p className="text-sm leading-relaxed text-gray-600 navy:text-slate-300">
                    {item.desc}
                  </p>
                </div>
                <div
                  className={`mt-5 flex items-center gap-1 text-xs font-bold uppercase tracking-wider transition-colors ${
                    isHorse
                      ? "text-violet-700 navy:text-violet-300"
                      : "text-[#e94560]"
                  }`}
                >
                  Открыть раздел <span aria-hidden="true">→</span>
                </div>
              </Link>
            );
          })}
        </main>
        <Footer />
      </div>
    </div>
  );
}
