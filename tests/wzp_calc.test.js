/* Rechentests der WZP-App.
   Liest den Rechenteil (zwischen den Marken <wzp-calc> und </wzp-calc>) direkt aus der HTML-Datei.
   Aufruf:  node --test tests/wzp_calc.test.js                          (prüft wzp.html)
            WZP_DATEI=wzp-167.html node --test tests/wzp_calc.test.js   (prüft eine andere Datei) */
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const datei = path.join(__dirname, "..", process.env.WZP_DATEI || "wzp.html");
const html = fs.readFileSync(datei, "utf8");
const m = /^\/\* <wzp-calc> \*\/\r?\n([\s\S]*?)^\/\* <\/wzp-calc> \*\//m.exec(html);
if (!m) throw new Error("Marken <wzp-calc> nicht gefunden in " + datei);
const { WZP, MESSUNG, CSV, ORT } = new Function(m[1] + "\n;return { WZP, MESSUNG, CSV, ORT: typeof ORT === \"undefined\" ? null : ORT };")();
const nahe = (ist, soll, tol, text) => assert.ok(Math.abs(ist - soll) <= tol, `${text || ""} ist ${ist}, soll ${soll} ± ${tol}`);

test("Visierwinkel und Grenzkreis", () => {
  nahe(WZP.visierwinkelGrad(1), 1.146, 0.001, "k = 1");
  nahe(WZP.visierwinkelGrad(4), 2.292, 0.001, "k = 4");
  nahe(WZP.grenzkreisRadius(30, 4), 7.5, 1e-9, "BHD 30, k = 4");      // R = 50 · d / √k
  nahe(WZP.grenzkreisRadius(30, 1), 15, 1e-9, "BHD 30, k = 1");
});

test("Ein Punkt von Hand nachgerechnet: BHD 40, 30, 20 bei k = 4", () => {
  const p = { id: "p", punkt: 1, k: 4, hang_grad: null };
  const b = [40, 30, 20].map((d) => ({ punktId: "p", baumart: "GFI", zaehlung: 1, bhd_cm: d, hoehe_m: null }));
  const e = WZP.punktAuswerten(p, b, WZP.hoehenkurven(b), () => 0.48);
  nahe(e.G, 12, 1e-9, "G");                 // 3 Bäume × 4 m²/ha
  nahe(e.N, 215.7, 0.05, "N");              // 4/0,1257 + 4/0,0707 + 4/0,0314
  nahe(e.dg, 26.6, 0.05, "dg");
  nahe(e.dm, 25.6, 0.05, "dm");
});

test("Grenzbaum zählt halb", () => {
  const p = { id: "p", punkt: 1, k: 2, hang_grad: null };
  const b = [{ punktId: "p", baumart: "RBU", zaehlung: 1, bhd_cm: 30, hoehe_m: null }, { punktId: "p", baumart: "RBU", zaehlung: 0.5, bhd_cm: 30, hoehe_m: null }];
  nahe(WZP.punktAuswerten(p, b, WZP.hoehenkurven(b), () => 0.5).G, 3, 1e-9, "G");
});

test("Formhöhen-Tarif: Lärche bei 26 m Mittelhöhe", () => {
  nahe(WZP.fhWert("ELA", 26), 11.5, 1e-9, "FH");
});

test("Höhe aus Fuß, 2-m-Marke und Spitze (Neigungssensor)", () => {
  const e = MESSUNG.hoeheAusMarke(-5, 2, 50, 2);   // Fuß −5°, Marke +2°, Spitze +50°, Marke in 2 m Höhe
  nahe(e.abstand, 16.34, 0.01, "Abstand");            // 2 / (tan 2° − tan −5°)
  nahe(e.h, 20.9, 0.05, "Höhe");
});

test("Statistik aus vier Punkten", () => {
  const s = WZP.statistik([28, 36, 32, 36]);
  nahe(s.mittel, 33, 1e-9, "Mittel");
  nahe(s.s, 3.83, 0.005, "Standardabweichung");
  nahe(s.t, 3.182, 0.001, "t-Wert für 3 Freiheitsgrade");
  nahe(s.vk, 11.6, 0.05, "Variationskoeffizient in %");
});

test("Eigener Zählfaktor aus Plättchen und Schnur", { skip: !WZP.zaehlfaktorAusPlaettchen }, () => {
  nahe(WZP.zaehlfaktorAusPlaettchen(10, 50), 1, 0.001, "10 mm an 50 cm");
  nahe(WZP.zaehlfaktorAusPlaettchen(25, 50), 6.25, 0.01, "25 mm an 50 cm");
  nahe(WZP.zaehlfaktorAusPlaettchen(20, 50), 4, 0.005, "20 mm an 50 cm");
});

test("Bilanz der Kantenerkennung", { skip: !WZP.kantenBilanz }, () => {
  const kb = WZP.kantenBilanz([
    { zaehlung: 1, kanten_hinweis: "breiter" }, { zaehlung: 1, kanten_hinweis: "grenz" }, { zaehlung: 0.5, kanten_hinweis: "grenz" },
    { zaehlung: 1, kanten_hinweis: "keine" }, { zaehlung: 1 }]);
  assert.deepStrictEqual([kb.n, kb.mitKante, kb.gleich], [4, 3, 2]);
});

test("CSV: schreiben und wieder lesen", () => {
  const text = CSV.schreiben(["a", "b"], [{ a: "x;y", b: CSV.zahl(1.5) }, { a: 'mit "Anführung"', b: "" }]);
  const { kopf, zeilen } = CSV.lesen(text);
  assert.deepStrictEqual(kopf, ["a", "b"]);
  assert.deepStrictEqual(zeilen.map((z) => [z.a, z.b]), [["x;y", "1,5"], ['mit "Anführung"', ""]]);
});

test("Abstand ohne Marke aus der Kamerahöhe", { skip: !MESSUNG.abstandAusKamerahoehe }, () => {
  nahe(MESSUNG.abstandAusKamerahoehe(-Math.atan(0.16) * 180 / Math.PI, 1.6), 10, 1e-6, "Abstand");   // 1,6 m Kamerahöhe, Fuß 9,09° abwärts
  assert.strictEqual(MESSUNG.abstandAusKamerahoehe(3, 1.6), null);                                    // Blick aufwärts: kein Fuß
});

test("BHD aus Abstand und Sehwinkel", { skip: !MESSUNG.bhdAusAbstand }, () => {
  // Stamm mit Radius 0,2 m, Rinde 9,8 m entfernt (Mitte 10 m): Sehwinkel = 2 · asin(0,2 / 10)
  const e = MESSUNG.bhdAusAbstand(9.8, 0, 2 * Math.asin(0.02));
  nahe(e.bhd_cm, 40, 0.01, "BHD");
  nahe(e.mitte_m, 10, 0.001, "Abstand zur Stammmitte");
});

test("Zwei Peilungen: Baum 10 m voraus, zweiter Standpunkt 1 m rechts", { skip: !MESSUNG.zweiPeilungen }, () => {
  const e = MESSUNG.zweiPeilungen([0, 0], [0, -1], [1, 0], [-1, -10]);
  nahe(e.x, 0, 1e-9, "x"); nahe(e.z, -10, 1e-9, "z");
  nahe(e.d1, 10, 1e-9, "Abstand vom ersten Standpunkt");
  nahe(e.basis, 1, 1e-9, "Basis");
  nahe(e.winkelGrad, 5.71, 0.01, "Schnittwinkel");
  assert.strictEqual(MESSUNG.zweiPeilungen([0, 0], [0, -1], [0.1, 0], [0, -1]), null);     // parallel
  assert.strictEqual(MESSUNG.zweiPeilungen([0, 0], [0, -1], [1, 0], [1, -10]), null);      // laufen auseinander
  nahe(MESSUNG.peilFehler(10, 5.71, 0.3), 0.74, 0.01, "Unsicherheit bei 0,3° Richtungsfehler");
});

test("Höhe ohne Marke: Kamera 1,6 m hoch, Baum 10 m entfernt und 25 m hoch", { skip: !MESSUNG.hoeheAusKamerahoehe }, () => {
  const g = 180 / Math.PI, e = MESSUNG.hoeheAusKamerahoehe(-Math.atan(1.6 / 10) * g, Math.atan(23.4 / 10) * g, 1.6);
  nahe(e.abstand, 10, 1e-6, "Abstand");
  nahe(e.h, 25, 1e-6, "Höhe");
});

test("Höhe im Standbild wie die Kerben am Flaschenöffner", { skip: !MESSUNG.hoeheAusBild && "erst ab 1.8.0" }, () => {
  // ohne Kalibrierung als Anteil: Marke bei 8 % der Baumlänge → 2 m / 0,08 = 25 m
  nahe(MESSUNG.hoeheAusBild(400, 352, -200, 2).h, 25, 1e-9, "Anteil");
  // mit Brennweite 1000 px, Handy waagerecht: Baum 25 m in 20 m Abstand, Kamera 1,6 m über dem Fuß
  const y = (h) => 1000 * Math.tan(-Math.atan((h - 1.6) / 20));
  const e = MESSUNG.hoeheAusBild(y(0), y(2), y(25), 2, 1000, 0);
  nahe(e.h, 25, 1e-6, "Höhe über Winkel"); nahe(e.abstand, 20, 1e-6, "Abstand");
  // gleiches Bild, aber Handy 10° nach oben geneigt: Zeilen verschieben sich, Höhe bleibt
  const y10 = (h) => 1000 * Math.tan(10 * Math.PI / 180 - Math.atan((h - 1.6) / 20));
  nahe(MESSUNG.hoeheAusBild(y10(0), y10(2), y10(25), 2, 1000, 10).h, 25, 1e-6, "geneigt");
  assert.equal(MESSUNG.hoeheAusBild(100, 200, -50, 2), null, "Marke unter dem Fuß");
  // Meter-Skala: Fuß bei −4,57° (1,6 m tiefer in 20 m), 2-m-Marke → Winkel und zurück
  const fuss = -Math.atan(1.6 / 20) * 180 / Math.PI;
  nahe(MESSUNG.hoeheBeiWinkel(fuss, 20, MESSUNG.winkelBeiHoehe(fuss, 20, 26.1)), 26.1, 1e-9, "Skala hin und zurück");
});

test("GPS mitteln, Fläche zwischen den Punkten, Baumplot", { skip: !ORT && "erst ab 1.9.0" }, () => {
  // 100 m nach Norden = 100 / 111195 Grad Breite
  const dLat = 100 / (6371008.8 * Math.PI / 180);
  const v = ORT.lokal(51.8, 9.6, 51.8 + dLat, 9.6);
  nahe(v.y, 100, 1e-6, "100 m Nord"); nahe(v.x, 0, 1e-9, "Ost 0");
  // Mittel: ungenaue Werte (> 2 × bester) fallen weg, Gewicht 1/Genauigkeit²
  const g = ORT.gpsMitteln([{ lat: 51.8, lon: 9.6, genau: 4 }, { lat: 51.8 + dLat / 10, lon: 9.6, genau: 4 }, { lat: 51.9, lon: 9.7, genau: 40 }]);
  assert.equal(g.n, 2);
  nahe(ORT.lokal(51.8, 9.6, g.lat, g.lon).y, 5, 1e-6, "Mitte 5 m nördlich");
  nahe(g.genau_m, 4, 1e-9, "Genauigkeit"); nahe(g.streuung_m, 5, 1e-3, "Streuung");
  assert.equal(ORT.gpsMitteln([]), null);
  // Quadrat 100 m × 100 m mit Punkt in der Mitte: Hülle 1 ha, Raster 50 m
  const q = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }, { x: 50, y: 50 }];
  assert.equal(ORT.huelle(q).length, 4);
  nahe(ORT.flaecheM2(ORT.huelle(q)) / 10000, 1, 1e-9, "Hülle ha");
  nahe(ORT.raster(q.slice(0, 4)).abstand_m, 100, 1e-9, "Rasterabstand");
  nahe(ORT.raster(q.slice(0, 4)).je_punkt_ha, 1, 1e-9, "je Punkt ha");
  // Baum 10 m in Richtung Ost (90°)
  const b = ORT.baumLage(90, 10); nahe(b.x, 10, 1e-9, "Ost"); nahe(b.y, 0, 1e-9, "Nord");
  assert.equal(ORT.gradText(51.800123, "lat"), "51,80012° N");
  assert.equal(ORT.gradText(9.6, "lon"), "9,60000° O");
  const o = ORT.versetzt(51.8, 9.6, { x: 30, y: -40 }), r = ORT.lokal(51.8, 9.6, o.lat, o.lon);
  nahe(r.x, 30, 1e-6, "zurück Ost"); nahe(r.y, -40, 1e-6, "zurück Nord");
});

test("Vertrauensbereich unten nie unter 0 (wenige, stark streuende Punkte)", () => {
  const p = [1, 2, 3].map((i) => ({ id: "p" + i, punkt: i, k: 4, hang_grad: null }));
  const zahl = { p1: 1, p2: 8, p3: 1 };
  const b = [];
  p.forEach((q) => { for (let i = 0; i < zahl[q.id]; i++) b.push({ punktId: q.id, baumart: "GFI", zaehlung: 1, bhd_cm: 30, hoehe_m: 25 }); });
  const e = WZP.bestandAuswerten(p, b, () => 0.5, null, null);
  assert.ok(e.st.G.mittel - e.st.G.t * e.st.G.se < 0, "Beispiel muss rechnerisch unter 0 gehen");
  assert.equal(e.st.G.ki_unten, 0);
  nahe(e.st.G.ki_oben, e.st.G.mittel + e.st.G.t * e.st.G.se, 1e-9, "oben unverändert");
});

test("BHD im Standbild über die 2-m-Marke", { skip: !MESSUNG.bhdAusBild && "erst ab 1.9.2" }, () => {
  // Fuß bei 900 px, 2-m-Marke bei 700 px → 100 px je m; Kanten 40 px auseinander → 0,4 m = 40 cm
  nahe(MESSUNG.bhdAusBild(900, 700, -20, 20, 2), 40, 1e-9, "40 cm");
  nahe(MESSUNG.bhdAusBild(900, 800, 10, 40, 4), 120, 1e-9, "4-m-Marke");
  assert.equal(MESSUNG.bhdAusBild(700, 900, 0, 10, 2), null);
});

test("Vorschlag weiterer Punkte im Raster", { skip: !(ORT && ORT.vorschlag) && "erst ab 1.13.0" }, () => {
  const pts = [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 0, y: 50 }];
  const v = ORT.vorschlag(pts, 50, 5);
  assert.equal(v.length, 5);
  const alle = [...pts];
  for (const q of v) {
    assert.ok(Math.abs(q.x / 50 - Math.round(q.x / 50)) < 1e-9 && Math.abs(q.y / 50 - Math.round(q.y / 50)) < 1e-9, "auf dem Raster");
    assert.ok(alle.every((b) => Math.hypot(b.x - q.x, b.y - q.y) >= 35), "nicht auf einem belegten Punkt");
    alle.push(q);
  }
  assert.deepEqual([v[0].x, v[0].y], [50, 50], "erst die Lücke im Quadrat schließen");
  assert.ok(Math.abs(v[0].abstand - 50) < 1e-9 && Math.abs(v[0].richtung - 90) < 1e-9, "von (0|50) 50 m nach Osten");
  assert.equal(ORT.himmel(91), "O");
  assert.deepEqual(ORT.vorschlag([], 50, 3), []);
});

test("fm je Baum: Tarif, sonst Formzahl", { skip: !WZP.baumFm && "erst ab 1.15.0" }, () => {
  const g = Math.PI / 4 * 0.45 * 0.45;
  const t = WZP.baumFm("RBU", 45, 28, 0.5);
  assert.equal(t.quelle, "tarif");
  nahe(t.fm, g * WZP.fhWert("RBU", 28), 1e-12, "g · FH(h)");
  nahe(t.f * 28, WZP.fhWert("RBU", 28), 1e-12, "f = FH / h");
  const f = WZP.baumFm("BAH", 30, 24, 0.5);
  assert.equal(f.quelle, "formzahl");
  nahe(f.fm, Math.PI / 4 * 0.09 * 24 * 0.5, 1e-12, "π/4 · d² · h · f");
  assert.equal(WZP.baumFm("RBU", 45, null, 0.5), null);
  assert.equal(WZP.baumFm("RBU", null, 28, 0.5), null);
});

test("Rindenabzug nach RVR und fm ohne Rinde", { skip: !WZP.rindenAbzugCm && "erst ab 1.16.0" }, () => {
  assert.equal(WZP.rindenAbzugCm("fichte", 26), 1);
  assert.equal(WZP.rindenAbzugCm("fichte", 27), 2);
  assert.equal(WZP.rindenAbzugCm("fichte", 51), 3);
  assert.equal(WZP.rindenAbzugCm("buche", 41.4), 1);
  assert.equal(WZP.rindenAbzugCm("buche", 41.6), 2);
  assert.equal(WZP.rindenAbzugCm("eiche_laerche", 60), 5);
  assert.equal(WZP.rindenAbzugCm("unbekannt", 30), null);
  assert.equal(WZP.rvrGruppe("SN", 311, "Abies alba"), "tanne");
  assert.equal(WZP.rvrGruppe("SN", 351, "Tsuga canadensis"), "fichte");
  assert.equal(WZP.rvrGruppe("HL", 621, "Fraxinus excelsior"), "esche");
  assert.equal(WZP.rvrGruppe("HL", 651, "Robinia pseudoacacia"), "eiche_laerche");
  assert.equal(WZP.rvrGruppe("HL", 611, "Carpinus betulus"), "buche");
  assert.equal(WZP.rvrGruppe("ER", 721, "Alnus glutinosa"), "eiche_laerche");
  nahe(WZP.fmOhneRinde(2, 40, "fichte"), 2 * (38 / 40) ** 2, 1e-12, "Fichte 40 cm: 2 cm Abzug");
  assert.equal(WZP.fmOhneRinde(2, 40, null), null);
});
