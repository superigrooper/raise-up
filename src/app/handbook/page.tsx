"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Footer from "@/components/Footer";
import { combinations } from "@/db/combinations";
import { positionCharts } from "@/db/positionCharts";
import { termCategories, terms } from "@/db/terms";
import { usePokerStore } from "@/store/usePokerStore";
import type { Tab, Theme } from "@/types/poker";
import getThemeClass from "@/utils/getThemeClass";

export default function HandbookPage() {
  const theme: Theme = usePokerStore((state) => state.theme);

  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("combinations");
  const [dictionaryQuery, setDictionaryQuery] = useState("");
  const [dictionaryCategory, setDictionaryCategory] =
    useState<(typeof termCategories)[number]["id"]>("all");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  const normalizedQuery = dictionaryQuery.trim().toLocaleLowerCase("ru");
  const filteredTerms = terms.filter((term) => {
    const matchesCategory =
      dictionaryCategory === "all" || term.category === dictionaryCategory;
    const searchableText =
      `${term.title} ${term.english} ${term.descr}`.toLocaleLowerCase("ru");

    return matchesCategory && searchableText.includes(normalizedQuery);
  });
  const visibleCategories = termCategories.filter(
    (category) =>
      category.id !== "all" &&
      filteredTerms.some((term) => term.category === category.id),
  );

  return (
    <div
      className={`min-h-screen transition-colors duration-200 p-4 md:p-8 flex flex-col items-center font-sans ${getThemeClass(theme)}`}
    >
      <div className="w-full max-w-screen-2xl bg-white navy:bg-[#121224] p-5 md:p-6 rounded-2xl shadow-lg border border-gray-200 navy:border-slate-800">
        {/* Шапка справочника */}
        <header className="mb-6 flex items-center justify-between border-b pb-4 border-gray-100 navy:border-slate-900/60">
          <div>
            <h1 className="text-2xl font-black">📚 Справочник игрока</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Шпаргалка по комбинациям, позициям и терминологии
            </p>
          </div>
        </header>

        {/* Меню переключения вкладок (Табы) */}
        <div className="grid grid-cols-3 gap-2 bg-gray-100 navy:bg-[#0b0b14] p-1.5 rounded-xl mb-6 border border-gray-200/50 navy:border-slate-900/30">
          <button
            type="button"
            onClick={() => setActiveTab("combinations")}
            className={`py-2 px-1 text-center text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeTab === "combinations"
                ? "bg-[#e94560] text-white shadow-sm"
                : "text-gray-500 hover:text-gray-900 navy:hover:text-slate-200"
            }`}
          >
            🙌 Комбинации
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("charts")}
            className={`py-2 px-1 text-center text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeTab === "charts"
                ? "bg-[#e94560] text-white shadow-sm"
                : "text-gray-500 hover:text-gray-900 navy:hover:text-slate-200"
            }`}
          >
            📈 Чарты рук
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("dictionary")}
            className={`py-2 px-1 text-center text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeTab === "dictionary"
                ? "bg-[#e94560] text-white shadow-sm"
                : "text-gray-500 hover:text-gray-900 navy:hover:text-slate-200"
            }`}
          >
            📖 Словарь
          </button>
        </div>

        {/* КОНТЕНТ ВКЛАДОК */}
        <main className="min-h-[350px]">
          {/* ВКЛАДКА 1: КОМБИНАЦИИ */}
          {activeTab === "combinations" && (
            <ul className=" animate-fadeIn">
              {combinations.map((combination) => (
                <li key={combination.path} className="p-1">
                  <Link
                    title="Подробнее..."
                    href={combination.path}
                    className="p-1 rounded-xl border border-gray-100 navy:border-slate-900/30 bg-gray-50/50 navy:bg-[#0b0b14]/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                  >
                    <div>
                      <h3 className="text-xl font-black text-gray-900 navy:text-slate-100">
                        {combination.name}
                      </h3>
                      <p className="text-xs text-gray-400 navy:text-slate-400 mt-0.5">
                        {combination.desc}
                      </p>
                    </div>
                    <div className="font-mono text-2xl font-bold bg-white navy:bg-[slategray] px-2.5 py-1 rounded-md border border-gray-200 navy:border-slate-800 self-start sm:self-center">
                      {combination.example}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {/* ВКЛАДКА 2: ЧАРТЫ РУК */}
          {activeTab === "charts" && (
            <div className="space-y-5 animate-fadeIn">
              {positionCharts.map((item) => (
                <div
                  key={item.pos}
                  className="p-4 rounded-xl border border-gray-100  navy:border-slate-900/40 bg-gray-50/50 navy:bg-[#0b0b14]/30"
                >
                  <h3 className="text-sm font-black mb-1.5">{item.pos}</h3>
                  <div className="text-xs font-mono text-[#e94560] bg-white navy:bg-[#0b0b14] p-2.5 rounded-lg border border-gray-100 navy:border-slate-800 mb-2 font-bold break-all">
                    Что играть: {item.hands}
                  </div>
                  <p className="text-xs text-gray-500 navy:text-slate-400 leading-relaxed font-medium">
                    {item.strategy}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* ВКЛАДКА 3: СЛОВАРЬ */}
          {activeTab === "dictionary" && (
            <div className="space-y-5 animate-fadeIn">
              <header className="border-b border-slate-200 navy:border-slate-700 pb-5">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 navy:text-white tracking-tight mb-2">
                  Покерный словарь
                </h2>
                <p className="text-sm text-slate-600 navy:text-slate-400">
                  Основные термины, сокращения и выражения, которые встречаются
                  за покерным столом.
                </p>
              </header>

              <div className="space-y-3">
                <label
                  htmlFor="poker-glossary-search"
                  className="block text-xs font-bold text-slate-600 navy:text-slate-300"
                >
                  Поиск по термину или определению
                </label>
                <input
                  id="poker-glossary-search"
                  type="search"
                  value={dictionaryQuery}
                  onChange={(event) => setDictionaryQuery(event.target.value)}
                  placeholder="Например: рейз, эквити, button..."
                  className="w-full rounded-xl border border-slate-200 navy:border-slate-700 bg-white navy:bg-[#0b0b14] px-4 py-3 text-sm text-slate-900 navy:text-white outline-none focus:border-[#e94560] focus:ring-2 focus:ring-[#e94560]/20"
                />
                <nav
                  className="flex flex-wrap gap-2"
                  aria-label="Категории словаря"
                >
                  {termCategories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setDictionaryCategory(category.id)}
                      aria-pressed={dictionaryCategory === category.id}
                      className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        dictionaryCategory === category.id
                          ? "border-[#e94560] bg-[#e94560] text-white"
                          : "border-slate-200 navy:border-slate-700 text-slate-600 navy:text-slate-300 hover:border-[#e94560]"
                      }`}
                    >
                      {category.label}
                    </button>
                  ))}
                </nav>
                <p className="text-xs text-slate-400 navy:text-slate-500">
                  Найдено терминов: {filteredTerms.length} из {terms.length}
                </p>
              </div>

              {filteredTerms.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 navy:border-slate-700 p-8 text-center">
                  <p className="font-bold text-slate-700 navy:text-slate-200">
                    Ничего не найдено
                  </p>
                  <p className="text-sm text-slate-500 navy:text-slate-400 mt-1">
                    Попробуйте изменить запрос или выбрать другую категорию.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setDictionaryQuery("");
                      setDictionaryCategory("all");
                    }}
                    className="mt-4 text-sm font-bold text-[#e94560] hover:underline cursor-pointer"
                  >
                    Сбросить поиск
                  </button>
                </div>
              ) : (
                <div className="space-y-7">
                  {visibleCategories.map((category) => (
                    <section key={category.id}>
                      <h3 className="text-lg font-bold text-slate-900 navy:text-white mb-3 border-l-4 border-emerald-500 pl-3">
                        {category.label}
                      </h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {filteredTerms
                          .filter((term) => term.category === category.id)
                          .map((term) => (
                            <article
                              key={term.english}
                              className="p-4 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]"
                            >
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 mb-2">
                                <h4 className="font-bold text-slate-900 navy:text-white">
                                  {term.title}
                                </h4>
                                <span className="text-xs font-mono text-slate-400">
                                  {term.english}
                                </span>
                              </div>
                              <p className="text-sm leading-relaxed text-slate-600 navy:text-slate-300">
                                {term.descr}
                              </p>
                            </article>
                          ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              <footer className="p-4 rounded-xl bg-slate-50 navy:bg-[#0b0b14] border border-slate-200 navy:border-slate-800">
                <p className="text-xs leading-relaxed text-slate-500 navy:text-slate-400">
                  Значение термина может зависеть от формата игры и контекста
                  раздачи. Словарь объясняет общепринятое употребление, а не
                  заменяет регламент конкретного турнира.
                </p>
              </footer>
            </div>
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
}
