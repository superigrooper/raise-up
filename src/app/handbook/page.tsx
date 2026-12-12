"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Footer from "@/components/Footer";
import { combinations } from "@/db/combinations";
import { positionCharts } from "@/db/positionCharts";
import type { HandbookSectionId } from "@/db/terms";
import {
  handbookSections,
  handbookSources,
  termCategories,
  terms,
} from "@/db/terms";
import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";
import getThemeClass from "@/utils/getThemeClass";

type BasicsView = "concepts" | "combinations" | "charts";

export default function HandbookPage() {
  const theme: Theme = usePokerStore((state) => state.theme);
  const [isMounted, setIsMounted] = useState(false);
  const [activeSection, setActiveSection] =
    useState<HandbookSectionId>("basics");
  const [activeBasicsView, setActiveBasicsView] =
    useState<BasicsView>("concepts");
  const [dictionaryQuery, setDictionaryQuery] = useState("");
  const [dictionaryCategory, setDictionaryCategory] = useState("all");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  const activeSectionInfo =
    handbookSections.find((section) => section.id === activeSection) ??
    handbookSections[0];
  const currentSectionTerms = terms.filter(
    (term) => term.section === activeSection,
  );
  const categories = termCategories[activeSection];
  const normalizedQuery = dictionaryQuery.trim().toLocaleLowerCase("ru");

  const filteredTerms = currentSectionTerms.filter((term) => {
    const matchesCategory =
      dictionaryCategory === "all" || term.category === dictionaryCategory;
    const searchableText = [
      term.title,
      term.english,
      term.descr,
      term.formula ?? "",
      term.example ?? "",
      term.note ?? "",
      term.keywords ?? "",
      ...(term.details ?? []),
    ]
      .join(" ")
      .toLocaleLowerCase("ru");

    return matchesCategory && searchableText.includes(normalizedQuery);
  });

  const visibleCategories = categories.filter(
    (category) =>
      category.id !== "all" &&
      filteredTerms.some((term) => term.category === category.id),
  );
  const showConcepts =
    activeSection !== "basics" || activeBasicsView === "concepts";

  return (
    <div
      className={`min-h-screen transition-colors duration-200 p-4 md:p-8 flex flex-col items-center font-sans ${getThemeClass(theme)}`}
    >
      <div className="w-full max-w-screen-2xl bg-white navy:bg-[#121224] p-5 md:p-6 rounded-2xl shadow-lg border border-gray-200 navy:border-slate-800">
        <header className="mb-6 border-b border-gray-100 navy:border-slate-900/60 pb-5">
          <h1 className="text-2xl font-black">📚 Справочник игрока</h1>
          <p className="text-sm text-gray-500 navy:text-slate-400 mt-1">
            От базовых понятий до тонкостей кэш-игры и турнирной стратегии.
          </p>
        </header>

        <nav
          className="grid grid-cols-3 gap-2 bg-gray-100 navy:bg-[#0b0b14] p-1.5 rounded-xl mb-6 border border-gray-200/50 navy:border-slate-900/30"
          aria-label="Разделы справочника"
        >
          {handbookSections.map((section) => (
            <button
              key={section.id}
              type="button"
              onClick={() => {
                setActiveSection(section.id);
                setDictionaryQuery("");
                setDictionaryCategory("all");
              }}
              aria-pressed={activeSection === section.id}
              className={[
                "py-3 px-2 text-center text-sm font-bold rounded-lg transition-all cursor-pointer",
                activeSection === section.id
                  ? "bg-[#e94560] text-white shadow-sm"
                  : "text-gray-500 hover:text-gray-900 navy:hover:text-slate-200",
              ].join(" ")}
            >
              {section.label}
            </button>
          ))}
        </nav>

        <main className="min-h-[350px] space-y-6">
          <header className="border-b border-slate-200 navy:border-slate-700 pb-5">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 navy:text-white tracking-tight mb-2">
              {activeSectionInfo.label}
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 navy:text-slate-400">
              {activeSectionInfo.description}
            </p>
          </header>

          {activeSection === "basics" && (
            <nav
              className="flex flex-wrap gap-2"
              aria-label="Материалы раздела Основы покера"
            >
              {[
                { id: "concepts", label: "Понятия и математика" },
                { id: "combinations", label: "Комбинации" },
                { id: "charts", label: "Чарты стартовых рук" },
              ].map((view) => (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => setActiveBasicsView(view.id as BasicsView)}
                  aria-pressed={activeBasicsView === view.id}
                  className={[
                    "rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer",
                    activeBasicsView === view.id
                      ? "border-[#e94560] bg-[#e94560] text-white"
                      : "border-slate-200 navy:border-slate-700 text-slate-600 navy:text-slate-300 hover:border-[#e94560]",
                  ].join(" ")}
                >
                  {view.label}
                </button>
              ))}
            </nav>
          )}

          {activeSection === "basics" &&
            activeBasicsView === "combinations" && (
              <section aria-label="Комбинации покера">
                <ul className="space-y-2 animate-fadeIn">
                  {combinations.map((combination) => (
                    <li key={combination.path}>
                      <Link
                        title="Подробнее..."
                        href={combination.path}
                        className="p-3 rounded-xl border border-gray-100 navy:border-slate-900/30 bg-gray-50/50 navy:bg-[#0b0b14]/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                      >
                        <div>
                          <h3 className="text-lg font-black text-gray-900 navy:text-slate-100">
                            {combination.name}
                          </h3>
                          <p className="text-xs text-gray-500 navy:text-slate-400 mt-0.5">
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
              </section>
            )}

          {activeSection === "basics" && activeBasicsView === "charts" && (
            <section
              className="space-y-4 animate-fadeIn"
              aria-label="Чарты стартовых рук"
            >
              <p className="text-sm text-slate-600 navy:text-slate-400">
                Это учебные ориентиры для знакомства с позиционной игрой, а не
                универсальные чарты для любого стола. Диапазон зависит от
                формата, числа игроков, размеров стеков и действий соперников.
              </p>
              {positionCharts.map((item) => (
                <article
                  key={item.pos}
                  className="p-4 rounded-xl border border-gray-100 navy:border-slate-900/40 bg-gray-50/50 navy:bg-[#0b0b14]/30"
                >
                  <h3 className="text-sm font-black mb-1.5">{item.pos}</h3>
                  <div className="text-xs font-mono text-[#e94560] bg-white navy:bg-[#0b0b14] p-2.5 rounded-lg border border-gray-100 navy:border-slate-800 mb-2 font-bold break-all">
                    Пример диапазона: {item.hands}
                  </div>
                  <p className="text-xs text-gray-600 navy:text-slate-400 leading-relaxed font-medium">
                    {item.strategy}
                  </p>
                </article>
              ))}
            </section>
          )}

          {showConcepts && (
            <section className="space-y-5 animate-fadeIn">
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
                  placeholder="Например: эквити, рейк, аддон, ICM..."
                  className="w-full rounded-xl border border-slate-200 navy:border-slate-700 bg-white navy:bg-[#0b0b14] px-4 py-3 text-sm text-slate-900 navy:text-white outline-none focus:border-[#e94560] focus:ring-2 focus:ring-[#e94560]/20"
                />
                <nav
                  className="flex flex-wrap gap-2"
                  aria-label={`Категории: ${activeSectionInfo.label}`}
                >
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => setDictionaryCategory(category.id)}
                      aria-pressed={dictionaryCategory === category.id}
                      className={[
                        "rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer",
                        dictionaryCategory === category.id
                          ? "border-[#e94560] bg-[#e94560] text-white"
                          : "border-slate-200 navy:border-slate-700 text-slate-600 navy:text-slate-300 hover:border-[#e94560]",
                      ].join(" ")}
                    >
                      {category.label}
                    </button>
                  ))}
                </nav>
                <p
                  className="text-xs text-slate-400 navy:text-slate-500"
                  aria-live="polite"
                >
                  Найдено тем: {filteredTerms.length} из{" "}
                  {currentSectionTerms.length}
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
                              {term.details && (
                                <div className="mt-3 space-y-2">
                                  {term.details.map((detail) => (
                                    <p
                                      key={detail}
                                      className="text-sm leading-relaxed text-slate-600 navy:text-slate-300"
                                    >
                                      {detail}
                                    </p>
                                  ))}
                                </div>
                              )}
                              {term.formula && (
                                <div className="mt-3 rounded-lg bg-slate-50 navy:bg-[#0b0b14] border border-slate-200 navy:border-slate-700 p-3">
                                  <p className="text-[11px] uppercase tracking-wide font-bold text-slate-500 navy:text-slate-400 mb-1">
                                    Формула
                                  </p>
                                  <p className="text-sm font-mono leading-relaxed text-slate-800 navy:text-slate-100">
                                    {term.formula}
                                  </p>
                                </div>
                              )}
                              {term.example && (
                                <p className="mt-3 text-sm leading-relaxed text-slate-600 navy:text-slate-300">
                                  <strong className="text-slate-800 navy:text-slate-100">
                                    Пример.{" "}
                                  </strong>
                                  {term.example}
                                </p>
                              )}
                              {term.note && (
                                <p className="mt-3 text-xs leading-relaxed text-slate-500 navy:text-slate-400 border-l-2 border-amber-400 pl-3">
                                  {term.note}
                                </p>
                              )}
                            </article>
                          ))}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              <section className="rounded-xl border border-slate-200 navy:border-slate-800 p-4">
                <h3 className="font-bold text-slate-800 navy:text-slate-100 mb-2">
                  Источники и дополнительное чтение
                </h3>
                <ul className="space-y-2">
                  {handbookSources[activeSection].map((source) => (
                    <li key={source.url}>
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-sm text-[#d93652] navy:text-[#ff7188] hover:underline"
                      >
                        {source.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>

              <footer className="p-4 rounded-xl bg-slate-50 navy:bg-[#0b0b14] border border-slate-200 navy:border-slate-800">
                <p className="text-xs leading-relaxed text-slate-500 navy:text-slate-400">
                  Термины помогают понять общую логику игры, но не заменяют
                  правила конкретного стола или регламент турнира. Уточняйте
                  условия бай-ина, комиссий, повторного входа, выплат и
                  специальных форматов у организатора.
                </p>
              </footer>
            </section>
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
}
