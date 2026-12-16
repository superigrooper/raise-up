import Link from "next/link";
import AppIcon, { type AppIconName } from "@/components/AppIcon";

export interface SectionNavigationCardProps {
  href: string;
  title: string;
  description: string;
  icon: AppIconName;
  actionLabel?: string;
  external?: boolean;
}

const cardClass =
  "group flex min-h-40 flex-col justify-between rounded-xl border border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] p-5 transition-colors hover:border-[var(--ru-color-accent)] sm:p-6";

function CardContent({
  title,
  description,
  icon,
  actionLabel,
}: Omit<SectionNavigationCardProps, "href" | "external">) {
  return (
    <>
      <div>
        <div className="mb-4 flex size-10 items-center justify-center rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface-muted)] text-[var(--ru-color-text-muted)] transition-colors group-hover:text-[var(--ru-color-accent)]">
          <AppIcon name={icon} size={20} />
        </div>
        <h2 className="text-base font-semibold text-[var(--ru-color-text)] transition-colors group-hover:text-[var(--ru-color-accent)] sm:text-lg">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-6 text-[var(--ru-color-text-muted)]">
          {description}
        </p>
      </div>
      <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-[var(--ru-color-accent)]">
        {actionLabel ?? "Открыть раздел →"}
      </span>
    </>
  );
}

export default function SectionNavigationCard({
  href,
  title,
  description,
  icon,
  actionLabel,
  external = false,
}: SectionNavigationCardProps) {
  const content = (
    <CardContent
      title={title}
      description={description}
      icon={icon}
      actionLabel={
        actionLabel ?? (external ? "Открыть ссылку ↗" : "Открыть раздел →")
      }
    />
  );

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        data-testid="section-navigation-card"
        className={cardClass}
      >
        {content}
      </a>
    );
  }

  return (
    <Link
      href={href}
      data-testid="section-navigation-card"
      className={cardClass}
    >
      {content}
    </Link>
  );
}
