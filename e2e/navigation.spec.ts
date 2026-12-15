import { expect, test } from "@playwright/test";

const mainRoutes = [
  {
    path: "/tournaments",
    heading: /Мои турниры/,
  },
  {
    path: "/timer",
    testId: "timer-level",
  },
  {
    path: "/horse",
    heading: "H.O.R.S.E.",
    exactHeading: true,
  },
  {
    path: "/calculator",
    heading: /Покерный калькулятор|ICM-калькулятор/,
  },
  {
    path: "/color-up",
    heading: /Убрать мелкие фишки/,
  },
  {
    path: "/rules",
    heading: /Правила покера/,
  },
  {
    path: "/guide",
    heading: /Справка RAISE-UP/,
  },
  {
    path: "/handbook",
    heading: /Справочник игрока/,
  },
  {
    path: "/backup",
    heading: /Данные и резервные копии/,
  },
] as const;

const rulePages = [
  {
    path: "/rules/holdem",
    link: "/rules/holdem",
    heading: /Безлимитный Техасский Холдем/,
  },
  {
    path: "/rules/omaha",
    link: "/rules/omaha",
    heading: /Пот-Лимит Омаха/,
  },
  {
    path: "/rules/stud",
    link: "/rules/stud",
    heading: /Семикарточный Стад/,
  },
  {
    path: "/rules/horse",
    link: "/rules/horse",
    heading: /H\.O\.R\.S\.E\. — смешанная игра/,
  },
] as const;

test.describe("Резервная копия данных", () => {
  test("восстанавливает данные и удаляет локальные записи, отсутствующие в файле", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem("backup-test-seeded") === "true") return;
      sessionStorage.setItem("backup-test-seeded", "true");
      localStorage.setItem(
        "poker-timer",
        JSON.stringify({ state: { theme: "navy" }, version: 13 }),
      );
      localStorage.setItem(
        "horse-mode",
        JSON.stringify({ state: { isStarted: true }, version: 5 }),
      );
      localStorage.setItem(
        "raise-up-tournaments",
        JSON.stringify({
          state: { templates: [], sessions: [], activeSessionId: null },
          version: 1,
        }),
      );
      localStorage.setItem("raise-up-saved-player-lists-v1", "[]");
    });
    await page.goto("/backup");

    const incomingBackup = {
      app: "raise-up",
      schemaVersion: 1,
      createdAt: "2026-12-15T12:00:00.000Z",
      data: {
        "poker-timer": { state: { theme: "light" }, version: 13 },
        "horse-mode": null,
        "raise-up-tournaments": null,
        "raise-up-saved-player-lists-v1": null,
      },
    };
    await page.getByTestId("backup-file-input").setInputFiles({
      name: "raise-up-backup-test.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(incomingBackup)),
    });

    await expect(page.getByTestId("backup-preview")).toContainText(
      "raise-up-backup-test.json",
    );
    await expect(
      page.getByRole("button", { name: "Восстановить из файла" }),
    ).toBeEnabled();

    await page.getByRole("button", { name: "Восстановить из файла" }).click();
    const restoreDialog = page.getByRole("dialog");
    await expect(restoreDialog).toBeVisible();
    await restoreDialog.getByRole("button", { name: "Восстановить" }).click();

    await expect
      .poll(() =>
        page.evaluate(() => {
          const raw = localStorage.getItem("poker-timer");
          if (!raw) return null;
          return JSON.parse(raw).state.theme;
        }),
      )
      .toBe("light");
    await expect
      .poll(() =>
        page.evaluate(() => {
          const readState = (key: string) => {
            const raw = localStorage.getItem(key);
            if (!raw) return null;
            return JSON.parse(raw).state as Record<string, unknown>;
          };
          const horse = readState("horse-mode");
          const tournaments = readState("raise-up-tournaments");
          return {
            horseStarted: horse?.isStarted ?? false,
            horseHistoryCount: Array.isArray(horse?.tournamentHistory)
              ? horse.tournamentHistory.length
              : 0,
            tournamentSessionCount: Array.isArray(tournaments?.sessions)
              ? tournaments.sessions.length
              : 0,
            tournamentTemplateCount: Array.isArray(tournaments?.templates)
              ? tournaments.templates.length
              : 0,
            playerLists: localStorage.getItem("raise-up-saved-player-lists-v1"),
          };
        }),
      )
      .toEqual({
        horseStarted: false,
        horseHistoryCount: 0,
        tournamentSessionCount: 0,
        tournamentTemplateCount: 0,
        playerLists: null,
      });
  });
});

test.describe("Навигация приложения", () => {
  test("главная страница показывает разделы без клиентского JavaScript", async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });

    try {
      const page = await context.newPage();
      await page.goto("/");

      await expect(page.locator("main a[href]")).toHaveCount(9);
      await expect(page.locator('main a[href="/tournaments"]')).toBeVisible();
      await expect(page.locator('main a[href="/timer"]')).toBeVisible();
      await expect(page.locator('main a[href="/horse"]')).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Темно: темная тема" }),
      ).toBeEnabled();
      await expect(
        page.getByRole("button", { name: "Светло: светлая тема" }),
      ).toBeEnabled();
      await expect(
        page.locator('a[aria-label="Справка и документация"]').first(),
      ).toBeVisible();
    } finally {
      await context.close();
    }
  });

  test("переключатель темы работает до завершения гидратации", async ({
    browser,
  }) => {
    const context = await browser.newContext({ colorScheme: "light" });

    try {
      const page = await context.newPage();
      // Leave the server-rendered inline theme handler in place, but prevent
      // Next.js client bundles from hydrating React before the click.
      await page.route("**/_next/static/**/*.js*", (route) => route.abort());
      await page.goto("/");

      const darkThemeButton = page.getByRole("button", {
        name: "Темно: темная тема",
      });
      await expect(darkThemeButton).toBeEnabled();
      await darkThemeButton.click();

      await expect(page.locator("html")).toHaveClass(/navy/);
      await expect
        .poll(() =>
          page
            .locator("#main-content > div")
            .evaluate((element) => getComputedStyle(element).backgroundColor),
        )
        .toBe("rgb(9, 9, 22)");
      await expect
        .poll(() =>
          darkThemeButton.evaluate(
            (button) => getComputedStyle(button).backgroundColor,
          ),
        )
        .toBe("rgb(180, 35, 59)");
      expect(
        await page.evaluate(
          () =>
            (window as Window & { __RAISE_UP_PENDING_THEME?: string })
              .__RAISE_UP_PENDING_THEME,
        ),
      ).toBe("navy");
    } finally {
      await context.close();
    }
  });

  test("переключатель темы работает при первом запуске", async ({
    browser,
  }) => {
    const context = await browser.newContext({ colorScheme: "light" });

    try {
      const page = await context.newPage();
      await page.addInitScript(() => {
        localStorage.removeItem("poker-timer");
      });
      await page.goto("/");

      const darkThemeButton = page.getByRole("button", {
        name: "Темно: темная тема",
      });
      await expect(darkThemeButton).toBeEnabled();
      await darkThemeButton.click();
      await expect(page.locator("html")).toHaveClass(/navy/);
      await expect(darkThemeButton).toHaveAttribute("aria-pressed", "true");
      await expect
        .poll(() =>
          page
            .locator("#main-content > div")
            .evaluate((element) => getComputedStyle(element).backgroundColor),
        )
        .toBe("rgb(9, 9, 22)");
      await expect
        .poll(() =>
          page
            .locator("body")
            .evaluate((element) => getComputedStyle(element).backgroundColor),
        )
        .toBe("rgb(9, 9, 22)");

      const lightThemeButton = page.getByRole("button", {
        name: "Светло: светлая тема",
      });
      await lightThemeButton.click();
      await expect(page.locator("html")).toHaveClass(/light/);
      await expect(lightThemeButton).toHaveAttribute("aria-pressed", "true");
      await expect
        .poll(() =>
          page
            .locator("#main-content > div")
            .evaluate((element) => getComputedStyle(element).backgroundColor),
        )
        .toBe("rgb(243, 244, 246)");
      await expect
        .poll(() =>
          page
            .locator("body")
            .evaluate((element) => getComputedStyle(element).backgroundColor),
        )
        .toBe("rgb(255, 255, 255)");
    } finally {
      await context.close();
    }
  });

  test("главная страница показывает девять основных разделов", async ({
    page,
  }) => {
    await page.goto("/");

    const cards = page.locator("main a[href]");
    await expect(cards).toHaveCount(9);

    await expect(page.locator('main a[href="/timer"]')).toBeVisible();
    await expect(page.locator('main a[href="/horse"]')).toBeVisible();
    await expect(page.locator('main a[href="/calculator"]')).toBeVisible();
    await expect(page.locator('main a[href="/color-up"]')).toBeVisible();
    await expect(page.locator('main a[href="/rules"]')).toBeVisible();
    await expect(page.locator('main a[href="/guide"]')).toBeVisible();
    await expect(page.locator('main a[href="/handbook"]')).toBeVisible();
  });

  for (const route of mainRoutes) {
    test(`открывает раздел ${route.path} и возвращает на главную`, async ({
      page,
    }) => {
      await page.goto("/");

      await page.locator(`main a[href="${route.path}"]`).click();
      await expect(page).toHaveURL(new RegExp(`${route.path}/?$`));

      if ("testId" in route) {
        await expect(page.getByTestId(route.testId)).toBeVisible();
      } else {
        await expect(
          page.getByRole("heading", {
            name: route.heading,
            exact: "exactHeading" in route && route.exactHeading,
          }),
        ).toBeVisible();
      }

      const homeLink = page.locator('a[aria-label="На главную"]');
      await expect(homeLink).toBeVisible();
      await homeLink.click();

      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator('main a[href="/timer"]')).toBeVisible();
    });
  }

  test("мастер настройки создаёт и запускает турнир из черновика", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.removeItem("raise-up-tournaments");
    });
    await page.goto("/tournaments");

    await page
      .getByRole("link", { name: /Создать турнир/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/tournaments\/new/);
    await expect(
      page.getByRole("heading", { name: "Создание турнира" }),
    ).toBeVisible();

    await page.getByPlaceholder("Имя игрока").fill("Анна");
    await page.getByRole("button", { name: "+ Добавить игрока" }).click();
    await page.getByPlaceholder("Имя игрока").fill("Борис");
    await page.getByRole("button", { name: "+ Добавить игрока" }).click();

    await page.getByRole("button", { name: "Далее: Блайнды" }).click();
    await page.getByRole("button", { name: "Далее: Ребаи и аддоны" }).click();
    await page.getByRole("button", { name: "Далее: Выплаты" }).click();
    await page.getByRole("button", { name: "Далее: Проверка" }).click();

    await expect(page.getByText("Призовой фонд сейчас").first()).toBeVisible();
    await page.getByRole("button", { name: "Начать турнир" }).click();

    await expect(page).toHaveURL(/\/tournaments\/session\?id=tournament-/);
    await expect(
      page.getByRole("heading", { name: "Новый турнир" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Участники" }),
    ).toBeVisible();
    await expect(page.getByText("Анна")).toBeVisible();
    await expect(page.getByText("Борис")).toBeVisible();
  });

  test("верхняя панель открывает справку и возвращает на главную", async ({
    page,
  }) => {
    await page.goto("/rules");

    const guideLink = page.locator('a[aria-label="Справка и документация"]');
    await expect(guideLink).toBeVisible();
    await guideLink.click();

    await expect(page).toHaveURL(/\/guide\/?$/);
    await expect(
      page.getByRole("heading", { name: /Справка RAISE-UP/ }),
    ).toBeVisible();
    await expect(
      page.locator('a[aria-label="Справка и документация"]'),
    ).toHaveCount(0);

    await page.locator('a[aria-label="На главную"]').click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("ссылки в оглавлении справки ведут к существующим разделам", async ({
    page,
  }) => {
    const sections = [
      { label: "Начало работы", id: "start" },
      { label: "Турнирный таймер", id: "timer" },
      { label: "Пресеты и структуры", id: "structures" },
      { label: "H.O.R.S.E.", id: "horse" },
      { label: "Другие разделы", id: "other" },
      { label: "Контакты", id: "contacts" },
    ];

    await page.goto("/guide");

    const navigation = page.getByRole("navigation", {
      name: "Разделы справки",
    });

    for (const section of sections) {
      const link = navigation.getByRole("link", {
        name: section.label,
        exact: true,
      });

      await expect(link).toHaveAttribute("href", `#${section.id}`);
      await link.click();

      await expect(page).toHaveURL(new RegExp(`#${section.id}$`));
      await expect(page.locator(`#${section.id}`)).toBeVisible();
    }
  });

  for (const route of rulePages) {
    test(`раздел правил открывает ${route.path} и возвращает к списку`, async ({
      page,
    }) => {
      await page.goto("/rules");

      await page.locator(`main a[href="${route.link}"]`).click();
      await expect(page).toHaveURL(new RegExp(`${route.path}/?$`));
      await expect(
        page.getByRole("heading", { name: route.heading }),
      ).toBeVisible();

      await page.getByRole("link", { name: /К списку/ }).click();
      await expect(page).toHaveURL(/\/rules\/?$/);
      await expect(
        page.getByRole("heading", { name: /Правила покера/ }),
      ).toBeVisible();
    });
  }
});
