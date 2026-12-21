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

test("Höhe aus bekanntem Abstand (Laser auf den Stamm oder Maßband), Fuß und Spitze mit dem Handy", { skip: !MESSUNG.hoeheAusAbstand && "erst ab 1.36.0" }, () => {
  // Handrechnung: 11,4 · (tan 64° − tan(−8°)) = 11,4 · (2,0503 + 0,1405) = 24,98 m
  nahe(MESSUNG.hoeheAusAbstand(-8, 64, 11.4).h, 24.98, 0.01, "Höhe");
  // gleiche Geometrie wie „ohne Marke“: Kamera 1,6 m über dem Fuß, 10 m Abstand, Baum 25 m
  const g = 180 / Math.PI;
  nahe(MESSUNG.hoeheAusAbstand(-Math.atan(1.6 / 10) * g, Math.atan(23.4 / 10) * g, 10).h, 25, 1e-9, "wie ohne Marke");
  // am Hang bergab: Fuß 5 m unter dem Auge, Spitze 20 m darüber, 15 m waagerecht → 25 m
  nahe(MESSUNG.hoeheAusAbstand(-Math.atan(5 / 15) * g, Math.atan(20 / 15) * g, 15).h, 25, 1e-9, "Hang");
  // Laser schräg 12 m bei 20° → waagerecht 11,28 m
  nahe(MESSUNG.horizontal(12, 20), 11.276, 0.001, "waagerecht");
  assert.strictEqual(MESSUNG.hoeheAusAbstand(-8, 64, 0), null);       // kein Abstand
  assert.strictEqual(MESSUNG.hoeheAusAbstand(10, 5, 10), null);       // Spitze unter dem Fuß
  assert.strictEqual(MESSUNG.hoeheAusAbstand(-8, 89.5, 10), null);    // senkrecht
});

test("Höhe über den Kronenansatz: Laser bis Kronenansatz, Fuß, Kronenansatz und Spitze mit dem Handy", { skip: !MESSUNG.hoeheUeberAnsatz && "erst ab 1.36.0" }, () => {
  // Handrechnung: 14 · cos 35° = 11,468 m; H = 11,468 · (tan 60° + tan 8°) = 11,468 · (1,7321 + 0,1405) = 21,47 m;
  // Kronenansatz = 11,468 · (tan 35° + tan 8°) = 11,468 · (0,7002 + 0,1405) = 9,64 m
  const e = MESSUNG.hoeheUeberAnsatz(-8, 35, 60, 14, 35);
  nahe(e.abstand, 11.468, 0.001, "waagerecht"); nahe(e.h, 21.47, 0.01, "Höhe"); nahe(e.ansatz, 9.64, 0.01, "Kronenansatz");
  nahe(e.versatz, 0, 1e-12, "kein Versatz");
  // Handy zeigt 1° zu viel (36° statt Laser 35°, ebenso Fuß −7°, Spitze 61°) → gleiches Ergebnis, Versatz 1°
  const v = MESSUNG.hoeheUeberAnsatz(-7, 36, 61, 14, 35);
  nahe(v.h, e.h, 1e-9, "Versatz herausgerechnet"); nahe(v.ansatz, e.ansatz, 1e-9, "Ansatz mit Versatz"); nahe(v.versatz, 1, 1e-12, "Versatz");
  // ohne Laserwinkel (nur Strecke): Handywinkel am Kronenansatz gilt → wie oben
  nahe(MESSUNG.hoeheUeberAnsatz(-8, 35, 60, 14, null).h, e.h, 1e-9, "nur Strecke");
  // gleich wie „Abstand bekannt“ mit d = s · cos β
  nahe(e.h, MESSUNG.hoeheAusAbstand(-8, 60, e.abstand).h, 1e-9, "wie Abstand bekannt");
  assert.strictEqual(MESSUNG.hoeheUeberAnsatz(-8, 35, 60, 0, 35), null);     // keine Strecke
  assert.strictEqual(MESSUNG.hoeheUeberAnsatz(-8, 65, 60, 14, 35), null);    // Ansatz über der Spitze
  assert.strictEqual(MESSUNG.hoeheUeberAnsatz(-8, 55, 70, 14, 35), null);    // Versatz 20° → unplausibel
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

test("BDAT-Art aus DSW-Code und lateinischem Namen", { skip: !WZP.bdatArt && "erst ab 1.24.0" }, () => {
  assert.equal(WZP.bdatArt("GFI", "FI", "Picea abies"), 1);
  assert.equal(WZP.bdatArt("SFI", "FI", "Picea sitchensis"), 2);
  assert.equal(WZP.bdatArt("JLA", "LA", "Larix kaempferi"), 11);
  assert.equal(WZP.bdatArt("HLA", "LA", "Larix x eurolepis"), 9);
  assert.equal(WZP.bdatArt("REI", "EI", "Quercus rubra"), 18);
  assert.equal(WZP.bdatArt("TEI", "EI", "Quercus petraea"), 17);
  assert.equal(WZP.bdatArt("VKB", "HL", "Cerasus avium"), 29);
  assert.equal(WZP.bdatArt("BIS", "WL", ""), 26);               // Sonstige Birken
  assert.equal(WZP.bdatArt("LLZ", "SN", "Chamaecyparis lawsoniana"), 14);
  assert.equal(WZP.bdatArt("NB", "HL", "Juglans spec."), 35);
});

test("fm je Baum aus BDAT (Formzahl und Rindenfaktor), Vergleichswerte aus rBDAT 1.1.0", { skip: !WZP.bdatArt && "erst ab 1.24.0" }, () => {
  // Fichte BHD 30, h 26 (Rasterpunkt): BDAT Derbholz m. R. 0,8829 m³, o. R. 0,7853 m³
  const fi = WZP.baumFm(1, 30, 26, null);
  assert.equal(fi.quelle, "bdat");
  nahe(fi.f, 0.480, 0.0005, "f Fichte");
  nahe(fi.fm, 0.8829, 0.002, "fm m. R. Fichte");
  nahe(fi.fmOR, 0.7853, 0.004, "fm o. R. Fichte");
  // zwischen den Rasterpunkten: höchstens ein paar Prozent neben BDAT
  nahe(WZP.baumFm(1, 33, 27, null).fm, 1.0911, 0.03, "Fichte 33/27");
  nahe(WZP.baumFm(15, 40, 30, null).fm, 1.9242, 0.05, "Buche 40/30");
  nahe(WZP.baumFm(26, 27, 22, null).fmOR, 0.4325, 0.015, "Birke 27/22 o. R.");
  // eigene Formzahl hat Vorrang, Rinde weiter aus BDAT
  const eig = WZP.baumFm(23, 30, 24, 0.5);
  assert.equal(eig.quelle, "formzahl");
  nahe(eig.fm, Math.PI / 4 * 0.09 * 24 * 0.5, 1e-12, "π/4 · d² · h · f");
  nahe(eig.fmOR, eig.fm * WZP.bdatRinde(23, 30, 24), 1e-12, "o. R. = v · k");
  assert.equal(WZP.baumFm(15, 45, null, null), null);
  assert.equal(WZP.baumFm(15, null, 28, null), null);
  nahe(WZP.bdatStartformzahl(8), 0.40, 0.005, "Startformzahl Douglasie");
});

/* ----- weitere Verfahren und Zusatzaufnahmen ----- */
test("6-Baum-Stichprobe (Prodan): r6 = Abstand bis Rinde + d6/2, N = 6 · 10 000 / (π r6²)", () => {
  const p = { id: "p", punkt: 1, k: 4, verfahren: "sechs" };
  const roh = [["RBU", 38, 2.1], ["GFI", 26, 3.4], ["RBU", 44, 4.0], ["BAH", 31, 4.8], ["RBU", 35, 5.5], ["GFI", 29, 6.6], ["RBU", 40, 8.0]];
  const b = roh.map(([art, d, a]) => ({ punktId: "p", baumart: art, zaehlung: 1, bhd_cm: d, hoehe_m: null, abstand_h_m: a + d / 200 }));
  const e = WZP.punktAuswerten(p, b, WZP.hoehenkurven(b), () => 0.5);
  nahe(e.r6, 6.745, 1e-9, "r6");
  nahe(e.N, 6 * 10000 / (Math.PI * 6.745 ** 2), 1e-6, "N");
  const sd2 = [38, 26, 44, 31, 35, 29].reduce((s, d) => s + (d / 100) ** 2, 0);
  nahe(e.G, 2500 / 6.745 ** 2 * sd2, 1e-6, "G nach Prodan");
  assert.strictEqual(e.zaehlung, 6, "der 7. Baum zählt nicht");
  const fuenf = WZP.punktAuswerten(p, b.slice(0, 5), WZP.hoehenkurven(b), () => 0.5);
  assert.strictEqual(fuenf.G, null, "unter 6 Bäumen kein G");
});

test("Konzentrische Probekreise: Baum zählt im größten Kreis, dessen Schwelle er erreicht", () => {
  const p = { id: "p", punkt: 1, k: 4, verfahren: "kreis", kreise: [{ r: 6, ab: 7 }, { r: 12, ab: 30 }] };
  const b = [{ d: 18, a: 3.2 }, { d: 34, a: 9.8 }, { d: 24, a: 7.5 }, { d: 10, a: null }]
    .map((x) => ({ punktId: "p", baumart: "RBU", zaehlung: 1, bhd_cm: x.d, hoehe_m: null, abstand_h_m: x.a }));
  const e = WZP.punktAuswerten(p, b, WZP.hoehenkurven(b), () => 0.5);
  const f1 = 10000 / (Math.PI * 36), f2 = 10000 / (Math.PI * 144);
  assert.deepStrictEqual(e.zeilen.map((z) => z.kreis), [0, 1, 0, 0]);
  assert.deepStrictEqual(e.zeilen.map((z) => z.zaehlt), [true, true, false, true], "24 cm in 7,5 m liegt außerhalb von 6 m; ohne Abstand zählt");
  nahe(e.N, 2 * f1 + f2, 1e-6, "N");
  nahe(e.G, f1 * Math.PI / 4 * (0.18 ** 2 + 0.10 ** 2) + f2 * Math.PI / 4 * 0.34 ** 2, 1e-9, "G");
  assert.strictEqual(WZP.kreiseText(p.kreise), "6/7|12/30");
  assert.deepStrictEqual(WZP.kreiseLesen("12/30|6/7"), [{ r: 6, ab: 7 }, { r: 12, ab: 30 }]);
});

test("Struktur: Durchmischung, Differenzierung, Winkelmaß (72°)", () => {
  const s = WZP.strukturWerte({ baumart: "RBU", bhd_cm: 42 }, [["RBU", 36, 20], ["GFI", 30, 75], ["RBU", 18, 170], ["BAH", 26, 300]]
    .map(([baumart, bhd_cm, richtung_grad]) => ({ baumart, bhd_cm, richtung_grad })));
  nahe(s.M, 0.5, 1e-9, "M: 2 von 4 andere Art");
  nahe(s.T, (6 / 42 + 12 / 42 + 24 / 42 + 16 / 42) / 4, 1e-9, "T");
  assert.deepStrictEqual(s.winkel.map((w) => w.grad), [55, 95, 130, 80]);
  nahe(s.W, 0.25, 1e-9, "W: ein Winkel unter 72°");
  const weit = WZP.strukturWerte({ baumart: "RBU" }, [0, 10, 20, 200].map((r) => ({ baumart: "RBU", richtung_grad: r })));
  assert.deepStrictEqual(weit.winkel.map((w) => w.grad), [10, 10, 180, 160], "Lücke über 180° zählt als 360° minus Lücke");
});

test("Verjüngung: 1-m- und 2-m-Kreis, Terminalverbiss je ha", () => {
  const e = WZP.verjuengungAuswerten([{ baumart: "RBU", groesse: "20_50", verbiss: 0, anzahl: 4 }, { baumart: "RBU", groesse: "50_130", verbiss: 1, anzahl: 2 },
    { baumart: "BAH", groesse: "ueber130", verbiss: 4, anzahl: 1 }], 1);
  const f1 = 10000 / Math.PI, f2 = 10000 / (4 * Math.PI);
  nahe(e.proHa, 4 * f1 + 3 * f2, 1e-6, "Pflanzen/ha");
  nahe(e.terminalProzent, 100 * 3 * f2 / (4 * f1 + 3 * f2), 1e-9, "Terminalverbiss");
  nahe(WZP.verjuengungAuswerten([{ baumart: "RBU", groesse: "20_50", verbiss: 0, anzahl: 3 }], 2).proHa, 3 * f2, 1e-6, "1-m-Kreis auf 2 m vergrößert");
});

test("Totholz: Kreis 5 m (Kegelstumpf/Walze) und Linie (Van Wagner)", () => {
  nahe(WZP.totholzVolumen(24, 14, 6.2), Math.PI * 6.2 / 12 * (0.24 ** 2 + 0.24 * 0.14 + 0.14 ** 2), 1e-12, "Kegelstumpf");
  nahe(WZP.totholzVolumen(38, null, 0.4), Math.PI / 4 * 0.38 ** 2 * 0.4, 1e-12, "Walze");
  const k = WZP.totholzAuswerten({ art: "kreis", r: 5 }, [{ typ: 13, d1_cm: 24, d2_cm: 14, laenge_m: 6.2, zersetzung: 2 }, { typ: 3, d1_cm: 31, laenge_m: 2.5, zersetzung: 1 }]);
  const f = 10000 / (Math.PI * 25);
  nahe(k.V, f * (WZP.totholzVolumen(24, 14, 6.2) + WZP.totholzVolumen(31, null, 2.5)), 1e-9, "V/ha Kreis");
  nahe(k.stehend, f * WZP.totholzVolumen(31, null, 2.5), 1e-9, "stehend");
  const l = WZP.totholzAuswerten({ art: "linie", linien: [30, 150, 270], laenge: 7.3 }, [12, 9, 18, 11].map((d) => ({ d1_cm: d, zersetzung: 2 })));
  nahe(l.V, Math.PI ** 2 * (144 + 81 + 324 + 121) / (8 * 21.9), 1e-9, "V/ha Linie");
});

test("Oberhöhe H100: stärkste Stämme bis 100/ha", () => {
  const z = (bhd_cm, h, n) => ({ baum: { bhd_cm }, h, n });
  // ein 100-m²-Kreis: jeder Baum steht für 100/ha → nur der stärkste zählt
  nahe(WZP.oberhoehe([z(30, 25, 100), z(40, 30, 100)], 1).h100, 30, 1e-9, "stärkster Baum");
  // zwei Punkte: je Baum 50/ha → die zwei stärksten
  nahe(WZP.oberhoehe([z(40, 30, 100), z(20, 18, 100), z(36, 28, 100)], 2).h100, 29, 1e-9, "zwei stärkste");
  // letzter Baum anteilig: 60/ha + 40 von 80/ha
  nahe(WZP.oberhoehe([z(50, 32, 60), z(30, 24, 80)], 1).h100, (60 * 32 + 40 * 24) / 100, 1e-9, "anteilig");
  // unter 100/ha: Mittel aller
  nahe(WZP.oberhoehe([z(50, 32, 30), z(30, 24, 30)], 1).h100, 28, 1e-9, "unter 100/ha");
  assert.strictEqual(WZP.oberhoehe([z(50, null, 100)], 1), null, "Höhe fehlt");
  assert.strictEqual(WZP.oberhoehe([z(50, 30, 100), z(20, null, 100)], 1).h100, 30, "fehlende Höhe weiter unten stört nicht");
});

test("Merkmale und Auszeichnung je ha", () => {
  const z = (n, w, v, b) => ({ n, w, v, baum: b });
  const e = WZP.merkmaleAuswerten([z(100, 4, 40, { merkmale: ["pilz", "hoehle"], auszeichnen: "entnahme", guete: "C" }),
    z(50, 4, 50, { merkmale: ["hoehle"], auszeichnen: "habitat", kronenbruch: 2 }), z(20, 4, 60, {})], 2);
  assert.deepStrictEqual(e.merkmale.map((x) => [x.key, x.N]), [["pilz", 50], ["hoehle", 75]]);
  assert.deepStrictEqual(e.auszeichnen.map((x) => [x.key, x.N, x.G, x.V]), [["entnahme", 50, 2, 20], ["habitat", 25, 2, 25]]);
  assert.deepStrictEqual(e.guete.map((x) => [x.guete, x.N]), [["C", 50]]);
  assert.deepStrictEqual(e.kronenbruch.map((x) => [x.code, x.N]), [[2, 25]]);
  assert.strictEqual(WZP.merkmaleAuswerten([z(10, 1, 1, {})], 1), null);
});

test("Raster in der Fläche: gleiche Punkte wie das QGIS-Skript raster_punkte.py", () => {
  const ref = JSON.parse(fs.readFileSync(path.join(__dirname, "daten", "raster_referenz.json"), "utf8"));
  const u = ORT.utm(51, 10, 32);
  nahe(u.e, 570168.862, 0.002, "UTM E"); nahe(u.n, 5650300.787, 0.002, "UTM N");
  const z = ORT.utmZurueck(u.e, u.n, 32); nahe(z.lat, 51, 1e-9, "zurück lat"); nahe(z.lon, 10, 1e-9, "zurück lon");
  assert.strictEqual(ORT.utmZone([[[[11.99, 54], [12.02, 54], [12.02, 54.01], [11.99, 54]]]]), 33);   // Mitte 12,005° O
  for (const f of ref.flaeche.features) {
    const g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
    const ist = ORT.rasterPunkte(polys, f.properties.raster_m);
    const soll = ref.raster.features.filter((x) => x.properties.bestand === f.properties.bestand);
    assert.strictEqual(ist.length, soll.length, f.properties.bestand);
    soll.forEach((x) => { const q = ist[x.properties.punkt - 1];
      nahe(q.lon, x.geometry.coordinates[0], 1e-7, `${f.properties.bestand} P${x.properties.punkt} lon`); nahe(q.lat, x.geometry.coordinates[1], 1e-7, "lat"); });
  }
  // sehr kleine Fläche: ein Punkt, und der liegt drin
  const klein = [[[[10, 51], [10.0002, 51], [10.0002, 51.0001], [10, 51.0001], [10, 51]]]];
  const e = ORT.rasterPunkte(klein, 100); assert.strictEqual(e.length, 1);
  assert.ok(ORT.inFlaeche(e[0].lon, e[0].lat, klein));
});

test("Raster: Ausrichtung wählbar (Reihen Nord–Süd, gedreht), Standard unverändert", () => {
  const ref = JSON.parse(fs.readFileSync(path.join(__dirname, "daten", "raster_referenz.json"), "utf8"));
  const f = ref.flaeche.features[0], g = f.geometry, polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates, a = f.properties.raster_m;
  const std = ORT.rasterPunkte(polys, a), k = (q) => q.lat + "|" + q.lon;
  assert.deepStrictEqual(ORT.rasterPunkte(polys, a, { lage: "ow", dreh: 0 }), std);
  const ns = ORT.rasterPunkte(polys, a, { lage: "ns" });
  assert.deepStrictEqual(ns.map(k).sort(), std.map(k).sort(), "gleiche Punkte, andere Reihenfolge");
  // Spalten West → Ost: Punkt 1 liegt am weitesten im Westen
  const zn = ORT.utmZone(polys), en = ns.map((q) => ORT.utm(q.lat, q.lon, zn).e);
  nahe(en[0], Math.min(...en), 0.01, "Punkt 1 in der westlichsten Spalte");
  // gedreht um 30°: Nachbarn im Abstand a, Richtung 30° bzw. 120°
  const d = ORT.rasterPunkte(polys, a, { dreh: 30 }), z = ORT.utmZone(polys), u = d.map((q) => ORT.utm(q.lat, q.lon, z));
  assert.ok(d.length >= 2 && d.every((q) => ORT.inFlaeche(q.lon, q.lat, polys)));
  const nb = u.slice(1).map((v, i) => [v.e - u[i].e, v.n - u[i].n]).filter(([x, y]) => Math.abs(Math.hypot(x, y) - a) < 0.01);
  assert.ok(nb.length >= 1, "mindestens ein Nachbarpaar im Rasterabstand");
  for (const [x, y] of nb) { const w = ((Math.atan2(x, y) * 180 / Math.PI) % 90 + 90) % 90; nahe(w, 30, 0.01, "Gitterwinkel"); }
});
