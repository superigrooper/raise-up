"use client";

import { type ReactNode, useEffect, useId } from "react";
import AppButton from "@/components/AppButton";

interface AppDialogAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
}

interface AppDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  inputValue?: string;
  inputLabel?: string;
  inputPlaceholder?: string;
  onInputChange?: (value: string) => void;
  actions?: AppDialogAction[];
  children?: ReactNode;
  wide?: boolean;
  dialogRole?: "dialog" | "alertdialog";
  closeOnBackdrop?: boolean;
}

export default function AppDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = "Отмена",
  danger = false,
  onConfirm,
  onCancel,
  inputValue,
  inputLabel,
  inputPlaceholder,
  onInputChange,
  actions,
  children,
  wide = false,
  dialogRole = "dialog",
  closeOnBackdrop = false,
}: AppDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const hasStackedActions = Boolean(actions && actions.length > 2);
  const isWide = wide || hasStackedActions;
  const panelClassName = [
    "max-h-[calc(100dvh-2rem)] w-full overflow-y-auto rounded-xl border border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] p-5 shadow-2xl sm:p-6",
    isWide ? "max-w-xl" : "max-w-md",
  ].join(" ");

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  const panelContent = (
    <>
      <h2
        id={titleId}
        className="text-lg font-semibold tracking-tight text-[var(--ru-color-text)]"
      >
        {title}
      </h2>
      <p
        id={descriptionId}
        className="mt-2 text-sm leading-6 text-[var(--ru-color-text-muted)]"
      >
        {description}
      </p>
      {children}
      {inputValue !== undefined && (
        <label className="mt-4 block text-sm font-semibold text-[var(--ru-color-text)]">
          {inputLabel}
          <input
            value={inputValue}
            onChange={(event) => onInputChange?.(event.target.value)}
            placeholder={inputPlaceholder}
            className="mt-1 min-h-11 w-full rounded-lg border border-[var(--ru-color-border)] bg-[var(--ru-color-surface)] px-3 py-2 text-sm text-[var(--ru-color-text)] outline-none transition focus:border-[var(--ru-color-focus)] focus:ring-2 focus:ring-[var(--ru-color-focus)]/15"
          />
        </label>
      )}
      {actions ? (
        <div
          data-testid="app-dialog-actions"
          className={
            hasStackedActions
              ? "mt-6 grid grid-cols-1 gap-2"
              : "mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
          }
        >
          {actions.map((action) => (
            <AppButton
              key={action.label}
              variant={action.variant ?? "primary"}
              onClick={action.onClick}
              disabled={action.disabled}
              className={
                hasStackedActions
                  ? "min-h-11 w-full whitespace-normal px-4 py-3 leading-snug"
                  : "w-full sm:w-auto"
              }
            >
              {action.label}
            </AppButton>
          ))}
        </div>
      ) : (
        <div
          data-testid="app-dialog-actions"
          className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
        >
          {cancelLabel && (
            <AppButton
              variant="secondary"
              onClick={onCancel}
              className="w-full sm:w-auto"
            >
              {cancelLabel}
            </AppButton>
          )}
          <AppButton
            variant={danger ? "danger" : "primary"}
            onClick={onConfirm}
            disabled={inputValue !== undefined && !inputValue.trim()}
            className="w-full sm:w-auto"
          >
            {confirmLabel}
          </AppButton>
        </div>
      )}
    </>
  );

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/55 p-4 sm:p-6">
      {closeOnBackdrop && (
        <button
          type="button"
          aria-label="Закрыть окно подтверждения"
          className="absolute inset-0 h-full w-full cursor-default"
          onClick={onCancel}
        />
      )}
      <div className="relative z-10 grid min-h-full w-full place-items-center py-2">
        {dialogRole === "alertdialog" ? (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            data-testid="app-dialog-panel"
            className={panelClassName}
          >
            {panelContent}
          </div>
        ) : (
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            data-testid="app-dialog-panel"
            className={panelClassName}
          >
            {panelContent}
          </section>
        )}
      </div>
    </div>
  );
}
