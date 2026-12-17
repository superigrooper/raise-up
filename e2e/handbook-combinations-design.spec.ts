import { expect, test } from "@playwright/test";

const combinations = [
  { path: "/handbook/high-card", title: "Старшая карта (High Card)" },
  { path: "/handbook/one-pair", title: "Пара (One Pair)" },
  { path: "/handbook/two-pair", title: "Две пары (Two Pair)" },
  {
    path: "/handbook/three-of-a-kind",
    title: "Тройка, Сет и Трипс в покере: В чем разница?",
  },
  { path: "/handbook/straight", title: "Стрит (Straight)" },
  { path: "/handbook/flush", title: "Флеш (Flush)" },
  { path: "/handbook/full-house", title: "Фулл-Хаус (Full House)" },
  { path: "/handbook/four-of-a-kind", title: "Каре (Four of a Kind)" },
  { path: "/handbook/straight-flush", title: "Стрит-Флеш (Straight Flush)" },
  {
    path: "/handbook/royal-flush",
    title: "Роял-Флеш (Royal Flush): Сильнейшая рука",
  },
] as const;

const themes = [
  { label: "светлой", button: "Светло: светлая тема" },
  { label: "тёмной", button: "Темно: темная тема" },
] as const;

for (const theme of themes) {
  test.describe(`Страницы комбинаций в ${theme.label} теме`, () => {
    for (const combination of combinations) {
      test(`${combination.title} использует токены и не переполняет экран`, async ({
        page,
      }) => {
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.goto(combination.path);
        await page.getByRole("button", { name: theme.button }).click();

        const heading = page.getByRole("heading", {
          name: combination.title,
          exact: true,
          level: 1,
        });
        await expect(heading).toBeVisible();

        const article = page.locator("article").first();
        await expect(article).toBeVisible();

        const tokenColors = await article.evaluate((element) => {
          const container = element.parentElement;
          if (!container) throw new Error("Missing article surface");

          const resolveToken = (
            token: string,
            property: "color" | "backgroundColor",
          ) => {
            const probe = document.createElement("span");
            probe.style[property] = `var(${token})`;
            container.append(probe);
            const value = getComputedStyle(probe)[property];
            probe.remove();
            return value;
          };

          return {
            articleText: getComputedStyle(element).color,
            expectedText: resolveToken("--ru-color-text-muted", "color"),
            surface: getComputedStyle(container).backgroundColor,
            expectedSurface: resolveToken(
              "--ru-color-surface",
              "backgroundColor",
            ),
          };
        });

        expect(tokenColors.articleText).toBe(tokenColors.expectedText);
        expect(tokenColors.surface).toBe(tokenColors.expectedSurface);

        const legacyClasses = await article
          .locator("[class]")
          .evaluateAll((elements) =>
            elements
              .flatMap((element) =>
                (element.getAttribute("class") ?? "").split(/\s+/),
              )
              .filter((className) =>
                /(?:^|:)(?:bg|text|border|divide)-(?:white|gray|slate|red|rose|pink|purple|violet|indigo|blue|sky|cyan|teal|emerald|green|lime|yellow|amber|orange)(?:-|\/|$)|(?:^|:)navy:|#e94560/i.test(
                  className,
                ),
              ),
          );
        expect(legacyClasses).toEqual([]);

        const backLink = page.getByRole("link", { name: /К списку/ });
        await expect(backLink).toBeVisible();
        await backLink.hover();

        for (const width of [320, 768, 1280]) {
          await page.setViewportSize({ width, height: 1000 });
          const hasHorizontalOverflow = await page.evaluate(
            () =>
              document.documentElement.scrollWidth >
              document.documentElement.clientWidth,
          );
          expect(hasHorizontalOverflow).toBe(false);
        }
      });
    }
  });
}
