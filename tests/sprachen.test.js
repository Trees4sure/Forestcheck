"use strict";
/* Sprachen der App: Übersetzungen vollständig, Platzhalter gleich, Fachwörter nach sprachen/fachwoerter.csv.
   Regeln für neue Texte: sprachen/LIESMICH.md. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = (n) => fs.readFileSync(path.join(root, n), "utf8");
const html = read("wzp.html");

function sprachen() {
  const window = {};
  for (const datei of fs.readdirSync(path.join(root, "sprachen")).filter((d) => d.endsWith(".js")))
    vm.runInNewContext(read("sprachen/" + datei), { window });
  return window.FC_SPRACHEN;
}
const SP = sprachen();
const norm = (t) => t.replace(/\s+/g, " ").trim();
const platzhalter = (t) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const tags = (t) => [...t.matchAll(/<\/?([a-z]+)/gi)].map((m) => m[0].toLowerCase()).sort();

test("Sprachdateien laden, jede mit Namen, sw.js hält sie offline vor", () => {
  assert.ok(SP.en, "sprachen/en.js fehlt");
  const sw = read("sw.js");
  for (const [code, s] of Object.entries(SP)) {
    assert.ok(s.name && typeof s.texte === "object", code);
    assert.ok(sw.includes(`"./sprachen/${code}.js"`), `sw.js: ./sprachen/${code}.js fehlt in DATEIEN`);
    assert.ok(html.includes(`<script src="sprachen/${code}.js"></script>`), `wzp.html lädt sprachen/${code}.js nicht`);
  }
});

test("Übersetzungen: nicht leer, gleiche Platzhalter und Auszeichnungen, Schlüssel ohne doppelten Leerraum", () => {
  for (const [code, s] of Object.entries(SP)) for (const [de, x] of Object.entries(s.texte)) {
    assert.ok(typeof x === "string" && x.trim(), `${code}: leer bei „${de}“`);
    assert.equal(de, norm(de), `${code}: Schlüssel nicht zusammengefasst: „${de}“`);
    assert.deepEqual(platzhalter(x), platzhalter(de), `${code}: Platzhalter bei „${de}“`);
    assert.deepEqual(tags(x), tags(de), `${code}: Auszeichnungen bei „${de}“`);
  }
});

test("Fach-Wortliste: Aufbau, Beleg für jede Übersetzung, Fachwörter überall gleich übersetzt", () => {
  const zeilen = read("sprachen/fachwoerter.csv").trim().split(/\r?\n/).map((z) => z.split(";"));
  assert.deepEqual(zeilen[0], ["de", "en", "beleg", "vorschlag", "hinweis"]);
  const fehler = [];
  for (const z of zeilen.slice(1)) {
    assert.equal(z.length, 5, "Spaltenzahl: " + z.join(";"));
    const [de, en, beleg] = z;
    if (en) assert.ok(beleg, `Fachwort „${de}“: englisch ohne Beleg`);
    if (!en) continue;
    const wort = new RegExp("(^|[^A-Za-zÄÖÜäöüß])" + de.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&"));
    for (const [deText, enText] of Object.entries(SP.en.texte))
      if (wort.test(deText) && !enText.toLowerCase().includes(en.toLowerCase())) fehler.push(`„${deText}“ → „${enText}“ ohne „${en}“`);
  }
  assert.deepEqual(fehler, []);
});

test("Jeder Text in TX(\"…\") hat in jeder Sprache eine Übersetzung", () => {
  const fehlt = [];
  for (const m of html.matchAll(/\bTX\("((?:[^"\\]|\\.)*)"/g)) {
    const de = JSON.parse('"' + m[1] + '"');
    for (const [code, s] of Object.entries(SP)) if (!(de in s.texte)) fehlt.push(`${code}: ${de}`);
  }
  assert.deepEqual([...new Set(fehlt)], []);
});

/* Fertig übersetzte Bereiche der Seite (sprachen/LIESMICH.md). Jeder neue feste Text darin braucht eine Übersetzung. */
const FERTIG = [
  ['<div id="start-sperre"', "</form>"],
  ['<header class="kopf">', "</header>"],
  ['<div class="leiste-kopf">', '<div id="pl-filter"'],
  ['<nav class="unten"', "</nav>"],
  ['<section class="bereich seite" id="b-einstellungen"', "</section>"],
];
const BLEIBT = new Set(["ForestCheck", "Forest", "Check", "PIN", "Deutsch", "Sprache · Language", "GPS"]);

test("Fertige Bereiche: alle festen Texte und Beschriftungen übersetzt", () => {
  const fehlt = [];
  for (const [von, bis] of FERTIG) {
    const a = html.indexOf(von), b = html.indexOf(bis, a);
    assert.ok(a > 0 && b > a, "Bereich nicht gefunden: " + von);
    const teil = html.slice(a, b).replace(/<svg[\s\S]*?<\/svg>/g, "");
    for (const [code, s] of Object.entries(SP)) {
      const keys = Object.keys(s.texte), absaetze = keys.filter((k) => k.includes("<"));
      const da = (t) => BLEIBT.has(t) || t in s.texte || absaetze.some((k) => k.replace(/<[^>]+>/g, "\u0000").split("\u0000").map(norm).includes(t));
      for (const m of teil.matchAll(/>([^<>]+)</g)) {
        const t = norm(m[1]); if (/[A-Za-zÄÖÜäöü]/.test(t) && !da(t)) fehlt.push(`${code}: ${t}`);
      }
      for (const m of teil.matchAll(/\s(?:title|placeholder|aria-label|alt)="([^"]+)"/g)) {
        const t = norm(m[1]); if (/[A-Za-zÄÖÜäöü]/.test(t) && !da(t)) fehlt.push(`${code} (Beschriftung): ${t}`);
      }
    }
  }
  assert.deepEqual(fehlt, []);
});
