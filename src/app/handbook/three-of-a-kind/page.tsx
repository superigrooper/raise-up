"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Footer from "@/components/Footer";
import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";
import getThemeClass from "@/utils/getThemeClass";

export default function StudRules() {
  const theme: Theme = usePokerStore((state) => state.theme);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  return (
    <div
      className={`min-h-screen transition-colors duration-200 p-4 md:p-8 flex flex-col items-center justify-center font-sans ${getThemeClass(theme)}`}
    >
      <div className="w-full max-w-screen-2xl bg-[var(--ru-color-surface)]  p-6 rounded-2xl shadow-lg border border-[var(--ru-color-border)] ">
        <header className="mb-6 flex items-center justify-between border-b pb-4 border-[var(--ru-color-border)] ">
          <Link
            href="/handbook"
            className="text-sm font-bold text-[var(--ru-color-accent)] hover:underline"
          >
            ◀ К списку
          </Link>
        </header>
        <article className="space-y-4 text-xs md:text-sm text-[var(--ru-color-text-muted)]  leading-relaxed">
          <header className="border-b border-[var(--ru-color-border)]  pb-6 mb-8">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[var(--ru-color-text)]  tracking-tight mb-4">
              Тройка, Сет и Трипс в покере: В чем разница?
            </h1>
            <p className="text-lg text-[var(--ru-color-text-muted)] ">
              Седьмая по силе покерная рука. Разбираем фундаментальное различие
              между понятиями «Сет» и «Трипс», правила оценки кикеров и
              математические шансы на сбор комбинации.
            </p>
          </header>

          {/* Главная карточка комбинации */}
          <section className="bg-[var(--ru-color-surface)]  rounded-2xl shadow-sm border border-[var(--ru-color-border)]  p-6 mb-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <span className="bg-[var(--ru-color-accent)]  text-[var(--ru-color-on-accent)]  font-bold px-3 py-1 rounded-md text-sm">
                  Ранг #7
                </span>
                <h2 className="text-xl font-bold">
                  Что такое Тройка (Three of a Kind)?
                </h2>
              </div>
              <span className="text-sm text-[var(--ru-color-text-subtle)]  font-medium">
                Старше Двух пар / Уступает Стриту
              </span>
            </div>

            <p className="mb-4">
              <strong>Тройка (Three of a Kind / Сет / Трипс)</strong> — это
              комбинация, состоящая из{" "}
              <strong>трех карт одного номинала</strong> и двух дополнительных
              карт (кикеров). В зависимости от того, каким именно образом карты
              сочетаются с общим столом (бордом), тройка разделяется на два
              важнейших стратегических типа: **Сет** и **Трипс**.
            </p>

            {/* Визуализация карт (Тройка Валетов) */}
            <div className="bg-[var(--ru-color-surface-muted)]  rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-sm font-semibold text-[var(--ru-color-text-subtle)] ">
                Пример (Тройка Валетов со старшим кикером Тузом):
              </span>
              <div className="flex gap-2 text-xl sm:text-2xl font-mono font-bold tracking-wider">
                <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-text)] ">
                  J♠️
                </span>
                <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-danger)]">
                  J♥️
                </span>
                <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-danger)]">
                  J♦️
                </span>
                <span className="border-l border-[var(--ru-color-border)]  pl-2 flex gap-2">
                  <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-danger)]">
                    A♥️
                  </span>
                  <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-text)] ">
                    5♣️
                  </span>
                </span>
              </div>
            </div>
          </section>

          {/* Раздел: Сет против Трипса */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-[var(--ru-color-text)]  mb-4">
              Принципиальное отличие: Сет vs Трипс
            </h2>
            <p className="mb-4">
              Хотя на вскрытии обе руки имеют абсолютно одинаковую силу, в
              процессе торгов они разыгрываются совершенно по-разному из-за
              степени скрытности комбинации:
            </p>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl border border-[var(--ru-color-border)]  bg-[var(--ru-color-surface)] ">
                <h3 className="font-bold text-[var(--ru-color-accent)]  mb-2">
                  1. Сет (Set)
                </h3>
                <p className="text-sm text-[var(--ru-color-text-muted)]  mb-3">
                  Вы держите в руках **карманную пару**, а третья карта такого
                  же номинала выходит на общий стол.
                </p>
                <div className="text-xs space-y-1 bg-[var(--ru-color-surface-muted)]  p-3 rounded">
                  <div>
                    <span className="font-semibold">Ваши карты:</span>{" "}
                    <span className="font-mono">7♣️ 7♦️</span>
                  </div>
                  <div>
                    <span className="font-semibold">Стол (Флоп):</span>{" "}
                    <span className="font-mono">7♠️ K♥️ 2♣️</span>
                  </div>
                  <div className="text-[var(--ru-color-accent)]  font-medium mt-1">
                    Итог: Скрытая, мощная ловушка для оппонента.
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-xl border border-[var(--ru-color-border)]  bg-[var(--ru-color-surface)] ">
                <h3 className="font-bold text-[var(--ru-color-warning)]  mb-2">
                  2. Трипс (Trips)
                </h3>
                <p className="text-sm text-[var(--ru-color-text-muted)]  mb-3">
                  На общем столе лежит **пара одинаковых карт**, а третья карта
                  находится у вас в руке.
                </p>
                <div className="text-xs space-y-1 bg-[var(--ru-color-surface-muted)]  p-3 rounded">
                  <div>
                    <span className="font-semibold">Ваши карты:</span>{" "}
                    <span className="font-mono">A♠️ J♣️</span>
                  </div>
                  <div>
                    <span className="font-semibold">Стол (Флоп):</span>{" "}
                    <span className="font-mono">J♥️ J♦️ 4♠️</span>
                  </div>
                  <div className="text-[var(--ru-color-warning)]  font-medium mt-1">
                    Итог: Очевидная рука. Оппоненты видят пару и играют
                    осторожно.
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Раздел: Тай-брейки */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-[var(--ru-color-text)]  mb-4">
              Правила разрешения споров (Тай-брейки)
            </h2>
            <p className="mb-4">
              При совпадении Тройки у нескольких игроков (что регулярно
              случается в ситуациях с Трипсом), победитель определяется по
              следующим критериям:
            </p>

            <div className="p-5 rounded-xl border border-[var(--ru-color-border)]  bg-[var(--ru-color-surface)]  space-y-4">
              <div>
                <h3 className="font-bold text-[var(--ru-color-text)]  text-base mb-1">
                  1. Ранг самой Тройки
                </h3>
                <p className="text-sm text-[var(--ru-color-text-muted)] ">
                  Побеждает игрок с более высоким номиналом карт в тройке.
                  Тройка Дам (
                  <span className="font-mono bg-[var(--ru-color-surface-muted)]  px-1 rounded">
                    Q-Q-Q-x-x
                  </span>
                  ) безоговорочно сильнее тройки Десяток (
                  <span className="font-mono bg-[var(--ru-color-surface-muted)]  px-1 rounded">
                    10-10-10-x-x
                  </span>
                  ).
                </p>
              </div>

              <div>
                <h3 className="font-bold text-[var(--ru-color-text)]  text-base mb-1">
                  2. Первый (старший) кикер
                </h3>
                <p className="text-sm text-[var(--ru-color-text-muted)] ">
                  Если у игроков одинаковый Трипс (например, на столе лежат{" "}
                  <span className="font-mono">9-9-2</span>, а у обоих игроков по
                  девятке), оценивается их первая старшая свободная карта.
                  <br />
                  <span className="italic font-semibold text-[var(--ru-color-accent)] ">
                    Рука{" "}
                    <span className="font-mono bg-[var(--ru-color-surface-muted)]  px-1 rounded">
                      9-9-9 + A-5
                    </span>{" "}
                    бьет руку{" "}
                    <span className="font-mono bg-[var(--ru-color-surface-muted)]  px-1 rounded">
                      9-9-9 + K-Q
                    </span>
                    , так как Туз (A) старше Короля (K).
                  </span>
                </p>
              </div>

              <div>
                <h3 className="font-bold text-[var(--ru-color-text)]  text-base mb-1">
                  3. Второй кикер
                </h3>
                <p className="text-sm text-[var(--ru-color-text-muted)] ">
                  Если первые кикеры равны, сравниваются вторые кикеры (пятая
                  карта руки). Если и они полностью совпадают по номиналу, банк
                  делится поровну.
                </p>
              </div>
            </div>
          </section>

          {/* Раздел: Математика */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-[var(--ru-color-text)]  mb-4">
              Теория вероятностей: Попадание в Тройку
            </h2>
            <p className="mb-4">
              Понимание математики сетов — основа успешной игры на префлопе с
              карманными парами (так называемый «сет-майнинг»):
            </p>

            <div className="overflow-x-auto border border-[var(--ru-color-border)]  rounded-xl">
              <table className="w-full border-collapse text-left bg-[var(--ru-color-surface)]  text-sm">
                <thead className="bg-[var(--ru-color-surface-muted)]  text-[var(--ru-color-text-muted)]  font-semibold">
                  <tr>
                    <th className="p-4">
                      Математический сценарий (Техасский Холдем)
                    </th>
                    <th className="p-4">Вероятность (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ru-color-border)] ">
                  <tr>
                    <td className="p-4 font-medium">
                      Общий шанс собрать Тройку на ривере (из 7 случайных карт)
                    </td>
                    <td className="p-4 text-[var(--ru-color-accent)]  font-bold">
                      4.83%
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-medium">
                      Поймать Сет на флопе, имея карманную пару (шанс 1 к 8)
                    </td>
                    <td className="p-4 text-[var(--ru-color-accent)]  font-bold">
                      11.8%
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-medium">
                      Поймать Трипс на флопе с двумя некорневыми картами
                      (например, A-K)
                    </td>
                    <td className="p-4 text-[var(--ru-color-accent)]  font-bold">
                      1.35%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <footer className="p-6 rounded-2xl bg-[var(--ru-color-surface-muted)]  border border-[var(--ru-color-border)] ">
            <h3 className="text-lg font-bold text-[var(--ru-color-text)]  mb-2">
              💡 Совет: Коварство Трипса со слабым кикером
            </h3>
            <p className="text-sm text-[var(--ru-color-text)] ">
              Главная ловушка для новичков — это розыгрыш Трипса со слабым
              кикером. Если вы зашли в раздачу с картами K♣️ 4♣️, а на флоп вышли
              K♥ K♦️ 8♠️, радоваться рано. У вас Трипс королей, но ваш кикер —
              четверка. Если у любого другого соперника окажется король с более
              высокой картой (например, K-Q или K-10), вы проиграете огромный
              стек. Именно поэтому Сет (на карманной паре) разыгрывать гораздо
              выгоднее и безопаснее, чем Трипс.
            </p>
          </footer>
        </article>
      </div>
      <Footer />
    </div>
  );
}
