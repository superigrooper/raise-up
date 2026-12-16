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
  "group flex min-h-32 flex-col justify-between rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] px-5 py-4 transition-colors hover:border-[var(--ru-color-accent)] hover:bg-[var(--ru-color-surface-muted)]/40 sm:py-5";

function CardContent({
  title,
  description,
  icon,
  actionLabel,
}: Omit<SectionNavigationCardProps, "href" | "external">) {
  return (
    <>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 shrink-0 text-[var(--ru-color-text-subtle)] transition-colors group-hover:text-[var(--ru-color-accent)]">
          <AppIcon name={icon} size={19} />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-tight text-[var(--ru-color-text)] transition-colors group-hover:text-[var(--ru-color-accent)]">
            {title}
          </h2>
          <p className="mt-1.5 text-[13px] leading-5 text-[var(--ru-color-text-muted)]">
            {description}
          </p>
        </div>
      </div>
      <span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[var(--ru-color-text-subtle)] transition-colors group-hover:text-[var(--ru-color-accent)]">
        {actionLabel ?? "Открыть раздел"}
        <span aria-hidden="true">→</span>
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
        actionLabel ?? (external ? "Открыть ссылку" : "Открыть раздел")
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
