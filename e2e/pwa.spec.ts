import { expect, test } from "@playwright/test";

test.describe("PWA resources", () => {
  test("serves a valid app manifest and install icons", async ({ request }) => {
    const manifestResponse = await request.get("/manifest.webmanifest");

    expect(manifestResponse.ok()).toBeTruthy();
    expect(manifestResponse.headers()["content-type"] ?? "").toContain(
      "application/manifest+json",
    );

    const manifest = await manifestResponse.json();
    expect(manifest.name).toContain("RAISE-UP");
    expect(manifest.short_name).toBe("RAISE-UP");
    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.prefer_related_applications).not.toBe(true);
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: "/icons/icon-192.png",
          sizes: "192x192",
          type: "image/png",
        }),
        expect.objectContaining({
          src: "/icons/icon-512.svg",
          sizes: "512x512",
          type: "image/svg+xml",
        }),
      ]),
    );

    const pngIcon = await request.get("/icons/icon-192.png");
    const pngIconBytes = await pngIcon.body();
    expect(pngIcon.ok()).toBeTruthy();
    expect(pngIconBytes.subarray(0, 8).toString("hex")).toBe(
      "89504e470d0a1a0a",
    );
    expect(pngIconBytes.readUInt32BE(16)).toBe(192);
    expect(pngIconBytes.readUInt32BE(20)).toBe(192);

    for (const icon of manifest.icons) {
      const iconResponse = await request.get(icon.src);
      expect(iconResponse.ok()).toBeTruthy();
    }
  });

  test("serves the offline fallback and service worker", async ({
    request,
  }) => {
    const [offlineResponse, serviceWorkerResponse, appleIconResponse] =
      await Promise.all([
        request.get("/offline.html"),
        request.get("/sw.js"),
        request.get("/icons/apple-touch-icon.png"),
      ]);

    expect(offlineResponse.ok()).toBeTruthy();
    expect(serviceWorkerResponse.ok()).toBeTruthy();
    expect(appleIconResponse.ok()).toBeTruthy();
    expect(appleIconResponse.headers()["content-type"] ?? "").toContain(
      "image/png",
    );
    expect(await serviceWorkerResponse.text()).toContain("raise-up-pwa-");
  });
});

test.describe("PWA installation controls", () => {
  test("captures an install event before React hydration", async ({ page }) => {
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        const event = new Event("beforeinstallprompt", { cancelable: true });
        Object.defineProperties(event, {
          prompt: { value: async () => undefined },
          userChoice: {
            value: Promise.resolve({ outcome: "dismissed", platform: "web" }),
          },
        });
        window.dispatchEvent(event);
      });
    });

    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "Установить" }),
    ).toBeVisible();
  });

  test("shows manual installation help when no prompt event is available", async ({
    page,
  }) => {
    await page.goto("/");
    const installButton = page.getByRole("button", { name: "Как установить" });

    await expect(installButton).toBeVisible();
    await installButton.click();
    await expect(
      page.getByRole("dialog", { name: "Как установить RAISE-UP" }),
    ).toBeVisible();
  });

  test("centers mobile help and anchors desktop help below the install button", async ({
    page,
  }) => {
    for (const width of [320, 767, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");

      const installButton = page.getByRole("button", {
        name: "Как установить",
      });
      await installButton.click();

      const dialog = page.getByRole("dialog", {
        name: "Как установить RAISE-UP",
      });
      await expect(dialog).toBeVisible();

      const [dialogBounds, buttonBounds] = await Promise.all([
        dialog.boundingBox(),
        installButton.boundingBox(),
      ]);

      expect(dialogBounds).not.toBeNull();
      expect(buttonBounds).not.toBeNull();
      if (!dialogBounds || !buttonBounds) {
        throw new Error("Окно подсказки и кнопка должны иметь размеры");
      }

      expect(dialogBounds.x).toBeGreaterThanOrEqual(0);
      expect(dialogBounds.x + dialogBounds.width).toBeLessThanOrEqual(width);

      if (width < 768) {
        expect(
          Math.abs(dialogBounds.x + dialogBounds.width / 2 - width / 2),
        ).toBeLessThanOrEqual(1);
      } else {
        expect(
          Math.abs(
            dialogBounds.x +
              dialogBounds.width -
              (buttonBounds.x + buttonBounds.width),
          ),
        ).toBeLessThanOrEqual(1);
        expect(
          Math.abs(
            dialogBounds.y - (buttonBounds.y + buttonBounds.height + 8),
          ),
        ).toBeLessThanOrEqual(1);
      }
    }
  });
});
