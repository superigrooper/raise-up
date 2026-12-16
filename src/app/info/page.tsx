import SectionHubPage from "@/components/SectionHubPage";

export default function InfoPage() {
  return (
    <SectionHubPage
      eyebrow="Материалы и справка"
      title="Инфо"
      description="В одном месте собраны покерный справочник, правила игры и информация о работе RAISE-UP."
      items={[
        {
          title: "📘 Справочник игрока",
          description:
            "Комбинации, покерные термины, чарты стартовых рук и базовые игровые концепции.",
          href: "/handbook",
        },
        {
          title: "📜 Правила покера",
          description:
            "Правила Техасского Холдема, Омахи, Стада и смешанной игры H.O.R.S.E.",
          href: "/rules",
        },
        {
          title: "ℹ️ О приложении",
          description:
            "Инструкция по работе с режимами игры, настройками, структурами и сохранением данных.",
          href: "/guide",
        },
      ]}
    />
  );
}
