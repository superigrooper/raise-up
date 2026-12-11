import { expect, test } from "@playwright/test";

const disciplines = [
  "Fixed Limit Hold’em",
  "Fixed Limit Omaha Hi-Lo",
  "Razz",
  "Seven Card Stud",
  "Stud Hi-Lo 8-or-Better",
];

test.describe("Самостоятельный режим H.O.R.S.E.", () => {
  test("проходит H → O → R → S → E, запускает перерыв и продолжает со следующего уровня", async ({
    page,
  }) => {
    await page.goto("/horse");
    await expect(
      page.getByRole("heading", { name: disciplines[0], exact: true }),
    ).toBeVisible();

    await page.getByLabel("Игроков за столом").fill("2");
    await page.getByLabel("Перерыв каждые N уровней").fill("1");
    await page.getByRole("button", { name: "Начать турнир" }).click();

    for (const [index, discipline] of disciplines.entries()) {
      await expect(
        page.getByRole("heading", { name: discipline, exact: true }),
      ).toBeVisible();

      if (index >= 2) {
        await expect(
          page.getByText("Bring-in: 1", { exact: true }),
        ).toBeVisible();
      } else {
        await expect(page.getByText(/Bring-in:/)).toHaveCount(0);
      }

      await page.getByRole("button", { name: /Раздача завершена/ }).click();
      await page.getByRole("button", { name: /Раздача завершена/ }).click();

      const progress = page.getByRole("progressbar", {
        name: "Прогресс раздач текущей дисциплины",
      });
      await expect(progress).toHaveAttribute("aria-valuenow", "2");
      await expect(progress).toHaveAttribute("aria-valuemax", "2");

      await page
        .getByRole("button", {
          name:
            index === disciplines.length - 1
              ? "Начать перерыв"
              : "Следующая дисциплина",
        })
        .click();
    }

    await expect(
      page.getByRole("heading", { name: "Перерыв после уровня 1" }),
    ).toBeVisible();
    await expect(page.getByRole("timer")).toHaveText(/^\d{2}:\d{2}$/);
    await page.getByRole("button", { name: "Продолжить турнир" }).click();

    await expect(
      page.getByRole("heading", { name: disciplines[0], exact: true }),
    ).toBeVisible();
    await expect(page.getByText("5 / 10", { exact: true })).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole("heading", { name: disciplines[0], exact: true }),
    ).toBeVisible();
    await expect(page.getByText("5 / 10", { exact: true })).toBeVisible();
  });

  test("смена пресета после начала турнира требует подтверждения и сбрасывает прогресс", async ({
    page,
  }) => {
    await page.goto("/horse");
    await expect(
      page.getByRole("heading", { name: disciplines[0], exact: true }),
    ).toBeVisible();

    const presetSelect = page.getByLabel("Пресет H.O.R.S.E.");
    await presetSelect.selectOption("turbo");
    await expect(page.getByText("10 / 20", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Начать турнир" }).click();
    await page.getByRole("button", { name: /Раздача завершена/ }).click();

    await presetSelect.selectOption("hyper");
    const confirmation = page.getByRole("alertdialog");
    await expect(
      confirmation.getByRole("heading", { name: "Сменить пресет?" }),
    ).toBeVisible();
    await confirmation
      .getByRole("button", { name: "Сменить и сбросить" })
      .click();

    await expect(
      page.getByRole("heading", { name: disciplines[0], exact: true }),
    ).toBeVisible();
    await expect(page.getByText("50 / 100", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Начать турнир" }),
    ).toBeVisible();

    const progress = page.getByRole("progressbar", {
      name: "Прогресс раздач текущей дисциплины",
    });
    await expect(progress).toHaveAttribute("aria-valuenow", "0");
    await expect(progress).toHaveAttribute("aria-valuemax", "4");
  });
});
