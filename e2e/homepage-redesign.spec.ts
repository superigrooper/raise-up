import { expect, test } from "@playwright/test";

test.describe("Главная страница — компоновка", () => {
  test("разделяет игровые режимы и дополнительные разделы", async ({
    page,
  }) => {
    await page.goto("/");

    const primary = page.getByTestId("home-primary-navigation");
    const secondary = page.getByTestId("home-secondary-navigation");

    await expect(
      page.getByRole("heading", { name: "Панель управления" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Игровые режимы" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Дополнительные разделы" }),
    ).toBeVisible();

    await expect(primary.locator("a[href]")).toHaveCount(3);
    await expect(secondary.locator("a[href]")).toHaveCount(4);
    await expect(
      primary.locator('a[href="/tournaments"]'),
    ).toContainText("Основной сценарий");
    await expect(primary.locator('a[href="/timer"]')).toBeVisible();
    await expect(primary.locator('a[href="/horse"]')).toBeVisible();

    for (const route of ["/tools", "/info", "/backup", "/contacts"]) {
      await expect(secondary.locator('a[href="' + route + '"]')).toBeVisible();
    }
  });

  test("сохраняет доступность и не создаёт горизонтальную прокрутку", async ({
    page,
  }) => {
    await page.goto("/");

    for (const viewport of [
      { width: 320, height: 800 },
      { width: 768, height: 1024 },
      { width: 1280, height: 900 },
    ]) {
      await page.setViewportSize(viewport);

      await expect(page.getByTestId("home-primary-navigation")).toBeVisible();
      await expect(page.getByTestId("home-secondary-navigation")).toBeVisible();
      await expect(page.getByTestId("app-brand-link")).toBeVisible();

      const hasHorizontalOverflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(hasHorizontalOverflow).toBe(false);
    }
  });
});
