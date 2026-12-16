import { expect, test, type Page } from "@playwright/test";

async function readThemeTokens(page: Page) {
  return page.evaluate(() => {
    const styles = window.getComputedStyle(document.documentElement);

    return {
      appBackground: styles.getPropertyValue("--ru-color-app-bg").trim(),
      surface: styles.getPropertyValue("--ru-color-surface").trim(),
      text: styles.getPropertyValue("--ru-color-text").trim(),
      border: styles.getPropertyValue("--ru-color-border").trim(),
      accent: styles.getPropertyValue("--ru-color-accent").trim(),
      focus: styles.getPropertyValue("--ru-color-focus").trim(),
      success: styles.getPropertyValue("--ru-color-success").trim(),
      warning: styles.getPropertyValue("--ru-color-warning").trim(),
      danger: styles.getPropertyValue("--ru-color-danger").trim(),
      controlRadius: styles.getPropertyValue("--ru-radius-control").trim(),
    };
  });
}

test.describe("Токены дизайн-системы", () => {
  test("светлая тема предоставляет согласованную палитру и размеры", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("button", { name: "Светло: светлая тема", exact: true })
      .click();

    await expect
      .poll(() => page.locator("html").getAttribute("class"))
      .toContain("light");

    await expect.poll(() => readThemeTokens(page)).toEqual({
      appBackground: "#f3f5f7",
      surface: "#ffffff",
      text: "#17212f",
      border: "#d8dee7",
      accent: "#a63d52",
      focus: "#a63d52",
      success: "#047857",
      warning: "#8a4b08",
      danger: "#b4233b",
      controlRadius: "0.5rem",
    });
  });

  test("тёмная тема предоставляет согласованную палитру и размеры", async ({
    page,
  }) => {
    await page.goto("/");
    await page
      .getByRole("button", { name: "Темно: темная тема", exact: true })
      .click();

    await expect
      .poll(() => page.locator("html").getAttribute("class"))
      .toContain("navy");

    await expect.poll(() => readThemeTokens(page)).toEqual({
      appBackground: "#111827",
      surface: "#1f2937",
      text: "#f3f4f6",
      border: "#374151",
      accent: "#a63d52",
      focus: "#f0a3b2",
      success: "#34d399",
      warning: "#fbbf24",
      danger: "#fda4af",
      controlRadius: "0.5rem",
    });
  });
});
