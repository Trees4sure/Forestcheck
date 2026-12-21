/* ForestCheck. Bei Änderungen der Offline-Dateien Version oder Cache-Revision erhöhen. */
"use strict";
const PRAEFIX = "forestcheck-mb1:" + self.registration.scope + ":";
const VERSION = PRAEFIX + "1.35.0_FC";
const DATEIEN = ["./", "./index.html", "./wzp.html", "./handbuch.html", "./manifest.webmanifest", "./jsqr.min.js", "./sprachen/en.js",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-512-maskable.png", "./icons/apple-touch-icon.png",
  "./icons/favicon-48.png", "./icons/logo-96.png", "./icons/logo-256.png",
  // Blatt und Frucht für die Baumarten-Auswahl (66 Arten)
  ...["AS", "AZE", "BAH", "BB", "BHA", "BRU", "BTA", "BWE", "EB", "EIB", "EK", "EL", "ELA", "FEI", "FNU", "FRU", "FWE", "GBI", "GDG", "GES", "GFI", "GKI",
    "HBU", "HLA", "HNU", "HPA", "JLA", "KHT", "KMB", "KTA", "LBI", "LZE", "MBI", "NBS", "OBU", "OPL", "PLA", "RBU", "REI", "RER", "RLB", "RMB", "RO", "SAH",
    "SEI", "SFI", "SHI", "SIL", "SKI", "SLE", "SLI", "SPA", "SWE", "TEI", "TTA", "TUL", "UEI", "VKB", "WHT", "WLI", "WPA", "WRU", "WTA", "WWE", "ZAH", "ZEI"].map((c) => `./blaetter/${c}.webp`)];

const URLS = new Set(DATEIEN.map((name) => new URL(name, self.registration.scope).href));
self.addEventListener("install", (ev) => {
  // Entweder die vollständige Fassung oder die alte behalten.
  ev.waitUntil(caches.open(VERSION).then((c) =>
    c.addAll([...URLS].map((url) => new Request(url, { cache: "reload" })))
  ).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil((async () => {
    const alt = (await caches.keys()).filter((name) => name.startsWith(PRAEFIX) && name !== VERSION);
    await Promise.all(alt.map((name) => caches.delete(name)));
    await self.clients.claim();
    if (alt.length) {
      const tabs = await self.clients.matchAll({ type: "window" });
      for (const tab of tabs) if (tab.url.startsWith(self.registration.scope)) tab.postMessage({ typ: "neue-fassung" });
    }
  })());
});

// Ausschließlich mitgelieferte statische Ressourcen bedienen. QR-Inhalte in der
// URL bleiben beim Aufrufer und gelangen nicht als Schlüssel in den Vorrat.
self.addEventListener("fetch", (ev) => {
  if (ev.request.method !== "GET") return;
  const url = new URL(ev.request.url);
  url.search = ""; url.hash = "";
  if (!URLS.has(url.href)) return;
  // Nur die ausdrücklich angeforderte Gegenprobe soll direkt zum Server gehen.
  // Das Installationsmanifest bleibt im normalen Betrieb auch offline verfügbar.
  if (ev.request.headers.get("X-ForestCheck") === "name" &&
      url.href === new URL("./manifest.webmanifest", self.registration.scope).href) return;
  ev.respondWith((async () => {
    const c = await caches.open(VERSION);
    const treffer = await c.match(url.href);
    if (treffer) return treffer;
    const antwort = await fetch(url.href, { cache: "no-cache" });
    if (antwort.ok) {
      try { await c.put(url.href, antwort.clone()); } catch { /* Netzwerkantwort bleibt nutzbar. */ }
    }
    return antwort;
  })());
});

self.addEventListener("message", (ev) => {
  if (ev.data?.typ !== "mb1-pruefen" || !ev.source) return;
  ev.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    const drin = new Set((await cache.keys()).map((r) => r.url));
    ev.source.postMessage({ typ: "mb1-vorrat", ok: [...URLS].every(url => drin.has(url)) });
  })());
});
