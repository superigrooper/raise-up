import { expect, test } from "@playwright/test";

test.describe("Справочник игрока", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/handbook");
    await expect(
      page.getByRole("heading", { name: /Справочник игрока/ }),
    ).toBeVisible();
  });

  test("показывает комбинации по умолчанию и переключается на чарты рук", async ({
    page,
  }) => {
    await expect(
      page.getByRole("heading", { name: /Роял-Флэш/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Старшая карта/ }),
    ).toBeVisible();

    await page.getByRole("button", { name: /Чарты рук/ }).click();

    await expect(
      page.getByRole("heading", { name: /Ранняя позиция/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Поздняя позиция/ }),
    ).toBeVisible();
    await expect(page.getByText(/Что играть: AA, KK, QQ/)).toBeVisible();
  });

  test("ищет словарь по русскому названию, английскому термину и описанию", async ({
    page,
  }) => {
    await page.getByRole("button", { name: /Словарь/ }).click();

    const search = page.getByLabel("Поиск по термину или определению");

    await search.fill("рейз");
    await expect(
      page.getByRole("heading", { name: "Рейз", exact: true }),
    ).toBeVisible();

    await search.fill("button");
    await expect(
      page.getByRole("heading", { name: "Баттон", exact: true }),
    ).toBeVisible();

    await search.fill("безубыточного");
    await expect(
      page.getByRole("heading", { name: "Пот-оддсы", exact: true }),
    ).toBeVisible();
  });

  test("фильтрует термины по выбранной категории", async ({ page }) => {
    await page.getByRole("button", { name: /Словарь/ }).click();

    const positionsCategory = page.getByRole("button", {
      name: "Позиции за столом",
    });
    await positionsCategory.click();

    await expect(positionsCategory).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("heading", { name: "Баттон", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Фолд", exact: true }),
    ).toHaveCount(0);
  });

  test("показывает пустую выдачу и сбрасывает поиск и категорию", async ({
    page,
  }) => {
    await page.getByRole("button", { name: /Словарь/ }).click();

    const search = page.getByLabel("Поиск по термину или определению");
    const positionsCategory = page.getByRole("button", {
      name: "Позиции за столом",
    });

    await positionsCategory.click();
    await search.fill("zzzx-no-match");

    await expect(page.getByText("Ничего не найдено")).toBeVisible();
    await page.getByRole("button", { name: "Сбросить поиск" }).click();

    await expect(search).toHaveValue("");
    await expect(
      page.getByRole("button", { name: "Все термины" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("heading", { name: "Фолд", exact: true }),
    ).toBeVisible();
  });
});
