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
              Фулл-Хаус (Full House)
            </h1>
            <p className="text-lg text-[var(--ru-color-text-muted)] ">
              Четвертая по силе рука, способная принести огромные банки.
              Разбираем правила построения из тройки и пары, тонкости
              тай-брейков при пересечении комбинаций и математику сбора на
              борде.
            </p>
          </header>

          {/* Главная карточка комбинации */}
          <section className="bg-[var(--ru-color-surface)]  rounded-2xl shadow-sm border border-[var(--ru-color-border)]  p-6 mb-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-3">
                <span className="bg-[var(--ru-color-accent)]  text-[var(--ru-color-on-accent)]  font-bold px-3 py-1 rounded-md text-sm">
                  Ранг #4
                </span>
                <h2 className="text-xl font-bold">Что такое Фулл-Хаус?</h2>
              </div>
              <span className="text-sm text-[var(--ru-color-text-subtle)]  font-medium">
                Старше Флеша / Уступает только Каре и Стрит-Флешам
              </span>
            </div>

            <p className="mb-4">
              <strong>Фулл-Хаус (Full House / Полный дом)</strong> — это
              классическая пятикарточная рука, которая состоит из{" "}
              <strong>
                трех карт одного номинала (тройки) и двух карт другого номинала
                (пары)
              </strong>
              . В устной речи название комбинации произносят, озвучивая сначала
              тройку, а затем пару. Например: «Короли, полные десяток».
            </p>

            {/* Визуализация карт (Короли и Десятки) */}
            <div className="bg-[var(--ru-color-surface-muted)]  rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-sm font-semibold text-[var(--ru-color-text-subtle)] ">
                Пример («Короли, полные десяток»):
              </span>
              <div className="flex gap-2 text-xl sm:text-2xl font-mono font-bold tracking-wider">
                <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-text)] ">
                  K♠️
                </span>
                <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-danger)]">
                  K♥️
                </span>
                <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-danger)]">
                  K♦️
                </span>
                <span className="border-l border-[var(--ru-color-border)]  pl-2 flex gap-2">
                  <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-text)] ">
                    10♣️
                  </span>
                  <span className="bg-[var(--ru-color-surface)]  px-3 py-1.5 rounded-lg shadow-sm text-[var(--ru-color-danger)]">
                    10♥️
                  </span>
                </span>
              </div>
            </div>
          </section>

          {/* Раздел: Тонкости тай-брейка */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-[var(--ru-color-text)]  mb-4">
              Правила разрешения споров (Тай-брейки)
            </h2>
            <p className="mb-4">
              Ситуации, когда сразу несколько игроков за столом собирают
              Фулл-Хаус, происходят довольно часто (особенно при спаренных
              картах на общем борде). Победитель выявляется по строгому
              алгоритму:
            </p>

            <div className="p-5 rounded-xl border border-[var(--ru-color-border)]  bg-[var(--ru-color-surface)]  space-y-4">
              <div>
                <h3 className="font-bold text-[var(--ru-color-text)]  text-base mb-1">
                  1. Приоритет тройки
                </h3>
                <p className="text-sm text-[var(--ru-color-text-muted)] ">
                  В первую очередь сила Фулл-Хауса определяется номиналом трех
                  составляющих его карт. Любая старшая тройка мгновенно
                  сокрушает младшую, вне зависимости от силы пары.
                  <br />
                  <span className="italic font-semibold text-[var(--ru-color-accent)] ">
                    Фулл-Хаус{" "}
                    <span className="font-mono bg-[var(--ru-color-surface-muted)]  px-1 rounded">
                      10-10-10-2-2
                    </span>{" "}
                    старше, чем{" "}
                    <span className="font-mono bg-[var(--ru-color-surface-muted)]  px-1 rounded">
                      9-9-9-A-A
                    </span>
                    .
                  </span>
                </p>
              </div>

              <div>
                <h3 className="font-bold text-[var(--ru-color-text)]  text-base mb-1">
                  2. Сравнение по паре
                </h3>
                <p className="text-sm text-[var(--ru-color-text-muted)] ">
                  Если у игроков образовались абсолютно идентичные тройки
                  (например, три общие карты лежат на столе), в силу вступает
                  сравнение номинала пары.
                  <br />
                  <span className="italic font-semibold text-[var(--ru-color-accent)] ">
                    Комбинация{" "}
                    <span className="font-mono bg-[var(--ru-color-surface-muted)]  px-1 rounded">
                      J-J-J-K-K
                    </span>{" "}
                    бьет руку{" "}
                    <span className="font-mono bg-[var(--ru-color-surface-muted)]  px-1 rounded">
                      J-J-J-Q-Q
                    </span>
                    .
                  </span>
                </p>
              </div>

              <div>
                <h3 className="font-bold text-[var(--ru-color-text)]  text-base mb-1">
                  3. Полная дележка (Chop-Chop)
                </h3>
                <p className="text-sm text-[var(--ru-color-text-muted)] ">
                  Если весь Фулл-Хаус целиком лег на общий стол (борд), и ни
                  один из игроков не имеет карманных карт для улучшения тройки
                  или пары, банк делится поровну между всеми участниками
                  шоудауна. Кикера в Фулл-Хаусе нет, так как задействованы все 5
                  карт.
                </p>
              </div>
            </div>
          </section>

          {/* Раздел: Математика */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-[var(--ru-color-text)]  mb-4">
              Теория вероятностей: Шансы сбора Фулл-Хауса
            </h2>
            <p className="mb-4">
              Фулл-Хаус чаще всего собирается при усилении уже готовых на флопе
              комбинаций — Тройки (Сета) или Двух пар:
            </p>

            <div className="overflow-x-auto border border-[var(--ru-color-border)]  rounded-xl">
              <table className="w-full border-collapse text-left bg-[var(--ru-color-surface)]  text-sm">
                <thead className="bg-[var(--ru-color-surface-muted)]  text-[var(--ru-color-text-muted)]  font-semibold">
                  <tr>
                    <th className="p-4">Игровая ситуация (Техасский Холдем)</th>
                    <th className="p-4">Вероятность (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ru-color-border)] ">
                  <tr>
                    <td className="p-4 font-medium">
                      Общий шанс собрать Фулл-Хаус на ривере из 7 случайных карт
                    </td>
                    <td className="p-4 text-[var(--ru-color-accent)]  font-bold">
                      2.60%
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-medium">
                      Имея Сет (Тройку) на флопе, усилиться до Фулл-Хауса на
                      терне
                    </td>
                    <td className="p-4 text-[var(--ru-color-accent)]  font-bold">
                      12.8%
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-medium">
                      Имея Сет (Тройку) на флопе, достроить Фулл-Хаус к риверу
                    </td>
                    <td className="p-4 text-[var(--ru-color-accent)]  font-bold">
                      33.4%
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-medium">
                      Имея Две пары на флопе, поймать одну из своих карт на
                      терне или ривере
                    </td>
                    <td className="p-4 text-[var(--ru-color-warning)]  font-bold">
                      16.7%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Стратегический совет */}
          <footer className="p-6 rounded-2xl bg-[var(--ru-color-surface-muted)]  border border-[var(--ru-color-border)] ">
            <h3 className="text-lg font-bold text-[var(--ru-color-text)]  mb-2">
              💡 Совет: Ловушка общего стола
            </h3>
            <p className="text-sm text-[var(--ru-color-text)] ">
              Особую осторожность стоит проявлять, когда спаренные карты лежат
              на борде. Если на столе лежат карты{" "}
              <span className="font-mono font-bold">Q-Q-7-4-7</span> (у вас на
              руках <span className="font-mono">A-4</span>, что дает Фулл-Хаус
              на семерках и семерки полные дам), вы легко можете проиграть.
              Любой соперник с карманной Дамой (
              <span className="font-mono">Q</span>) или Семеркой (
              <span className="font-mono">7</span>) соберет Фулл-Хаус гораздо
              выше вашего. Помните: Фулл-Хаус, построенный на основе вашей
              скрытой карманной пары (Сет с флопа), ценится в разы выше и
              приносит максимальную прибыль, так как соперники не могут его
              прочитать.
            </p>
          </footer>
        </article>
      </div>
      <Footer />
    </div>
  );
}
