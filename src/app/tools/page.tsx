import SectionHubPage from "@/components/SectionHubPage";

export default function ToolsPage() {
  return (
    <SectionHubPage
      eyebrow="Практические расчёты"
      title="Инструменты"
      description="Инструменты для расчётов во время подготовки и проведения покерного турнира."
      items={[
        {
          title: "Калькулятор ICM",
          description:
            "Рассчитайте стоимость стеков, распределение призовых и варианты сделки между игроками.",
          href: "/calculator",
          icon: "calculator",
        },
        {
          title: "Разделение фишек",
          description:
            "Рассчитайте обмен мелких номиналов на крупные и определите остатки для chip race.",
          href: "/color-up",
          icon: "coins",
        },
      ]}
    />
  );
}
