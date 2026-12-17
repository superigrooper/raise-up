"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Footer from "@/components/Footer";
import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";
import getThemeClass from "@/utils/getThemeClass";

export default function OmahaRules() {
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
          <h1 className="text-xl font-black">Пот-Лимит Омаха (PLO)</h1>
          <Link
            href="/rules"
            className="rules-back-link ml-auto shrink-0 text-sm font-semibold text-[var(--ru-color-accent)] hover:underline"
          >
            К списку
          </Link>
        </header>
        <article className="rules-article space-y-4 text-xs md:text-sm text-gray-600 navy:text-slate-300 leading-relaxed">
          {/* Заголовок страницы */}
          <header className="rules-article-intro border-b border-slate-200 navy:border-slate-700 pb-6 mb-8">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 navy:text-white tracking-tight mb-4">
              Правила Пот-Лимитной Омахи (PLO)
            </h2>
            <p className="text-lg text-slate-600 navy:text-[#9BA1A6]">
              Здесь описана Pot-Limit Omaha High. В H.O.R.S.E. играют в Fixed
              Limit Omaha Hi-Lo: там четыре карты с руки сочетаются с
              разделением банка на старшую и младшую комбинации.
            </p>
          </header>

          {/* Раздел 1: Главное отличие */}
          <section className="bg-white navy:bg-[#1C2541] rounded-2xl shadow-sm border border-slate-200 navy:border-slate-800 p-6 mb-8">
            <h2 className="text-xl font-bold mb-4 text-slate-900 navy:text-white flex items-center gap-2">
              <span className="bg-emerald-100 navy:bg-cyan-950 text-emerald-800 navy:text-cyan-300 font-bold px-2 py-0.5 rounded text-sm">
                Отличие #1
              </span>
              Четыре карты на руках вместо двух
            </h2>
            <p className="mb-4">
              В Омахе каждому игроку на префлопе сдается{" "}
              <strong>четыре карманные карты (Hole Cards)</strong> в закрытую.
              На стол, как и в Холдеме, выкладываются пять общих карт. Раунды
              торговли проходят по тем же улицам: Префлоп, Флоп, Терн и Ривер.
            </p>
            <div className="p-4 rounded-xl bg-slate-100 navy:bg-[#0B132B] text-sm border-l-4 border-emerald-500">
              <strong>Количество эквити:</strong> Из-за наличия четырех карт на
              руках у каждого игрока за столом генерируется в разы больше
              комбинаций и дро-рук. Средняя сила выигрышных комбинаций на
              вскрытии в Омахе значительно выше, чем в Холдеме.
            </div>
          </section>

          {/* Раздел 2: Главное и коварное правило Омахи */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 navy:text-white mb-4">
              Жесткое правило составления комбинаций
            </h2>
            <p className="mb-4">
              Это главный камень преткновения для всех новичков, переходящих из
              Техасского Холдема. Запомните его раз и навсегда:
            </p>

            <div className="p-6 rounded-2xl bg-amber-50 navy:bg-amber-950/20 border border-amber-200 navy:border-amber-900/50 mb-6">
              <h3 className="text-lg font-bold text-amber-900 navy:text-amber-200 mb-2">
                Правило «2 из руки + 3 со стола»
              </h3>
              <p className="text-sm leading-relaxed text-amber-950 navy:text-slate-300">
                Вы обязаны составить свою финальную пятикарточную комбинацию,
                используя{" "}
                <strong>строго две (и только две) карты из руки</strong> и{" "}
                <strong>строго три (и только три) карты с общего стола</strong>.
                Ни больше, ни меньше.
              </p>
            </div>

            {/* Пример ловушки для новичка */}
            <div className="p-5 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
              <h3 className="font-bold text-red-500 navy:text-red-400 mb-2">
                Классическая ловушка для новичков
              </h3>
              <p className="text-sm mb-3 text-slate-600 navy:text-slate-400">
                На доске лежат 4 пиковые карты:{" "}
                <span className="font-mono bg-slate-100 navy:bg-slate-900 p-0.5 rounded">
                  A♠ - K♠ - 8♠ - 2♠ - J♣
                </span>
                .
                <br />У вас на руках одна пиковая карта:{" "}
                <span className="font-mono bg-slate-100 navy:bg-slate-900 p-0.5 rounded">
                  Q♠ - 9♣ - 7♥ - 4♦
                </span>
                .
              </p>
              <p className="text-sm text-slate-700 navy:text-[#E0E1DD]">
                В Холдеме у вас был бы Флеш со старшей Дамой.{" "}
                <strong>В Омахе у вас НЕТ Флеша!</strong> Вы не можете взять
                четыре карты пик со стола и одну из руки. Вам обязательно нужно
                задействовать две карты из руки. В этой раздаче у вас не
                получится собрать флеш, стрит или пару: лучшая комбинация —
                старшая карта (туз).
              </p>
            </div>
          </section>

          {/* Правила торгов и порядок ходов */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 navy:text-white mb-4">
              Торги и порядок ходов
            </h2>
            <p className="mb-4">
              Очерёдность действий в Омахе такая же, как в Холдеме. На префлопе
              первым ходит игрок слева от большого блайнда, а на флопе, тёрне и
              ривере — первый активный игрок слева от баттона. Действие движется
              по часовой стрелке.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 mb-4">
              <div className="p-4 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h3 className="font-bold text-slate-900 navy:text-white mb-1">
                  Фолд и чек
                </h3>
                <p className="text-sm text-slate-600 navy:text-slate-400">
                  Фолд — сбросить карты и прекратить участие в раздаче. Чек —
                  пропустить ход без ставки; он доступен, когда нет ставки,
                  которую нужно уравнять. Например, на префлопе большой блайнд
                  может сделать чек, если все игроки только уравняли его блайнд.
                </p>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h3 className="font-bold text-slate-900 navy:text-white mb-1">
                  Колл, бет и рейз
                </h3>
                <p className="text-sm text-slate-600 navy:text-slate-400">
                  Колл — уравнять текущую ставку. Бет — открыть торги ставкой,
                  когда до вас никто не ставил. Рейз — повысить уже сделанную
                  ставку; минимальное повышение обычно должно быть не меньше
                  предыдущей полной ставки или рейза.
                </p>
              </div>
            </div>
            <div className="p-5 rounded-xl border border-amber-200 navy:border-amber-900/50 bg-amber-50 navy:bg-amber-950/20 mb-4">
              <h3 className="font-bold text-amber-900 navy:text-amber-200 mb-2">
                Игра один на один (Heads-up)
              </h3>
              <p className="text-sm text-amber-950 navy:text-slate-300">
                При игре двух участников баттон одновременно ставит малый
                блайнд. На префлопе первым действует баттон / малый блайнд,
                затем большой блайнд. На флопе, тёрне и ривере первым действует
                большой блайнд, а баттон — последним. После каждой раздачи
                баттон переходит к другому игроку.
              </p>
            </div>
            <p className="text-sm text-slate-500 navy:text-slate-400">
              В пот-лимитной Омахе размер рейза ограничен размером банка:
              сначала учитывается сумма, которую нужно добавить для колла, а
              затем определяется максимально допустимое повышение. Один короткий
              олл-ин или несколько последовательных коротких олл-инов, которые в
              сумме не достигают полного рейза, не открывают торги заново для
              игрока, уже успевшего действовать.
            </p>
          </section>

          {/* Раздел 3: Пот-Лимит формат */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 navy:text-white mb-4">
              Формат Пот-Лимит (Pot-Limit)
            </h2>
            <p className="mb-4">
              В пот-лимитной Омахе максимальная ставка ограничена размером банка
              с учётом всех ставок на текущей улице и суммы, которую игрок
              сначала должен уравнять. Поэтому поставить олл-ин можно, если весь
              стек не превышает доступный максимум ставки; если стек больше,
              поставить все фишки нельзя.
            </p>

            <div className="overflow-x-auto border border-slate-200 navy:border-slate-800 rounded-xl mb-4">
              <table className="w-full border-collapse text-left bg-white navy:bg-[#1C2541] text-sm">
                <thead className="bg-slate-100 navy:bg-[#0B132B] text-slate-700 navy:text-slate-300 font-semibold">
                  <tr>
                    <th className="p-4">Понятие</th>
                    <th className="p-4">
                      Как рассчитывается максимальный рейз «в размер банка»
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 navy:divide-slate-800">
                  <tr>
                    <td className="p-4 font-bold text-emerald-600 navy:text-cyan-400">
                      Формула Пота
                    </td>
                    <td className="p-4 text-slate-600 navy:text-slate-300">
                      Сумма всех фишек в центре стола + все ставки на текущей
                      улице + сумма вашего колла, которую вы должны внести перед
                      повышением.
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-700 navy:text-slate-300">
                      Пример расчета
                    </td>
                    <td className="p-4 text-slate-600 navy:text-slate-300">
                      В банке $100, оппонент ставит $50 — теперь в банке $150.
                      Сначала вы уравниваете $50, и расчётный банк становится
                      $200. Максимальное повышение сверх колла — ещё $200. Итого
                      в этой раздаче вы вложите $250: $50 на колл и $200 на
                      рейз.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Раздел 4: Стартовые руки */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 navy:text-white mb-4">
              Специфика стартовых рук
            </h2>
            <p className="mb-4">
              В Омахе ценятся руки, где все 4 карты связаны между собой по
              номиналу или масти:
            </p>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h4 className="font-bold text-emerald-600 navy:text-cyan-400 mb-1">
                  Двумастные руки (Double-Suited)
                </h4>
                <p className="text-xs text-slate-600 navy:text-slate-400">
                  Лучшие стартеры имеют формат{" "}
                  <span className="font-mono">A♠ K♠ Q♥ J♥</span>. Это дает вам
                  сразу две возможности собрать старший Флеш.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h4 className="font-bold text-red-500 navy:text-red-400 mb-1">
                  Опасность трех/четырех карт одной масти
                </h4>
                <p className="text-xs text-slate-600 navy:text-slate-400">
                  Наличие трёх или четырёх карт одной масти само по себе не
                  гарантирует сильный флеш-дро. Для итоговой комбинации всё
                  равно можно использовать только две карты с руки. Оценивайте,
                  какие пары карт дают вам возможность собрать натсовый флеш, и
                  учитывайте, что карты вашей руки уже не могут прийти на стол.
                </p>
              </div>
            </div>
          </section>

          {/* Стратегический совет */}
          <footer className="p-6 rounded-2xl bg-emerald-50 navy:bg-[#1C2541] border border-emerald-200 navy:border-cyan-900/50">
            <h3 className="text-lg font-bold text-emerald-900 navy:text-cyan-400 mb-2">
              Ключевой совет школы покера по PLO
            </h3>
            <p className="text-sm text-emerald-950 navy:text-slate-300">
              В Омахе особенно важно оценивать не только готовую комбинацию, но
              и её силу относительно возможных рук соперников. Низкий флеш или
              стрит может оказаться уязвимым, особенно на доске, где возможны
              более высокие комбинации. Натсовые комбинации и сильные дро часто
              имеют большую ценность, но решение всегда зависит от борда,
              действий соперников и размера банка.
            </p>
          </footer>
        </article>
      </div>
      <Footer />
    </div>
  );
}
