import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test.describe("Импорт и экспорт кастомной структуры", () => {
  test("выгружает структуру в JSON и загружает её обратно без изменения текущего таймера", async ({
    page,
  }) => {
    await page.goto("/timer");
    await page.getByRole("button", { name: /Настройки/ }).click();

    await page
      .getByRole("checkbox", {
        name: "Кастомные значения блайндов",
      })
      .check();

    const firstBigBlind = page.getByRole("spinbutton", {
      name: "Большой блайнд, Уровень 1",
      exact: true,
    });
    await firstBigBlind.fill("7");
    await firstBigBlind.blur();
    await expect(firstBigBlind).toHaveValue("7");

    const presetName = page.getByLabel(/Сохранить структуру в/);
    await presetName.fill("E2E JSON структура");

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "↓ Скачать JSON" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(
      /^raise-up-e2e-json-структура-\d{4}-\d{2}-\d{2}\.json$/,
    );

    const downloadPath = await download.path();
    if (!downloadPath) {
      throw new Error("JSON-файл не был сохранён Playwright.");
    }

    const exportedFile = JSON.parse(await readFile(downloadPath, "utf8")) as {
      format: string;
      version: number;
      name: string;
      config: { startBB: number };
      customBlindValues: boolean;
      grid: Array<{ bb: number | string; duration: number }>;
    };
    expect(exportedFile.format).toBe("raise-up-tournament-structure");
    expect(exportedFile.version).toBe(1);
    expect(exportedFile.name).toBe("E2E JSON структура");
    expect(exportedFile.customBlindValues).toBe(true);
    expect(exportedFile.config.startBB).toBe(2);
    expect(exportedFile.grid[0].bb).toBe(7);
    expect(exportedFile.grid.length).toBeGreaterThan(0);

    await firstBigBlind.fill("11");
    await firstBigBlind.blur();
    await expect(firstBigBlind).toHaveValue("11");

    const startBigBlind = page.getByRole("spinbutton", {
      name: "Стартовый ББ:",
      exact: true,
    });
    await startBigBlind.fill("5");
    await startBigBlind.blur();
    await expect(startBigBlind).toHaveValue("5");

    const timerLevel = page.getByTestId("timer-level");
    const timerClock = page.getByTestId("timer-clock");
    const activeLevelBeforeImport = await timerLevel.textContent();
    const activeClockBeforeImport = await timerClock.textContent();

    const structureInput = page.getByTestId("tournament-structure-json-input");
    await structureInput.setInputFiles({
      name: download.suggestedFilename(),
      mimeType: "application/json",
      buffer: await readFile(downloadPath),
    });

    await expect(
      page.getByTestId("tournament-structure-json-status"),
    ).toContainText("Загружено:");
    await expect(firstBigBlind).toHaveValue("7");
    await expect(startBigBlind).toHaveValue("2");
    await expect(presetName).toHaveValue("E2E JSON структура");
    await expect(timerLevel).toHaveText(activeLevelBeforeImport ?? "");
    await expect(timerClock).toHaveText(activeClockBeforeImport ?? "");
    await expect(
      page.getByRole("checkbox", {
        name: "Кастомные значения блайндов",
      }),
    ).toBeChecked();
    await expect(
      page.getByTestId("tournament-structure-json-status"),
    ).toContainText("Загружено:");
  });

  test("не применяет повреждённый JSON и показывает понятную ошибку", async ({
    page,
  }) => {
    await page.goto("/timer");
    await page.getByRole("button", { name: /Настройки/ }).click();

    const firstBigBlind = page.getByRole("spinbutton", {
      name: "Большой блайнд, Уровень 1",
      exact: true,
    });
    const originalValue = await firstBigBlind.inputValue();

    await page.getByTestId("tournament-structure-json-input").setInputFiles({
      name: "broken.json",
      mimeType: "application/json",
      buffer: Buffer.from("{not-json"),
    });

    await expect(
      page.getByTestId("tournament-structure-json-status"),
    ).toContainText("некорректный JSON");
    await expect(firstBigBlind).toHaveValue(originalValue);
  });
});
