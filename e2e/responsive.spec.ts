import { expect, type Locator, type Page, test } from "@playwright/test";

const viewports = [
  { name: "мобильном экране 320 px", width: 320, height: 800 },
  { name: "планшете 768 px", width: 768, height: 1024 },
  { name: "десктопе 1280 px", width: 1280, height: 900 },
] as const;

const routes = [
  { path: "/", ready: 'main a[href="/timer"]' },
  { path: "/timer", ready: '[data-testid="timer-level"]' },
  { path: "/registration", ready: "h1" },
  { path: "/horse", ready: "h1" },
  { path: "/handbook", ready: "h1" },
  { path: "/guide", ready: "h1" },
  { path: "/rules", ready: "h1" },
  { path: "/rules/horse", ready: "h1" },
  { path: "/rules/holdem", ready: "h1" },
] as const;

async function expectNoHorizontalOverflow(page: Page, route: string) {
  const dimensions = await page.evaluate(() => ({
    viewportWidth: document.documentElement.clientWidth,
    documentWidth: Math.max(
      document.documentElement.scrollWidth,
      document.body.scrollWidth,
    ),
  }));

  expect(
    dimensions.documentWidth,
    `Горизонтальное переполнение на странице ${route}: документ ${dimensions.documentWidth}px, окно ${dimensions.viewportWidth}px`,
  ).toBeLessThanOrEqual(dimensions.viewportWidth + 1);
}

async function expectInsideViewport(locator: Locator, viewportWidth: number) {
  const bounds = await locator.boundingBox();

  if (!bounds) {
    throw new Error("Элемент должен иметь видимую область");
  }

  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewportWidth + 1);
}

test.describe("Адаптивность интерфейса", () => {
  for (const viewport of viewports) {
    test(`основные страницы не переполняют ширину на ${viewport.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      for (const route of routes) {
        await page.goto(route.path);
        await expect(page.locator(route.ready).first()).toBeVisible();
        await expectNoHorizontalOverflow(page, route.path);
      }
    });

    test(`основные элементы управления доступны на ${viewport.name}`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      await page.goto("/handbook");
      const homeLink = page.locator('a[aria-label="На главную"]');
      const guideLink = page.locator('a[aria-label="Справка и документация"]');
      const installButton = page.getByRole("button", {
        name: /Как установить RAISE-UP|Установить RAISE-UP/,
      });

      await expect(installButton).toBeVisible();
      await expectInsideViewport(installButton, viewport.width);
      await expect(homeLink).toBeVisible();
      await expect(guideLink).toBeVisible();
      await expectInsideViewport(homeLink, viewport.width);
      await expectInsideViewport(guideLink, viewport.width);

      await page.goto("/");
      const mainCards = page.locator("main a[href]");
      await expect(mainCards).toHaveCount(7);
      for (let index = 0; index < 7; index += 1) {
        await expectInsideViewport(mainCards.nth(index), viewport.width);
      }

      await page.goto("/timer");
      const startButton = page.getByRole("button", {
        name: "Старт",
        exact: true,
      });
      const previousLevelButton = page.getByRole("button", {
        name: "Предыдущий уровень",
      });
      const nextLevelButton = page.getByRole("button", {
        name: "След. Ур.",
        exact: true,
      });
      const fullscreenButton = page.getByRole("button", {
        name: "Перейти в полноэкранный режим",
      });

      await expect(startButton).toBeVisible();
      await expect(previousLevelButton).toBeVisible();
      await expect(nextLevelButton).toBeVisible();
      await expect(fullscreenButton).toBeVisible();
      await expectInsideViewport(startButton, viewport.width);
      await expectInsideViewport(previousLevelButton, viewport.width);
      await expectInsideViewport(nextLevelButton, viewport.width);
      await expectInsideViewport(fullscreenButton, viewport.width);

      await startButton.click();
      const pauseButton = page.getByRole("button", {
        name: "Пауза",
        exact: true,
      });
      await expect(pauseButton).toBeVisible();
      await expectInsideViewport(pauseButton, viewport.width);
      await pauseButton.click();

      await page.goto("/horse");
      const startTournamentButton = page.getByRole("button", {
        name: "Начать турнир",
        exact: true,
      });
      await expect(startTournamentButton).toBeVisible();
      await expectInsideViewport(startTournamentButton, viewport.width);

      const playerCount = page.getByRole("spinbutton", {
        name: "Игроков за столом",
      });
      await expect(playerCount).toBeVisible();
      await expectInsideViewport(playerCount, viewport.width);

      await page.goto("/handbook");
      const sectionTabs = [
        page.getByRole("button", { name: "Основы покера", exact: true }),
        page.getByRole("button", { name: "Кэш-игра", exact: true }),
        page.getByRole("button", { name: "Турниры", exact: true }),
      ];

      for (const tab of sectionTabs) {
        await expect(tab).toBeVisible();
        await expectInsideViewport(tab, viewport.width);
      }

      const basicsTabs = [
        page.getByRole("button", { name: "Понятия и математика", exact: true }),
        page.getByRole("button", { name: "Комбинации", exact: true }),
        page.getByRole("button", { name: "Чарты стартовых рук", exact: true }),
      ];

      for (const tab of basicsTabs) {
        await expect(tab).toBeVisible();
        await expectInsideViewport(tab, viewport.width);
      }

      const dictionarySearch = page.getByRole("searchbox", {
        name: "Поиск по термину или определению",
      });
      await expect(dictionarySearch).toBeVisible();
      await expectInsideViewport(dictionarySearch, viewport.width);
    });
  }
});
