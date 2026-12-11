import { expect, test } from "@playwright/test";

const disciplines = [
  "Fixed Limit Hold’em",
  "Fixed Limit Omaha Hi-Lo",
  "Razz",
  "Seven Card Stud",
  "Stud Hi-Lo 8-or-Better",
];

async function applySingleLevelStructure(
  page: import("@playwright/test").Page,
  startSmallBet = 2,
) {
  await page.getByRole("button", { name: "Фиксированный шаг" }).click();
  await page.getByLabel("Стартовый Small Bet").fill(String(startSmallBet));
  await page.getByLabel("Количество уровней").fill("1");
  await page.getByLabel("Шаг Small Bet").fill("1");
  await page.getByRole("button", { name: "Сформировать черновик" }).click();
  await page
    .getByRole("button", { name: "Применить структуру и начать заново" })
    .click();
}

test.describe("Самостоятельный режим H.O.R.S.E.", () => {
  test("проходит H → O → R → S → E, запускает перерыв и продолжает со следующего уровня", async ({
    page,
  }) => {
    await page.goto("/horse");
    await expect(
      page.getByRole("heading", { name: disciplines[0], exact: true }),
    ).toBeVisible();

    await page.getByLabel("Игроков за столом").fill("2");
    await page.getByLabel("Перерыв каждые N уровней").fill("1");
    await page.getByRole("button", { name: "Начать турнир" }).click();

    for (const [index, discipline] of disciplines.entries()) {
      await expect(
        page.getByRole("heading", { name: discipline, exact: true }),
      ).toBeVisible();

      if (index >= 2) {
        await expect(
          page.getByText("Bring-in: 1", { exact: true }),
        ).toBeVisible();
      } else {
        await expect(page.getByText(/Bring-in:/)).toHaveCount(0);
      }

      await page.getByRole("button", { name: /Раздача завершена/ }).click();
      await page.getByRole("button", { name: /Раздача завершена/ }).click();

      const progress = page.getByRole("progressbar", {
        name: "Прогресс раздач текущей дисциплины",
      });
      await expect(progress).toHaveAttribute("aria-valuenow", "2");
      await expect(progress).toHaveAttribute("aria-valuemax", "2");

      await page
        .getByRole("button", {
          name:
            index === disciplines.length - 1
              ? "Начать перерыв"
              : "Следующая дисциплина",
        })
        .click();
    }

    await expect(
      page.getByRole("heading", { name: "Перерыв после уровня 1" }),
    ).toBeVisible();
    await expect(page.getByRole("timer")).toHaveText(/^\d{2}:\d{2}$/);
    await page.getByRole("button", { name: "Продолжить турнир" }).click();

    await expect(
      page.getByRole("heading", { name: disciplines[0], exact: true }),
    ).toBeVisible();
    await expect(page.getByText("5 / 10", { exact: true })).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole("heading", { name: disciplines[0], exact: true }),
    ).toBeVisible();
    await expect(page.getByText("5 / 10", { exact: true })).toBeVisible();
  });

  test("смена пресета после начала турнира требует подтверждения и сбрасывает прогресс", async ({
    page,
  }) => {
    await page.goto("/horse");
    await expect(
      page.getByRole("heading", { name: disciplines[0], exact: true }),
    ).toBeVisible();

    const presetSelect = page.getByLabel("Пресет H.O.R.S.E.");
    await presetSelect.selectOption("turbo");
    await expect(page.getByText("10 / 20", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Начать турнир" }).click();
    await page.getByRole("button", { name: /Раздача завершена/ }).click();

    await presetSelect.selectOption("hyper");
    const confirmation = page.getByRole("alertdialog");
    await expect(
      confirmation.getByRole("heading", { name: "Сменить пресет?" }),
    ).toBeVisible();
    await confirmation
      .getByRole("button", { name: "Сменить и сбросить" })
      .click();

    await expect(
      page.getByRole("heading", { name: disciplines[0], exact: true }),
    ).toBeVisible();
    await expect(page.getByText("50 / 100", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Начать турнир" }),
    ).toBeVisible();

    const progress = page.getByRole("progressbar", {
      name: "Прогресс раздач текущей дисциплины",
    });
    await expect(progress).toHaveAttribute("aria-valuenow", "0");
    await expect(progress).toHaveAttribute("aria-valuemax", "4");
  });

  test("редактор строит и проверяет лестницу, позволяет удалить и добавить уровень", async ({
    page,
  }) => {
    await page.goto("/horse");
    await page.getByLabel("Игроков за столом").fill("2");
    await page.getByRole("button", { name: "Фиксированный шаг" }).click();

    await page.getByLabel("Стартовый Small Bet").fill("4");
    await page.getByLabel("Количество уровней").fill("3");
    await page.getByLabel("Шаг Small Bet").fill("3");
    await page.getByRole("button", { name: "Сформировать черновик" }).click();

    const firstLevel = page.getByLabel("Small Bet, уровень 1");
    const secondLevel = page.getByLabel("Small Bet, уровень 2");
    const thirdLevel = page.getByLabel("Small Bet, уровень 3");
    await expect(firstLevel).toHaveValue("4");
    await expect(secondLevel).toHaveValue("7");
    await expect(thirdLevel).toHaveValue("10");

    await secondLevel.fill("4");
    await expect(
      page.getByText(
        "Значения Small Bet должны строго возрастать сверху вниз.",
      ),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Применить структуру и начать заново" }),
    ).toBeDisabled();

    await secondLevel.fill("9");
    await page.getByRole("button", { name: "Удалить уровень 3" }).click();
    await expect(page.getByLabel("Small Bet, уровень 3")).toHaveCount(0);

    await page.getByRole("button", { name: "+ Добавить уровень" }).click();
    await expect(page.getByLabel("Small Bet, уровень 3")).toHaveValue("14");

    await page
      .getByRole("button", { name: "Применить структуру и начать заново" })
      .click();
    await expect(page.getByText("4 / 8", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Small Bet, уровень 2")).toHaveValue("9");
    await expect(page.getByLabel("Small Bet, уровень 3")).toHaveValue("14");

    await page.reload();
    await expect(page.getByText("4 / 8", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Small Bet, уровень 1")).toHaveValue("4");
    await expect(page.getByLabel("Small Bet, уровень 2")).toHaveValue("9");
    await expect(page.getByLabel("Small Bet, уровень 3")).toHaveValue("14");
  });

  test("сброс незавершённого турнира требует подтверждения и не добавляет запись в историю", async ({
    page,
  }) => {
    await page.goto("/horse");
    await page.getByLabel("Игроков за столом").fill("2");
    await page.getByRole("button", { name: "Начать турнир" }).click();
    await page.getByRole("button", { name: /Раздача завершена/ }).click();

    const progress = page.getByRole("progressbar", {
      name: "Прогресс раздач текущей дисциплины",
    });
    await expect(progress).toHaveAttribute("aria-valuenow", "1");
    await expect(progress).toHaveAttribute("aria-valuemax", "2");

    await page.getByRole("button", { name: "Сбросить" }).click();
    const confirmation = page.getByRole("alertdialog");
    await expect(
      confirmation.getByRole("heading", { name: "Сбросить турнир?" }),
    ).toBeVisible();
    await confirmation.getByRole("button", { name: "Отмена" }).click();

    await expect(progress).toHaveAttribute("aria-valuenow", "1");
    await expect(progress).toHaveAttribute("aria-valuemax", "2");

    await page.getByRole("button", { name: "Сбросить" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Сбросить турнир" })
      .click();

    await expect(progress).toHaveAttribute("aria-valuenow", "0");
    await expect(progress).toHaveAttribute("aria-valuemax", "2");
    await expect(
      page.getByRole("button", { name: "Начать турнир" }),
    ).toBeVisible();
    await expect(page.getByTestId("horse-history-count")).toHaveText("0");
    await expect(page.getByText(/Пока нет завершённых турниров/)).toBeVisible();
  });

  test("сохраняет завершённый турнир с полной статистикой и восстанавливает историю после перезагрузки", async ({
    page,
  }) => {
    await page.goto("/horse");
    await page.getByLabel("Игроков за столом").fill("2");
    await applySingleLevelStructure(page);

    await expect(page.getByText("2 / 4", { exact: true })).toBeVisible();
    await expect(page.getByTestId("horse-history-count")).toHaveText("0");

    await page.getByRole("button", { name: "Начать турнир" }).click();

    for (const [index] of disciplines.entries()) {
      await page.getByRole("button", { name: /Раздача завершена/ }).click();
      await page.getByRole("button", { name: /Раздача завершена/ }).click();

      await expect(
        page.getByRole("progressbar", {
          name: "Прогресс раздач текущей дисциплины",
        }),
      ).toHaveAttribute("aria-valuenow", "2");

      await page
        .getByRole("button", {
          name:
            index === disciplines.length - 1
              ? "Завершить турнир"
              : "Следующая дисциплина",
        })
        .click();
    }

    await expect(page.getByText("Турнир завершён")).toBeVisible();
    await expect(page.getByTestId("horse-history-count")).toHaveText("1");
    await expect(page.getByTestId("horse-history-total-hands")).toHaveText(
      "10",
    );
    await expect(page.getByTestId("horse-history-total-runs")).toHaveText("5");

    const historyEntry = page.getByTestId("horse-history-entry").first();
    await expect(historyEntry).toContainText("Пользовательская структура");
    await expect(historyEntry).toContainText("10 раздач");
    await expect(historyEntry).toContainText("2 игроков");
    await historyEntry.locator("summary").click();
    await expect(
      historyEntry.getByText("2 раздач", { exact: true }),
    ).toHaveCount(5);
    await expect(
      historyEntry.getByText("1 отрезков", { exact: true }),
    ).toHaveCount(5);

    await page.reload();
    await expect(page.getByTestId("horse-history-count")).toHaveText("1");
    await expect(page.getByTestId("horse-history-total-hands")).toHaveText(
      "10",
    );
    await expect(page.getByTestId("horse-history-total-runs")).toHaveText("5");
    await expect(page.getByTestId("horse-history-entry").first()).toContainText(
      "Пользовательская структура",
    );
  });
});
