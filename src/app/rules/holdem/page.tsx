"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Footer from "@/components/Footer";
import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";
import getThemeClass from "@/utils/getThemeClass";

export default function HoldemRules() {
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
          <h1 className="text-xl font-black">Безлимитный Техасский Холдем</h1>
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
              Правила Безлимитного Холдема
            </h2>
            <p className="text-lg text-slate-600 navy:text-[#9BA1A6]">
              Эта страница описывает безлимитный формат (No-Limit). В H.O.R.S.E.
              используется другая версия — Fixed Limit Hold’em с заранее
              заданными размерами ставок.
            </p>
          </header>

          {/* Раздел 1: Суть игры */}
          <section className="bg-white navy:bg-[#1C2541] rounded-2xl shadow-sm border border-slate-200 navy:border-slate-800 p-6 mb-8">
            <h2 className="text-xl font-bold mb-4 text-slate-900 navy:text-white flex items-center gap-2">
              <span className="bg-emerald-100 navy:bg-cyan-950 text-emerald-800 navy:text-cyan-300 font-bold px-2 py-0.5 rounded text-sm">
                Шаг 1
              </span>
              Цель и суть игры
            </h2>
            <p className="mb-4">
              В Техасском Холдеме каждому игроку сдается по{" "}
              <strong>две карманные карты (Hole Cards)</strong> в закрытую.
              Затем на стол поочередно выкладываются{" "}
              <strong>пять общих карт (Community Cards)</strong> в открытую.
            </p>
            <div className="p-4 rounded-xl bg-slate-100 navy:bg-[#0B132B] text-sm border-l-4 border-emerald-500">
              <strong>Главная задача: выиграть банк</strong>, собрав наилучшую
              пятикарточную комбинацию, используя любые доступные карты (свои
              карманные и общие со стола), либо заставить всех оппонентов
              сбросить карты в пас с помощью ставок.
            </div>
          </section>

          {/* Раздел 2: Позиции и Блайнды */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 navy:text-white mb-4">
              Позиции за столом и Обязательные ставки
            </h2>
            <p className="mb-4">
              Покер — игра позиционная. Очередность ходов привязана к фишке
              дилера, которая называется <strong>Баттон (Button / BTN)</strong>.
              Она перемещается по часовой стрелке после каждой раздачи.
            </p>

            <div className="grid sm:grid-cols-2 gap-4 mb-6">
              <div className="p-5 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h3 className="font-bold text-red-500 navy:text-red-400 mb-2">
                  Малый Блайнд (Small Blind / SB)
                </h3>
                <p className="text-sm text-slate-600 navy:text-slate-400">
                  Позиция сразу слева от Баттона. До раздачи карт игрок на SB
                  обязан внести в банк слепую ставку (обычно это половина
                  минимальной ставки).
                </p>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h3 className="font-bold text-emerald-600 navy:text-cyan-400 mb-2">
                  Большой Блайнд (Big Blind / BB)
                </h3>
                <p className="text-sm text-slate-600 navy:text-slate-400">
                  Позиция слева от Малого Блайнда. Обязан внести полную слепую
                  ставку (в два раза больше, чем SB). Задает минимальный шаг для
                  торгов в раздаче.
                </p>
              </div>
            </div>
            <div className="p-5 rounded-xl border border-amber-200 navy:border-amber-900/50 bg-amber-50 navy:bg-amber-950/20">
              <h3 className="font-bold text-amber-900 navy:text-amber-200 mb-2">
                Игра один на один (Heads-up)
              </h3>
              <p className="text-sm text-amber-950 navy:text-slate-300">
                Когда за столом остаются два игрока, баттон одновременно
                является малым блайндом, а второй игрок ставит большой блайнд.
                На префлопе первым действует баттон / малый блайнд, затем
                большой блайнд. Начиная с флопа первым действует большой блайнд,
                а баттон — последним. После раздачи баттон переходит к другому
                игроку, поэтому обязательные блайнды и преимущество позиции
                чередуются.
              </p>
            </div>
          </section>

          {/* Раздел 3: Префлоп */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 navy:text-white mb-4">
              Первый раунд торгов: Префлоп (Preflop)
            </h2>
            <p className="mb-4">
              После того как блайнды выставлены, дилер раздает всем по 2 карты
              рубашкой вверх. Начинается раунд торговли. В игре более чем с
              двумя участниками первым ходит игрок слева от Большого Блайнда
              (Under the Gun / UTG). При игре один на один порядок отличается:
              кнопку дилера получает игрок на малом блайнде, и он действует
              первым на префлопе.
            </p>

            <div className="overflow-x-auto border border-slate-200 navy:border-slate-800 rounded-xl mb-4">
              <table className="w-full border-collapse text-left bg-white navy:bg-[#1C2541] text-sm">
                <thead className="bg-slate-100 navy:bg-[#0B132B] text-slate-700 navy:text-slate-300 font-semibold">
                  <tr>
                    <th className="p-4">Действие</th>
                    <th className="p-4">Что означает на практике</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 navy:divide-slate-800">
                  <tr>
                    <td className="p-4 font-bold text-red-600 navy:text-red-400">
                      Пас (Fold)
                    </td>
                    <td className="p-4 text-slate-600 navy:text-slate-300">
                      Сбросить карты и выйти из раздачи. Игрок теряет все фишки,
                      которые уже вложил в банк.
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-700 navy:text-slate-300">
                      Чек (Check)
                    </td>
                    <td className="p-4 text-slate-600 navy:text-slate-300">
                      Передать ход без ставки. Чек доступен, только если в
                      текущем раунде нет ставки, которую нужно уравнять. Если
                      игрок поставил, вместо чека можно выбрать пас, колл или
                      рейз.
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-700 navy:text-slate-300">
                      Бет (Bet)
                    </td>
                    <td className="p-4 text-slate-600 navy:text-slate-300">
                      Сделать первую добровольную ставку в раунде торгов. На
                      префлопе большой блайнд уже является обязательной ставкой,
                      поэтому повышение до начала добровольных повышений
                      называется рейзом.
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-slate-700 navy:text-slate-300">
                      Колл (Call)
                    </td>
                    <td className="p-4 text-slate-600 navy:text-slate-300">
                      Уравнять текущую ставку, внеся недостающую сумму с учётом
                      уже поставленных фишек. После рейза колл может быть больше
                      большого блайнда.
                    </td>
                  </tr>
                  <tr>
                    <td className="p-4 font-bold text-emerald-600 navy:text-cyan-400">
                      Рейз (Raise)
                    </td>
                    <td className="p-4 text-slate-600 navy:text-slate-300">
                      Повысить ставку. Минимальный рейз должен быть не меньше
                      размера предыдущей полной ставки или повышения в этом
                      раунде. Если до вас никто не повышал, большой блайнд
                      считается начальной ставкой: при блайндах 100/200
                      минимальный рейз — до 400. Если игрок повысил до 600,
                      следующий рейз должен быть минимум до 1000.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="space-y-3">
              <p className="text-sm text-slate-500 navy:text-slate-400">
                Торги продолжаются по часовой стрелке, пока каждый оставшийся в
                раздаче игрок не уравняет текущую ставку, не повысит её или не
                сбросит карты. Если на префлопе никто не повысил, большой блайнд
                может сделать чек и перейти к флопу либо повысить. На постфлопе,
                если все игроки сделали чек, раунд торгов также завершается.
              </p>
              <div className="p-4 rounded-xl bg-amber-50 navy:bg-amber-950/20 border-l-4 border-amber-500 text-sm text-amber-900 navy:text-amber-200">
                <strong>Неполный олл-ин:</strong> если один или несколько
                последовательных коротких олл-инов в сумме всё ещё не достигают
                размера полного рейза, они не открывают торги заново для
                соперника, который уже успел действовать. Если их общий размер
                достигает полного рейза, право на повторное повышение
                восстанавливается. Игроки, которым ещё предстоит ход, могут
                сбросить карты, уравнять ставку или повысить.
              </div>
            </div>
          </section>
        </article>

        <article className="space-y-4 text-xs md:text-sm text-gray-600 navy:text-slate-300 leading-relaxed">
          <header className="border-b border-slate-200 navy:border-slate-700 pb-6 mb-8">
            <p className="text-lg text-slate-600 navy:text-[#9BA1A6]">
              Изучаем постфлоп-стадии. Особенности раундов Флоп, Терн и Ривер,
              правила хода «Чек» и условия финального раскрытия карт (Шоудаун).
            </p>
          </header>

          {/* Раздел 1: Улицы Постфлопа */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 navy:text-white mb-4">
              Улицы постфлопа (Postflop)
            </h2>
            <p className="mb-4">
              После завершения торгов на префлопе все фишки собираются в центр
              стола (Пот), а дилер начинает выкладывать общие карты. Начиная с
              флопа, очередность ходов меняется: **первым всегда ходит первый
              активный игрок, сидящий слева от Баттона** (обычно это SB или BB).
            </p>

            <div className="space-y-4">
              <div className="p-5 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h3 className="font-bold text-slate-900 navy:text-white mb-1">
                  1. Флоп (Flop)
                </h3>
                <p className="text-sm text-slate-600 navy:text-slate-400">
                  Дилер выкладывает на стол первые **три общие карты** лицом
                  вверх. У игроков появляется первая ясная картина их будущей
                  комбинации. Проводится второй раунд торгов. На этой стадии (и
                  далее) появляется опция <strong>Чек (Check)</strong> —
                  передать ход следующему игроку, не делая ставку, если до вас
                  никто не ставил.
                </p>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h3 className="font-bold text-slate-900 navy:text-white mb-1">
                  2. Терн (Turn)
                </h3>
                <p className="text-sm text-slate-600 navy:text-slate-400">
                  На доску выкладывается **четвертая общая карта**. Ситуация на
                  столе может резко измениться (например, закроется Стрит или
                  Флеш). Проводится третий раунд торгов по тем же правилам.
                </p>
              </div>

              <div className="p-5 rounded-xl border border-slate-200 navy:border-slate-800 bg-white navy:bg-[#1C2541]">
                <h3 className="font-bold text-slate-900 navy:text-white mb-1">
                  3. Ривер (River)
                </h3>
                <p className="text-sm text-slate-600 navy:text-slate-400">
                  На стол ложится **пятая, финальная общая карта**. Больше карт
                  не будет. Формируются окончательные комбинации игроков.
                  Проводится четвертый, завершающий раунд торговли.
                </p>
              </div>
            </div>
          </section>

          {/* Раздел 2: Понятие Безлимитного покера */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 navy:text-white mb-4">
              Что значит «Безлимитный» (No-Limit)?
            </h2>
            <div className="p-5 rounded-xl bg-amber-50 navy:bg-amber-950/20 border-l-4 border-amber-500 text-sm text-amber-900 navy:text-amber-200">
              В безлимитной игре вы можете поставить любую сумму от минимальной
              ставки до размера своего стека — это и есть{" "}
              <strong>олл-ин (All-in)</strong>. Если ваш стек меньше полной
              ставки соперника, вы участвуете только в основном банке на сумму,
              которую смогли уравнять. Фишки сверх этой суммы образуют один или
              несколько <strong>побочных банков (Side Pots)</strong>, в которых
              вы уже не участвуете. Игрок с коротким стеком не может выиграть
              больше, чем каждый соперник вложил против него.
            </div>
          </section>

          {/* Раздел 3: Шоудаун */}
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 navy:text-white mb-4">
              Финал игры: Вскрытие карт (Showdown)
            </h2>
            <p className="mb-4">
              Если после последнего раунда торгов в раздаче осталось не менее
              двух игроков, наступает вскрытие карт (Showdown). Если все
              соперники сбросили карты раньше, оставшийся игрок забирает банк
              без обязательного вскрытия.
            </p>
            <ul className="space-y-3 list-none pl-0 text-slate-700 navy:text-[#E0E1DD]">
              <li className="flex gap-3">
                <span className="text-emerald-500 navy:text-cyan-400 font-bold">
                  ✓
                </span>
                <span>
                  Игроки показывают свои карманные карты, и система
                  автоматически собирает лучшую пятикарточную руку из 7
                  доступных карт.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-emerald-500 navy:text-cyan-400 font-bold">
                  ✓
                </span>
                <span>
                  Игрок с лучшей пятикарточной комбинацией выигрывает
                  соответствующий банк. Если в раздаче есть побочные банки,
                  каждый из них разыгрывается отдельно только между игроками,
                  которые в него вложились.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-emerald-500 navy:text-cyan-400 font-bold">
                  ✓
                </span>
                <span>
                  Если комбинации игроков абсолютно равны по силе и кикерам,
                  банк делится поровну между победителями.
                </span>
              </li>
            </ul>
          </section>

          {/* Стратегический совет */}
          <footer className="p-6 rounded-2xl bg-emerald-50 navy:bg-[#1C2541] border border-emerald-200 navy:border-cyan-900/50">
            <h3 className="text-lg font-bold text-emerald-900 navy:text-cyan-400 mb-2">
              Альтернативный способ выиграть банк
            </h3>
            <p className="text-sm text-emerald-950 navy:text-slate-300">
              Помните, что доходить до стадии Шоудауна вовсе не обязательно.
              Если вы сделаете ставку на любой из улиц (Префлоп, Флоп, Терн или
              Ривер), и все остальные игроки за столом выбросят свои карты в пас
              (Fold), раздача мгновенно завершается. Вы автоматически
              признаетесь победителем и забираете банк, при этом вы{" "}
              <strong>имеете полное право не показывать свои карты</strong>{" "}
              соперникам. На этом правиле строится вся стратегия покерного
              блефа.
            </p>
          </footer>
        </article>
      </div>
      <Footer />
    </div>
  );
}
