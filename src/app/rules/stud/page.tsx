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
      className={`rules-page min-h-screen w-full bg-[var(--ru-color-app-bg)] text-[var(--ru-color-text)] transition-colors duration-200 p-3 sm:p-4 md:p-6 flex flex-col items-stretch font-sans ${getThemeClass(theme)}`}
    >
      <div className="rules-shell w-full max-w-screen-2xl p-4 sm:p-5 md:p-7">
        <header className="rules-page-header mb-6 flex flex-col gap-3 border-b pb-4 border-gray-100 navy:border-slate-900/60 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-xl font-black">Семикарточный Стад (Stud)</h1>
          <Link
            href="/rules"
            className="rules-back-link ml-auto shrink-0 text-sm font-semibold text-[var(--ru-color-accent)] hover:underline"
          >
            К списку
          </Link>
        </header>
        <article className="rules-article space-y-4 text-xs md:text-sm text-gray-600 navy:text-slate-300 leading-relaxed">
          <header className="rules-article-intro border-b border-slate-200 navy:border-slate-700 pb-6 mb-8">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 navy:text-white tracking-tight mb-4">
              Правила 7-карточного Стада (7-Card Stud)
            </h2>
            <p className="text-lg text-slate-600 navy:text-[#9BA1A6]">
              Классический вариант Seven Card Stud на старшую комбинацию (High).
              В H.O.R.S.E. он составляет этап S; следующий этап E — отдельная
              версия Stud Hi-Lo Eight-or-Better с разделением банка.
            </p>
          </header>

          {/* Раздел 1: Главное отличие */}
          <section className="bg-white navy:bg-[#1C2541] rounded-2xl shadow-sm border border-slate-200 navy:border-slate-800 p-6 mb-8">
            <h2 className="text-xl font-bold mb-4 text-slate-900 navy:text-white flex items-center gap-2">
              <span className="bg-emerald-100 navy:bg-cyan-950 text-emerald-800 navy:text-cyan-300 font-bold px-2 py-0.5 rounded text-sm">
                Отличие #1
              </span>
              Никаких общих карт и блайндов
            </h2>
            <p className="mb-4">
              В отличие от Холдема и Омахи, в Стаде{" "}
              <strong>нет общих карт на столе</strong>. Каждому игроку на
              протяжении раздачи сдается индивидуальный набор из{" "}
              <strong>7 карт</strong>: часть из них видны только владельцу
              (закрытые), а часть лежат лицом вверх (открытые) для всего стола.
            </p>
            <div className="p-4 rounded-xl bg-slate-100 navy:bg-[#0B132B] text-sm border-l-4 border-emerald-500">
              <strong>Правило пяти карт:</strong> Из 7 полученных карт к моменту
              финального вскрытия вам нужно выбрать 5, которые образуют
              наилучшую стандартную комбинацию. Порядок торгов в Стаде не
              определяется баттоном и блайндами: на третьей улице его начинает
              игрок с самой младшей открытой картой, а на следующих улицах —
              игрок с самой сильной открытой комбинацией.
            </div>
          </section>

          {/* Раздел 2: Механика раздачи по улицам */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 navy:text-white mb-4">
              Этапы раздачи (Улицы)
            </h2>
            <p className="mb-4">
              Игровой процесс в Стаде делится на строго регламентированные
              раунды:
            </p>

            <div className="space-y-4">
              {/* 3-я улица */}
              <div className="p-5 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h3 className="font-bold text-slate-900 navy:text-white mb-1">
                  3-я улица (Старт раздачи)
                </h3>
                <p className="text-sm text-slate-600 navy:text-slate-400 mb-2">
                  Все игроки ставят обязательную небольшую ставку —{" "}
                  <strong>Анте (Ante)</strong>. Дилер сдает каждому по{" "}
                  <strong>3 карты</strong>: две в закрытую (рубашкой вверх) и
                  одну в открытую (лицом вверх).
                </p>
                <div className="p-3 rounded-lg bg-amber-50 navy:bg-amber-950/20 text-xs text-amber-900 navy:text-amber-200">
                  <strong>Специфика торгов (Бринг-ин):</strong> Игрок с самой{" "}
                  <strong>младшей открытой картой</strong> обязан сделать
                  вынужденную ставку — <strong>Бринг-ин (Bring-in)</strong>.
                  Если номиналы равны, порядок мастей для определения бринг-ина
                  задаётся правилами стола. Игрок вносит установленную
                  регламентом сумму или, если правила позволяют, сразу дополняет
                  её до полной малой ставки (complete). Остальные игроки могут
                  сбросить карты, уравнять бринг-ин или дополнить его до полной
                  малой ставки. После completion действуют обычные варианты:
                  пас, колл или рейз.
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-slate-200 navy:border-slate-700 bg-slate-50 navy:bg-[#0b0b14] p-4">
                <h4 className="font-bold text-slate-900 navy:text-white mb-1">
                  Размер Bring-in
                </h4>
                <p className="text-sm text-slate-600 navy:text-slate-300">
                  Размер не универсален для всех столов: его указывают в
                  структуре ставок или регламенте турнира. Обычно это сумма
                  меньше полной малой ставки. В RAISE-UP для трёх Stud-дисциплин
                  H.O.R.S.E. расчётное значение по умолчанию равно 50% Small
                  Bet: результат округляется до целого и составляет не меньше 1
                  фишки. Процент можно изменить в настройках H.O.R.S.E. (1–99%),
                  а сумму отдельной строки — вручную в редакторе структуры.
                </p>
              </div>

              {/* 4-я, 5-я и 6-я улицы */}
              <div className="p-5 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h3 className="font-bold text-slate-900 navy:text-white mb-1">
                  4-я, 5-я и 6-я улицы (Развитие руки)
                </h3>
                <p className="text-sm text-slate-600 navy:text-slate-400">
                  На каждой из этих улиц оставшиеся в раздаче игроки получают по{" "}
                  <strong>одной открытой карте</strong>, после чего проводится
                  раунд торгов. Первым действует игрок с самой сильной
                  комбинацией среди его открытых карт. Если такие комбинации
                  равны, очередность определяется положением игроков за столом
                  по правилам конкретного казино или турнира; масти для этого
                  сравнения обычно не используются.
                </p>
              </div>

              {/* 7-я улица */}
              <div className="p-5 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h3 className="font-bold text-slate-900 navy:text-white mb-1">
                  7-я улица (Финальный аккорд)
                </h3>
                <p className="text-sm text-slate-600 navy:text-slate-400">
                  Каждому оставшемуся игроку сдается седьмая и последняя карта в
                  закрытую. После неё проводится финальный раунд торгов и, если
                  осталось несколько игроков, шоудаун. В итоге у игрока семь
                  личных карт: три закрытые и четыре открытые.
                </p>
              </div>
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 navy:text-white mb-4">
              Торги и игра один на один
            </h2>
            <p className="mb-4">
              В Стаде нет блайндов, а кнопка дилера, если она используется для
              обозначения сдающего, не задаёт порядок торгов. Даже когда в
              раздаче осталось только два игрока, очерёдность определяется
              открытыми картами.
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h3 className="font-bold text-slate-900 navy:text-white mb-1">
                  3-я улица
                </h3>
                <p className="text-sm text-slate-600 navy:text-slate-400">
                  Первым действует игрок с самой младшей открытой картой: он
                  ставит бринг-ин или дополняет его до полной малой ставки.
                  Дальше ход идёт по часовой стрелке.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h3 className="font-bold text-slate-900 navy:text-white mb-1">
                  4-я–7-я улицы
                </h3>
                <p className="text-sm text-slate-600 navy:text-slate-400">
                  Первым действует игрок с сильнейшей комбинацией среди открытых
                  карт. Это правило сохраняется и при игре один на один: первым
                  может оказаться любой из двух игроков, в зависимости от их
                  открытых карт.
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-500 navy:text-slate-400 mt-3">
              На третьей улице после обязательного бринг-ина игроки могут
              сбросить карты, уравнять его или дополнить до полной малой ставки;
              после completion доступны колл и рейз. На четвёртой–седьмой улицах
              игрок может сделать чек, если до него никто не поставил, либо
              поставить, уравнять, повысить или сбросить карты. Размеры ставок и
              число повышений ограничены структурой Fixed Limit и регламентом
              стола.
            </p>
          </section>

          {/* Раздел 3: Фиксированный лимит */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 navy:text-white mb-4">
              Лимитная структура ставок (Fixed Limit)
            </h2>
            <p className="mb-4">
              В 7-карточный Стад чаще всего играют с фиксированным лимитом
              ставок. Ставки привязаны к размеру стола (например, лимит
              $10/$20):
            </p>

            <div className="overflow-x-auto border border-slate-200 navy:border-slate-800 rounded-xl mb-4">
              <table className="w-full border-collapse text-left bg-white navy:bg-[#1C2541] text-sm">
                <thead className="bg-slate-100 navy:bg-[#0B132B] text-slate-700 navy:text-slate-300 font-semibold">
                  <tr>
                    <th className="p-4">Этап торгов</th>
                    <th className="p-4">Правило размера ставки</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 navy:divide-slate-800">
                  <tr>
                    <td className="p-4 font-bold text-slate-900 navy:text-white">
                      3-я и 4-я улицы
                    </td>
                    <td className="p-4 text-slate-600 navy:text-slate-300">
                      Обычно используется малая ставка лимита (в нашем примере —
                      $10). Если на четвёртой улице у кого-либо открыта пара, во
                      многих стандартных структурах игрокам разрешается ставить
                      и повышать по большой ставке; конкретное правило зависит
                      от регламента игры.
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-900 navy:text-white">
                      5-я, 6-я и 7-я улицы
                    </td>
                    <td className="p-4 text-slate-600 navy:text-slate-300">
                      Используется большая ставка лимита — обычно вдвое больше
                      малой (в нашем примере — $20).
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-900 navy:text-white">
                      Лимит повышений (Cap)
                    </td>
                    <td className="p-4 text-slate-600 navy:text-slate-300">
                      Часто действует ограничение: одна ставка и до трёх
                      повышений в раунде, если в начале торгов было более двух
                      игроков. В игре один на один лимит повышений может не
                      применяться. Точное ограничение устанавливает регламент
                      стола или турнира.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Стратегический совет */}
          <footer className="p-6 rounded-2xl bg-emerald-50 navy:bg-[#1C2541] border border-emerald-200 navy:border-cyan-900/50">
            <h3 className="text-lg font-bold text-emerald-900 navy:text-cyan-400 mb-2">
              Ключевой навык для победы в Стаде: Внимательность
            </h3>
            <p className="text-sm text-emerald-950 navy:text-slate-300">
              Главный секрет профессиональной игры в Стад — это **подсчет
              «мертвых» карт**. Вы обязаны внимательно следить за открытыми
              картами всех соперников за столом, особенно за теми, кто
              сбрасывает руки в пас. Например, если вам для сбора Флеша нужна
              пиковая карта, а вы видите, что три пиковые карты уже были открыты
              у сбросивших карты игроков, вероятность закрыть ваше дро резко
              падает. Игрок, умеющий запоминать вышедшие из игры карты, получает
              колоссальное математическое преимущество.
            </p>
          </footer>
        </article>
      </div>
      <Footer />
    </div>
  );
}
