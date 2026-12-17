"use client";

import Link from "next/link";
import Footer from "@/components/Footer";
import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";
import getThemeClass from "@/utils/getThemeClass";

export default function HorseRules() {
  const theme: Theme = usePokerStore((state) => state.theme);

  return (
    <div
      className={`rules-page min-h-screen w-full bg-[var(--ru-color-app-bg)] text-[var(--ru-color-text)] transition-colors duration-200 p-3 sm:p-4 md:p-6 flex flex-col items-stretch font-sans ${getThemeClass(theme)}`}
    >
      <div className="rules-shell w-full max-w-screen-2xl p-4 sm:p-5 md:p-7">
        <header className="rules-page-header mb-6 flex flex-col gap-3 border-b pb-4 border-[var(--ru-color-border)]  sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-black">
              H.O.R.S.E. — смешанная игра
            </h1>
            <p className="text-xs text-[var(--ru-color-text-muted)] mt-1">
              Пять дисциплин в одной последовательной ротации
            </p>
          </div>
          <Link
            href="/rules"
            className="rules-back-link ml-auto shrink-0 text-sm font-semibold text-[var(--ru-color-accent)] hover:underline"
          >
            К списку
          </Link>
        </header>

        <article className="rules-article space-y-6 text-sm text-[var(--ru-color-text-muted)]  leading-relaxed">
          <header className="rules-article-intro border-b border-[var(--ru-color-border)]  pb-5">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[var(--ru-color-text)]  tracking-tight mb-3">
              Что такое H.O.R.S.E.
            </h2>
            <p className="text-base sm:text-lg text-[var(--ru-color-text-muted)] ">
              H.O.R.S.E. — это не отдельный способ раздачи карт, а смешанный
              формат, в котором пять разновидностей покера сменяют друг друга в
              заданном порядке. Игроку приходится переключаться между обычной
              старшей комбинацией, разделением банка и игрой на самую младшую
              руку.
            </p>
          </header>

          <section className="grid sm:grid-cols-5 gap-2">
            {[
              { letter: "H", name: "Hold’em", detail: "Техасский Холдем" },
              { letter: "O", name: "Omaha Hi-Lo", detail: "Омаха 8 или лучше" },
              { letter: "R", name: "Razz", detail: "Семикарточный лоуболл" },
              { letter: "S", name: "Seven Card Stud", detail: "Стад хай" },
              { letter: "E", name: "Eight-or-Better", detail: "Стад хай-лоу" },
            ].map((game) => (
              <div
                key={game.letter}
                className="rounded-xl border border-[var(--ru-color-border)]  bg-[var(--ru-color-surface-muted)]  p-3 text-center"
              >
                <div className="text-3xl font-black text-[var(--ru-color-accent)]">
                  {game.letter}
                </div>
                <h3 className="font-bold text-[var(--ru-color-text)]  text-xs mt-1">
                  {game.name}
                </h3>
                <p className="text-[11px] text-[var(--ru-color-text-muted)]  mt-1">
                  {game.detail}
                </p>
              </div>
            ))}
          </section>

          <section className="rounded-2xl border border-[var(--ru-color-warning)]/30  bg-[var(--ru-color-surface-muted)]  p-5">
            <h3 className="font-bold text-[var(--ru-color-warning)]  mb-2">
              Главное отличие H.O.R.S.E.
            </h3>
            <p className="text-sm text-[var(--ru-color-warning)] ">
              Все пять дисциплин в классическом H.O.R.S.E. играются с
              фиксированным лимитом (Fixed Limit). Здесь нет безлимитного
              Холдема или пот-лимитной Омахи: размер ставок заранее определён
              структурой лимита. Это важно, потому что правила торгов в каждой
              дисциплине отличаются от одноимённых No-Limit и Pot-Limit
              вариантов.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[var(--ru-color-text)]  mb-4">
              Порядок ротации
            </h2>
            <ol className="space-y-3">
              {[
                [
                  "H — Fixed Limit Hold’em",
                  "Сначала играется лимитный Техасский Холдем.",
                ],
                [
                  "O — Fixed Limit Omaha Hi-Lo",
                  "Затем Омаха с разделением банка на старшую и младшую комбинации.",
                ],
                [
                  "R — Razz",
                  "Далее семикарточный стад, в котором выигрывает самая младшая рука.",
                ],
                [
                  "S — Seven Card Stud",
                  "После него — классический семикарточный стад на старшую комбинацию.",
                ],
                [
                  "E — Seven Card Stud Hi-Lo Eight-or-Better",
                  "Завершает цикл стад хай-лоу с квалификацией младшей руки до восьмёрки.",
                ],
              ].map(([title, description], index) => (
                <li
                  key={title}
                  className="flex gap-3 rounded-xl border border-[var(--ru-color-border)]  p-4 bg-[var(--ru-color-surface)] "
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--ru-color-accent)] text-[var(--ru-color-on-accent)] text-xs font-black">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="font-bold text-[var(--ru-color-text)] ">
                      {title}
                    </h3>
                    <p className="text-sm text-[var(--ru-color-text-muted)] ">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="text-xs text-[var(--ru-color-text-muted)]  mt-3">
              После завершения раунда Stud Hi-Lo ротация возвращается к Hold’em.
              Момент смены дисциплины — например, после полного круга раздач или
              заданного количества рук — устанавливается регламентом турнира или
              правилами покерного клуба. В некоторых форматах игры могут
              переключаться по времени.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold text-[var(--ru-color-text)]  mb-4">
              Общая структура торгов
            </h2>
            <div className="overflow-x-auto rounded-xl border border-[var(--ru-color-border)] ">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--ru-color-surface-muted)]  text-[var(--ru-color-text)] ">
                  <tr>
                    <th className="p-3">Дисциплины</th>
                    <th className="p-3">Младший шаг</th>
                    <th className="p-3">Старший шаг</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ru-color-border)] ">
                  <tr>
                    <td className="p-3 font-semibold text-[var(--ru-color-text)] ">
                      Hold’em и Omaha Hi-Lo
                    </td>
                    <td className="p-3">Префлоп и флоп</td>
                    <td className="p-3">Тёрн и ривер</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[var(--ru-color-text)] ">
                      Razz, Stud, Stud Hi-Lo
                    </td>
                    <td className="p-3">3-я и 4-я улицы</td>
                    <td className="p-3">5-я, 6-я и 7-я улицы</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-sm text-[var(--ru-color-text-muted)]  mt-3">
              В лимите $2/$4 младшая ставка составляет $2, старшая — $4. В
              Hold’em и Omaha младшая ставка используется на префлопе и флопе;
              старшая — на тёрне и ривере. В стад-играх младшая ставка действует
              на третьей и четвёртой улицах, старшая — начиная с пятой. Число
              повышений обычно ограничено (часто четырьмя ставками за раунд), но
              точный лимит задаётся правилами стола.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-2xl font-bold text-[var(--ru-color-text)] ">
              Правила каждой дисциплины
            </h2>

            <div className="rounded-2xl border border-[var(--ru-color-border)]  p-5 bg-[var(--ru-color-surface)] ">
              <div className="flex flex-wrap items-baseline gap-2 mb-3">
                <span className="text-2xl font-black text-[var(--ru-color-accent)]">
                  H
                </span>
                <h3 className="text-xl font-bold text-[var(--ru-color-text)] ">
                  Fixed Limit Texas Hold’em
                </h3>
              </div>
              <p className="mb-3">
                Каждый игрок получает две закрытые карты. На стол
                последовательно выкладываются флоп (три общие карты), тёрн и
                ривер. Побеждает лучшая пятикарточная комбинация из любых пяти
                карт среди двух карманных и пяти общих. Можно использовать обе,
                одну или ни одной карты с руки.
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  Игра начинается с малого и большого блайндов; баттон
                  перемещается по часовой стрелке.
                </li>
                <li>
                  На префлопе первым действует игрок слева от большого блайнда;
                  на постфлопе — первый активный игрок слева от баттона.
                </li>
                <li>
                  На префлопе и флопе ставка и каждое повышение равны младшему
                  лимиту; на тёрне и ривере — старшему.
                </li>
                <li>
                  В heads-up баттон одновременно ставит малый блайнд: первым
                  действует на префлопе, а после флопа первым ходит большой
                  блайнд.
                </li>
                <li>
                  Вместо произвольного размера рейза используется фиксированный
                  шаг. Обычно в раунде допускается ставка и до трёх повышений,
                  включая заключительный cap; регламент может устанавливать
                  другое ограничение.
                </li>
              </ul>
              <p className="text-xs text-[var(--ru-color-text-muted)]  mt-3">
                Эта версия отличается от безлимитного Холдема, описанного на
                отдельной странице приложения.
              </p>
              <Link
                href="/rules/holdem"
                className="inline-block mt-2 text-sm font-bold text-[var(--ru-color-accent)] hover:underline"
              >
                Открыть правила безлимитного Холдема →
              </Link>
            </div>

            <div className="rounded-2xl border border-[var(--ru-color-border)]  p-5 bg-[var(--ru-color-surface)] ">
              <div className="flex flex-wrap items-baseline gap-2 mb-3">
                <span className="text-2xl font-black text-[var(--ru-color-accent)]">
                  O
                </span>
                <h3 className="text-xl font-bold text-[var(--ru-color-text)] ">
                  Fixed Limit Omaha Hi-Lo 8 or Better
                </h3>
              </div>
              <p className="mb-3">
                Каждый игрок получает четыре закрытые карты, а на стол
                выкладываются пять общих. Для старшей и младшей комбинаций
                отдельно нужно использовать ровно две карты с руки и ровно три
                карты со стола. Для high можно использовать одну пару карт с
                руки, а для low — другую.
              </p>
              <div className="rounded-xl bg-[var(--ru-color-surface-muted)]  border-l-4 border-[var(--ru-color-accent)] p-4 mb-3">
                <h4 className="font-bold text-[var(--ru-color-text)]  mb-1">
                  Как делится банк
                </h4>
                <p className="text-sm">
                  При наличии квалифицированной младшей руки половина банка
                  достаётся лучшей комбинации high, половина — лучшей qualifying
                  low. Младшая рука должна состоять из пяти разных рангов от
                  туза до восьмёрки включительно. Туз считается младшей картой;
                  пары не допускаются, а стриты и флеши не ухудшают low.
                </p>
              </div>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  Если ни у кого нет low 8-or-better, весь банк получает лучшая
                  high-комбинация.
                </li>
                <li>
                  Low сравнивают по старшей карте, затем по следующей и так
                  далее: например, 7-5-4-3-2 сильнее 7-6-4-3-2.
                </li>
                <li>
                  Один игрок может выиграть обе половины банка — это называется
                  scoop.
                </li>
                <li>
                  Торги проходят по фиксированному лимиту: младший шаг на
                  префлопе и флопе, старший на тёрне и ривере.
                </li>
                <li>
                  В heads-up баттон / малый блайнд действует первым на префлопе;
                  на флопе, тёрне и ривере первым действует большой блайнд.
                </li>
              </ul>
              <p className="text-xs text-[var(--ru-color-text-muted)]  mt-3">
                Это не та же игра, что Pot-Limit Omaha High: здесь есть младшая
                комбинация и разделение банка.
              </p>
              <Link
                href="/rules/omaha"
                className="inline-block mt-2 text-sm font-bold text-[var(--ru-color-accent)] hover:underline"
              >
                Открыть правила Pot-Limit Omaha High →
              </Link>
            </div>

            <div className="rounded-2xl border border-[var(--ru-color-border)]  p-5 bg-[var(--ru-color-surface)] ">
              <div className="flex flex-wrap items-baseline gap-2 mb-3">
                <span className="text-2xl font-black text-[var(--ru-color-accent)]">
                  R
                </span>
                <h3 className="text-xl font-bold text-[var(--ru-color-text)] ">
                  Razz (Seven Card Stud Low)
                </h3>
              </div>
              <p className="mb-3">
                Razz — стад-игра, в которой весь банк получает самая младшая
                пятикарточная комбинация. Требования «8 или лучше» нет:
                выигрывает лучшая low-рука независимо от её старшей карты.
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  Перед раздачей все вносят анте. На третьей улице игрокам
                  раздают две закрытые и одну открытую карту.
                </li>
                <li>
                  Бринг-ин (Bring-in) вносит игрок с самой высокой открытой
                  картой — это обратное правило по сравнению с обычным Stud. При
                  равных номиналах порядок мастей определяется регламентом
                  стола.
                </li>
                <li>
                  Размер задаётся структурой турнира. В RAISE-UP по умолчанию
                  это 50% Small Bet с округлением до целого (минимум 1); процент
                  можно изменить в настройках H.O.R.S.E. в диапазоне 1–99%, а
                  сумму конкретной строки — переопределить вручную.
                </li>
                <li>
                  На четвёртой, пятой и шестой улицах раздают по одной открытой
                  карте; седьмая карта закрытая.
                </li>
                <li>
                  Начиная с четвёртой улицы первым действует игрок с самой
                  низкой комбинацией среди открытых карт. Это правило действует
                  и heads-up: в Razz первым может быть любой из двух игроков в
                  зависимости от открытых карт.
                </li>
                <li>
                  Туз всегда младший, пары ухудшают руку, а стриты и флеши не
                  учитываются при оценке low.
                </li>
              </ul>
              <div className="rounded-xl bg-[var(--ru-color-surface-muted)]  p-4 mt-3">
                <h4 className="font-bold text-[var(--ru-color-text)]  mb-1">
                  Лучшая возможная рука — wheel
                </h4>
                <p className="font-mono text-lg font-bold text-[var(--ru-color-accent)]">
                  A – 2 – 3 – 4 – 5
                </p>
                <p className="text-xs text-[var(--ru-color-text-muted)]  mt-1">
                  При сравнении сначала смотрят на старшую карту руки, затем на
                  следующую. Масти не дают преимущества на шоудауне.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--ru-color-border)]  p-5 bg-[var(--ru-color-surface)] ">
              <div className="flex flex-wrap items-baseline gap-2 mb-3">
                <span className="text-2xl font-black text-[var(--ru-color-accent)]">
                  S
                </span>
                <h3 className="text-xl font-bold text-[var(--ru-color-text)] ">
                  Seven Card Stud — High
                </h3>
              </div>
              <p className="mb-3">
                В отличие от Hold’em и Omaha, общих карт нет: каждый игрок
                получает семь личных карт на протяжении раздачи. Три карты
                закрыты, четыре открыты. На вскрытии выбирают лучшую
                пятикарточную комбинацию по обычной старшей таблице покерных
                комбинаций.
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  Все участники вносят анте. На третьей улице каждому раздают
                  две закрытые карты и одну открытую.
                </li>
                <li>
                  Бринг-ин (Bring-in) вносит игрок с самой низкой открытой
                  картой. При равных номиналах порядок мастей определяется
                  регламентом стола.
                </li>
                <li>
                  Размер устанавливается регламентом. В RAISE-UP расчётное
                  значение по умолчанию — 50% Small Bet, округлённые до целого
                  (минимум 1); настройка допускает 1–99%, а отдельную строку
                  можно изменить вручную.
                </li>
                <li>
                  На четвёртой, пятой и шестой улицах раздают по одной открытой
                  карте; на седьмой — последнюю закрытую.
                </li>
                <li>
                  С четвёртой улицы первым действует игрок с сильнейшей
                  комбинацией среди открытых карт. В heads-up порядок
                  по-прежнему определяется видимыми картами, а не баттоном.
                </li>
                <li>
                  Обычно на третьей и четвёртой улицах используется младшая
                  ставка, на пятой–седьмой — старшая. В некоторых структурах
                  открытая пара на четвёртой улице позволяет поставить сразу
                  старшую ставку.
                </li>
              </ul>
              <Link
                href="/rules/stud"
                className="inline-block mt-2 text-sm font-bold text-[var(--ru-color-accent)] hover:underline"
              >
                Открыть отдельные правила 7-карточного Стада →
              </Link>
            </div>

            <div className="rounded-2xl border border-[var(--ru-color-border)]  p-5 bg-[var(--ru-color-surface)] ">
              <div className="flex flex-wrap items-baseline gap-2 mb-3">
                <span className="text-2xl font-black text-[var(--ru-color-accent)]">
                  E
                </span>
                <h3 className="text-xl font-bold text-[var(--ru-color-text)] ">
                  Seven Card Stud Hi-Lo Eight-or-Better
                </h3>
              </div>
              <p className="mb-3">
                Эта версия Стада разыгрывает банк одновременно на high и low.
                Каждому игроку по-прежнему раздают семь личных карт (две
                закрытые и одну открытую на третьей улице, затем по открытой
                карте на четвёртой, пятой и шестой и седьмую закрытую). На
                вскрытии из семи карт составляют лучшую пятёрку для high и, при
                возможности, отдельную лучшую пятёрку для low.
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>
                  На третьей улице бринг-ин вносит игрок с самой низкой открытой
                  картой, как в обычном Stud; при равных номиналах порядок
                  мастей определяется регламентом стола.
                </li>
                <li>
                  Размер бринг-ина задаётся регламентом. В RAISE-UP по умолчанию
                  рассчитывается 50% Small Bet с округлением до целого (минимум
                  1); процент можно изменить в настройках H.O.R.S.E. (1–99%), а
                  сумму отдельной строки — вручную.
                </li>
                <li>
                  Для победы в low нужна пятикарточная рука из пяти разных
                  рангов от туза до восьмёрки включительно.
                </li>
                <li>
                  Туз считается младшим; пары не подходят, а стриты и флеши не
                  мешают квалифицироваться в low.
                </li>
                <li>
                  Если low квалифицировалась, лучшая high-рука получает половину
                  банка, лучшая low — вторую половину. Если qualifying low нет,
                  high забирает весь банк.
                </li>
                <li>
                  Одна и та же карта может входить в лучшую high- и
                  low-комбинацию, но сами комбинации оцениваются отдельно.
                </li>
                <li>
                  Порядок действий на четвёртой и последующих улицах
                  определяется сильнейшей открытой комбинацией, как в обычном
                  Stud; это правило сохраняется и при игре один на один.
                </li>
                <li>
                  На четвёртой улице в Stud Hi-Lo применяется младший шаг ставки
                  даже при открытой паре; старший шаг начинается с пятой улицы.
                </li>
              </ul>
              <div className="rounded-xl bg-[var(--ru-color-surface-muted)]  p-4 mt-3">
                <h4 className="font-bold text-[var(--ru-color-text)]  mb-1">
                  Цель — scoop
                </h4>
                <p className="text-sm">
                  Самый выгодный результат — выиграть обе половины банка. Но
                  если младшая комбинация не прошла квалификацию или соперник
                  собрал более сильную high/low, банк может быть разделён или
                  полностью достаться одному игроку.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--ru-color-border)]  p-5 bg-[var(--ru-color-surface-muted)] ">
            <h2 className="text-lg font-bold text-[var(--ru-color-text)]  mb-2">
              На что обращать внимание при смене игры
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-sm">
              <li>
                Перед каждой раздачей проверяйте, какая именно дисциплина сейчас
                идёт: в Stud и Razz направление оценки открытых карт
                противоположное.
              </li>
              <li>
                В Omaha Hi-Lo и Stud Hi-Lo важно оценивать обе половины банка, а
                не только high или только low.
              </li>
              <li>
                Не переносите правила No-Limit и Pot-Limit на H.O.R.S.E.: здесь
                используются фиксированные размеры ставок.
              </li>
              <li>
                Точный размер анте, блайндов, лимитов, cap и порядок перехода
                баттона определяет регламент конкретного турнира или стола.
              </li>
            </ul>
          </section>
        </article>
      </div>
      <Footer />
    </div>
  );
}
