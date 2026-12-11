import { expect, test } from "@playwright/test";

test.describe("Клавиатурное управление классическим таймером", () => {
  test("открывает настройки клавишей Enter и возвращает фокус на кнопку", async ({
    page,
  }) => {
    await page.goto("/timer");
    await expect(page.getByTestId("timer-level")).toContainText("Уровень 1");

    const settingsButton = page.getByRole("button", { name: /Настройки/ });
    await settingsButton.focus();
    await page.keyboard.press("Enter");

    await expect(settingsButton).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("heading", { name: "Настройки турнира" }),
    ).toBeVisible();

    const closeButton = page.getByRole("button", { name: "← К таймеру" });
    await page.keyboard.press("Tab");
    await expect(closeButton).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(settingsButton).toHaveAttribute("aria-pressed", "false");
    await expect(settingsButton).toBeFocused();
  });

  test("открывает пресеты клавишей Space и возвращает фокус на кнопку", async ({
    page,
  }) => {
    await page.goto("/timer");
    await expect(page.getByTestId("timer-level")).toContainText("Уровень 1");

    const presetsButton = page.getByRole("button", { name: /Пресеты/ });
    await presetsButton.focus();
    await page.keyboard.press("Space");

    await expect(presetsButton).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("heading", { name: "Выбор пресета" }),
    ).toBeVisible();

    const closeButton = page.getByRole("button", { name: "← К таймеру" });
    await closeButton.focus();
    await page.keyboard.press("Enter");

    await expect(presetsButton).toHaveAttribute("aria-pressed", "false");
    await expect(presetsButton).toBeFocused();
    await expect(page.getByRole("button", { name: "Старт" })).toBeVisible();
  });

  test("создаёт и переименовывает пользовательский пресет с клавиатуры", async ({
    page,
  }) => {
    const originalName = "E2E: клавиатурная структура";
    const renamedName = "E2E: новое клавиатурное имя";

    await page.goto("/timer");
    await expect(page.getByTestId("timer-level")).toContainText("Уровень 1");

    const settingsButton = page.getByRole("button", { name: /Настройки/ });
    await settingsButton.focus();
    await page.keyboard.press("Enter");

    const presetNameInput = page.getByLabel(/Сохранить структуру в/);
    await presetNameInput.focus();
    await presetNameInput.pressSequentially(originalName);
    await page.keyboard.press("Enter");

    await expect(page.getByRole("status")).toContainText(
      "Структура «E2E: клавиатурная структура» сохранена.",
    );

    await page.getByRole("button", { name: "← К таймеру" }).focus();
    await page.keyboard.press("Enter");
    await expect(settingsButton).toBeFocused();

    const presetsButton = page.getByRole("button", { name: /Пресеты/ });
    await presetsButton.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: /Мои структуры/ }).focus();
    await page.keyboard.press("Space");

    const renameButton = page.getByRole("button", { name: "Переименовать" });
    await expect(renameButton).toBeVisible();
    await renameButton.focus();
    await page.keyboard.press("Enter");

    const renameInput = page.getByRole("textbox", {
      name: "Название структуры «E2E: клавиатурная структура»",
    });
    await expect(renameInput).toBeFocused();
    await page.keyboard.press("Escape");

    await expect(renameInput).toHaveCount(0);
    await expect(renameButton).toBeFocused();

    await page.keyboard.press("Enter");
    const reopenedRenameInput = page.getByRole("textbox", {
      name: "Название структуры «E2E: клавиатурная структура»",
    });
    await expect(reopenedRenameInput).toBeFocused();
    await reopenedRenameInput.press("ControlOrMeta+A");
    await reopenedRenameInput.pressSequentially(renamedName);
    await page.keyboard.press("Enter");

    await expect(
      page.getByRole("heading", { name: renamedName, exact: true }),
    ).toBeVisible();
    const renamedButton = page.getByRole("button", { name: "Переименовать" });
    await expect(renamedButton).toBeFocused();
  });
});
