const CACHE_NAME = "cubepace-static-v14";
const APP_SHELL = [
  "/",
  "/support",
  "/manifest.webmanifest",
  "/logo.svg",
  "/icon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png",
];

async function precacheAppShell(cache) {
  try {
    const pageResponse = await fetch("/", { cache: "reload" });
    if (!pageResponse.ok) {
      throw new Error("Unable to fetch app shell");
    }

    const html = await pageResponse.clone().text();
    await cache.put("/", pageResponse);

    const assetUrls = new Set(APP_SHELL);
    const attributePattern = /(?:src|href)="([^"]+)"/g;
    let match;

    while ((match = attributePattern.exec(html)) !== null) {
      const url = match[1].replace(/&amp;/g, "&");
      if (
        url.startsWith("/") &&
        (url.startsWith("/_next/static/") ||
          /\.(?:css|js|svg|png|ico|webmanifest|woff2?)(?:\?.*)?$/.test(url))
      ) {
        assetUrls.add(url);
      }
    }

    const urls = [...assetUrls].filter((url) => url !== "/");
    await Promise.all(
      urls.map(async (url) => {
        try {
          const response = await fetch(url, { cache: "reload" });
          if (response.ok) {
            await cache.put(url, response);
          }
        } catch {
          // Keep installing with the assets that are reachable.
        }
      }),
    );
  } catch {
    await cache.addAll(APP_SHELL).catch(() => {});
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await precacheAppShell(cache);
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
          .filter(
            (key) => key.startsWith("cubepace-static-") && key !== CACHE_NAME,
          )
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const response = await fetch(request);
          if (response.ok && url.pathname === "/") {
            await cache.put("/", response.clone());
          }
          return response;
        } catch {
          return (
            (await cache.match(request)) ||
            (await cache.match("/")) ||
            new Response("CubePace is offline and not cached yet.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        }
      })(),
    );
    return;
  }

  if (
    url.pathname.startsWith("/_next/static/") ||
    /\.(?:css|js|svg|png|ico|webmanifest|woff2?)$/.test(url.pathname)
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) {
          return cached;
        }

        try {
          const response = await fetch(request);
          if (response.ok) {
            await cache.put(request, response.clone());
          }
          return response;
        } catch {
          return cached || Response.error();
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        const cached = await cache.match(request);
        if (cached) {
          return cached;
        }
        if (url.pathname === "/") {
          const shell = await cache.match("/");
          if (shell) {
            return shell;
          }
        }
        return Response.error();
      }
    })(),
  );
});
