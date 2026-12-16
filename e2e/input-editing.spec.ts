import { expect, test } from "@playwright/test";

test.describe("Редактирование числовых полей", () => {
  test("NumberStepper позволяет очистить поле и ввести новое значение", async ({
    page,
  }) => {
    await page.goto("/tournaments/new");

    const buyIn = page.getByRole("spinbutton", { name: "Бай-ин" });
    await expect(buyIn).toHaveValue("1000");
    await buyIn.fill("");
    await expect(buyIn).toHaveValue("");
    await buyIn.fill("1500");
    await buyIn.blur();
    await expect(buyIn).toHaveValue("1500");

    const startingStack = page.getByRole("spinbutton", {
      name: "Стартовый стек",
    });
    await startingStack.fill("");
    await expect(startingStack).toHaveValue("");
    await startingStack.fill("25000");
    await startingStack.blur();
    await expect(startingStack).toHaveValue("25000");
  });

  test("HorseNumberInput позволяет заменить значения настроек H.O.R.S.E.", async ({
    page,
  }) => {
    await page.goto("/horse");

    const players = page.getByRole("spinbutton", { name: "Игроков за столом" });
    await players.fill("");
    await expect(players).toHaveValue("");
    await players.fill("3");
    await players.blur();
    await expect(players).toHaveValue("3");

    const bringIn = page.getByRole("spinbutton", {
      name: "Bring-in (% Small Bet)",
    });
    await bringIn.fill("");
    await expect(bringIn).toHaveValue("");
    await bringIn.fill("40");
    await bringIn.blur();
    await expect(bringIn).toHaveValue("40");
  });

  test("поля генерации структуры не восстанавливают старое значение во время ввода", async ({
    page,
  }) => {
    await page.goto("/tournaments/new");
    await page.getByRole("button", { name: /Далее: Блайнды/ }).click();
    await page.getByRole("button", { name: "Настроить сетку вручную" }).click();

    const growthRule = page.getByLabel("Правило роста ББ");
    await growthRule.selectOption("multiplier");
    const growthValue = page.getByRole("spinbutton", {
      name: "Параметр роста",
    });
    await expect(growthValue).toHaveValue("1.5");
    await growthValue.fill("");
    await expect(growthValue).toHaveValue("");
    await growthValue.fill("1.75");
    await growthValue.blur();
    await expect(growthValue).toHaveValue("1.75");

    const levelCount = page.getByRole("spinbutton", {
      name: "Игровых уровней",
    });
    await levelCount.fill("");
    await expect(levelCount).toHaveValue("");
    await levelCount.fill("18");
    await levelCount.blur();
    await expect(levelCount).toHaveValue("18");

    const roundTo = page.getByRole("spinbutton", {
      name: "Округлять до",
    });
    await roundTo.fill("");
    await expect(roundTo).toHaveValue("");
    await roundTo.fill("25");
    await roundTo.blur();
    await expect(roundTo).toHaveValue("25");
  });

  test("счётчик фишек Color-up можно полностью заменить", async ({ page }) => {
    await page.goto("/color-up");

    const chipCount = page.getByRole("spinbutton", {
      name: "Количество фишек 5 у игрока 1",
    });
    await chipCount.fill("");
    await expect(chipCount).toHaveValue("");
    await chipCount.fill("3");
    await chipCount.blur();
    await expect(chipCount).toHaveValue("3");
    await expect(page.getByTestId("color-up-new-chips-player-1")).toHaveText(
      "0",
    );
  });

  test("ValidatedNumberInput в классических настройках позволяет заменить значение", async ({
    page,
  }) => {
    await page.goto("/timer");
    await page.getByRole("button", { name: /Настройки/ }).click();

    const duration = page.getByLabel("Время игрового отрезка (мин):");
    await duration.fill("");
    await expect(duration).toHaveValue("");
    await duration.fill("17");
    await duration.blur();
    await expect(duration).toHaveValue("17");
  });

  test("стек, выплаты и резерв в ICM-калькуляторе допускают полную замену", async ({
    page,
  }) => {
    await page.goto("/calculator");

    const stack = page.getByRole("spinbutton", { name: "Стек игрока 1" });
    await stack.fill("10000");
    await stack.fill("");
    await expect(stack).toHaveValue("");
    await stack.fill("8000");
    await stack.blur();
    await expect(stack).toHaveValue("8000");

    const payout = page.getByTestId("payout-input-1");
    await payout.fill("1500");
    await payout.fill("");
    await expect(payout).toHaveValue("");
    await payout.fill("1200.50");
    await payout.blur();
    await expect(payout).toHaveValue("1200.5");

    const reserve = page.getByRole("spinbutton", {
      name: "Резерв победителю",
    });
    await reserve.fill("100");
    await reserve.fill("");
    await expect(reserve).toHaveValue("");
    await reserve.fill("25.5");
    await reserve.blur();
    await expect(reserve).toHaveValue("25.5");
  });

  test("поля с локальным черновиком и текстовые поля также допускают замену", async ({
    page,
  }) => {
    await page.goto("/tournaments/new");

    const name = page.getByLabel("Название турнира");
    await name.fill("");
    await expect(name).toHaveValue("");
    await name.fill("Sunday Home Game");
    await expect(name).toHaveValue("Sunday Home Game");

    await page.getByRole("button", { name: /Далее: Блайнды/ }).click();
    await page.getByRole("button", { name: "Настроить сетку вручную" }).click();

    const bigBlind = page.getByRole("spinbutton", {
      name: "Большой блайнд, Уровень 1",
      exact: true,
    });
    await bigBlind.fill("");
    await expect(bigBlind).toHaveValue("");
    await bigBlind.fill("25");
    await bigBlind.blur();
    await expect(bigBlind).toHaveValue("25");
  });
});
