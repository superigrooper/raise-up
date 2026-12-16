"use client";

import type { ReactNode } from "react";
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
}: AppDialogProps) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-dialog-title"
        aria-describedby="app-dialog-description"
        className={`w-full ${wide ? "max-w-xl" : "max-w-md"} rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl navy:border-slate-700 navy:bg-[#121224]`}
      >
        <h2
          id="app-dialog-title"
          className="text-lg font-black text-gray-900 navy:text-slate-100"
        >
          {title}
        </h2>
        <p
          id="app-dialog-description"
          className="mt-2 text-sm leading-relaxed text-gray-600 navy:text-slate-300"
        >
          {description}
        </p>
        {children}
        {inputValue !== undefined && (
          <label className="mt-4 block text-sm font-semibold text-gray-700 navy:text-slate-200">
            {inputLabel}
            <input
              value={inputValue}
              onChange={(event) => onInputChange?.(event.target.value)}
              placeholder={inputPlaceholder}
              className="mt-1 min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-[#e94560] navy:border-slate-700 navy:bg-slate-900 navy:text-slate-100"
            />
          </label>
        )}
        {actions ? (
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            {actions.map((action) => (
              <AppButton
                key={action.label}
                variant={action.variant ?? "primary"}
                onClick={action.onClick}
                disabled={action.disabled}
                className="flex-1"
              >
                {action.label}
              </AppButton>
            ))}
          </div>
        ) : (
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            {cancelLabel && (
              <AppButton variant="secondary" onClick={onCancel}>
                {cancelLabel}
              </AppButton>
            )}
            <AppButton
              variant={danger ? "danger" : "primary"}
              onClick={onConfirm}
              disabled={inputValue !== undefined && !inputValue.trim()}
            >
              {confirmLabel}
            </AppButton>
          </div>
        )}
      </section>
    </div>
  );
}
