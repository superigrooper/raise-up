import { expect, type Page, test } from "@playwright/test";

test.describe("Сохранённые списки игроков", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => {
      localStorage.removeItem("raise-up-tournaments");
      localStorage.removeItem("raise-up-saved-player-lists-v1");
    });
  });

  async function addPlayer(page: Page, name: string) {
    await page.getByLabel("Имя нового игрока").fill(name);
    await page.getByRole("button", { name: "+ Добавить игрока" }).click();
  }

  test("сохраняет состав и загружает его в новый черновик турнира", async ({
    page,
  }) => {
    await page.goto("/tournaments/new");
    await addPlayer(page, "Анна");
    await addPlayer(page, "Борис");

    await page
      .getByRole("button", { name: "Сохранить список игроков" })
      .click();
    await page.getByLabel("Название списка игроков").fill("Пятничная игра");
    await page
      .getByRole("button", { name: "Сохранить список", exact: true })
      .click();

    const savedCard = page.getByTestId("saved-player-list-card");
    await expect(savedCard).toHaveCount(1);
    await expect(savedCard).toContainText("Пятничная игра");
    await expect(savedCard).toContainText("Анна · Борис");

    await page.goto("/tournaments/new");
    await page
      .getByRole("button", { name: "Загрузить «Пятничная игра»" })
      .click();

    await expect(page.getByLabel("Имя игрока 1")).toHaveValue("Анна");
    await expect(page.getByLabel("Имя игрока 2")).toHaveValue("Борис");
    await expect(
      page.getByText(
        "Загружен список «Пятничная игра». Текущий состав заменён.",
      ),
    ).toBeVisible();
  });

  test("контраст действий в тёмной теме", async ({ page }) => {
    await page.goto("/tournaments/new");
    await page.getByRole("button", { name: "Темно: темная тема" }).click();

    const addPlayerButton = page.getByRole("button", {
      name: /Добавить игрока/,
    });
    await expect(addPlayerButton).toHaveCSS("color", "rgb(203, 213, 225)");
    await expect(addPlayerButton).toHaveCSS(
      "background-color",
      "rgb(39, 52, 73)",
    );
    await page.getByLabel("Имя нового игрока").fill("Анна");
    await expect(addPlayerButton).toHaveCSS("color", "rgb(17, 24, 39)");
    await expect(addPlayerButton).toHaveCSS(
      "background-color",
      "rgb(134, 170, 168)",
    );
    await addPlayerButton.click();

    await page
      .getByRole("button", { name: "Сохранить список игроков" })
      .click();
    await page.getByLabel("Название списка игроков").fill("Контроль контраста");

    const saveListButton = page.getByRole("button", {
      name: "Сохранить список",
      exact: true,
    });
    await expect(saveListButton).toHaveCSS("color", "rgb(17, 24, 39)");
    await saveListButton.click();

    const loadListButton = page.getByRole("button", {
      name: "Загрузить «Контроль контраста»",
    });
    await expect(loadListButton).toHaveCSS("color", "rgb(17, 24, 39)");
    await expect(loadListButton).toHaveCSS(
      "background-color",
      "rgb(134, 170, 168)",
    );

    const deleteListButton = page.getByRole("button", {
      name: "Удалить «Контроль контраста»",
    });
    await expect(deleteListButton).toHaveCSS(
      "color",
      "rgb(253, 164, 175)",
    );

    const backLink = page.getByRole("link", { name: /К списку турниров/ });
    await backLink.hover();
    await expect(backLink).toHaveCSS("color", "rgb(134, 170, 168)");
  });

  test("позволяет переименовать, отредактировать и удалить сохранённый состав", async ({
    page,
  }) => {
    await page.goto("/tournaments/new");
    await addPlayer(page, "Анна");
    await addPlayer(page, "Борис");

    await page
      .getByRole("button", { name: "Сохранить список игроков" })
      .click();
    await page.getByLabel("Название списка игроков").fill("Пятничная игра");
    await page
      .getByRole("button", { name: "Сохранить список", exact: true })
      .click();

    await page
      .getByRole("button", { name: "Редактировать «Пятничная игра»" })
      .click();
    await page
      .getByLabel("Название списка игроков для редактирования")
      .fill("Вечер пятницы");
    await page.getByLabel("Имя игрока в списке 1").fill("Анна Маркова");
    await page.getByRole("button", { name: "Сохранить изменения" }).click();

    const savedCard = page.getByTestId("saved-player-list-card");
    await expect(savedCard).toContainText("Вечер пятницы");
    await expect(savedCard).toContainText("Анна Маркова · Борис");

    await page.getByRole("button", { name: "Удалить «Вечер пятницы»" }).click();
    const dialog = page.getByRole("dialog", {
      name: "Удалить список «Вечер пятницы»?",
    });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Удалить" }).click();
    await expect(page.getByTestId("saved-player-list-card")).toHaveCount(0);
  });
});
