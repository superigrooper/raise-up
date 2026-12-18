import { expect, test } from "@playwright/test";

test.describe("Color-up", () => {
  test("calculates exchanges and displays chip-race remainders", async ({
    page,
  }) => {
    await page.goto("/color-up");

    await expect(
      page.getByRole("heading", { name: "Убрать мелкие фишки" }),
    ).toBeVisible();

    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 5 у игрока 1",
        exact: true,
      })
      .fill("3");
    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 25 у игрока 1",
        exact: true,
      })
      .fill("2");
    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 100 у игрока 1",
        exact: true,
      })
      .fill("1");

    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 5 у игрока 2",
        exact: true,
      })
      .fill("7");
    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 25 у игрока 2",
        exact: true,
      })
      .fill("3");
    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 100 у игрока 2",
        exact: true,
      })
      .fill("2");
    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 500 у игрока 2",
        exact: true,
      })
      .fill("1");

    await expect(page.getByTestId("color-up-new-chips-player-1")).toHaveText(
      "0",
    );
    await expect(page.getByTestId("color-up-new-chips-player-2")).toHaveText(
      "1",
    );
    await expect(page.getByTestId("color-up-total-race-remainder")).toHaveText(
      "75",
    );
  });

  test("uses shared theme tokens and stays within the viewport", async ({
    page,
  }) => {
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/color-up");

      const title = page.getByRole("heading", {
        name: "Убрать мелкие фишки",
      });
      const firstPanel = page
        .getByTestId("app-content-container")
        .locator(":scope > section")
        .first();
      const firstChipCount = page.getByRole("spinbutton", {
        name: "Количество фишек 5 у игрока 1",
        exact: true,
      });
      const decreaseButton = page.getByRole("button", {
        name: "Уменьшить значение поля Количество фишек 5 у игрока 1",
      });
      const chipCountControl = firstChipCount.locator("xpath=..");
      const chipCountControlBounds = await chipCountControl.boundingBox();
      if (!chipCountControlBounds) {
        throw new Error("Поле количества фишек должно иметь видимую область");
      }
      expect(chipCountControlBounds.width).toBeGreaterThanOrEqual(112);

      await page.getByRole("button", { name: "Темно: темная тема" }).click();
      await expect(title).toHaveCSS("color", "rgb(243, 244, 246)");
      await expect(firstPanel).toHaveCSS("background-color", "rgb(31, 41, 55)");
      await expect(firstChipCount).toHaveCSS(
        "background-color",
        "rgb(31, 41, 55)",
      );
      await expect(firstChipCount).toHaveCSS("color", "rgb(243, 244, 246)");

      await firstChipCount.fill("2");
      await firstChipCount.press("Tab");
      await expect(decreaseButton).toBeEnabled();
      await expect(decreaseButton).toHaveCSS(
        "background-color",
        "rgb(39, 52, 73)",
      );
      await decreaseButton.hover();
      await expect(decreaseButton).toHaveCSS(
        "background-color",
        "rgb(31, 41, 55)",
      );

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
      await expect(title).toHaveCSS("color", "rgb(23, 33, 47)");
      await expect(firstPanel).toHaveCSS(
        "background-color",
        "rgb(255, 255, 255)",
      );
      await expect(firstChipCount).toHaveCSS(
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

  test("закрепляет колонку игроков при горизонтальной прокрутке матрицы", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto("/color-up");

    for (const testId of [
      "color-up-player-matrix-scroll",
      "color-up-results-scroll",
    ]) {
      const scrollRegion = page.getByTestId(testId);
      const table = scrollRegion.locator("table");
      const playerHeader = table.locator("thead th").first();
      const firstPlayerCell = table
        .locator("tbody tr")
        .first()
        .locator("th")
        .first();

      await expect(playerHeader).toHaveCSS("position", "sticky");
      await expect(firstPlayerCell).toHaveCSS("position", "sticky");

      await scrollRegion.evaluate((element) => {
        element.scrollLeft = element.scrollWidth;
      });

      const [regionBounds, headerBounds, playerBounds, scrollState] =
        await Promise.all([
          scrollRegion.boundingBox(),
          playerHeader.boundingBox(),
          firstPlayerCell.boundingBox(),
          scrollRegion.evaluate((element) => ({
            left: element.scrollLeft,
            max: element.scrollWidth - element.clientWidth,
          })),
        ]);

      if (!regionBounds || !headerBounds || !playerBounds) {
        throw new Error("Закреплённая колонка Color-up должна иметь размеры");
      }

      expect(scrollState.max).toBeGreaterThan(0);
      expect(scrollState.left).toBeGreaterThan(0);
      expect(Math.abs(headerBounds.x - regionBounds.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(playerBounds.x - regionBounds.x)).toBeLessThanOrEqual(1);
    }
  });

  test("supports changing the denomination to remove", async ({ page }) => {
    await page.goto("/color-up");
    const targetSelect = page.getByLabel("Самый маленький остающийся номинал");
    await targetSelect.selectOption("500");

    await expect(page.getByText("Все мелкие номиналы")).toBeVisible();
    const removedDenomination = page.getByRole("columnheader", {
      name: "100",
    });
    await expect(removedDenomination).toHaveClass(
      /text-\[var\(--ru-color-text\)\]/,
    );
    await expect(removedDenomination).toHaveClass(/underline/);
    await expect(removedDenomination).toHaveClass(/decoration-dotted/);
  });

  test("updates the selected denomination when the smallest one is removed", async ({
    page,
  }) => {
    await page.goto("/color-up");
    const targetSelect = page.getByLabel("Самый маленький остающийся номинал");
    await targetSelect.selectOption("25");
    await page
      .getByRole("button", { name: "Удалить номинал 5", exact: true })
      .click();

    await expect(targetSelect).toHaveValue("100");
  });
});
