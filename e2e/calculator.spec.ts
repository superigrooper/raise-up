import { expect, test } from "@playwright/test";

test.describe("ICM-калькулятор", () => {
  test("рассчитывает сделку для двух игроков и резерв победителю", async ({
    page,
  }) => {
    await page.goto("/calculator");

    await expect(
      page.getByRole("heading", { name: "ICM-калькулятор" }),
    ).toBeVisible();

    await page
      .getByRole("spinbutton", { name: "Стек игрока 1", exact: true })
      .fill("3000");
    await page
      .getByRole("spinbutton", { name: "Стек игрока 2", exact: true })
      .fill("1000");
    await page.getByTestId("payout-input-1").fill("80");
    const secondPayout = page.getByTestId("payout-input-2");
    await secondPayout.fill("20");
    await secondPayout.blur();

    await expect(page.getByTestId("icm-result-player-1")).toHaveText("65,00");
    await expect(page.getByTestId("icm-result-player-2")).toHaveText("35,00");

    const reserveForWinner = page.getByRole("spinbutton", {
      name: "Резерв победителю",
      exact: true,
    });
    await reserveForWinner.fill("10");
    await reserveForWinner.blur();

    const dealCells = page.locator("tbody tr td:last-child");
    await expect(dealCells.nth(0)).toHaveText("58,50");
    await expect(dealCells.nth(1)).toHaveText("31,50");
  });

  test("использует общие цвета в обеих темах и не переполняет экран", async ({
    page,
  }) => {
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/calculator");

      await page.getByRole("button", { name: "Темно: темная тема" }).click();

      const pageSurface = page.getByTestId("calculator-page");
      const firstPanel = page
        .getByTestId("app-content-container")
        .locator(":scope > section")
        .first();
      const heading = page.getByRole("heading", {
        name: "ICM-калькулятор",
      });
      const firstStack = page.getByRole("spinbutton", {
        name: "Стек игрока 1",
        exact: true,
      });
      const increaseStack = page.getByRole("button", {
        name: "Увеличить значение поля Стек игрока 1",
      });

      await expect(pageSurface).toHaveCSS(
        "background-color",
        "rgb(17, 24, 39)",
      );
      await expect(heading).toHaveCSS("color", "rgb(243, 244, 246)");
      await expect(firstPanel).toHaveCSS("background-color", "rgb(31, 41, 55)");
      await expect(firstPanel).toHaveCSS("border-top-color", "rgb(55, 65, 81)");
      await expect(firstStack).toHaveCSS("background-color", "rgb(31, 41, 55)");
      await expect(firstStack).toHaveCSS("color", "rgb(243, 244, 246)");
      await expect(increaseStack).toHaveCSS(
        "background-color",
        "rgb(39, 52, 73)",
      );
      await increaseStack.hover();
      await expect(increaseStack).toHaveCSS(
        "background-color",
        "rgb(31, 41, 55)",
      );

      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: Math.max(
          document.documentElement.scrollWidth,
          document.body.scrollWidth,
        ),
      }));
      expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);

      await page.getByRole("button", { name: "Светло: светлая тема" }).click();
      await expect(heading).toHaveCSS("color", "rgb(23, 33, 47)");
      await expect(firstPanel).toHaveCSS(
        "background-color",
        "rgb(255, 255, 255)",
      );
      await expect(firstStack).toHaveCSS("color", "rgb(23, 33, 47)");
    }
  });

  test("сохраняет комфортную ширину полей стеков и выплат на разных экранах", async ({
    page,
  }) => {
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/calculator");

      const stackInput = page.getByRole("spinbutton", {
        name: "Стек игрока 1",
        exact: true,
      });
      const payoutInput = page.getByTestId("payout-input-1");
      const playerNameInput = page.getByRole("textbox", {
        name: "Имя игрока 1",
        exact: true,
      });
      const [stackControl, payoutControl, playerName] = await Promise.all([
        stackInput.locator("xpath=..").boundingBox(),
        payoutInput.locator("xpath=..").boundingBox(),
        playerNameInput.boundingBox(),
      ]);

      if (!stackControl || !payoutControl || !playerName) {
        throw new Error("Поля ICM должны иметь видимую область");
      }

      const minimumControlWidth = width < 640 ? 200 : 223;
      expect(stackControl.width).toBeGreaterThanOrEqual(minimumControlWidth);
      expect(payoutControl.width).toBeGreaterThanOrEqual(minimumControlWidth);
      expect(stackControl.width - 64).toBeGreaterThanOrEqual(130);
      expect(payoutControl.width - 64).toBeGreaterThanOrEqual(130);

      if (width >= 640) {
        expect(playerName.width).toBeLessThanOrEqual(400);
      }

      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: Math.max(
          document.documentElement.scrollWidth,
          document.body.scrollWidth,
        ),
      }));
      expect(dimensions.document).toBeLessThanOrEqual(dimensions.viewport + 1);
    }
  });

  test("закрепляет колонку игроков при горизонтальной прокрутке результатов", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto("/calculator");

    await page
      .getByRole("spinbutton", { name: "Стек игрока 1", exact: true })
      .fill("3000");
    await page
      .getByRole("spinbutton", { name: "Стек игрока 2", exact: true })
      .fill("1000");
    await page.getByTestId("payout-input-1").fill("80");
    const secondPayout = page.getByTestId("payout-input-2");
    await secondPayout.fill("20");
    await secondPayout.blur();

    const scrollRegion = page.getByTestId("icm-results-scroll");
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
      throw new Error("Закреплённая колонка ICM должна иметь размеры");
    }

    expect(scrollState.max).toBeGreaterThan(0);
    expect(scrollState.left).toBeGreaterThan(0);
    expect(Math.abs(headerBounds.x - regionBounds.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(playerBounds.x - regionBounds.x)).toBeLessThanOrEqual(1);
  });

  test("не показывает расчёт для пустых или нулевых данных", async ({
    page,
  }) => {
    await page.goto("/calculator");

    await expect(
      page.getByText(
        "Активных турниров пока нет. Можно заполнить данные вручную.",
      ),
    ).toBeVisible();
    await expect(page.getByTestId("icm-error")).toContainText(
      "положительным целым числом",
    );

    const firstStack = page.getByRole("spinbutton", {
      name: "Стек игрока 1",
      exact: true,
    });
    await firstStack.fill("1000");
    await firstStack.blur();

    const secondStack = page.getByRole("spinbutton", {
      name: "Стек игрока 2",
      exact: true,
    });
    await secondStack.fill("1000");
    await secondStack.blur();

    await expect(page.getByTestId("icm-error")).toContainText("больше нуля");
  });
});
