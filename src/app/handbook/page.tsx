"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Footer from "@/components/Footer";
import { combinations } from "@/db/combinations";
import { positionCharts } from "@/db/positionCharts";
import type { HandbookSectionId } from "@/db/terms";
import { handbookSections, termCategories, terms } from "@/db/terms";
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
      data-testid="handbook-page"
      className={`min-h-[calc(100dvh-4rem)] w-full bg-[var(--ru-color-app-bg)] px-3 py-6 font-sans transition-colors duration-200 md:px-6 md:py-7 ${getThemeClass(theme)}`}
    >
      <div
        data-testid="app-content-container"
        className="mx-auto flex w-full max-w-[1920px] flex-col"
      >
        <header
          data-testid="page-intro"
          className="mb-6 border-b border-[var(--ru-color-border)] pb-5 sm:mb-7 sm:pb-6"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ru-color-text-subtle)]">
            Покерная база знаний
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[var(--ru-color-text)] sm:text-[28px]">
            Справочник игрока
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--ru-color-text-muted)]">
            От базовых понятий до тонкостей кэш-игры и турнирной стратегии.
          </p>
        </header>

        <nav
          data-testid="handbook-section-tabs"
          className="mb-6 flex flex-wrap gap-2 border-b border-[var(--ru-color-border)] pb-4"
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
                "min-h-10 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors",
                activeSection === section.id
                  ? "border-transparent bg-[var(--ru-color-accent)] text-[var(--ru-color-on-accent)]"
                  : "border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] text-[var(--ru-color-text-muted)] hover:border-[var(--ru-color-accent)] hover:bg-[var(--ru-color-surface-muted)] hover:text-[var(--ru-color-accent)]",
              ].join(" ")}
            >
              {section.label}
            </button>
          ))}
        </nav>

        <main
          data-testid="handbook-content"
          className="min-h-[350px] flex-1 space-y-6"
        >
          <header className="border-b border-[var(--ru-color-border)] pb-5">
            <h2 className="mb-2 text-xl font-semibold tracking-tight text-[var(--ru-color-text)] sm:text-2xl">
              {activeSectionInfo.label}
            </h2>
            <p className="text-sm leading-6 text-[var(--ru-color-text-muted)]">
              {activeSectionInfo.description}
            </p>
          </header>

          {activeSection === "basics" && (
            <nav
              data-testid="handbook-view-tabs"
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
                    "rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
                    activeBasicsView === view.id
                      ? "border-transparent bg-[var(--ru-color-accent)] text-[var(--ru-color-on-accent)]"
                      : "border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] text-[var(--ru-color-text-muted)] hover:border-[var(--ru-color-accent)] hover:bg-[var(--ru-color-surface-muted)] hover:text-[var(--ru-color-accent)]",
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
                        className="flex flex-col gap-2 rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] p-4 transition-colors hover:border-[var(--ru-color-accent)] hover:bg-[var(--ru-color-surface-muted)] sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <h3 className="text-lg font-semibold text-[var(--ru-color-text)]">
                            {combination.name}
                          </h3>
                          <p className="text-xs text-[var(--ru-color-text-subtle)] mt-0.5">
                            {combination.desc}
                          </p>
                        </div>
                        <div className="self-start rounded-md border border-[var(--ru-color-border)] bg-[var(--ru-color-surface-muted)] px-2.5 py-1 font-mono text-2xl font-semibold text-[var(--ru-color-text)] sm:self-center">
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
              <p className="text-sm text-[var(--ru-color-text-muted)]">
                Это учебные ориентиры для знакомства с позиционной игрой, а не
                универсальные чарты для любого стола. Диапазон зависит от
                формата, числа игроков, размеров стеков и действий соперников.
              </p>
              {positionCharts.map((item) => (
                <article
                  key={item.pos}
                  className="rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] p-4"
                >
                  <h3 className="text-sm font-semibold mb-1.5">{item.pos}</h3>
                  <div className="mb-2 break-all rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface-muted)] p-2.5 font-mono text-xs font-semibold text-[var(--ru-color-accent)]">
                    Пример диапазона: {item.hands}
                  </div>
                  <p className="text-xs text-[var(--ru-color-text-muted)] leading-relaxed font-medium">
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
                  className="block text-xs font-semibold text-[var(--ru-color-text-muted)]"
                >
                  Поиск по термину или определению
                </label>
                <input
                  id="poker-glossary-search"
                  data-testid="handbook-search"
                  type="search"
                  value={dictionaryQuery}
                  onChange={(event) => setDictionaryQuery(event.target.value)}
                  placeholder="Например: эквити, рейк, аддон, ICM..."
                  className="min-h-11 w-full rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] px-4 py-3 text-sm text-[var(--ru-color-text)] outline-none transition focus:border-[var(--ru-color-focus)] focus:ring-2 focus:ring-[var(--ru-color-focus)]/15"
                />
                <nav
                  data-testid="handbook-category-tabs"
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
                        "rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
                        dictionaryCategory === category.id
                          ? "border-transparent bg-[var(--ru-color-accent)] text-[var(--ru-color-on-accent)]"
                          : "border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] text-[var(--ru-color-text-muted)] hover:border-[var(--ru-color-accent)] hover:bg-[var(--ru-color-surface-muted)] hover:text-[var(--ru-color-accent)]",
                      ].join(" ")}
                    >
                      {category.label}
                    </button>
                  ))}
                </nav>
                <p
                  className="text-xs text-[var(--ru-color-text-subtle)]"
                  aria-live="polite"
                >
                  Найдено тем: {filteredTerms.length} из{" "}
                  {currentSectionTerms.length}
                </p>
              </div>

              {filteredTerms.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] p-8 text-center">
                  <p className="font-bold text-[var(--ru-color-text)]">
                    Ничего не найдено
                  </p>
                  <p className="text-sm text-[var(--ru-color-text-subtle)] mt-1">
                    Попробуйте изменить запрос или выбрать другую категорию.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setDictionaryQuery("");
                      setDictionaryCategory("all");
                    }}
                    className="mt-4 text-sm font-semibold text-[var(--ru-color-accent)] underline-offset-4 hover:underline"
                  >
                    Сбросить поиск
                  </button>
                </div>
              ) : (
                <div data-testid="handbook-terms" className="space-y-7">
                  {visibleCategories.map((category) => (
                    <section key={category.id}>
                      <h3 className="mb-3 border-l-2 border-[var(--ru-color-accent)] pl-3 text-lg font-semibold text-[var(--ru-color-text)]">
                        {category.label}
                      </h3>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {filteredTerms
                          .filter((term) => term.category === category.id)
                          .map((term) => (
                            <article
                              key={term.english}
                              data-testid="handbook-term-card"
                              className="rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] p-4"
                            >
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 mb-2">
                                <h4 className="font-bold text-[var(--ru-color-text)]">
                                  {term.title}
                                </h4>
                                <span className="text-xs font-mono text-[var(--ru-color-text-subtle)]">
                                  {term.english}
                                </span>
                              </div>
                              <p className="text-sm leading-relaxed text-[var(--ru-color-text-muted)]">
                                {term.descr}
                              </p>
                              {term.details && (
                                <div className="mt-3 space-y-2">
                                  {term.details.map((detail) => (
                                    <p
                                      key={detail}
                                      className="text-sm leading-relaxed text-[var(--ru-color-text-muted)]"
                                    >
                                      {detail}
                                    </p>
                                  ))}
                                </div>
                              )}
                              {term.formula && (
                                <div className="mt-3 rounded-lg bg-[var(--ru-color-surface-muted)] border border-[var(--ru-color-border)] p-3">
                                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[var(--ru-color-text-muted)]">
                                    Формула
                                  </p>
                                  <p className="text-sm font-mono leading-relaxed text-[var(--ru-color-text)]">
                                    {term.formula}
                                  </p>
                                </div>
                              )}
                              {term.example && (
                                <p className="mt-3 text-sm leading-relaxed text-[var(--ru-color-text-muted)]">
                                  <strong className="text-[var(--ru-color-text)]">
                                    Пример.{" "}
                                  </strong>
                                  {term.example}
                                </p>
                              )}
                              {term.note && (
                                <p className="mt-3 text-xs leading-relaxed text-[var(--ru-color-text-subtle)] border-l-2 border-[var(--ru-color-warning)] pl-3">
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

              <footer className="p-4 rounded-xl bg-[var(--ru-color-surface-muted)] border border-[var(--ru-color-border)]">
                <p className="text-xs leading-relaxed text-[var(--ru-color-text-muted)]">
                  Термины помогают понять общую логику игры, но не заменяют
                  правила конкретного стола или регламент турнира. Уточняйте
                  условия бай-ина, комиссий, повторного входа, выплат и
                  специальных форматов у организатора.
                </p>
              </footer>
            </section>
          )}
        </main>
        <Footer />
      </div>
    </div>
  );
}
