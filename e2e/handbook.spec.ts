import { expect, test } from "@playwright/test";

test.describe("Справочник игрока", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/handbook");
    await expect(
      page.getByRole("heading", { name: /Справочник игрока/ }),
    ).toBeVisible();
  });

  test("раздел Основы содержит понятия и комбинации без чартов стартовых рук", async ({
    page,
  }) => {
    await expect(
      page.getByRole("heading", { name: "Основы покера", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Пот-оддсы", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Понятия и математика" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("button", { name: "Чарты стартовых рук" }),
    ).toHaveCount(0);

    await page.getByRole("button", { name: "Комбинации" }).click();
    await expect(
      page.getByRole("heading", { name: /Роял-Флэш/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Чарты стартовых рук" }),
    ).toHaveCount(0);
  });

  test("ищет в основных понятиях по русскому названию, английскому термину и описанию", async ({
    page,
  }) => {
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

  test("фильтрует основные понятия по выбранной категории", async ({
    page,
  }) => {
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

  test("раздел Кэш-игра объясняет денежную механику и рейк", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Кэш-игра", exact: true }).click();

    await expect(
      page.getByRole("heading", {
        name: "Кэш-игра",
        exact: true,
        level: 2,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Бай-ин в кэш-игре", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Рейк", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Стреддл", exact: true }),
    ).toBeVisible();
  });

  test("раздел Турниры подробно раскрывает входы, M и ICM", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "Турниры", exact: true }).click();

    await expect(
      page.getByRole("heading", { name: "Турниры", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Бай-ин турнира", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Ребай", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Ре-энтри", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Аддон", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Число M", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "ICM", exact: true }),
    ).toBeVisible();

    await expect(
      page.getByText(/не учитывает разницу в навыках игроков/),
    ).toBeVisible();
    await expect(page.getByText(/жёлтая зона — 10 ≤ M < 20/i)).toBeVisible();
    const effectiveMTerm = page.getByRole("heading", {
      name: "Эффективное M",
      exact: true,
    });
    await expect(effectiveMTerm).toBeVisible();
    const effectiveMCard = effectiveMTerm.locator("xpath=ancestor::article[1]");
    await expect(effectiveMCard).toContainText("число игроков за столом / 9");
    await expect(
      page.getByText(/короткий стек относительно поля/),
    ).toBeVisible();
  });

  test("сбрасывает пустой поиск и выбранную категорию", async ({ page }) => {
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
      page.getByRole("button", { name: "Все темы" }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("heading", { name: "Фолд", exact: true }),
    ).toBeVisible();
  });
});
