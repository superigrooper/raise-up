import { expect, test } from "@playwright/test";

const BASE_URL = "http://127.0.0.1:3000";

const disciplines = [
  "Fixed Limit Hold’em",
  "Fixed Limit Omaha Hi-Lo",
  "Razz",
  "Seven Card Stud",
  "Stud Hi-Lo 8-or-Better",
];

function parseClock(value: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) {
    throw new Error(`Unexpected timer value: "${value}"`);
  }

  return Number(match[1]) * 60 + Number(match[2]);
}

async function startHorseBreak(page: import("@playwright/test").Page) {
  await page.goto(`${BASE_URL}/horse`);
  await expect(
    page.getByRole("heading", { name: disciplines[0], exact: true }),
  ).toBeVisible();

  await page.getByLabel("Игроков за столом").fill("2");
  await page.getByLabel("Перерыв каждые N уровней").fill("1");
  await page.getByLabel("Длительность перерыва (мин)").fill("1");
  await page.getByRole("button", { name: "Начать турнир" }).click();

  for (const [index, discipline] of disciplines.entries()) {
    await expect(
      page.getByRole("heading", { name: discipline, exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: /Раздача завершена/ }).click();
    await page.getByRole("button", { name: /Раздача завершена/ }).click();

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
  await expect(page.getByRole("timer")).toHaveText("01:00");
}

test.describe("Восстановление после закрытия браузерного сеанса", () => {

  test("мигрирует сохранённую структуру классического таймера с версии 12 на 13", async ({
    page,
  }) => {
    const config = {
      startBB: 11,
      levelDuration: 12,
      useAnte: true,
      anteMode: "bb",
      anteStartBB: 20,
      breakEvery: 3,
      breakDuration: 7,
      warningTime: 20,
    };
    const grid = [
      {
        isBreak: false,
        levelNum: 1,
        labelText: "Уровень 1",
        sb: 5,
        bb: 10,
        ante: 0,
        duration: 12,
      },
      {
        isBreak: false,
        levelNum: 2,
        labelText: "Уровень 2",
        sb: 10,
        bb: 20,
        ante: 2,
        duration: 12,
      },
    ];
    const customPreset = {
      id: "user-legacy-v12",
      name: "Структура из версии 12",
      config,
      grid,
      customBlindValues: true,
    };
    const legacyStorage = {
      version: 12,
      state: {
        config,
        activePresetId: "user:user-legacy-v12",
        customPresets: [customPreset],
        customBlindValues: true,
        theme: "navy",
        grid,
        isCustomGrid: true,
        currentIndex: 1,
        secondsLeft: 321,
        isPaused: true,
        timerUpdatedAt: Date.now() - 60_000,
      },
    };

    await page.addInitScript((storageValue) => {
      window.localStorage.setItem(
        "poker-timer",
        JSON.stringify(storageValue),
      );
    }, legacyStorage);

    await page.goto(`${BASE_URL}/timer`);
    await expect(page.getByTestId("timer-level")).toContainText("Уровень 2");
    await expect(page.getByTestId("timer-clock")).toHaveText("05:21");

    const persistedValue = await page.evaluate(() => {
      const raw = window.localStorage.getItem("poker-timer");
      return raw ? JSON.parse(raw) : null;
    });

    expect(persistedValue?.version).toBe(13);
    expect(persistedValue?.state).toMatchObject({
      config,
      activePresetId: "user:user-legacy-v12",
      customPresets: [customPreset],
      customBlindValues: true,
      theme: "navy",
      grid,
      isCustomGrid: true,
      currentIndex: 1,
      secondsLeft: 321,
      isPaused: true,
    });
  });
  test("восстанавливает работающий классический таймер и продолжает отсчёт", async ({
    browser,
  }) => {
    const firstContext = await browser.newContext();
    const firstPage = await firstContext.newPage();

    await firstPage.goto(`${BASE_URL}/timer`);
    await expect(firstPage.getByTestId("timer-level")).toContainText(
      "Уровень 1",
    );

    const firstClock = firstPage.getByTestId("timer-clock");
    await firstPage.getByRole("button", { name: "Старт" }).click();
    await expect(
      firstPage.getByRole("button", { name: "Пауза" }),
    ).toBeVisible();

    await expect
      .poll(async () => parseClock(await firstClock.innerText()))
      .toBeLessThan(15 * 60);

    const clockBeforeClose = parseClock(await firstClock.innerText());
    const pokerStorageBeforeClose = await firstPage.evaluate(() =>
      window.localStorage.getItem("poker-timer"),
    );
    expect(pokerStorageBeforeClose).not.toBeNull();

    const pokerStateBeforeClose = JSON.parse(
      pokerStorageBeforeClose ?? "{}",
    ).state;
    expect(pokerStateBeforeClose.isPaused).toBe(false);
    expect(pokerStateBeforeClose.currentIndex).toBe(0);
    expect(pokerStateBeforeClose.timerUpdatedAt).toBeGreaterThan(0);

    const storageState = await firstContext.storageState();
    await firstContext.close();

    const reopenedContext = await browser.newContext({ storageState });
    const reopenedPage = await reopenedContext.newPage();

    try {
      await reopenedPage.goto(`${BASE_URL}/timer`);
      await expect(reopenedPage.getByTestId("timer-level")).toContainText(
        "Уровень 1",
      );
      await expect(
        reopenedPage.getByRole("button", { name: "Пауза" }),
      ).toBeVisible();

      const reopenedClock = reopenedPage.getByTestId("timer-clock");
      const clockAfterReopen = parseClock(await reopenedClock.innerText());
      expect(clockAfterReopen).toBeLessThanOrEqual(clockBeforeClose);

      await expect
        .poll(async () => parseClock(await reopenedClock.innerText()))
        .toBeLessThan(clockAfterReopen);

      const pokerStorageAfterReopen = await reopenedPage.evaluate(() =>
        window.localStorage.getItem("poker-timer"),
      );
      expect(pokerStorageAfterReopen).not.toBeNull();
      const pokerStateAfterReopen = JSON.parse(
        pokerStorageAfterReopen ?? "{}",
      ).state;
      expect(pokerStateAfterReopen.isPaused).toBe(false);
      expect(pokerStateAfterReopen.currentIndex).toBe(0);
      expect(pokerStateAfterReopen.secondsLeft).toBeLessThanOrEqual(
        pokerStateBeforeClose.secondsLeft,
      );
    } finally {
      await reopenedContext.close();
    }
  });

  test("восстанавливает активный перерыв H.O.R.S.E. без перезапуска отсчёта", async ({
    browser,
  }) => {
    const firstContext = await browser.newContext();
    const firstPage = await firstContext.newPage();

    await startHorseBreak(firstPage);

    const firstBreakTimer = firstPage.getByRole("timer");
    await expect
      .poll(async () => parseClock(await firstBreakTimer.innerText()))
      .toBeLessThan(60);

    const breakSecondsBeforeClose = parseClock(
      await firstBreakTimer.innerText(),
    );
    const horseStorageBeforeClose = await firstPage.evaluate(() =>
      window.localStorage.getItem("horse-mode"),
    );
    expect(horseStorageBeforeClose).not.toBeNull();

    const horseStateBeforeClose = JSON.parse(
      horseStorageBeforeClose ?? "{}",
    ).state;
    expect(horseStateBeforeClose.isOnBreak).toBe(true);
    expect(horseStateBeforeClose.isStarted).toBe(false);
    expect(horseStateBeforeClose.currentBlindLevelIndex).toBe(0);
    expect(horseStateBeforeClose.breakEndsAt).toBeGreaterThan(Date.now());

    const breakEndsAtBeforeClose = horseStateBeforeClose.breakEndsAt;
    const storageState = await firstContext.storageState();
    await firstContext.close();

    const reopenedContext = await browser.newContext({ storageState });
    const reopenedPage = await reopenedContext.newPage();

    try {
      await reopenedPage.goto(`${BASE_URL}/horse`);
      await expect(
        reopenedPage.getByRole("heading", {
          name: "Перерыв после уровня 1",
        }),
      ).toBeVisible();

      const reopenedBreakTimer = reopenedPage.getByRole("timer");
      const breakSecondsAfterReopen = parseClock(
        await reopenedBreakTimer.innerText(),
      );
      expect(breakSecondsAfterReopen).toBeLessThanOrEqual(
        breakSecondsBeforeClose,
      );

      const horseStorageAfterReopen = await reopenedPage.evaluate(() =>
        window.localStorage.getItem("horse-mode"),
      );
      expect(horseStorageAfterReopen).not.toBeNull();
      const horseStateAfterReopen = JSON.parse(
        horseStorageAfterReopen ?? "{}",
      ).state;
      expect(horseStateAfterReopen.isOnBreak).toBe(true);
      expect(horseStateAfterReopen.breakEndsAt).toBe(breakEndsAtBeforeClose);

      await expect
        .poll(async () => parseClock(await reopenedBreakTimer.innerText()))
        .toBeLessThan(breakSecondsAfterReopen);

      await reopenedPage
        .getByRole("button", { name: "Продолжить турнир" })
        .click();

      await expect(
        reopenedPage.getByRole("heading", {
          name: disciplines[0],
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        reopenedPage.getByText("5 / 10", { exact: true }),
      ).toBeVisible();
      await expect(reopenedPage.getByRole("timer")).toHaveCount(0);

      await reopenedPage.reload();
      await expect(
        reopenedPage.getByRole("heading", {
          name: disciplines[0],
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        reopenedPage.getByText("5 / 10", { exact: true }),
      ).toBeVisible();

      const horseStorageAfterContinue = await reopenedPage.evaluate(() =>
        window.localStorage.getItem("horse-mode"),
      );
      expect(horseStorageAfterContinue).not.toBeNull();
      const horseStateAfterContinue = JSON.parse(
        horseStorageAfterContinue ?? "{}",
      ).state;
      expect(horseStateAfterContinue.isOnBreak).toBe(false);
      expect(horseStateAfterContinue.breakEndsAt).toBeNull();
      expect(horseStateAfterContinue.currentBlindLevelIndex).toBe(1);
      expect(horseStateAfterContinue.isStarted).toBe(true);
    } finally {
      await reopenedContext.close();
    }
  });
});
