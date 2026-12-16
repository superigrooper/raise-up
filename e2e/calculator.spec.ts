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
