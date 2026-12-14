import { expect, type Page, test } from "@playwright/test";

async function createTournament(
  page: Page,
  addonLevel?: number,
  rebuyLevel?: number,
) {
  await page.goto("/tournaments/new");

  const addPlayer = page.getByRole("button", { name: /Добавить игрока/ });
  await page.getByLabel("Имя нового игрока").fill("Анна");
  await addPlayer.click();
  await page.getByLabel("Имя нового игрока").fill("Борис");
  await addPlayer.click();

  await page.getByRole("button", { name: /Далее: Блайнды/ }).click();
  await page.getByRole("button", { name: /Далее: Ребаи и аддоны/ }).click();

  if (rebuyLevel !== undefined) {
    await page.getByRole("checkbox", { name: "Разрешить ребаи" }).check();
    await page
      .getByLabel("Ребаи доступны до уровня")
      .selectOption(String(rebuyLevel));
  }

  if (addonLevel !== undefined) {
    await page.getByRole("checkbox", { name: "Разрешить аддон" }).check();
    await page
      .getByLabel("Аддон в перерыве после уровня")
      .selectOption(String(addonLevel));
  }

  await page.getByRole("button", { name: /Далее: Выплаты/ }).click();
  await page.getByRole("button", { name: /Далее: Проверка/ }).click();

  if (addonLevel !== undefined) {
    await expect(
      page.getByText(`В перерыве после ${addonLevel}`, { exact: false }),
    ).toBeVisible();
  }

  await page.getByRole("button", { name: "Начать турнир" }).click();
  await expect(page.getByTestId("timer-card")).toBeVisible();
  await expect(page.getByTestId("timer-clock")).toHaveText(/^\d{2}:\d{2}$/);
}

test.describe("Экран запущенного турнира", () => {
  test("показывает панель управления с 1024px, а ниже оставляет только таймер", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1023, height: 900 });
    await createTournament(page);

    await expect(
      page.getByTestId("tournament-management-sidebar"),
    ).toBeHidden();
    await expect(page.getByTestId("timer-card")).toBeVisible();
    await expect(page.getByTestId("timer-clock")).toBeVisible();
    await expect(page.getByTestId("timer-wide-small-blind")).toBeHidden();

    await page.setViewportSize({ width: 1024, height: 900 });
    await expect(
      page.getByTestId("tournament-management-sidebar"),
    ).toBeVisible();
    await expect(page.getByTestId("timer-wide-small-blind")).toBeHidden();

    await page.setViewportSize({ width: 1536, height: 900 });
    await expect(page.getByTestId("timer-wide-small-blind")).toBeVisible();
  });

  test("на широком экране совмещает ТВ-компоновку таймера с информацией о турнире", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await createTournament(page);

    await expect(page.getByTestId("timer-wide-small-blind")).toBeVisible();
    await expect(page.getByTestId("timer-wide-big-blind")).toBeVisible();
    await expect(page.getByTestId("timer-clock")).toBeVisible();

    const sidebar = page.getByTestId("tournament-management-sidebar");
    const summary = page.getByTestId("tournament-summary-stats");
    const payouts = page.getByTestId("tournament-payouts-panel");
    const participants = page.getByTestId("tournament-participants-panel");

    await expect(summary).toBeVisible();
    await expect(payouts).toBeVisible();
    await expect(participants).toBeVisible();

    const summaryBox = await summary.boundingBox();
    const payoutsBox = await payouts.boundingBox();
    const participantsBox = await participants.boundingBox();
    if (!summaryBox || !payoutsBox || !participantsBox) {
      throw new Error("Блоки турнирной информации должны иметь размеры");
    }

    expect(payoutsBox.y).toBeGreaterThan(summaryBox.y + summaryBox.height - 1);
    expect(participantsBox.y).toBeGreaterThan(
      payoutsBox.y + payoutsBox.height - 1,
    );
    await expect(
      sidebar.getByRole("button", {
        name: "Завершить турнир",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", {
        name: "Завершить турнир",
        exact: true,
      }),
    ).toHaveCount(1);
  });

  test("показывает статусы ребаев и аддона и закрывает их после установленного уровня", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createTournament(page, 3, 3);

    await expect(page.getByTestId("timer-rebuy-status")).toContainText(
      "РЕБАИ ДОСТУПНЫ",
    );
    await expect(page.getByTestId("timer-addon-status")).toContainText(
      "АДДОН В ПЕРЕРЫВЕ ПОСЛЕ УРОВНЯ 3",
    );

    const currentLevel = page.getByTestId("timer-level");
    const nextLevelButton = page.getByRole("button", {
      name: "Следующий уровень",
    });

    for (let index = 0; index < 20; index += 1) {
      if ((await currentLevel.textContent())?.includes("Уровень 3")) break;
      await nextLevelButton.click();
    }
    await expect(currentLevel).toContainText("Уровень 3");

    await nextLevelButton.click();
    await expect(currentLevel).toContainText("СЕЙЧАС ПЕРЕРЫВ");
    await expect(page.getByTestId("timer-addon-status")).toContainText(
      "АДДОН ДОСТУПЕН",
    );
    const addonButton = page
      .getByTestId("tournament-management-sidebar")
      .getByRole("button", { name: "+ Аддон" })
      .first();
    await expect(addonButton).toBeVisible();
    await addonButton.click();
    await expect(
      page.getByTestId("tournament-management-sidebar").getByText("Аддон: да"),
    ).toBeVisible();

    await nextLevelButton.click();
    await expect(currentLevel).toContainText("Уровень 4");
    await expect(page.getByTestId("timer-rebuy-status")).toContainText(
      "РЕБАИ УЖЕ НЕДОСТУПНЫ",
    );
    await expect(page.getByTestId("timer-addon-status")).toContainText(
      "АДДОН УЖЕ НЕДОСТУПЕН",
    );
  });

  test("открывает полноэкранный ТВ-режим и скрывает панель управления", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await createTournament(page);

    await page.getByRole("button", { name: "Режим для телевизора" }).click();

    await expect
      .poll(() =>
        page.getByTestId("tournament-page").evaluate((element) => {
          return element === document.fullscreenElement;
        }),
      )
      .toBe(true);

    await expect(page.getByTestId("timer-card")).toHaveAttribute(
      "data-tv-mode",
      "true",
    );
    await expect(page.getByTestId("tournament-management-sidebar")).toBeHidden();
    await expect(page.getByRole("button", { name: "Выйти из ТВ-режима" })).toBeVisible();
    await expect(page.getByTestId("timer-clock")).toBeVisible();
    await expect(page.getByTestId("timer-next-level")).toBeVisible();
    await expect
      .poll(async () => (await page.getByTestId("timer-card").boundingBox())?.height ?? 0)
      .toBeGreaterThan(950);

    await page.getByRole("button", { name: "Выйти из ТВ-режима" }).click();
    await expect(page.getByTestId("timer-card")).toHaveAttribute(
      "data-tv-mode",
      "false",
    );
    await expect(page.getByTestId("tournament-management-sidebar")).toBeVisible();
    await expect
      .poll(() =>
        page.getByTestId("tournament-page").evaluate((element) => {
          return element === document.fullscreenElement;
        }),
      )
      .toBe(false);
  });

  test("не показывает валюту в настройке и управлении новым турниром", async ({
    page,
  }) => {
    await page.goto("/tournaments/new");
    await expect(page.getByText("Валюта", { exact: true })).toHaveCount(0);
    await createTournament(page);
    await expect(page.getByText("₽", { exact: true })).toHaveCount(0);
    await expect(
      page.getByTestId("tournament-management-sidebar"),
    ).toBeVisible();
  });
});
