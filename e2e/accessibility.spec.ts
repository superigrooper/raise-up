import { expect, type Page, test } from "@playwright/test";

const headingRoutes = [
  "/",
  "/timer",
  "/horse",
  "/handbook",
  "/guide",
  "/rules",
  "/rules/horse",
  "/rules/holdem",
  "/rules/omaha",
  "/rules/stud",
] as const;

async function expectNamedFormControls(page: Page) {
  const controls = page.locator('input:not([type="hidden"]), select, textarea');
  const count = await controls.count();

  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count; index += 1) {
    await expect(controls.nth(index)).toHaveAccessibleName(/.+/);
  }
}

async function expectNamedInteractiveElements(page: Page) {
  const controls = page.locator("a[href], button");
  const count = await controls.count();

  for (let index = 0; index < count; index += 1) {
    await expect(controls.nth(index)).toHaveAccessibleName(/.+/);
  }
}

test.describe("Доступность интерфейса", () => {
  test("ссылка пропуска к содержимому доступна с клавиатуры и имеет видимый фокус", async ({
    page,
  }) => {
    await page.goto("/handbook");
    await page.keyboard.press("Tab");

    const skipLink = page.getByRole("link", {
      name: "Перейти к содержимому",
    });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();

    const focusStyle = await skipLink.evaluate((element) => {
      const style = window.getComputedStyle(element);
      return {
        outlineStyle: style.outlineStyle,
        outlineWidth: Number.parseFloat(style.outlineWidth),
      };
    });

    expect(focusStyle.outlineStyle).not.toBe("none");
    expect(focusStyle.outlineWidth).toBeGreaterThanOrEqual(2);

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("основные страницы имеют один главный заголовок", async ({ page }) => {
    for (const route of headingRoutes) {
      await page.goto(route);
      await expect(page.locator("h1")).toHaveCount(1);
    }
  });

  test("переключатель темы имеет понятное имя и работает с клавиатуры на мобильном экране", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/handbook");

    const themeGroup = page.getByRole("group", { name: "Выбор темы" });
    const darkTheme = themeGroup.getByRole("button", {
      name: "Темная тема",
    });
    const lightTheme = themeGroup.getByRole("button", {
      name: "Светлая тема",
    });

    await expect(darkTheme).toBeVisible();
    await expect(lightTheme).toBeVisible();

    await darkTheme.focus();
    await page.keyboard.press("Space");
    await expect(darkTheme).toHaveAttribute("aria-pressed", "true");
    await expect(lightTheme).toHaveAttribute("aria-pressed", "false");
  });

  test("поля настроек классического таймера имеют доступные названия", async ({
    page,
  }) => {
    await page.goto("/timer");
    await page.getByRole("button", { name: /Настройки/ }).click();

    await expectNamedFormControls(page);
    await expect(
      page.getByRole("button", {
        name: "Уменьшить значение поля Стартовый ББ",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: "Увеличить значение поля Стартовый ББ",
      }),
    ).toBeVisible();
  });

  test("поля H.O.R.S.E. и редактора структуры имеют доступные названия", async ({
    page,
  }) => {
    await page.goto("/horse");
    await expect(
      page.getByRole("heading", { name: "H.O.R.S.E.", exact: true }),
    ).toBeVisible();
    await expectNamedFormControls(page);

    await page.getByRole("button", { name: "Фиксированный шаг" }).click();
    await expectNamedFormControls(page);
    await expect(
      page.getByRole("spinbutton", { name: "Шаг Small Bet" }),
    ).toBeVisible();
  });

  test("поиск словаря имеет связанное текстовое название", async ({ page }) => {
    await page.goto("/handbook");
    await page.getByRole("button", { name: /Словарь/ }).click();

    await expectNamedFormControls(page);
    await expect(
      page.getByRole("searchbox", {
        name: "Поиск по термину или определению",
      }),
    ).toBeVisible();
  });

  test("ссылки и кнопки основных разделов имеют доступные названия", async ({
    page,
  }) => {
    for (const route of [
      "/",
      "/timer",
      "/horse",
      "/handbook",
      "/guide",
      "/rules",
      "/rules/horse",
      "/rules/holdem",
    ]) {
      await page.goto(route);
      await expectNamedInteractiveElements(page);
    }
  });

  test("кнопка следующего уровня имеет полное доступное название", async ({
    page,
  }) => {
    await page.goto("/timer");

    const nextLevelButton = page.getByRole("button", {
      name: "След. Ур.",
      exact: true,
    });
    await expect(nextLevelButton).toBeVisible();
    await expect(nextLevelButton).toHaveAttribute(
      "aria-description",
      "Переходит к следующему уровню ставок",
    );
  });
});
