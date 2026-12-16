import type { Navigation } from "@/types/poker";

export const navigation: Navigation[] = [
  {
    title: "🏆 Создать турнир",
    desc: "Настройте участников, блайнды, ребаи, аддоны и призовые выплаты.",
    path: "/tournaments",
    color: "hover:border-[#e94560]",
  },
  {
    title: "⏱️ Быстрая игра",
    desc: "Запустите классический таймер блайндов, анте и перерывов.",
    path: "/timer",
    color: "hover:border-[#e94560]",
  },
  {
    title: "🐎 H.O.R.S.E.",
    desc: "Отдельный режим на пять дисциплин, раздачи и структуру лимитов.",
    path: "/horse",
    color: "hover:border-violet-500",
  },
  {
    title: "🧰 Инструменты",
    desc: "Калькулятор ICM и расчёт разделения мелких фишек.",
    path: "/tools",
    color: "hover:border-[#e94560]",
  },
  {
    title: "📚 Инфо",
    desc: "Справочник игрока, правила покера и информация о приложении.",
    path: "/info",
    color: "hover:border-[#e94560]",
  },
  {
    title: "💾 Данные и резервные копии",
    desc: "Сохраните настройки и турниры в файл или восстановите их.",
    path: "/backup",
    color: "hover:border-[#e94560]",
  },
  {
    title: "✉️ Контакты",
    desc: "Репозиторий проекта, вопросы, сообщения об ошибках и предложения.",
    path: "/contacts",
    color: "hover:border-[#e94560]",
  },
];
