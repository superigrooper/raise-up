import PwaControls from "@/components/PwaControls";
import SectionHubPage from "@/components/SectionHubPage";

export default function InfoPage() {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-[var(--ru-color-text)]">
            Установка приложения
          </h2>
          <p className="mt-1 text-sm text-[var(--ru-color-text-muted)]">
            Добавьте TWOSEVENCALL на главный экран для быстрого запуска.
          </p>
        </div>
        <PwaControls showOnlineStatus={false} />
      </div>
      <SectionHubPage
        eyebrow="Материалы и справка"
        title="Инфо"
        description="В одном месте собраны покерный справочник, правила игры и информация о работе TWOSEVENCALL."
        items={[
          {
            title: "Справочник игрока",
            description:
              "Комбинации, покерные термины, чарты стартовых рук и базовые игровые концепции.",
            href: "/handbook",
            icon: "book",
          },
          {
            title: "Правила покера",
            description:
              "Правила Техасского Холдема, Омахи, Стада и смешанной игры H.O.R.S.E.",
            href: "/rules",
            icon: "rules",
          },
          {
            title: "О приложении",
            description:
              "Инструкция по работе с режимами игры, настройками, структурами и сохранением данных.",
            href: "/guide",
            icon: "info",
          },
        ]}
      />
    </>
  );
}
