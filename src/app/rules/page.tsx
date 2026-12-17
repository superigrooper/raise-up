import SectionHubPage from "@/components/SectionHubPage";
import { pokerGames } from "@/db/games";

export default function RulesMenu() {
  return (
    <SectionHubPage
      eyebrow="Покерные дисциплины"
      title="Правила покера"
      description="Выберите дисциплину, чтобы изучить порядок раздачи, ставки и особенности игры."
      items={pokerGames.map((game) => ({
        title: game.title,
        description: game.desc,
        href: game.path,
        icon: "rules",
        actionLabel: "Изучить правила",
      }))}
    />
  );
}
