import { expect, test } from "@playwright/test";

test.describe("Данные и резервные копии — оформление", () => {
  test("адаптируется к экрану, использует общие токены обеих тем", async ({
    page,
  }) => {
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/backup");

      await expect(
        page.getByRole("heading", { name: "Данные и резервные копии" }),
      ).toBeVisible();

      const exportPanel = page.getByTestId("backup-export-panel");
      const importPanel = page.getByTestId("backup-import-panel");
      const persistencePanel = page.getByTestId("backup-persistence-panel");

      await expect(exportPanel).toBeVisible();
      await expect(importPanel).toBeVisible();
      await expect(persistencePanel).toBeVisible();
      await expect(exportPanel).toHaveCSS(
        "background-color",
        "rgb(255, 255, 255)",
      );
      await expect(exportPanel).toHaveCSS("border-radius", "12px");

      const [exportBounds, importBounds] = await Promise.all([
        exportPanel.boundingBox(),
        importPanel.boundingBox(),
      ]);
      if (!exportBounds || !importBounds) {
        throw new Error("Панели резервного копирования должны иметь размеры");
      }

      if (width >= 1280) {
        expect(importBounds.x).toBeGreaterThan(exportBounds.x);
        expect(Math.abs(importBounds.y - exportBounds.y)).toBeLessThanOrEqual(
          1,
        );
      } else {
        expect(importBounds.y).toBeGreaterThan(exportBounds.y);
      }

      await page.getByRole("button", { name: "Темно: темная тема" }).click();
      await expect(exportPanel).toHaveCSS(
        "background-color",
        "rgb(31, 41, 55)",
      );
      await expect(
        page.getByRole("heading", { name: "Создать резервную копию" }),
      ).toHaveCSS("color", "rgb(243, 244, 246)");

      const darkDimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: Math.max(
          document.documentElement.scrollWidth,
          document.body.scrollWidth,
        ),
      }));
      expect(darkDimensions.document).toBeLessThanOrEqual(
        darkDimensions.viewport + 1,
      );

      await page.getByRole("button", { name: "Светло: светлая тема" }).click();
      await expect(exportPanel).toHaveCSS(
        "background-color",
        "rgb(255, 255, 255)",
      );

      const lightDimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: Math.max(
          document.documentElement.scrollWidth,
          document.body.scrollWidth,
        ),
      }));
      expect(lightDimensions.document).toBeLessThanOrEqual(
        lightDimensions.viewport + 1,
      );
    }
  });

  test("скачивает локальную копию и показывает успешное состояние", async ({
    page,
  }) => {
    await page.goto("/backup");

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Скачать резервную копию" }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(
      /^twosevencall-backup-\d{4}-\d{2}-\d{2}\.json$/,
    );
    await expect(page.getByTestId("backup-message")).toContainText(
      "Резервная копия подготовлена",
    );
  });
});
