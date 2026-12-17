import type { ButtonHTMLAttributes } from "react";

export type AppButtonVariant = "primary" | "secondary" | "danger";

interface AppButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: AppButtonVariant;
}

const variantClasses: Record<AppButtonVariant, string> = {
  primary:
    "border-transparent bg-[var(--ru-color-accent)] text-[var(--ru-color-on-accent)] hover:bg-[var(--ru-color-accent-hover)] active:brightness-95",
  secondary:
    "border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] text-[var(--ru-color-text)] hover:border-[var(--ru-color-accent)] hover:bg-[var(--ru-color-surface-muted)] active:brightness-95",
  danger:
    "border-transparent bg-[var(--ru-color-danger)] text-[var(--ru-color-on-danger)] hover:brightness-95 active:brightness-90",
};

const baseClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold leading-snug transition-colors disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-[var(--ru-color-surface-muted)] disabled:text-[var(--ru-color-text-muted)] disabled:border-[var(--ru-color-border)] disabled:opacity-100";

export default function AppButton({
  variant = "primary",
  type = "button",
  className,
  ...buttonProps
}: AppButtonProps) {
  return (
    <button
      {...buttonProps}
      type={type}
      className={`${baseClass} ${variantClasses[variant]} ${className ?? ""}`}
    />
  );
}
