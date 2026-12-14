import { expect, type Page, test } from "@playwright/test";

async function createTournament(page: Page, addonLevel?: number) {
  await page.goto("/tournaments/new");

  const addPlayer = page.getByRole("button", { name: /Добавить игрока/ });
  await page.getByLabel("Имя нового игрока").fill("Анна");
  await addPlayer.click();
  await page.getByLabel("Имя нового игрока").fill("Борис");
  await addPlayer.click();

  await page.getByRole("button", { name: /Далее: Блайнды/ }).click();
  await page.getByRole("button", { name: /Далее: Ребаи и аддоны/ }).click();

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

    expect(payoutsBox.y).toBeGreaterThan(
      summaryBox.y + summaryBox.height - 1,
    );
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

  test("разрешает аддон после нечётного уровня и создаёт для него перерыв", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await createTournament(page, 3);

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
    const addonButton = page
      .getByTestId("tournament-management-sidebar")
      .getByRole("button", { name: "+ Аддон" })
      .first();
    await expect(addonButton).toBeVisible();
    await addonButton.click();
    await expect(
      page.getByTestId("tournament-management-sidebar").getByText("Аддон: да"),
    ).toBeVisible();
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
