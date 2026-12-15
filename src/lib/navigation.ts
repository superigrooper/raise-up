import type { Navigation } from "@/types/poker";

export const navigation: Navigation[] = [
  {
    title: "🏆 Создать турнир",
    desc: "Единая настройка турнира: игроки, блайнды, ребаи, аддоны и призовые выплаты.",
    path: "/tournaments",
    color: "hover:border-[#e94560]",
  },
  {
    title: "⏱️ Турнирный таймер",
    desc: "Отдельный таймер блайндов, анте и перерывов. Полноэкранный режим для ТВ-экранов.",
    path: "/timer",
    color: "hover:border-[#e94560]",
  },
  {
    title: "🐎 H.O.R.S.E.",
    desc: "Самостоятельный режим: пять дисциплин, раздачи и отдельная структура лимитов.",
    path: "/horse",
    color: "hover:border-violet-500",
  },
  {
    title: "🧮 Покерный калькулятор",
    desc: "Расчет шансов на победу (эквити) комбинаций и распределения призового фонда.",
    path: "/calculator",
    color: "hover:border-emerald-500",
  },
  {
    title: "🪙 Убрать мелкие фишки",
    desc: "Рассчитайте обмен мелких номиналов и остатки для chip race.",
    path: "/color-up",
    color: "hover:border-amber-500",
  },
  {
    title: "📜 Правила игры",
    desc: "Официальный регламент TDA, правила кэш-игр и клубного покерного турнира.",
    path: "/rules",
    color: "hover:border-amber-500",
  },
  {
    title: "📖 Справка и документация",
    desc: "Инструкция по работе с таймером, пользовательскими структурами и режимом H.O.R.S.E.; контакты и обратная связь.",
    path: "/guide",
    color: "hover:border-cyan-500",
  },
  {
    title: "📚 Справочник игрока",
    desc: "Таблица комбинаций, покерные термины, чарты стартовых рук и базовые тактики.",
    path: "/handbook",
    color: "hover:border-indigo-500",
  },
  {
    title: "💾 Данные и резервные копии",
    desc: "Сохранение всех настроек и турниров в один файл, восстановление и защита локальных данных.",
    path: "/backup",
    color: "hover:border-sky-500",
  },
];
