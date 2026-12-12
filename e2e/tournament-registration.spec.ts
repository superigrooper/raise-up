import { expect, test } from "@playwright/test";

test.describe("Регистрация турнира и призовой фонд", () => {
  test("учитывает бай-ин, несколько ребаев и аддон, сохраняет регистрацию", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.removeItem("raise-up-tournament-registration-v1");
    });
    await page.goto("/registration");

    await expect(
      page.getByRole("heading", { name: "Регистрация турнира" }),
    ).toBeVisible();

    await page.getByLabel("Бай-ин", { exact: true }).fill("100");
    await page.getByLabel("Ребай", { exact: true }).fill("50");
    await page.getByLabel("Аддон", { exact: true }).fill("25");

    const addPlayerButton = page.getByRole("button", {
      name: /Добавить игрока/,
    });
    for (let index = 0; index < 5; index += 1) {
      await addPlayerButton.click();
    }

    await page.getByRole("textbox", { name: "Имя игрока 1" }).fill("Анна");
    await page.getByRole("button", { name: "Добавить ребай Анна" }).click();
    await page.getByRole("button", { name: "Добавить ребай Анна" }).click();
    await page.getByRole("button", { name: "Добавить аддон Анна" }).click();

    await expect(page.getByText("225 ₽", { exact: true })).toBeVisible();
    await expect(page.getByText("625 ₽", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Доля, %")).toHaveCount(2);
    await expect(page.getByLabel("Доля, %").nth(0)).toHaveValue("70");
    await expect(page.getByLabel("Доля, %").nth(1)).toHaveValue("30");
    await expect(page.getByText("438 ₽", { exact: true })).toBeVisible();
    await expect(page.getByText("187 ₽", { exact: true })).toBeVisible();

    await page.reload();

    await expect(
      page.getByRole("textbox", { name: "Имя игрока 1" }),
    ).toHaveValue("Анна");
    await expect(page.getByText("625 ₽", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Доля, %").nth(0)).toHaveValue("70");
  });

  test("позволяет вручную менять доли и число призовых мест", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.removeItem("raise-up-tournament-registration-v1");
    });
    await page.goto("/registration");

    const addPlayerButton = page.getByRole("button", {
      name: /Добавить игрока/,
    });
    for (let index = 0; index < 5; index += 1) {
      await addPlayerButton.click();
    }

    const shares = page.getByLabel("Доля, %");
    await shares.nth(0).fill("60");
    await shares.nth(1).fill("40");

    await expect(
      page.getByText("Распределено: 100% из 100%"),
    ).toBeVisible();

    await page.getByRole("button", { name: "Добавить призовое место" }).click();
    await expect(page.getByLabel("Доля, %")).toHaveCount(3);
    await expect(page.getByLabel("Доля, %").nth(2)).toHaveValue("0");
    await expect(
      page.getByText("Распределено: 100% из 100%"),
    ).toBeVisible();
  });

  test("автоматическая сетка оставляет одно призовое место при четырёх игроках", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.removeItem("raise-up-tournament-registration-v1");
    });
    await page.goto("/registration");

    const addPlayerButton = page.getByRole("button", {
      name: /Добавить игрока/,
    });
    for (let index = 0; index < 4; index += 1) {
      await addPlayerButton.click();
    }

    await expect(page.getByLabel("Доля, %")).toHaveCount(1);
    await expect(page.getByLabel("Доля, %").first()).toHaveValue("100");
  });
});
