/* RAISE-UP offline support. Bump CACHE_NAME when cache behavior changes. */
const CACHE_PREFIX = "raise-up-pwa-";
const CACHE_NAME = CACHE_PREFIX + "v2";
const APP_ROUTES = [
  "/",
  "/timer",
  "/horse",
  "/handbook",
  "/rules",
  "/guide",
  "/calculator",
];
const STATIC_PREFIX = "/_next/static/";

function makeCacheableHtml(html, response) {
  const headers = new Headers(response.headers);
  headers.delete("vary");
  headers.delete("set-cookie");
  headers.delete("content-encoding");
  headers.delete("content-length");
  headers.set("cache-control", "no-cache");

  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function getLocalStaticPath(rawUrl, baseUrl) {
  try {
    const url = new URL(rawUrl, baseUrl);
    if (url.origin !== self.location.origin) return null;
    if (!url.pathname.startsWith(STATIC_PREFIX)) return null;
    return url.pathname + url.search;
  } catch {
    return null;
  }
}

async function cacheStaticAsset(cache, rawUrl, visited) {
  const url = new URL(rawUrl, self.location.origin);
  const cacheKey = url.pathname + url.search;
  if (visited.has(cacheKey)) return;
  visited.add(cacheKey);

  try {
    const response = await fetch(url.href, { cache: "reload" });
    if (!response.ok) return;

    if (url.pathname.endsWith(".css")) {
      const css = await response.clone().text();
      await cache.put(url.href, response.clone());

      const dependencies = [];
      const expression = /url\((?:["']?)([^"')]+)(?:["']?)\)/g;
      let match;
      while ((match = expression.exec(css)) !== null) {
        const dependency = getLocalStaticPath(match[1], url.href);
        if (dependency) dependencies.push(dependency);
      }

      await Promise.all(
        dependencies.map((dependency) =>
          cacheStaticAsset(cache, dependency, visited),
        ),
      );
    } else {
      await cache.put(url.href, response.clone());
    }
  } catch {
    // A single missing asset must not prevent the rest of the app from caching.
  }
}

async function cachePage(cache, route, visitedAssets) {
  const routeUrl = new URL(route, self.location.origin);
  try {
    const response = await fetch(routeUrl.href, {
      cache: "reload",
      headers: { Accept: "text/html" },
    });
    if (!response.ok) return;

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return;

    const html = await response.text();
    await cache.put(routeUrl.href, makeCacheableHtml(html, response));

    const references = html.matchAll(/(?:src|href)=["']([^"']+)["']/g);
    const assets = new Set();
    for (const reference of references) {
      const path = getLocalStaticPath(reference[1], self.location.origin);
      if (path) assets.add(path);
    }

    await Promise.all(
      Array.from(assets).map((path) =>
        cacheStaticAsset(cache, path, visitedAssets),
      ),
    );
  } catch {
    // Keep installation successful even if a particular route is unavailable.
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const visitedAssets = new Set();

      await cacheStaticAsset(cache, "/offline.html", visitedAssets);
      await cacheStaticAsset(cache, "/icons/icon-192.png", visitedAssets);
      await cacheStaticAsset(cache, "/icons/icon-512.png", visitedAssets);
      await cacheStaticAsset(cache, "/icons/apple-touch-icon.png", visitedAssets);

      for (const route of APP_ROUTES) {
        await cachePage(cache, route, visitedAssets);
      }

      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

async function handleNavigation(request) {
  const url = new URL(request.url);
  const pageKey = new URL(url.pathname, self.location.origin).href;
  const cache = await caches.open(CACHE_NAME);

  try {
    const response = await fetch(request);
    const contentType = response.headers.get("content-type") || "";
    if (response.ok && contentType.includes("text/html")) {
      const html = await response.clone().text();
      await cache.put(pageKey, makeCacheableHtml(html, response));
    }
    return response;
  } catch {
    const cachedPage = await cache.match(pageKey, {
      ignoreSearch: true,
      ignoreVary: true,
    });
    if (cachedPage) return cachedPage;

    const offlinePage = await cache.match(
      new URL("/offline.html", self.location.origin).href,
    );
    if (offlinePage) return offlinePage;

    return new Response("Нет подключения к интернету.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function handleStaticRequest(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreVary: true });
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response("", { status: 504, statusText: "Offline" });
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }

  if (
    url.pathname.startsWith(STATIC_PREFIX) ||
    ["script", "style", "font", "image"].includes(request.destination)
  ) {
    event.respondWith(handleStaticRequest(request));
  }
});
