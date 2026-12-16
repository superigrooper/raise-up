import { expect, test } from "@playwright/test";

test.describe("Color-up", () => {
  test("calculates exchanges and displays chip-race remainders", async ({
    page,
  }) => {
    await page.goto("/color-up");

    await expect(
      page.getByRole("heading", { name: "Убрать мелкие фишки" }),
    ).toBeVisible();

    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 5 у игрока 1",
        exact: true,
      })
      .fill("3");
    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 25 у игрока 1",
        exact: true,
      })
      .fill("2");
    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 100 у игрока 1",
        exact: true,
      })
      .fill("1");

    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 5 у игрока 2",
        exact: true,
      })
      .fill("7");
    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 25 у игрока 2",
        exact: true,
      })
      .fill("3");
    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 100 у игрока 2",
        exact: true,
      })
      .fill("2");
    await page
      .getByRole("spinbutton", {
        name: "Количество фишек 500 у игрока 2",
        exact: true,
      })
      .fill("1");

    await expect(page.getByTestId("color-up-new-chips-player-1")).toHaveText(
      "0",
    );
    await expect(page.getByTestId("color-up-new-chips-player-2")).toHaveText(
      "1",
    );
    await expect(page.getByTestId("color-up-total-race-remainder")).toHaveText(
      "75",
    );
  });

  test("supports changing the denomination to remove", async ({ page }) => {
    await page.goto("/color-up");
    const targetSelect = page.getByLabel("Самый маленький остающийся номинал");
    await targetSelect.selectOption("500");

    await expect(page.getByText("Все мелкие номиналы")).toBeVisible();
    const removedDenomination = page.getByRole("columnheader", {
      name: "100",
    });
    await expect(removedDenomination).toHaveClass(/text-gray-900/);
    await expect(removedDenomination).toHaveClass(/underline/);
    await expect(removedDenomination).toHaveClass(/decoration-dotted/);
  });

  test("updates the selected denomination when the smallest one is removed", async ({
    page,
  }) => {
    await page.goto("/color-up");
    const targetSelect = page.getByLabel("Самый маленький остающийся номинал");
    await targetSelect.selectOption("25");
    await page
      .getByRole("button", { name: "Удалить номинал 5", exact: true })
      .click();

    await expect(targetSelect).toHaveValue("100");
  });
});
