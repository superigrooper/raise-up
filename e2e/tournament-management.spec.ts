import { expect, type Page, test } from "@playwright/test";

async function createTournament(
  page: Page,
  addonLevel?: number,
  rebuyLevel?: number,
  lateRegistrationThroughLevel?: number,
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

  if (lateRegistrationThroughLevel !== undefined) {
    await page
      .getByRole("checkbox", { name: "Разрешить позднюю регистрацию" })
      .check();
    await page
      .getByLabel("Регистрация открыта до уровня")
      .selectOption(String(lateRegistrationThroughLevel));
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
      "РЕБАИ ДОСТУПНЫ ДО УРОВНЯ 3",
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
      "РЕБАИ УЖЕ НЕДОСТУПНЫ · ДО УРОВНЯ 3",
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

    await expect(page.getByTestId("timer-card")).toHaveAttribute(
      "data-tv-mode",
      "true",
    );
    await expect(
      page.getByTestId("tournament-management-sidebar"),
    ).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Выйти из ТВ-режима" }),
    ).toBeVisible();
    await expect(page.getByTestId("timer-clock")).toBeVisible();
    await expect(page.getByTestId("timer-next-level")).toBeVisible();

    await page.getByRole("button", { name: "Выйти из ТВ-режима" }).click();
    await expect(page.getByTestId("timer-card")).toHaveAttribute(
      "data-tv-mode",
      "false",
    );
    await expect(
      page.getByTestId("tournament-management-sidebar"),
    ).toBeVisible();
  });

  test("не двигает часы при изменении цифр", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await createTournament(page);

    const clock = page.getByTestId("timer-clock");
    await expect(clock).toHaveCSS("font-variant-numeric", "tabular-nums");

    const originalText = await clock.textContent();
    await clock.evaluate((element) => {
      element.textContent = "11:11";
    });
    const firstBox = await clock.boundingBox();
    await clock.evaluate((element) => {
      element.textContent = "88:88";
    });
    const secondBox = await clock.boundingBox();

    if (!firstBox || !secondBox) {
      throw new Error("Часы должны быть видимы и иметь размеры");
    }

    expect(secondBox.width).toBe(firstBox.width);
    expect(secondBox.x).toBe(firstBox.x);

    await clock.evaluate((element, value) => {
      element.textContent = value ?? "";
    }, originalText);
  });

  test("в ТВ-режиме на экране 4K показывает информацию о турнире справа", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 3840, height: 2160 });
    await createTournament(page);

    await page.getByRole("button", { name: "Режим для телевизора" }).click();

    await expect(page.getByTestId("timer-card")).toHaveAttribute(
      "data-tv-mode",
      "true",
    );
    const sidebar = page.getByTestId("tournament-management-sidebar");
    await expect(sidebar).toBeVisible();
    await expect(page.getByTestId("tournament-summary-stats")).toBeVisible();
    await expect(page.getByTestId("tournament-payouts-panel")).toBeVisible();
    await expect(
      page.getByTestId("tournament-participants-panel"),
    ).toBeVisible();

    const timerBox = await page.getByTestId("timer-card").boundingBox();
    const sidebarBox = await sidebar.boundingBox();
    if (!timerBox || !sidebarBox) {
      throw new Error("Таймер и панель турнира должны иметь размеры");
    }

    expect(sidebarBox.x).toBeGreaterThan(timerBox.x + timerBox.width - 1);
    expect(sidebarBox.width).toBeGreaterThan(500);
  });

  test("проходит полный сценарий турнира от регистрации до завершения", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createTournament(page, 3, 3, 1);

    const participants = page.getByTestId("tournament-participants-panel");
    const playerRows = participants.locator("div.divide-y > div");
    const annaRow = playerRows.filter({ hasText: "Анна" }).first();
    const borisRow = playerRows.filter({ hasText: "Борис" }).first();

    await page.getByLabel("Имя нового игрока").fill("Вера");
    await page.getByLabel("Имя нового игрока").press("Enter");
    await expect(participants).toContainText("3 зарегистрировано");
    const veraRow = playerRows.filter({ hasText: "Вера" }).first();
    await expect(veraRow).toContainText("В игре");

    await annaRow.getByRole("button", { name: "+ Ребай" }).click();
    await expect(annaRow).toContainText("Ребаи: 1 · Аддон: нет");

    await borisRow.getByRole("button", { name: "Выбыл" }).click();
    await expect(borisRow).toContainText("Выбыл · 3 место");
    await borisRow.getByRole("button", { name: "Вернуть" }).click();
    await expect(borisRow).toContainText("В игре");

    // Активный таймер и записи игроков должны пережить перезагрузку страницы.
    await page.reload();
    await expect(page.getByTestId("timer-card")).toBeVisible();
    await expect(page.getByRole("button", { name: "Пауза" })).toBeVisible();

    const reloadedParticipants = page.getByTestId(
      "tournament-participants-panel",
    );
    const reloadedRows = reloadedParticipants.locator("div.divide-y > div");
    const reloadedAnna = reloadedRows.filter({ hasText: "Анна" }).first();
    await expect(reloadedParticipants).toContainText("3 зарегистрировано");
    await expect(reloadedAnna).toContainText("Ребаи: 1 · Аддон: нет");

    await page.getByRole("button", { name: "Пауза" }).click();
    await expect(page.getByRole("button", { name: "Старт" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: "Старт" })).toBeVisible();
    await page.getByRole("button", { name: "Старт" }).click();
    await expect(page.getByRole("button", { name: "Пауза" })).toBeVisible();

    const currentLevel = page.getByTestId("timer-level");
    const nextLevelButton = page.getByRole("button", {
      name: "Следующий уровень",
    });
    await nextLevelButton.click();
    await expect(currentLevel).toContainText("Уровень 2");
    await expect(page.getByLabel("Имя нового игрока")).toHaveCount(0);

    for (let index = 0; index < 20; index += 1) {
      if ((await currentLevel.textContent())?.includes("Уровень 3")) break;
      await nextLevelButton.click();
    }
    await expect(currentLevel).toContainText("Уровень 3");
    await nextLevelButton.click();
    await expect(currentLevel).toContainText("СЕЙЧАС ПЕРЕРЫВ");

    const addonButton = reloadedParticipants
      .locator("div.divide-y > div")
      .filter({ hasText: "Анна" })
      .getByRole("button", { name: "+ Аддон" });
    await expect(addonButton).toBeVisible();
    await addonButton.click();
    await expect(
      reloadedParticipants
        .locator("div.divide-y > div")
        .filter({ hasText: "Анна" }),
    ).toContainText("Ребаи: 1 · Аддон: да");
    await expect(page.getByTestId("tournament-summary-stats")).toContainText(
      "5 000",
    );

    await nextLevelButton.click();
    await expect(currentLevel).toContainText("Уровень 4");
    await expect(page.getByTestId("timer-rebuy-status")).toContainText(
      "РЕБАИ УЖЕ НЕДОСТУПНЫ · ДО УРОВНЯ 3",
    );
    await expect(page.getByLabel("Имя нового игрока")).toHaveCount(0);

    const tournamentName = (await page.locator("h1").textContent())?.trim();
    if (!tournamentName) throw new Error("У турнира должно быть название.");

    page.once("dialog", (dialog) => dialog.accept());
    await page
      .getByRole("button", { name: "Завершить турнир", exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp("/tournaments$"));

    const completedTournament = page
      .getByRole("article")
      .filter({ hasText: tournamentName });
    await expect(completedTournament).toContainText("Завершён");
    await expect(completedTournament).toContainText("Игроков: 3");
    await completedTournament.getByRole("link", { name: "Открыть" }).click();

    await expect(page.getByTestId("tournament-page-header")).toContainText(
      "Турнир завершён",
    );
    await expect(
      page.getByRole("button", {
        name: "Завершить турнир",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("tournament-participants-panel").getByRole("button", {
        name: "+ Ребай",
      }),
    ).toHaveCount(0);
    await expect(
      page.getByTestId("tournament-participants-panel").getByRole("button", {
        name: "+ Аддон",
      }),
    ).toHaveCount(0);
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
