import { expect, test } from "@playwright/test";

test("создаёт, переименовывает, применяет и удаляет пользовательскую структуру", async ({
  page,
}) => {
  const originalName = "E2E: структура турнира";
  const renamedName = "E2E: обновлённая структура";

  await page.goto("/timer");
  await expect(page.getByTestId("timer-level")).toContainText("Уровень 1");

  await page.getByRole("button", { name: /Настройки/ }).click();

  const presetNameInput = page.getByLabel(/Сохранить структуру в/);
  await expect(presetNameInput).toBeVisible();
  await presetNameInput.fill(originalName);
  await page.getByRole("button", { name: "Сохранить пресет" }).click();

  await expect(page.getByRole("status")).toContainText(
    `Структура «${originalName}» сохранена.`,
  );

  await page.getByRole("button", { name: "← К таймеру" }).click();
  await expect(page.getByTestId("timer-level")).toContainText("Уровень 1");

  await page.getByRole("button", { name: /Пресеты/ }).click();
  await page.getByRole("button", { name: /Мои структуры/ }).click();
  await expect(
    page.getByText(originalName, { exact: true }).first(),
  ).toBeVisible();

  await page.getByRole("button", { name: "Переименовать" }).click();
  const renameInput = page.locator('input[maxlength="50"]');
  await renameInput.fill(renamedName);
  await page.getByRole("button", { name: "Сохранить", exact: true }).click();

  await expect(
    page.getByText(renamedName, { exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Выбрать структуру" }).click();

  await expect(page.getByTestId("timer-level")).toContainText("Уровень 1");
  await expect(page.getByText(renamedName, { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("timer-level")).toContainText("Уровень 1");
  await expect(page.getByText(renamedName, { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /Пресеты/ }).click();
  await page.getByRole("button", { name: /Мои структуры/ }).click();
  await page.getByRole("button", { name: "Удалить" }).click();
  await page.getByRole("button", { name: "Да", exact: true }).click();

  await expect(page.getByText("Пока нет сохранённых структур")).toBeVisible();
  await page.getByRole("button", { name: "← К таймеру" }).click();

  await expect(page.getByTestId("timer-level")).toContainText("Уровень 1");
  await expect(
    page.getByText("Пользовательская структура", { exact: true }),
  ).toBeVisible();
});
