/* WZP-App – Service Worker
   Legt die wenigen Dateien der App beim ersten Aufruf in einen Vorrat, damit die
   Seite danach auch ohne Netz (und ohne laufenden Server) startet.
   Läuft nur über https oder http://localhost, nicht per Doppelklick (file://).
   ⚠️ Beim Ändern einer Datei VERSION hochzählen, sonst bleibt der alte Vorrat. */
"use strict";
const VERSION = "wzp-v52";
const DATEIEN = ["./", "./index.html", "./wzp.html", "./handbuch.html", "./wzp-167.html", "./manifest.webmanifest", "./jsqr.min.js",
  "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-512-maskable.png", "./icons/apple-touch-icon.png",
  "./icons/favicon-48.png", "./icons/logo-96.png", "./icons/logo-256.png",
  // Blatt und Frucht für die Baumarten-Auswahl (66 Arten)
  ...["AS", "AZE", "BAH", "BB", "BHA", "BRU", "BTA", "BWE", "EB", "EIB", "EK", "EL", "ELA", "FEI", "FNU", "FRU", "FWE", "GBI", "GDG", "GES", "GFI", "GKI",
    "HBU", "HLA", "HNU", "HPA", "JLA", "KHT", "KMB", "KTA", "LBI", "LZE", "MBI", "NBS", "OBU", "OPL", "PLA", "RBU", "REI", "RER", "RLB", "RMB", "RO", "SAH",
    "SEI", "SFI", "SHI", "SIL", "SKI", "SLE", "SLI", "SPA", "SWE", "TEI", "TTA", "TUL", "UEI", "VKB", "WHT", "WLI", "WPA", "WRU", "WTA", "WWE", "ZAH", "ZEI"].map((c) => `./blaetter/${c}.webp`)];

self.addEventListener("install", (ev) => {
  ev.waitUntil(caches.open(VERSION).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (ev) => {
  // alte Vorräte entfernen
  ev.waitUntil(caches.keys()
    .then((namen) => Promise.all(namen.filter((n) => n !== VERSION).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

/* Die App (wzp.html): Vorrat zuerst, damit die App im Wald auch bei schwachem Netz sofort startet.
   Im Hintergrund wird die Datei neu geholt; ist sie anders, bekommt die Seite eine Nachricht („Neue Version geladen“). */
const VORRAT_ZUERST = /\/wzp\.html$/;
async function vorratZuerst(ev) {
  const url = new URL(ev.request.url), schluessel = url.origin + url.pathname;
  const c = await caches.open(VERSION);
  const alt = await c.match(schluessel);
  const altText = alt ? await alt.clone().text() : null;      // vor der Auslieferung lesen, danach ist der Inhalt vergeben
  const netz = fetch(schluessel, { cache: "no-cache" }).then(async (antwort) => {
    if (!antwort.ok) return antwort;
    const neuText = await antwort.clone().text();
    await c.put(schluessel, antwort.clone());
    if (altText !== null && altText !== neuText) {
      // kurz warten, bis die (alte) Seite fertig geladen ist und zuhört
      ev.waitUntil(new Promise((fertig) => setTimeout(fertig, 3000))
        .then(() => self.clients.matchAll({ type: "window" }))
        .then((seiten) => seiten.forEach((s) => s.postMessage({ typ: "neue-fassung" }))));
    }
    return antwort;
  });
  if (alt) { ev.waitUntil(netz.catch(() => { /* ohne Netz bleibt der Vorrat */ })); return alt; }
  return netz;
}

// Sonst: Netz zuerst, damit Änderungen sofort ankommen; ohne Netz aus dem Vorrat.
self.addEventListener("fetch", (ev) => {
  if (ev.request.method !== "GET") return;
  const ziel = new URL(ev.request.url);
  if (ziel.origin === self.location.origin && VORRAT_ZUERST.test(ziel.pathname)) { ev.respondWith(vorratZuerst(ev)); return; }
  ev.respondWith(fetch(ev.request).then((antwort) => {
    if (antwort.ok && new URL(ev.request.url).origin === self.location.origin) {
      const kopie = antwort.clone();
      caches.open(VERSION).then((c) => c.put(ev.request, kopie));
    }
    return antwort;
  }).catch(() => caches.match(ev.request, { ignoreSearch: true })));
});
