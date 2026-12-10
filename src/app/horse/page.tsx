"use client";

import Link from "next/link";
import Footer from "@/components/Footer";
import { ThemeSelector } from "@/components/ThemeSelector";
import { usePokerStore } from "@/store/usePokerStore";
import getThemeClass from "@/utils/getThemeClass";

export default function HorsePage() {
  const theme = usePokerStore((state) => state.theme);
  const hasHydrated = usePokerStore((state) => state._hasHydrated);

  if (!hasHydrated) return null;

  return (
    <div
      className={`min-h-screen p-4 md:p-8 flex flex-col items-center transition-colors duration-200 ${getThemeClass(theme)}`}
    >
      <div className="w-full max-w-4xl">
        <header className="mb-8 flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center sm:justify-between navy:border-slate-850">
          <div className="flex flex-col gap-2">
            <Link
              href="/"
              className="w-fit text-xs font-bold text-[#e94560] hover:underline"
            >
              ◀ В меню
            </Link>
            <h1 className="text-3xl font-black tracking-tight text-gray-900 navy:text-slate-100">
              H.O.R.S.E.
            </h1>
            <p className="text-sm text-gray-500 navy:text-slate-400">
              Самостоятельный режим смешанного турнира
            </p>
          </div>
          <ThemeSelector />
        </header>

        <main className="space-y-6">
          <section className="rounded-2xl border border-violet-500/30 bg-white p-6 shadow-sm navy:bg-[#121224]">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-violet-600 navy:text-violet-300">
              Новый игровой режим
            </p>
            <h2 className="mb-3 text-xl font-bold text-gray-900 navy:text-slate-100">
              Игра по раздачам, а не по времени
            </h2>
            <p className="text-sm leading-relaxed text-gray-600 navy:text-slate-300">
              Новый H.O.R.S.E. будет работать независимо от классического
              турнирного таймера. Переход между дисциплинами будет происходить
              после заданного числа раздач, а лимиты будут повышаться по
              собственной структуре режима.
            </p>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-6 navy:border-slate-800 navy:bg-[#121224]">
            <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-gray-700 navy:text-slate-200">
              Порядок дисциплин
            </h2>
            <div className="grid grid-cols-5 gap-2 text-center">
              {[
                ["H", "Hold’em"],
                ["O", "Omaha"],
                ["R", "Razz"],
                ["S", "Stud"],
                ["E", "Stud Hi-Lo"],
              ].map(([letter, name]) => (
                <div
                  key={letter}
                  className="rounded-xl border border-violet-500/20 bg-violet-500/5 px-1 py-3"
                >
                  <div className="text-2xl font-black text-violet-600 navy:text-violet-300">
                    {letter}
                  </div>
                  <div className="mt-1 text-[10px] font-semibold text-gray-500 navy:text-slate-400 sm:text-xs">
                    {name}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm leading-relaxed text-gray-500 navy:text-slate-400">
              В каждой дисциплине число раздач будет связано с количеством
              игроков. Параметры, пресеты и сохранённое состояние нового режима
              будут отделены от классического турнирного таймера.
            </p>
          </section>

          <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
            <h2 className="mb-2 text-sm font-bold text-amber-700 navy:text-amber-300">
              Перенос выполняется поэтапно
            </h2>
            <p className="mb-4 text-sm leading-relaxed text-gray-600 navy:text-slate-300">
              Сейчас создана отдельная страница и точка входа. Счётчик раздач,
              настройки игроков, редактор структуры и независимое сохранение
              будут добавлены следующими этапами. Старый H.O.R.S.E. пока
              остаётся доступен в пресетах турнирного таймера.
            </p>
            <Link
              href="/timer"
              className="inline-flex items-center justify-center rounded-xl bg-[#e94560] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#d63853]"
            >
              Открыть текущий турнирный таймер
            </Link>
          </section>
        </main>

        <Footer />
      </div>
    </div>
  );
}
