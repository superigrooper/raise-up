// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AppButton, { type AppButtonVariant } from "./AppButton";
import AppDialog from "./AppDialog";

const variants: [AppButtonVariant, string, string][] = [
  [
    "primary",
    "bg-[var(--ru-color-accent)]",
    "text-[var(--ru-color-on-accent)]",
  ],
  [
    "secondary",
    "bg-[var(--ru-color-surface)]",
    "text-[var(--ru-color-text)]",
  ],
  [
    "danger",
    "bg-[var(--ru-color-danger)]",
    "text-[var(--ru-color-on-danger)]",
  ],
];

afterEach(() => {
  cleanup();
});

describe("AppButton", () => {
  it.each(variants)(
    "applies the %s visual variant",
    (variant, expectedClass, expectedTextClass) => {
      render(createElement(AppButton, { variant }, "Продолжить"));

      const button = screen.getByRole("button", { name: "Продолжить" });
      expect(button.className).toContain(expectedClass);
      expect(button.className).toContain(expectedTextClass);
      expect(button.getAttribute("type")).toBe("button");
    },
  );

  it("forwards custom attributes and handles clicks", () => {
    const onClick = vi.fn();

    render(
      createElement(
        AppButton,
        { onClick, className: "w-full", "aria-label": "Выполнить действие" },
        "Выполнить",
      ),
    );

    const button = screen.getByRole("button", {
      name: "Выполнить действие",
    });
    expect(button.className).toContain("w-full");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("does not trigger a click handler while disabled", () => {
    const onClick = vi.fn();

    render(createElement(AppButton, { disabled: true, onClick }, "Недоступно"));

    const button = screen.getByRole("button", { name: "Недоступно" });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(button.className).toContain(
      "disabled:bg-[var(--ru-color-surface-muted)]",
    );
    expect(button.className).toContain(
      "disabled:text-[var(--ru-color-text-muted)]",
    );
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("AppDialog buttons", () => {
  it("uses shared variants for secondary and danger actions", () => {
    render(
      createElement(AppDialog, {
        title: "Удалить турнир?",
        description: "Действие нельзя отменить.",
        confirmLabel: "Подтвердить",
        onConfirm: vi.fn(),
        onCancel: vi.fn(),
        actions: [
          { label: "Отмена", variant: "secondary", onClick: vi.fn() },
          {
            label: "Удалить",
            variant: "danger",
            disabled: true,
            onClick: vi.fn(),
          },
        ],
      }),
    );

    const cancelButton = screen.getByRole("button", { name: "Отмена" });
    const deleteButton = screen.getByRole("button", { name: "Удалить" });

    expect(cancelButton.className).toContain("bg-[var(--ru-color-surface)]");
    expect(deleteButton.className).toContain("bg-[var(--ru-color-danger)]");
    expect((deleteButton as HTMLButtonElement).disabled).toBe(true);
  });
});
