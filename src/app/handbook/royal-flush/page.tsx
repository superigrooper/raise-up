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
              Роял-Флеш (Royal Flush): Сильнейшая рука
            </h1>
            <p className="text-lg text-[var(--ru-color-text-muted)] ">
              Вершина покерной иерархии и символ абсолютной победы. Разбираем
              правила составления, математическую редкость этого сочетания и
              правильную стратегию извлечения максимальной прибыли.
            </p>
          </header>

          {/* Главная карточка комбинации */}
          <section className="bg-[var(--ru-color-surface)]  rounded-2xl shadow-sm border border-[var(--ru-color-border)]  p-6 mb-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <span className="bg-[var(--ru-color-accent)]  text-[var(--ru-color-on-accent)]  font-bold px-3 py-1 rounded-md text-sm">
                  Ранг #1
                </span>
                <h2 className="text-xl font-bold">Что такое Роял-Флеш?</h2>
              </div>
              <span className="text-sm text-[var(--ru-color-text-subtle)]  font-medium">
                Абсолютный натс / Непобедимая комбинация
              </span>
            </div>

            <p className="mb-4">
              <strong>Роял-Флеш (Royal Flush / Королевский Флеш)</strong> — это
              самая сильная и редкая комбинация в классических видах покера
              (Техасский Холдем, Омаха). Она состоит из **пяти старших
              одномастных карт от Десятки до Туза**. По своей сути это просто
              самый старший вариант *Стрит-Флеша*, однако из-за своей
              уникальности он вынесен на первое место в табели о рангах.
            </p>

            {/* Визуализация карт (Червовый Роял-Флеш) */}
            <div className="bg-[var(--ru-color-surface-muted)]  rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-sm font-semibold text-[var(--ru-color-text-subtle)] ">
                Пример (Червовый Роял-Флеш):
              </span>
              <div className="flex gap-2 text-xl sm:text-2xl font-mono font-bold tracking-wider">
                <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-danger)]">
                  10♥️
                </span>
                <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-danger)]">
                  J♥️
                </span>
                <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-danger)]">
                  Q♥️
                </span>
                <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-danger)]">
                  K♥️
                </span>
                <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-danger)]">
                  A♥️
                </span>
              </div>
            </div>
          </section>

          {/* Раздел: Разрешение споров */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-[var(--ru-color-text)]  mb-4">
              Правила на шоудауне (Тай-брейки)
            </h2>
            <p className="mb-4">
              Поскольку Роял-Флеш является абсолютно сильнейшей рукой, проиграть
              с ней невозможно. Однако правила покера предусматривают редчайшие
              спорные ситуации:
            </p>

            <div className="p-5 rounded-xl border border-[var(--ru-color-border)]  bg-[var(--ru-color-surface)]  space-y-4">
              <div>
                <h3 className="font-bold text-[var(--ru-color-text)]  text-base mb-1">
                  1. Роял-Флеш на общем столе (Борде)
                </h3>
                <p className="text-sm text-[var(--ru-color-text-muted)] ">
                  Если все пять карт комбинации (
                  <span className="font-mono bg-[var(--ru-color-surface-muted)]  px-1 rounded text-[var(--ru-color-danger)]">
                    10-J-Q-K-A
                  </span>{" "}
                  одной масти) ложатся на стол в качестве общих карт борда,
                  раздача завершается безоговорочной ничьей. Банк делится строго
                  поровну (Chop-Chop) между всеми игроками, которые не сбросили
                  карты до ривера. Никакие карманные карты не могут улучшить эту
                  руку.
                </p>
              </div>

              <div>
                <h3 className="font-bold text-[var(--ru-color-text)]  text-base mb-1">
                  2. Равенство мастей
                </h3>
                <p className="text-sm text-[var(--ru-color-text-muted)] ">
                  В покере все масти равны по силе. Если в таких играх, как
                  Омаха или Стад, два игрока одновременно соберут Роял-Флеш
                  разных мастей (например, один пиковый, другой — бубновый), они
                  также разделят банк ровно пополам.
                </p>
              </div>
            </div>
          </section>

          {/* Раздел: Математика */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-[var(--ru-color-text)]  mb-4">
              Математическая редкость: Шансы и цифры
            </h2>
            <p className="mb-4">
              Роял-Флеш — желанное событие для любого игрока именно из-за своей
              экстремальной математической редкости:
            </p>

            <div className="overflow-x-auto border border-[var(--ru-color-border)]  rounded-xl">
              <table className="w-full border-collapse text-left bg-[var(--ru-color-surface)]  text-sm">
                <thead className="bg-[var(--ru-color-surface-muted)]  text-[var(--ru-color-text-muted)]  font-semibold">
                  <tr>
                    <th className="p-4">Игровая ситуация (Техасский Холдем)</th>
                    <th className="p-4">Вероятность / Математический шанс</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ru-color-border)] ">
                  <tr>
                    <td className="p-4 font-medium">
                      Шанс получить готовый Роял-Флеш сразу на флопе (первые 3
                      общие карты)
                    </td>
                    <td className="p-4 text-[var(--ru-color-accent)]  font-bold">
                      0.00005% (1 к 1 960 000)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-medium">
                      Общая вероятность собрать комбинацию к риверу (из 7
                      случайных карт)
                    </td>
                    <td className="p-4 text-[var(--ru-color-accent)]  font-bold">
                      0.0032% (1 к 30 940)
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-medium">
                      Количество возможных буквенно-мастных комбинаций в колоде
                      из 52 карт
                    </td>
                    <td className="p-4 text-[var(--ru-color-text-muted)]  font-bold">
                      Всего 4 варианта (по одному на каждую масть)
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Стратегический совет */}
          <footer className="p-6 rounded-2xl bg-[var(--ru-color-surface-muted)]  border border-[var(--ru-color-border)] ">
            <h3 className="text-lg font-bold text-[var(--ru-color-text)]  mb-2">
              💡 Совет: Искусство скрытого розыгрыша
            </h3>
            <p className="text-sm text-[var(--ru-color-text)] ">
              Собрать Роял-Флеш — грандиозное событие, но ваша главная задача за
              столом — сделать так, чтобы соперники оплатили вашу идеальную
              руку. Главная ошибка новичков при получении такой руки —
              моментальная крупная ставка (донк-бет) или резкий олл-ин, который
              пугает стол и заставляет всех нажать кнопку «Пас» (Fold).
              <br />
              <br />
              Используйте исключительно <strong>слоуплей (Slowplay)</strong> —
              чекайте, имитируйте слабость или неуверенность, давайте оппонентам
              с их Тройками, Стритами или Флешами проявить агрессию и самим
              разгонять размер банка. Ваша цель — спровоцировать соперника на
              блеф к моменту ривера.
            </p>
          </footer>
        </article>
      </div>
      <Footer />
    </div>
  );
}
