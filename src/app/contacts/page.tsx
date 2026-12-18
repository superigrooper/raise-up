import SectionHubPage from "@/components/SectionHubPage";

export default function ContactsPage() {
  return (
    <SectionHubPage
      eyebrow="Связь и обратная связь"
      title="Контакты"
      description="Для вопросов, сообщений об ошибках и предложений по развитию TWOSEVENCALL используйте страницы проекта на GitHub."
      items={[
        {
          title: "Репозиторий TWOSEVENCALL",
          description:
            "Исходный код приложения, история изменений и информация о проекте.",
          href: "https://github.com/superigrooper/twosevencall",
          icon: "repository",
          external: true,
          actionLabel: "Открыть репозиторий ↗",
        },
        {
          title: "Вопросы и предложения",
          description:
            "Создайте Issue, чтобы сообщить об ошибке, задать вопрос или предложить улучшение.",
          href: "https://github.com/superigrooper/twosevencall/issues",
          icon: "message",
          external: true,
          actionLabel: "Перейти к вопросам и предложениям ↗",
        },
      ]}
    />
  );
}
