import { expect, test } from "@playwright/test";

test.describe("Классический таймер", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/timer");
    await expect(page.getByTestId("timer-level")).toContainText("Уровень 1");
    await expect(page.getByRole("button", { name: "Старт" })).toBeVisible();
  });

  test("запускается, отсчитывает время и ставится на паузу", async ({
    page,
  }) => {
    await page.clock.install({ time: new Date("2026-01-01T12:00:00") });

    const timerClock = page.getByTestId("timer-clock");
    const initialTime = (await timerClock.innerText()).trim();
    expect(initialTime).toMatch(/^\d{2}:\d{2}$/);

    await page.getByRole("button", { name: "Старт" }).click();
    await expect(page.getByRole("button", { name: "Пауза" })).toBeVisible();

    await page.clock.fastForward(1_200);
    await expect(timerClock).not.toHaveText(initialTime);

    await page.getByRole("button", { name: "Пауза" }).click();
    await expect(page.getByRole("button", { name: "Старт" })).toBeVisible();

    const pausedTime = await timerClock.innerText();
    await page.clock.fastForward(3_000);
    await expect(timerClock).toHaveText(pausedTime);
  });

  test("переходит к следующему уровню", async ({ page }) => {
    await page.getByRole("button", { name: "След. Ур." }).click();

    await expect(page.getByTestId("timer-level")).toContainText("Уровень 2");
  });

  test("открывает справочник в новой вкладке, не покидая таймер", async ({
    page,
  }) => {
    const popupPromise = page.waitForEvent("popup");

    await page
      .getByRole("link", { name: /Открыть справочник в новой вкладке/ })
      .click();

    const handbook = await popupPromise;
    await expect(handbook).toHaveURL(/\/handbook\/?$/);
    await expect(
      handbook.getByRole("heading", { name: /Справочник игрока/ }),
    ).toBeVisible();

    await expect(page).toHaveURL(/\/timer\/?$/);
    await expect(page.getByTestId("timer-level")).toContainText("Уровень 1");
  });

  test("сохраняет ссылку на справочник доступной в полноэкранном режиме", async ({
    page,
  }) => {
    await page
      .getByRole("button", { name: "Перейти в полноэкранный режим" })
      .click();

    await expect(
      page.getByRole("button", { name: /Выйти из полноэкранного режима/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Открыть справочник в новой вкладке/ }),
    ).toBeVisible();
  });
});
