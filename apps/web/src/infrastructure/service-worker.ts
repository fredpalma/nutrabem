import { DEFAULT_LOCALE, LOCALES, localePath } from "@/i18n/config";

/**
 * Fonte do service worker. O app já guarda os dados no navegador (localStorage); o SW só
 * guarda o "esqueleto" (páginas e arquivos estáticos) para abrir sem internet.
 *
 * Nunca guarda respostas de /api (sessão, estado cifrado, exportações) nem das áreas Pro,
 * para não deixar dados de saúde de terceiros no cache do aparelho.
 */
const SHELL_PATHS = [
  "/",
  "/diario",
  "/iqd",
  "/historico",
  "/receitas",
  "/combos",
  "/relatorios",
  "/perfil",
  "/privacidade",
  "/offline",
] as const;

/** Páginas guardadas na instalação, em todos os idiomas (/diario, /en/diario, /es/diario…). */
export const APP_SHELL: readonly string[] = LOCALES.flatMap((l) =>
  SHELL_PATHS.map((p) => localePath(l, p)),
);

/** Caminhos (sem o prefixo de idioma) que nunca vão para o cache. */
export const NEVER_CACHE = ["/api/", "/pro", "/entrar", "/recuperar-senha", "/redefinir-senha"];

export function serviceWorkerSource(version: string): string {
  const safeVersion = version.replace(/[^A-Za-z0-9_-]/g, "");
  return `/* NutraBem service worker ${safeVersion} */
const VERSION = ${JSON.stringify(safeVersion)};
const CACHE = "nutrabem-" + VERSION;
const SHELL = ${JSON.stringify(APP_SHELL)};
const NEVER = ${JSON.stringify(NEVER_CACHE)};
const LOCALE_PREFIX = /^\\/(${LOCALES.filter((l) => l !== DEFAULT_LOCALE).join("|")})(?=\\/|$)/;
const STATIC_RE = /\\/_next\\/static\\/[^"'\\s)\\\\]+/g;

function neverCache(url) {
  const path = url.pathname.replace(LOCALE_PREFIX, "") || "/";
  return NEVER.some((p) =>
    p.endsWith("/") ? path.startsWith(p) : path === p || path.startsWith(p + "/"));
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const assets = new Set();
    for (const path of SHELL) {
      try {
        const res = await fetch(path, { credentials: "same-origin", cache: "no-store" });
        if (!res.ok || res.redirected) continue;
        const html = await res.clone().text();
        for (const m of html.match(STATIC_RE) || []) assets.add(m);
        await cache.put(path, res);
      } catch (_) { /* sem rede durante a instalação: tenta de novo na próxima */ }
    }
    await Promise.all([...assets].map((a) => cache.add(a).catch(() => undefined)));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("nutrabem-") && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || neverCache(url)) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) await cache.put(req, res.clone());
      return res;
    })());
    return;
  }

  if (req.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const key = url.pathname;
      try {
        const res = await fetch(req);
        if (res.ok && !res.redirected && SHELL.includes(key)) await cache.put(key, res.clone());
        return res;
      } catch (_) {
        return (await cache.match(key)) || (await cache.match("/offline")) || Response.error();
      }
    })());
  }
});
`;
}
