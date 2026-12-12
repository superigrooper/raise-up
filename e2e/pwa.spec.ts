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
