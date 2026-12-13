import { expect, test } from "@playwright/test";

test.describe("Регистрация турнира и призовой фонд", () => {
  test("учитывает бай-ин, несколько ребаев и аддон, сохраняет регистрацию", async ({
    page,
  }) => {
    await page.goto("/registration");

    await expect(
      page.getByRole("heading", { name: "Регистрация турнира" }),
    ).toBeVisible();

    await page.getByLabel("Бай-ин", { exact: true }).fill("100");
    await page.getByLabel("Ребай", { exact: true }).fill("50");
    await page.getByLabel("Аддон", { exact: true }).fill("25");

    const addPlayerButton = page.getByRole("button", {
      name: /Добавить игрока/,
    });
    for (let index = 0; index < 5; index += 1) {
      await addPlayerButton.click();
    }

    await page.getByRole("textbox", { name: "Имя игрока 1" }).fill("Анна");
    await page.getByRole("button", { name: "Начать турнир" }).click();
    await page.getByRole("button", { name: "Добавить ребай Анна" }).click();
    await page.getByRole("button", { name: "Добавить ребай Анна" }).click();
    await page.getByRole("button", { name: "Добавить аддон Анна" }).click();

    await expect(page.getByText("225 ₽", { exact: true })).toBeVisible();
    await expect(page.getByText("625 ₽", { exact: true })).toHaveCount(1);
    const payoutInputs = page.getByRole("spinbutton", {
      name: "Доля, %",
      exact: true,
    });
    await expect(payoutInputs).toHaveCount(2);
    await expect(payoutInputs.nth(0)).toHaveValue("70");
    await expect(payoutInputs.nth(1)).toHaveValue("30");
    await expect(page.getByText("438 ₽", { exact: true })).toBeVisible();
    await expect(page.getByText("187 ₽", { exact: true })).toBeVisible();

    await page.reload();

    await expect(page.getByText("Анна", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Добавить ребай Анна" }),
    ).toBeVisible();
    await expect(page.getByText("625 ₽", { exact: true })).toHaveCount(1);
    await expect(payoutInputs.nth(0)).toHaveValue("70");
  });

  test("позволяет вручную менять доли и число призовых мест без скачка интерфейса", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/registration");

    const addPlayerButton = page.getByRole("button", {
      name: /Добавить игрока/,
    });
    for (let index = 0; index < 5; index += 1) {
      await addPlayerButton.click();
    }
    await page.getByRole("button", { name: "Начать турнир" }).click();

    const shares = page.getByRole("spinbutton", {
      name: "Доля, %",
      exact: true,
    });
    const payoutModeActions = page.getByTestId("payout-mode-actions");
    const restoreAutomaticButton = page.getByTestId(
      "restore-automatic-payouts",
    );

    await expect(restoreAutomaticButton).toHaveCSS("visibility", "hidden");
    await expect(restoreAutomaticButton).toBeDisabled();
    const automaticModeHeight = await payoutModeActions.evaluate(
      (element) => element.getBoundingClientRect().height,
    );

    await shares.nth(0).fill("75");
    await expect(restoreAutomaticButton).toHaveCSS("visibility", "visible");
    await expect(restoreAutomaticButton).toBeEnabled();
    const manualModeHeight = await payoutModeActions.evaluate(
      (element) => element.getBoundingClientRect().height,
    );
    expect(manualModeHeight).toBe(automaticModeHeight);

    await expect(shares.nth(0)).toHaveValue("75");
    await expect(shares.nth(1)).toHaveValue("25");

    await shares.nth(1).fill("35");
    await expect(shares.nth(0)).toHaveValue("65");
    await expect(shares.nth(1)).toHaveValue("35");
    await expect(page.getByText("Распределено: 100% из 100%")).toBeVisible();

    await page.getByRole("button", { name: "Добавить призовое место" }).click();
    await expect(shares).toHaveCount(3);
    await expect(shares.nth(2)).toHaveValue("0");
    await expect(page.getByText("Распределено: 100% из 100%")).toBeVisible();
  });

  test("сохраняет списки игроков, позволяет редактировать и загружать их", async ({
    page,
  }) => {
    await page.goto("/registration");

    const addPlayerButton = page.getByRole("button", {
      name: /Добавить игрока/,
    });
    await addPlayerButton.click();
    await addPlayerButton.click();

    await page.getByRole("textbox", { name: "Имя игрока 1" }).fill("Анна");
    await page.getByRole("textbox", { name: "Имя игрока 2" }).fill("Борис");

    await page
      .getByRole("button", {
        name: "Сохранить список игроков",
      })
      .click();
    await page.getByLabel("Название списка игроков").fill("Пятничная игра");
    await page
      .getByRole("button", {
        name: "Сохранить список",
        exact: true,
      })
      .click();

    await expect(
      page.getByRole("heading", { name: "Пятничная игра", exact: true }),
    ).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Пятничная игра", exact: true }),
    ).toBeVisible();

    const loadListButton = page.getByRole("button", {
      name: "Загрузить список Пятничная игра",
    });
    await loadListButton.click();

    await expect(
      page.getByRole("textbox", { name: "Имя игрока 1" }),
    ).toHaveValue("Анна");
    await expect(
      page.getByRole("textbox", { name: "Имя игрока 2" }),
    ).toHaveValue("Борис");

    await page
      .getByRole("button", {
        name: "Редактировать список Пятничная игра",
      })
      .click();
    await page
      .getByRole("textbox", {
        name: "Игрок 1 в списке Пятничная игра",
      })
      .fill("Анна Смирнова");
    await page
      .getByRole("button", {
        name: "Сохранить изменения",
      })
      .click();

    await loadListButton.click();
    await expect(
      page.getByRole("textbox", { name: "Имя игрока 1" }),
    ).toHaveValue("Анна Смирнова");

    await page.getByRole("button", { name: "Начать турнир" }).click();
    await expect(
      page.getByRole("heading", { name: "Турнир идёт" }),
    ).toBeVisible();

    await page
      .getByRole("button", { name: "Добавить ребай Анна Смирнова" })
      .click();
    await page
      .getByRole("button", { name: "Добавить аддон Анна Смирнова" })
      .click();
    await expect(
      page.getByRole("button", { name: "Убрать аддон Анна Смирнова" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Закончить турнир" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Да, закончить турнир" })
      .click();

    await expect(
      page.getByRole("heading", { name: "Регистрация турнира" }),
    ).toBeVisible();
    await loadListButton.click();
    await expect(
      page.getByRole("textbox", { name: "Имя игрока 1" }),
    ).toHaveValue("Анна Смирнова");

    await page.getByRole("button", { name: "Начать турнир" }).click();
    await expect(
      page.getByRole("button", {
        name: "Уменьшить число ребаев Анна Смирнова",
      }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", {
        name: "Добавить аддон Анна Смирнова",
      }),
    ).toBeVisible();
  });

  test("у числовых полей есть кнопки увеличения и уменьшения", async ({
    page,
  }) => {
    await page.goto("/registration");

    const buyIn = page.getByLabel("Бай-ин", { exact: true });
    await expect(buyIn).toHaveValue("1000");
    await page
      .getByRole("button", {
        name: "Увеличить значение поля Бай-ин",
      })
      .click();
    await expect(buyIn).toHaveValue("1001");
    await page
      .getByRole("button", {
        name: "Уменьшить значение поля Бай-ин",
      })
      .click();
    await expect(buyIn).toHaveValue("1000");

    const addPlayerButton = page.getByRole("button", {
      name: /Добавить игрока/,
    });
    for (let index = 0; index < 5; index += 1) {
      await addPlayerButton.click();
    }
    await page.getByRole("button", { name: "Начать турнир" }).click();

    const firstShare = page
      .getByRole("spinbutton", { name: "Доля, %", exact: true })
      .first();
    await expect(firstShare).toHaveValue("70");
    await page
      .getByRole("button", {
        name: "Увеличить значение поля Доля, %",
      })
      .first()
      .click();
    await expect(firstShare).toHaveValue("71");
    await page
      .getByRole("button", {
        name: "Уменьшить значение поля Доля, %",
      })
      .first()
      .click();
    await expect(firstShare).toHaveValue("70");

    const secondShare = page
      .getByRole("spinbutton", { name: "Доля, %", exact: true })
      .nth(1);
    await firstShare.fill("73.5");
    await expect(firstShare).toHaveValue("74");
    await expect(secondShare).toHaveValue("26");

    await firstShare.fill("-5");
    await expect(firstShare).toHaveValue("0");
    await expect(secondShare).toHaveValue("100");
  });

  test("пересчитывает сетку из трёх призовых мест пропорционально", async ({
    page,
  }) => {
    await page.goto("/registration");

    const addPlayerButton = page.getByRole("button", {
      name: /Добавить игрока/,
    });
    for (let index = 0; index < 9; index += 1) {
      await addPlayerButton.click();
    }
    await page.getByRole("button", { name: "Начать турнир" }).click();

    const shares = page.getByRole("spinbutton", {
      name: "Доля, %",
      exact: true,
    });
    await expect(shares).toHaveCount(3);
    await expect(shares.nth(0)).toHaveValue("50");
    await expect(shares.nth(1)).toHaveValue("30");
    await expect(shares.nth(2)).toHaveValue("20");

    await shares.nth(0).fill("60");
    await expect(shares.nth(0)).toHaveValue("60");
    await expect(shares.nth(1)).toHaveValue("24");
    await expect(shares.nth(2)).toHaveValue("16");
    await expect(page.getByText("Распределено: 100% из 100%")).toBeVisible();
  });

  test("автоматическая сетка оставляет одно призовое место при четырёх игроках", async ({
    page,
  }) => {
    await page.goto("/registration");

    const addPlayerButton = page.getByRole("button", {
      name: /Добавить игрока/,
    });
    for (let index = 0; index < 4; index += 1) {
      await addPlayerButton.click();
    }
    await page.getByRole("button", { name: "Начать турнир" }).click();

    const payoutInputs = page.getByRole("spinbutton", {
      name: "Доля, %",
      exact: true,
    });
    await expect(payoutInputs).toHaveCount(1);
    await expect(payoutInputs.first()).toHaveValue("100");
  });

  test("разделяет регистрацию, активный турнир и завершение с полным сбросом", async ({
    page,
  }) => {
    await page.goto("/registration");

    await expect(
      page.getByRole("heading", { name: "Регистрация турнира" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Распределение призового фонда" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: /Добавить ребай/ }),
    ).toHaveCount(0);

    await page.getByLabel("Бай-ин", { exact: true }).fill("500");
    const addPlayerButton = page.getByRole("button", {
      name: /Добавить игрока/,
    });
    await addPlayerButton.click();
    await addPlayerButton.click();
    await page.getByRole("textbox", { name: "Имя игрока 1" }).fill("Анна");
    await page.getByRole("textbox", { name: "Имя игрока 2" }).fill("Борис");
    await page.getByRole("button", { name: "Начать турнир" }).click();

    await expect(
      page.getByRole("heading", { name: "Турнир идёт" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Распределение призового фонда" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Добавить ребай Анна" }),
    ).toBeVisible();
    await expect(page.getByLabel("Бай-ин", { exact: true })).toHaveCount(0);
    const activePlayersTable = page.getByRole("table", {
      name: "Участники турнира",
    });
    await expect(activePlayersTable).toBeVisible();
    const annaRow = activePlayersTable.getByRole("row").nth(1);
    await expect(annaRow.getByRole("rowheader")).toHaveText("Анна");

    const annaCells = annaRow.getByRole("cell");
    await expect(annaCells).toHaveCount(4);
    await expect(annaCells.nth(0)).toHaveText("500 ₽");
    await expect(
      annaCells.nth(1).getByText("0", { exact: true }),
    ).toBeVisible();
    await expect(annaCells.nth(2)).toHaveText("Нет");
    await expect(annaCells.nth(3)).toHaveText("500 ₽");
    await expect(
      page
        .getByRole("region", { name: "Сводка турнира" })
        .getByText(/1\s+000 ₽/),
    ).toBeVisible();

    await page.getByRole("button", { name: "Закончить турнир" }).click();
    const finishDialog = page.getByRole("alertdialog", {
      name: "Завершить турнир?",
    });
    await expect(finishDialog).toBeVisible();
    await expect(
      finishDialog.getByText(
        /Текущие участники, ребаи, аддоны, суммы и настройки выплат будут очищены/,
      ),
    ).toBeVisible();

    await finishDialog.getByRole("button", { name: "Отмена" }).click();
    await expect(finishDialog).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Турнир идёт" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Добавить ребай Анна" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Закончить турнир" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Да, закончить турнир" })
      .click();

    await expect(
      page.getByRole("heading", { name: "Регистрация турнира" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Распределение призового фонда" }),
    ).toHaveCount(0);
    await expect(page.getByLabel("Бай-ин", { exact: true })).toHaveValue(
      "1000",
    );
    await expect(
      page.getByRole("textbox", { name: "Имя игрока 1" }),
    ).toHaveCount(0);

    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Регистрация турнира" }),
    ).toBeVisible();
    await expect(page.getByLabel("Бай-ин", { exact: true })).toHaveValue(
      "1000",
    );
    await expect(
      page.getByRole("button", { name: /Добавить игрока/ }),
    ).toBeVisible();
  });
});
