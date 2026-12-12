"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Footer from "@/components/Footer";
import { usePokerStore } from "@/store/usePokerStore";
import type { Theme } from "@/types/poker";
import getThemeClass from "@/utils/getThemeClass";

const sectionClass =
  "scroll-mt-24 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm navy:border-slate-800 navy:bg-[#121224] sm:p-7";
const headingClass =
  "mb-3 text-xl font-black text-gray-900 navy:text-slate-100 sm:text-2xl";
const paragraphClass = "text-sm leading-7 text-gray-600 navy:text-slate-300";
const listClass =
  "mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-gray-600 navy:text-slate-300";

const guideSections = [
  { href: "#start", label: "Начало работы" },
  { href: "#timer", label: "Турнирный таймер" },
  { href: "#structures", label: "Пресеты и структуры" },
  { href: "#horse", label: "H.O.R.S.E." },
  { href: "#other", label: "Другие разделы" },
  { href: "#contacts", label: "Контакты" },
];

export default function GuidePage() {
  const theme: Theme = usePokerStore((state) => state.theme);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  return (
    <div
      className={`flex min-h-screen flex-col items-center px-4 py-5 font-sans transition-colors duration-200 md:px-8 md:py-7 ${getThemeClass(theme)}`}
    >
      <div className="w-full max-w-screen-xl">
        <header className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm navy:border-slate-800 navy:bg-[#121224] sm:p-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-cyan-700 navy:text-cyan-300">
            Центр помощи
          </p>
          <h1 className="text-3xl font-black tracking-tight text-gray-900 navy:text-slate-100 sm:text-4xl">
            Справка RAISE-UP
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-gray-600 navy:text-slate-300">
            Здесь собраны инструкции по основным функциям приложения: от запуска
            турнирного таймера и настройки структуры до проведения турнира
            H.O.R.S.E. и сохранения пользовательских данных.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/timer"
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-800 transition-colors hover:border-[#e94560] hover:text-[#e94560] navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-100"
            >
              ⏱️ Открыть таймер
            </Link>
            <Link
              href="/horse"
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-800 transition-colors hover:border-violet-500 hover:text-violet-600 navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-100"
            >
              🐎 Открыть H.O.R.S.E.
            </Link>
            <Link
              href="/handbook"
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-800 transition-colors hover:border-indigo-500 hover:text-indigo-600 navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-100"
            >
              📚 Справочник игрока
            </Link>
            <Link
              href="/rules"
              className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-800 transition-colors hover:border-amber-500 hover:text-amber-600 navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-100"
            >
              📜 Правила покера
            </Link>
          </div>
        </header>

        <nav
          aria-label="Разделы справки"
          className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-gray-200 bg-white p-3 navy:border-slate-800 navy:bg-[#121224]"
        >
          {guideSections.map((section) => (
            <a
              key={section.href}
              href={section.href}
              className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-bold text-gray-600 transition-colors hover:border-cyan-500 hover:text-cyan-700 navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-300 navy:hover:text-cyan-300"
            >
              {section.label}
            </a>
          ))}
        </nav>

        <main className="space-y-5">
          <section id="start" className={sectionClass}>
            <h2 className={headingClass}>Начало работы</h2>
            <p className={paragraphClass}>
              RAISE-UP объединяет два самостоятельных игровых режима.
              Классический турнирный таймер работает по времени уровней и
              перерывов. H.O.R.S.E. переключает дисциплины после заданного числа
              раздач. У режимов отдельные настройки, структуры и сохранённый
              игровой прогресс.
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 navy:border-rose-900/50 navy:bg-rose-950/20">
                <h3 className="mb-1 font-bold text-gray-900 navy:text-slate-100">
                  Турнирный таймер
                </h3>
                <p className="text-sm leading-6 text-gray-600 navy:text-slate-300">
                  Уровни блайндов, анте, автоматические перерывы, пресеты и
                  ручное редактирование расписания.
                </p>
              </div>
              <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-4 navy:border-violet-900/50 navy:bg-violet-950/20">
                <h3 className="mb-1 font-bold text-gray-900 navy:text-slate-100">
                  H.O.R.S.E.
                </h3>
                <p className="text-sm leading-6 text-gray-600 navy:text-slate-300">
                  Учёт раздач, последовательная смена пяти дисциплин, уровни
                  Small Bet / Big Bet, перерывы и история турниров.
                </p>
              </div>
            </div>
          </section>

          <section id="timer" className={sectionClass}>
            <h2 className={headingClass}>Турнирный таймер</h2>
            <p className={paragraphClass}>
              Откройте раздел «Турнирный таймер». Над карточкой находятся кнопки
              «Пресеты» и «Настройки». Внутри самой карточки, под названием
              активной структуры, расположена кнопка «Открыть справочник в новой
              вкладке». Она доступна и в полноэкранном режиме, а таймер остаётся
              на месте и продолжает отсчёт. Открытие панелей пресетов и настроек
              скрывает карточку, но не останавливает отсчёт.
            </p>

            <h3 className="mt-5 font-bold text-gray-900 navy:text-slate-100">
              Управление
            </h3>
            <ul className={listClass}>
              <li>
                <strong>Старт / Пауза</strong> — запустить, приостановить или
                продолжить текущий блок.
              </li>
              <li>
                <strong>След. Ур.</strong> — вручную перейти к следующему уровню
                или перерыву.
              </li>
              <li>
                <strong>Полноэкранный режим</strong> — показать крупную карточку
                таймера без панелей настроек.
              </li>
              <li>
                <strong>Пробел</strong> — переключить старт и паузу, когда фокус
                не находится в поле ввода.
              </li>
            </ul>
            <p className={`${paragraphClass} mt-3`}>
              По окончании блока таймер автоматически переходит к следующей
              строке расписания и подаёт звуковой сигнал. На последнем блоке
              расписание завершается. В полноэкранном режиме для выхода можно
              использовать экранную кнопку или клавишу Escape.
            </p>

            <h3 className="mt-5 font-bold text-gray-900 navy:text-slate-100">
              Основные настройки
            </h3>
            <ul className={listClass}>
              <li>
                <strong>Стартовый ББ</strong> и <strong>время уровня</strong>{" "}
                задают начальные параметры структуры.
              </li>
              <li>
                <strong>Анте</strong> можно отключить, включить обычный режим
                или BB Ante и указать порог начала.
              </li>
              <li>
                <strong>Перерывы</strong> добавляются через заданное количество
                игровых уровней; их длительность задаётся отдельно.
              </li>
              <li>
                <strong>Кастомные значения блайндов</strong> позволяют задать
                нестандартный стартовый ББ. Последующие значения продолжают
                стандартную последовательность.
              </li>
            </ul>
            <p className={`${paragraphClass} mt-3`}>
              После изменения параметров используйте кнопку применения настроек.
              Приложение пересчитает структуру и начнёт её с первого блока на
              паузе. Пока настройки не применены, активная сетка таймера не
              меняется.
            </p>
          </section>

          <section id="structures" className={sectionClass}>
            <h2 className={headingClass}>
              Пресеты и пользовательские структуры
            </h2>
            <p className={paragraphClass}>
              Стандартные пресеты позволяют быстро загрузить готовое расписание.
              При выборе стандартного пресета структура перестраивается с
              начала, а таймер ставится на паузу.
            </p>

            <h3 className="mt-5 font-bold text-gray-900 navy:text-slate-100">
              Библиотека «Мои структуры»
            </h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-7 text-gray-600 navy:text-slate-300">
              <li>Откройте «Настройки» и перейдите к редактору структуры.</li>
              <li>
                Настройте уровни, блайнды, анте и перерывы. При необходимости
                добавьте, удалите или измените строки.
              </li>
              <li>
                В блоке сохранения в «Мои структуры» укажите название и нажмите
                «Сохранить пресет».
              </li>
              <li>
                Откройте «Пресеты» → «Мои структуры», выберите запись, изучите
                предварительный просмотр и нажмите «Применить структуру».
              </li>
            </ol>
            <p className={`${paragraphClass} mt-3`}>
              Сохранение пресета создаёт копию структуры и параметров, но не
              меняет текущий таймер. Применение восстанавливает сохранённые
              уровни и настройки, после чего таймер начинает с первого блока на
              паузе. Пользовательские записи можно переименовывать и удалять.
              Название активной структуры отображается в карточке таймера, в том
              числе в полноэкранном режиме.
            </p>

            <h3 className="mt-5 font-bold text-gray-900 navy:text-slate-100">
              Ручное редактирование
            </h3>
            <ul className={listClass}>
              <li>
                Изменяйте длительность уровня, большой блайнд и анте
                непосредственно в строке.
              </li>
              <li>
                Между строками можно вставлять игровые уровни и перерывы;
                ненужные строки удаляются.
              </li>
              <li>
                Действие «Пересчитать ниже» обновляет последующие значения
                блайндов, не затрагивая строки выше.
              </li>
              <li>
                «Сбросить к расчётной структуре» заново формирует черновик по
                параметрам настроек.
              </li>
            </ul>
            <p className={`${paragraphClass} mt-3`}>
              Кнопка «Сохранить ручную структуру» применяет черновик к таймеру,
              заменяет текущую сетку и сбрасывает отсчёт к первому блоку на
              паузе. Это отличается от «Сохранить пресет»: последняя команда
              только добавляет копию в библиотеку и не переключает активную
              структуру. Несохранённый черновик редактора при выходе из настроек
              не применяется.
            </p>
          </section>

          <section id="horse" className={sectionClass}>
            <h2 className={headingClass}>Режим H.O.R.S.E.</h2>
            <p className={paragraphClass}>
              В H.O.R.S.E. нет секундного отсчёта игровых уровней: организатор
              отмечает завершение каждой раздачи кнопкой «Раздача завершена».
              Дисциплины проходят по кругу H → O → R → S → E: Fixed Limit
              Hold’em, Fixed Limit Omaha Hi-Lo, Razz, Seven Card Stud и Stud
              Hi-Lo 8-or-Better.
            </p>
            <ul className={listClass}>
              <li>
                Число раздач в дисциплине определяется количеством игроков на
                момент её начала.
              </li>
              <li>
                Если изменить число игроков во время дисциплины, новое значение
                применяется со следующей дисциплины.
              </li>
              <li>
                После заданного числа полных кругов H.O.R.S.E. повышается Small
                Bet; Big Bet равен двум Small Bet.
              </li>
              <li>
                После заданного количества уровней может начинаться перерыв.
                Таймер перерыва запускается автоматически.
              </li>
              <li>
                В полноэкранном режиме видны текущая и следующая дисциплины,
                ставки и прогресс раздач.
              </li>
            </ul>

            <h3 className="mt-5 font-bold text-gray-900 navy:text-slate-100">
              Настройки, сброс и история
            </h3>
            <p className={paragraphClass}>
              В настройках можно выбрать пресет, задать количество игроков,
              число кругов на уровне, частоту и длительность перерывов,
              отредактировать последовательность Small Bet и установить процент
              Bring-in для дисциплин, где он используется. Big Bet
              рассчитывается автоматически. Применение новой структуры и сброс
              текущего турнира требуют подтверждения, потому что обнуляют
              игровой прогресс.
            </p>
            <p className={`${paragraphClass} mt-3`}>
              Завершённые турниры попадают в историю со сводкой и статистикой
              дисциплин. Прогресс, история и настройки H.O.R.S.E. сохраняются
              отдельно от классического таймера в текущем браузере.
            </p>
          </section>

          <section id="other" className={sectionClass}>
            <h2 className={headingClass}>Другие разделы</h2>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-gray-200 p-4 navy:border-slate-700">
                <h3 className="font-bold text-gray-900 navy:text-slate-100">
                  Справочник игрока
                </h3>
                <p className="mt-2 text-sm leading-6 text-gray-600 navy:text-slate-300">
                  Комбинации, чарты стартовых рук и словарь покерных терминов.
                </p>
                <Link
                  href="/handbook"
                  className="mt-3 inline-block text-sm font-bold text-indigo-600 hover:underline navy:text-indigo-300"
                >
                  Открыть справочник →
                </Link>
              </div>
              <div className="rounded-xl border border-gray-200 p-4 navy:border-slate-700">
                <h3 className="font-bold text-gray-900 navy:text-slate-100">
                  Правила игры
                </h3>
                <p className="mt-2 text-sm leading-6 text-gray-600 navy:text-slate-300">
                  Справочные материалы по Hold’em, Omaha, Stud и H.O.R.S.E.
                </p>
                <Link
                  href="/rules"
                  className="mt-3 inline-block text-sm font-bold text-amber-600 hover:underline navy:text-amber-300"
                >
                  Открыть правила →
                </Link>
              </div>
              <div className="rounded-xl border border-gray-200 p-4 navy:border-slate-700">
                <h3 className="font-bold text-gray-900 navy:text-slate-100">
                  Покерный калькулятор
                </h3>
                <p className="mt-2 text-sm leading-6 text-gray-600 navy:text-slate-300">
                  Раздел находится в разработке; расчёт эквити пока недоступен.
                </p>
                <Link
                  href="/calculator"
                  className="mt-3 inline-block text-sm font-bold text-emerald-600 hover:underline navy:text-emerald-300"
                >
                  Открыть раздел →
                </Link>
              </div>
            </div>
          </section>

          <section id="contacts" className={sectionClass}>
            <h2 className={headingClass}>Контакты и обратная связь</h2>
            <p className={paragraphClass}>
              Нашли ошибку, заметили неудобство или хотите предложить новую
              возможность? Напишите об этом в разделе Issues проекта на GitHub.
              Там можно описать проблему, приложить скриншот и дополнить уже
              существующее обсуждение.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href="https://github.com/superigrooper/raise-up/issues"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-gray-700 navy:bg-slate-700 navy:hover:bg-slate-600"
              >
                GitHub — вопросы и предложения ↗
              </a>
              <a
                href="https://github.com/superigrooper/raise-up"
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:border-cyan-500 hover:text-cyan-700 navy:border-slate-700 navy:bg-[#0b0b14] navy:text-slate-200"
              >
                Репозиторий проекта ↗
              </a>
            </div>
          </section>

          <p className="px-2 pb-2 text-xs leading-6 text-gray-400 navy:text-slate-500">
            Настройки, пресеты и история хранятся локально в браузере и не
            синхронизируются между устройствами. Справочные материалы объясняют
            работу приложения, но не заменяют регламент конкретного турнира.
          </p>
        </main>
      </div>
      <Footer />
    </div>
  );
}
