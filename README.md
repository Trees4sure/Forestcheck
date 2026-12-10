# WZP-App – Winkelzählprobe mit dem Handy

Eine einzige HTML-Datei (`wzp.html`), mit der man Winkelzählproben im Bestand erfasst und auswertet: G, N, V je ha,
dg, mittlerer BHD, Hg, Baumartenanteile, Durchmesserverteilung, mit Genauigkeit und nötiger Punktzahl. Läuft offline,
ohne Server. Daten als CSV, Lage der Punkte auch als GeoJSON.

Stand: Version 1.22.0 – QField-Paket unter Daten: eine ZIP mit Projektdatei wzp_auswertung.qgs (Ebenen, Farben nach Baumart, Beschriftung, Formulare mit Baumplot und Bestandsheft, Verknüpfungen, Hintergrund OpenStreetMap), Daten als GeoJSON (auch die Tabellen), Baumplots (PNG) und Bestandshefte (HTML); in QField als Projekt aus ZIP importieren, in QGIS entpackt öffnen. 1.21.0: Kalibrieren auch mit Zollstock oder am Baum (gekluppter BHD, Abstand bis zur Rinde), Abstand per Knopf 1/2/3/5/10 m; ohne Kalibrierung Hinweis am Punkt und im Zählbild der Knopf „Jetzt kalibrieren“, danach geht es gleich weiter mit dem Zählen. 1.20.0: „Alles als ZIP“ enthält die Baumplots je Punkt als PNG (Ordner baumplots/, Name baumplot_<bestand>_<punkt>.png), wzp_punkte.csv hat am Ende die Spalte baumplot_png mit dem Pfad (nur in der ZIP gefüllt). 1.19.1: Fehler behoben: Umschalter Hell/Dunkel/Wie Gerät verschob die Seite (Bildschirm leer); „Wie Handy“ heißt jetzt „Wie Gerät“. 1.19.0: „Alles als ZIP“ unter Daten: Punkte, Bäume, Ergebnisse, Rindenmuster, Gerät (CSV), drei GeoJSON und eine Sicherung in einer Datei, offline. 1.18.0: Rindenmuster auch unter Daten exportieren (wzp_rinde.csv, am Ende neu: nr, quelle), bestätigte Warnungen je Baum in Spalte warnung (Baum-CSV, GeoJSON, Sicherung). 1.17.0: Rindenmuster ohne Laser sammeln (beim BHD im Höhen-Standbild, Maßstab aus der Marke), mehrere Lernsätze auf einmal importieren, Hinweis „Rinde ähnelt …“ im Standbild, sobald der Lernsatz beim Prüfen klar besser ist als Raten. 1.16.0: fm je Baum auch ohne Rinde (Rindenabzug nach RVR 2023, Anlage VII, am BHD, Näherung) und im Export (Baum-CSV und GeoJSON: Spalten fm_mR, fm_oR, fm_quelle, fm_hoehe am Ende); Warnung beim Eintragen bei unplausibler Höhe oder BHD, Aufnahme nach Bestätigung trotzdem möglich. 1.15.0: fm je Baum in der Baumliste: v = π/4 · d² · h · f, f aus dem Formhöhen-Tarif, sonst Formzahl aus den Einstellungen (Startwerte ohne Quelle, so gekennzeichnet). 1.14.0: Tablet und Handy: Punkte-Liste und Hilfe schieben sich ein (Tablet: Liste beim Start offen, sonst über ☰), Tablet quer mit Aufnahme links und Baumplot live rechts, Handy mit Baumplot als Blatt unten zum Hochwischen; Sicherung lesbar umgebrochen (je Punkt und Baum eine Zeile). 1.13.0: Weitere Punkte: Hinweis am Punkt mit Genauigkeit von G (95 %) und nötiger Punktzahl für ± 10/15/20 %; antippen zeigt vorgeschlagene Punkte im Raster und führt per GPS hin (nur Vorschlag). 1.12.1: Bestandsheft: Lage der Punkte mit Kreisplots (Bäume mit gemessenem Abstand am echten Ort, übrige blass am Grenzkreis), Stämme je ha mit 95-%-Fehlerbalken je Stufe. 1.12.0: neue Farben: Tannen-Petrol mit Orange als Signalfarbe (Hauptknöpfe orange), hell und dunkel; Umschalter Hell / Dunkel / Wie Gerät unter Einstellungen. 1.11.0: BHD nachtragen mit ARCore als Kreuzkluppung: Stammfuß antippen, die App zeichnet 1,3 m darüber eine feste Linie an den Stamm; zwei Messungen etwa 90° auseinander (Blick N/S und O/W), BHD = Mittel; die Richtungen stehen in `bhd_blick_grad` und als Striche im Baumplot. 1.10.0: Bestandsheft je Bestand (Auswertung → „Bestandsheft (Drucken / PDF)“): vier A4-Seiten mit Kennwerten und Streuung, Baumarten, Durchmesserverteilung und Höhenkurven, Lage der Punkte und Baumplots aller Punkte; über das Druckfenster des Browsers als PDF, auch offline. 1.9.2: BHD im selben Standbild wie die Höhe (blaue Kanten bei 1,3 m), Höhe startet im Standbild mit Hilfslinien, BHD mit ARCore für einen schon gezählten Baum nachtragen (ändert den Baum, legt keinen neuen an), Baumplot mit Kreisen nach BHD und Farben nach Baumartengruppe, Baumplot und Karte als Bild (PNG) speichern. 1.9.1: Untergrenze des Vertrauensbereichs nicht unter 0, Hinweis bei unplausiblem Verhältnis Höhe zu BHD, Maßstab der Karte unten rechts. 1.9.0: GPS je Punkt (beim Zählen gemittelt, mit Genauigkeit), Karte der Punkte in der Auswertung (ohne Hintergrund, offline; Fläche zwischen den Punkten, Punktabstand), Baumplot je Punkt (Draufsicht aus Kompassrichtung und gemessenem Abstand), Export als GeoJSON für QGIS und QField. 1.8.x: Baumarten-Auswahl ohne Sträucher, mit 23 fremdländischen Gehölzen und Blatt-und-Frucht-Bildern. 1.8.0: Ablage nach Forstamt, Revier und Abteilung, Baumarten-Auswahl mit Suche, groben Filtern und Blattbildern, Höhe wie mit den Kerben am Flaschenöffner (Standbild mit Linien an Fuß, Spitze und Marke; Meter-Skala beim Peilen). Davor: Erfassen, Auswerten, Kamera-Relaskop (Stufe 3), Laser am Handy (Stufe 4), Rindenmuster als Versuch (Stufe 6), neue Oberfläche, Teilen per QR-Code und Datei, Kalibrieren mit DIN-A4-Blatt (ohne Maßband mit ARCore), ARCore am Baum (Abstand, BHD, Höhe), Richtungsleiste, Zählfaktor-Vorschlag, Hilfe als rechte Leiste mit Versionsanzeige, Spalt prüfen mit Zollstock, Schnellknöpfe für Baumarten, ARCore mit Prüfungen und Spalt-Probe, Höhe mit dem Neigungssensor, Vorrat nach Formhöhen-Tarif, Kompass geglättet mit Hinweis „schon gezählt“, Bild hell oder invers, Stammkanten im Spalt erkennen (Versuch).

## Schnellstart

- **Laptop:** `wzp.html` doppelklicken.
- **Handy im WLAN:** im Ordner `python -m http.server 8000` starten, am Handy `http://<IP des Laptops>:8000/wzp.html`.
- **Kamera-Relaskop:** nur über `https://` oder `http://localhost` – also z. B. den Server auf dem Handy selbst
  (Android: Termux, `python -m http.server 8000`, dann `http://localhost:8000/wzp.html`). Über die WLAN-IP gibt der
  Browser die Kamera nicht frei.

Bedienung in der App unter **Hilfe**. Die App selbst veröffentlicht nichts. Damit ein geteilter QR-Code auf anderen Handys die App öffnet, muss sie über
`https://` erreichbar sein (z. B. GitHub Pages – das ist öffentlich lesbar; die Messdaten bleiben trotzdem auf den Geräten).

## Dateien

| Datei | Inhalt |
|---|---|
| `wzp.html` | die App (HTML, CSS, JavaScript in einer Datei) |
| `index.html` | leitet auf `wzp.html` weiter |
| `wzp-167.html` | vorige Fassung 1.6.7 als Rückfall |
| `sw.js`, `manifest.webmanifest` | Offline-Vorrat und Installation (nur über localhost oder HTTPS) |
| `icons/` | App-Symbol und Logo in mehreren Größen (fertige Bilder; das Ausgangsbild und das Skript dazu liegen nicht im Repo) |
| `blaetter/` | Blatt und Frucht je Baumart für die Auswahl (66 Arten, 160 × 160 px). Die Zeichnungen sind KI-erzeugt. |
| `jsqr.min.js` | QR-Leser [jsQR 1.4.0](https://github.com/cozmo/jsQR) (Apache-Lizenz 2.0), nur geladen, wenn das Handy keinen eigenen hat |
| `daten/fh_*.csv`, `tools/fh_tarif.R` | Formhöhen-Tarif: abgelesene Werte, Zuordnung der Baumarten, Rechnung aus Ertragstafeln (`Rscript tools/fh_tarif.R` schreibt den Tarif auch in `wzp.html`) |
| `ar-test.html` | Versuch: liest aus, was ARCore (WebXR, Chrome auf Android) über Kamera und Entfernung meldet; ändert nichts an der App |

Die Formeln stehen als Kommentare im Rechenteil von `wzp.html` (zwischen `<wzp-calc>`-Marken).

## Nachbauen

| Teil | Befehl | Quelle |
|---|---|---|
| Formhöhen-Tarif (`FH_TARIF`, `FH_ARTEN`) | `Rscript tools/fh_tarif.R` | `daten/fh_*.csv` |
| Rechentests | `node --test tests/wzp_calc.test.js` | – |

Die Baumarten-Liste (`BAUMARTEN`, `FREMD`) und die Blattbilder werden außerhalb dieses Repos gepflegt.

## Pflege

Nach Änderungen an `wzp.html` in `sw.js` die `VERSION` hochzählen, sonst bleibt am Handy die alte Fassung im Vorrat.

## Fassungen und Rechentests

- `wzp.html` ist die laufende Fassung (1.22.0, Testphase). `wzp-167.html` ist die Fassung 1.6.7 als Rückfall: Sie liest dieselben gespeicherten Punkte und dieselbe Kamera-Kalibrierung. Die neuen Felder Forstamt, Revier und Abteilung zeigt sie nicht an, lässt sie aber beim Bearbeiten stehen (geprüft).
- Punkte-CSV hat seit 1.8.0 am Ende die Spalten `forstamt`, `revier`, `abteilung`, seit 1.9.0 `lat`, `lon` (WGS 84, Dezimalgrad), `gps_genau_m`, `gps_n` (alle dürfen leer sein oder fehlen). 1.6.7 lässt sie beim Bearbeiten stehen (geprüft).
- Spalte `bhd_quelle` der Bäume kennt seit 1.9.2 auch `bild` (BHD aus dem Standbild); die Spalten selbst sind gleich geblieben. Seit 1.11.0 hat `wzp_baeume.csv` am Ende die Spalte `bhd_blick_grad` (Blickrichtungen der Kreuzkluppung, z. B. `2|91`, sonst leer).
- QField-Paket (Daten → „QField-Paket (ZIP)“): `wzp_auswertung.qgs`, `daten/*.geojson` (Karte: punkte, baeume, bestaende, rindenmuster; Tabellen ohne Geometrie: ergebnisse_lang, baeume_alle_tabelle, punkte_tabelle, rindenmuster_lernsatz, geraet_kalibrierung), `baumplots/`, `hefte/heft_<bestand>.html`. Projekt in EPSG:25832 (bzw. 25833 östlich 12° O), Pfade relativ.
- GeoJSON (Daten → Für QField und QGIS, einzeln): `wzp_punkte`, `wzp_bestaende` (Fläche innerhalb der äußeren Punkte, ab 3 Punkten mit GPS), `wzp_baeume` (nur mit Richtung und gemessenem Abstand).
- `wzp.html` startet aus dem Vorrat (auch bei schwachem Netz sofort) und meldet „Neue Version geladen“, wenn im Hintergrund eine neuere Datei angekommen ist; „Neu starten“ zeigt sie.
- Rechentests: `node --test tests/wzp_calc.test.js` prüft den Rechenteil von `wzp.html`. Beispiel: BHD 40, 30, 20 bei k = 4 ergibt G = 12 m²/ha und N = 215,7 je ha; Höhe im Standbild: 2-m-Marke bei 8 % ergibt 25 m; BHD im Standbild: Stamm 40 px breit, 2-m-Marke 200 px über dem Fuß ergibt 40 cm.
