import { expect, test } from "@playwright/test";

test("создаёт структуру в мастере турнира и применяет её в классическом таймере", async ({
  page,
}) => {
  const originalName = "E2E: структура турнира";
  const renamedName = "E2E: обновлённая структура";

  await page.goto("/tournaments/new");
  await page.getByRole("button", { name: /Далее: Блайнды/ }).click();
  await page.getByRole("button", { name: "Настроить сетку вручную" }).click();

  const presetNameInput = page.getByLabel(/Сохранить структуру в/);
  await expect(presetNameInput).toBeVisible();
  await presetNameInput.fill(originalName);
  await page.getByRole("button", { name: "Сохранить пресет" }).click();
  await expect(page.getByRole("status")).toContainText(
    `Структура «${originalName}» сохранена.`,
  );

  await page.goto("/timer");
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
  await expect(page.getByText(renamedName, { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /Пресеты/ }).click();
  await page.getByRole("button", { name: /Мои структуры/ }).click();
  await page.getByRole("button", { name: "Удалить" }).click();
  const deleteDialog = page.getByRole("alertdialog", {
    name: `Удалить структуру «${renamedName}»?`,
  });
  await expect(deleteDialog).toBeVisible();
  await deleteDialog.getByRole("button", { name: "Удалить" }).click();
  await expect(page.getByText("Пока нет сохранённых структур")).toBeVisible();
  await page.getByRole("button", { name: "← К таймеру" }).click();
});
