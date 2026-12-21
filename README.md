# <img src="icons/logo-96.png" alt="ForestCheck" width="36" height="36"> WZP-App – Winkelzählprobe mit dem Handy

- Eine einzige HTML-Datei (`wzp.html`), mit der man Winkelzählproben im Bestand erfasst und auswertet.
- Kennwerte: G, N, V je ha, dg, mittlerer BHD, Hg, Baumartenanteile, Durchmesserverteilung, mit Genauigkeit und nötiger Punktzahl.
- Läuft offline, ohne Server.
- Daten als CSV, Lage der Punkte auch als GeoJSON.

## Schnellstart

- **Laptop:** `wzp.html` doppelklicken.
- **Handy im WLAN:** im Ordner `python -m http.server 8000` starten, am Handy `http://<IP des Laptops>:8000/wzp.html`.
- **Kamera-Relaskop:** nur über `https://` oder `http://localhost` – also z. B. den Server auf dem Handy selbst
  (Android: Termux, `python -m http.server 8000`, dann `http://localhost:8000/wzp.html`). Über die WLAN-IP gibt der
  Browser die Kamera nicht frei.

## Bedienung und Teilen

- Bedienung im Handbuch (`handbuch.html`, in der App über **?**).
- Die App selbst veröffentlicht nichts.
- Damit ein geteilter QR-Code auf anderen Handys die App öffnet, muss sie über `https://` erreichbar sein (z. B. GitHub Pages – das ist öffentlich lesbar; die Messdaten bleiben trotzdem auf den Geräten).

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
| `daten/fm_bdat_*.csv`, `tools/fm_bdat.R` | fm je Baum: Derbholzformzahl und Rindenfaktor aus BDAT je Art auf einem Raster BHD × Höhe (`Rscript tools/fm_bdat.R` braucht rBDAT und schreibt die Tabelle auch in `wzp.html`) |
| `daten/fh_*.csv`, `tools/fh_tarif.R` | Formhöhen-Tarif: abgelesene Werte, Zuordnung der Baumarten, Rechnung aus Ertragstafeln (`Rscript tools/fh_tarif.R` schreibt den Tarif auch in `wzp.html`) |
| `ar-test.html` | Versuch: liest aus, was ARCore (WebXR, Chrome auf Android) über Kamera und Entfernung meldet; ändert nichts an der App |

Die Formeln stehen als Kommentare im Rechenteil von `wzp.html` (zwischen `<wzp-calc>`-Marken).

## Nachbauen

| Teil | Befehl | Quelle |
|---|---|---|
| Formhöhen-Tarif (`FH_TARIF`, `FH_ARTEN`) | `Rscript tools/fh_tarif.R` | `daten/fh_*.csv` |
| BDAT-Formzahl und Rinde (`BDAT_FM`) | `Rscript tools/fm_bdat.R` | `daten/fm_bdat_*.csv` |
| Rechentests | `node --test tests/wzp_calc.test.js` | – |

Die Baumarten-Liste (`BAUMARTEN`, `FREMD`) und die Blattbilder werden außerhalb dieses Repos gepflegt.

## Pflege

Nach Änderungen an `wzp.html` in `sw.js` die `VERSION` hochzählen, sonst bleibt am Handy die alte Fassung im Vorrat.

## Fassungen

- `wzp.html` ist die Testfassung (`1.36.0_FC`). Vorhandene MB1-Daten und die Kalibrierung bleiben erhalten.
- `wzp-167.html` ist die frühere Fassung 1.6.7. Sie verwendet einen von MB1 getrennten Speicher für Punkte und Kamera-Kalibrierung.
- Die neuen Felder Forstamt, Revier und Abteilung zeigt sie nicht an, lässt sie aber beim Bearbeiten stehen (geprüft).
- `wzp.html` startet aus dem Vorrat (auch bei schwachem Netz sofort) und meldet „Neue Version geladen“, wenn im Hintergrund eine neuere Datei angekommen ist; „Neu starten“ zeigt sie.

## Spalten der Exporte (CSV)

- Punkte-CSV hat seit 1.8.0 am Ende die Spalten `forstamt`, `revier`, `abteilung`, seit 1.9.0 `lat`, `lon` (WGS 84, Dezimalgrad), `gps_genau_m`, `gps_n` (alle dürfen leer sein oder fehlen). 1.6.7 lässt sie beim Bearbeiten stehen (geprüft).
- Spalte `bhd_quelle` der Bäume kennt seit 1.9.2 auch `bild` (BHD aus dem Standbild); die Spalten selbst sind gleich geblieben.
- Seit 1.11.0 hat `wzp_baeume.csv` am Ende die Spalte `bhd_blick_grad` (Blickrichtungen der Kreuzkluppung, z. B. `2|91`, sonst leer).
- Seit 1.23.0: `wzp_punkte.csv` hat nach `baumplot_png` die Spalten `verfahren` (wzp, sechs, kreis), `n_baeume`, `kreise` (Radius/Schwelle, z. B. `6/7|12/30`), `r6_m`, `zusatz` (z. B. `struktur|verjuengung|totholz`), `vj_r1_m`, `totholz_art`, `totholz_r_m`, `totholz_linien_grad`, `totholz_linie_m`, `struktur_M`, `struktur_T`, `struktur_W`.
- Seit 1.23.0: `wzp_baeume.csv` am Ende `kreis`, `faktor_ha` (Stämme/ha, für die WZP Zählfaktor/Kreisfläche), `merkmale`, `kronenbruch`, `guete`, `auszeichnen`.
- Neue Dateien (1.23.0): `wzp_struktur.csv`, `wzp_verjuengung.csv`, `wzp_totholz.csv`, GeoJSON `wzp_kreise`, `wzp_linien`.
- Ohne neue Spalten liest der Import alles als WZP.
- Seit 1.25.0: `wzp_struktur.csv` hat am Ende die Spalte `baum_nr` (Nummer des Baums aus der Aufnahme, leer bei Hand-Eintrag).

## QField und GeoJSON

- QField-Paket (Daten → „QField-Paket (ZIP)“): `wzp_auswertung.qgs`, `daten/*.geojson` (Karte: punkte, baeume, bestaende, rindenmuster; Tabellen ohne Geometrie: ergebnisse_lang, baeume_alle_tabelle, punkte_tabelle, rindenmuster_lernsatz, geraet_kalibrierung), `baumplots/`, `hefte/heft_<bestand>.html`. Projekt in EPSG:25832 (bzw. 25833 östlich 12° O), Pfade relativ.
- GeoJSON (Daten → Für QField und QGIS, einzeln): `wzp_punkte`, `wzp_bestaende` (Fläche innerhalb der äußeren Punkte, ab 3 Punkten mit GPS), `wzp_baeume` (nur mit Richtung und gemessenem Abstand).

## Quellen der Verfahren (seit 1.23.0)

- 6-Baum Prodan 1968 (Forst- und Holzwirt 23)
- Probekreise 500/1000 m² NW-FVA (Meyer & Fricke 2018)
- Struktur Gadow 1993, Füldner 1995, Hui & Gadow 2002
- Verjüngung BWI 2022 Aufnahmeanweisung 5.4
- Totholz BWI 3 Aufnahmeanweisung 5.9, Linien Van Wagner 1968 und Schirrmacher & Clerc 2023
- Baummerkmale BWI 2022 Aufnahmeanweisung 5.3.12/5.3.14
- H100 Glossar der NW-FVA-Ertragstafeln (Albert et al. 2024).

## Rechentests

- Rechentests: `node --test tests/wzp_calc.test.js` prüft den Rechenteil von `wzp.html`.
- Beispiele:
  - BHD 40, 30, 20 bei k = 4 ergibt G = 12 m²/ha und N = 215,7 je ha
  - Höhe im Standbild: 2-m-Marke bei 8 % ergibt 25 m
  - BHD im Standbild: Stamm 40 px breit, 2-m-Marke 200 px über dem Fuß ergibt 40 cm.

## Versionen

Neueste zuerst.

- **1.36.0_FC:** Wiederholung übersichtlicher: Karte „Noch offen an diesem Punkt“ (Höhe nötig je Baumart, Höhe freiwillig, BHD, Grenzbäume) mit „Nachtragen starten“ – nur Bäume mit fehlendem BHD oder fehlender Höhe, im Uhrzeigersinn ab Blickrichtung (nötige Höhen markiert), gleich ins fehlende Feld; Baumplot im Nachtragen und „Nachtragen“ in der Baumplot-Kurzinfo. Im Nachtragen „Höhe mit Handy peilen“ und „Höhe: Laser + Handy“, danach zurück. Höhe: neuer Bezug „Abstand bekannt“ (Laser auf den Stamm in beliebiger Höhe oder eintippen, Fuß und Spitze per Handy, MESSUNG.hoeheAusAbstand); „Für Baum“ steht auf dem nächsten Baum ohne Höhe. Zweites „Bearbeiten“ am Punkt ausgeblendet (oben gleiches). Höhe auch „Laser bis Kronenansatz“: Laser liefert Strecke (mit „indirekte Höhe“ auch Winkel), Handy peilt Fuß, Kronenansatz und Spitze; der Handyversatz am Kronenansatz wird herausgerechnet (MESSUNG.hoeheUeberAnsatz). Neue letzte Baum-Spalte `kronenansatz_m` (Sicherung, CSV, Import).
- **1.35.0_FC:** Sprache: Einstellungen → Anzeige → Deutsch/English (nur dieses Gerät). Englisch zunächst für Startsperre, Kopfzeile, Navigation, Punktliste-Kopf und Einstellungen; übrige Texte folgen schrittweise. Fach-Wortliste mit Belegen in `sprachen/fachwoerter.csv`, Regeln in `sprachen/LIESMICH.md`. Daten, Exporte und Speicherschlüssel unverändert.
- **1.34.39_FC:** Fläche und Raster: Ausrichtung wählbar (Reihen Ost–West, Reihen Nord–Süd, zufällig gedreht).
- **1.34.38_FC:** Rundumscan-Bild dreht und verschiebt sich mit der Ausrichtung am Baumplot, Kreuz = Stativ.
- **1.34.37_FC:** Rundumscan: Ausrichtung am Baumplot (Versuch), Drehung und Stativ-Versatz zum Probepunkt.
- **1.34.36_FC:** Einstellung „Ansage beim Zählen“ (Sprache und Vibration).
- **1.34.35_FC:** Fadenkreuz als feste Zieloptik in der Bildmitte. „Spitze mit Handy“ startet das kleine Kamerabild.
- **1.34.34_FC:** Startsperre als PIN mit Zifferntastatur.
- **1.34.33_FC:** Startsperre zeigt ForestCheck und die Versionsnummer.
- **1.34.32_FC:** Startsperre: je Gerät einmal je Fassung ein Startpasswort.
- **1.34.31_FC:** „Spitze mit Handy“: bis 5 s anpeilen, zweites Tippen übernimmt sofort.
- **1.34.30_FC:** Laser-Höhe: „Spitze mit Handy“ (Versuch, Winkel vom Neigungssensor). GLM-Messungen gehen bei laufender Kamera im Baumformular in die offene Laser-Höhe.
- **1.34.29_FC:** Fadenkreuz folgt live der GLM-Strecke, solange der Laser an ist (Versuch).
- **1.34.28_FC:** Fadenkreuz im kleinen Kamerabild nur bei eingeschaltetem GLM-Laser.
- **1.34.27_FC:** Knopf „Freischalten“ etwas tiefer.
- **1.34.26_FC:** Vollbild-Knopf: nur das Viereck orange.
- **1.34.25_FC:** Vollbild-Knopf im kleinen Kamerabild orange. ARCore-Knöpfe nur noch mit Forschung.
- **1.34.24_FC:** Laser-Fadenkreuz auch im kleinen Kamerabild im Baumformular, es folgt „Distanz · Rinde“. Einstellung heißt „Laser-Fadenkreuz anzeigen“.
- **1.34.23_FC:** Kamera: „Mit Laser messen“ direkt neben „Höhe“. Eine GLM-Messung trägt im Laser-Modus den Laserabstand ein, das Fadenkreuz rückt mit.
- **1.34.22_FC:** Laser-Knöpfe im Baumformular marineblau umrandet.
- **1.34.21_FC:** Klapp-Pfeile im Forschungsbereich ganz marineblau, ohne orangen Rand.
- **1.34.20_FC:** Rundumscan nur noch mit Forschung (Reiter Forschung und marineblauer Knopf unter Messen). Platzhalter „Bluetooth-Kluppe (geplant)“. Klapp-Pfeile im Forschungsbereich marineblau.
- **1.34.19_FC:** Eigener Reiter „Forschung“ (Kolben-Symbol, nur mit Forschung) mit Versuchen, Modellprüfung, Mehrbild prüfen, Rindenmuster und Messvergleich-Export/GLM-Mitschnitt. Was an seinem Platz bleibt und noch ungetestet ist, ist marineblau markiert.
- **1.34.18_FC:** Ohne Forschung ausgeblendet und abgeschaltet: Mehrbildmessung mit AR-Seitgang, GLM-Mitschnitt, Rindenmuster sammeln. Laser-Höhe startet mit Bezug Stammfuß.
- **1.34.17_FC:** GLM-Funktion „indirekte Höhe“: Strecke und Winkel kommen per Bluetooth. Die Laser-Höhe füllt sich selbst (1. Stamm am Bezug, 2. Spitze), im Baumformular wird der waagerechte Abstand eingetragen.
- **1.34.16_FC:** Aufnahme-Seite aufgeräumt: Karte „Messen“ (offene Punkte, Kamera-Relaskop, BHD & Höhe, Rundumscan); Punkt-Details, Mehrbildmessung und Baumliste klappbar; Referenzfelder eingeklappt. Klapp-Pfeil grün mit schmalerem orangem Rand.
- **1.34.15_FC:** Laser-Höhe: Peilhöhe am Stamm frei wählbar, Vorschläge Stammfuß, 1,3 m und 1 m.
- **1.34.14_FC:** Rundumscan mit Himmelsrichtungen (N rot, O/S/W) und dem Baumplot darunter. Laser-Höhe im Baumformular (Bezug Stammfuß, 1,3 m oder 1 m; Winkel von Hand). Einstellungen als klappbare Karten.
- **1.34.13_FC:** Rundumscan wieder mit kurzer Pause, nach 0,8 s ohne Antwort sofort neu senden. Mitschnitt aller GLM-Pakete als Textdatei.
- **1.34.12_FC:** Schalter „Forschung“ nur mit Passwort, bei neuen Geräten aus. Versuche wirken nur mit eingeschalteter Forschung. Rundumscan-Knopf in den Einstellungen außerhalb der Versuche.
- **1.34.11_FC:** Rundumscan ohne Pause zwischen den Messungen. Drehachse wählbar (Standard Stativgewinde, 4,6 cm hinter der Vorderkante). „Höhe messen“: GLM senkrecht nach unten, die App setzt die Höhe.
- **1.34.10_FC:** Rundumscan mit dem Laser auf dem Stativ fest eingebaut: ohne Passwort, Knopf „Rundumscan · Laser auf Stativ“ im Baumformular (sobald Bluetooth da ist) und unter Einstellungen.
- **1.34.9_FC:** Rundumscan: kurze Pause zwischen Messungen, nach einer Trennung verbindet die App ohne Auswahlfenster neu und misst weiter; Ende-Grund und Rohprotokoll stehen in der Scan-CSV.
- **1.34.8_FC:** Rundumscan-Versuch auch unter Einstellungen → Versuche und ohne geöffneten Punkt; ohne Kompass gilt die Kreiseldrehung.
- **1.34.7_FC:** Forschung: Versuch Rundumscan mit dem Bosch-GLM auf dem Stativ (mit Passwort), Dauermessung beim Drehen, Polarplot, Abgleich mit dem Baumplot, CSV forestcheck_scan.csv.
- **1.34.6_FC:** Totholz-Karte: bei „Kreis“ zeigt das Bild jetzt den Probekreis mit den Stücken, nach dem Wechsel von „Linie“ auf „Kreis“ verschwinden Linien-Felder und Linien-Bild. Zusatzkarten (Struktur, Verjüngung, Totholz) und die Zusatz-Auswertungen lassen sich auf- und zuklappen (Pfeil vor dem Titel), der Zustand bleibt je Gerät.
- **1.34.5_FC:** Laser-Knopf auch im Baumformular unter „Distanz · Rinde“ (verbinden, „Laser an“, „Messen“); der Wert landet direkt im Feld und wird beim Speichern als Bosch-Messung gekennzeichnet (fc_quelle bosch), solange er nicht von Hand geändert wurde.
- **1.34.4_FC:** Bosch GLM 50-27 CG aus der App auslösen wie mit der Gerätetaste: am Bild und am Baum „Laser an“, zielen, „Messen“ (Befehl C0 56 nach matom-642/Bosch-GLM-BLE). Nach dem Verbinden zeigt die App den Gerätenamen (GAP-Gerätename, beim Suchen sendet der GLM keinen). Auslösen am Gerät geht weiter; Daten und CSV unverändert.
- **1.34.3_FC:** Forschung: Referenzfeld jetzt „Maßband waagerecht bis Rinde“ (1,3 m, Punktseite); gespeichert als ref_abstand_rinde_m, die App rechnet ref_abstand_m = Rinde + BHD/2 (Quelle massband_rinde). Alte Werte bis Stammmitte (Quelle massband) bleiben unverändert.
- **1.34.2_FC:** Forschung: Standbild im Laser-Modus schlägt Stammkanten vor (bei Mehrbild und BHD-Berechnung an); verschobene Kanten werden mit dem Vorschlag als Lernbeispiel gespeichert (kante_auto_*/kante_korr_*/kante_bild_b_px in Baum- und Vergleich-CSV, Import). Modellprüfung zeigt den Abstandsfehler der App gegen Maßband.
- **1.34.1_FC:** Forschung: Referenzfelder am Baum (Maßband bis Stammmitte, 2. Kluppung quer), in wzp_baeume.csv hinten angehängt und beim Import gelesen; forestcheck_vergleich.csv als Schema 2 mit geraet_id (lokale Zufallskennung) und den Referenzfeldern.
- **1.34.0_FC:** Einstellungen: Schalter „Forschung“ (je Gerät, Standard an) blendet Versuche, Modellprüfung und Messvergleich ein oder aus. Neues Blatt „Modellprüfung“: optische BHD-Messungen (Mehrbild roh, median-1, AR-Seitgang) gegen Kluppe/Umfang mit n, Bias, MAE, RMSE und Ausfällen, aufteilbar nach Baumart, BHD-Klasse und Abstand; Vierfeldertafel für WZP-Grenzbäume. Rechnung FC.fehler/pruefTabelle/grenzTafel mit Tests.
- **1.33.12_FC:** Bäume außerhalb der Probe mit Höhe als „nur Höhe“ markiert (zählen nicht, gehen in die Höhenkurve ein). Totholz: Kreis und Linie gemischt werden getrennt berichtet, ohne Gesamtmittel (Kennwerte totholz_verfahren). Warnung bei fehlenden Abständen (n-Baum: Baum ohne Abstand könnte näher sein; Kreis: ohne Abstand als innerhalb gezählt). Am Hang prüft die App Grenzbäume mit waagerechtem Abstand gegen den Grenzkreis zum wirksamen Zählfaktor K (keine doppelte Korrektur).
- **1.33.11_FC:** Punkt ohne Baum zählt erst als Nullaufnahme (G = 0) ins Bestandsmittel, sonst gilt er als noch nicht aufgenommen (Auswertung nennt ihn, Kennwert punkte_ohne_aufnahme). n-Baum-Probe: zusätzlich Prodans Schätzer mit halbem letzten Baum (Nothdurft 2011) in Auswertung, Heft und wzp_ergebnisse.csv (N_ha_prodan_halb); G, dg, Vorrat weiter mit N (alle voll).
- **1.33.10_FC:** Datensicherheit aus 1.33.1: zweites offenes Fenster überschreibt keine neueren Daten mehr, Baum bearbeiten behält gemessenen Abstand und Quelle, Laser-Altwerte werden beim Wechsel geleert, Eingabefokus springt nicht mehr nach. jsQR-Lizenztext beigelegt. Untere Leiste nach Neuladen nicht mehr verdeckt (App-Höhe = sichtbarer Bereich).
- **1.33.9_FC:** Rechenkern-Korrekturen aus ChatGPTs 1.33.1 übernommen (Prüfungen in tests/rechenkern.test.js): nötige Punktzahl als kleinstes n mit t · VK / √n ≤ Ziel (VK 5/8/10 % bei ±10 %: 4/5/7 statt 2/4/6); Laser und Kamera am Hang erst waagerecht projizieren, dann Radius (40,0 statt 39,9 cm; Grenzbaum 10,01 m zählt nicht mehr); H100 offen, wenn die Rangfolge unbekannt ist; Formhöhen-Tarif ohne Gesamtwert, wenn eine Art keinen Tarif hat; QR packt nur, wenn deflate-raw wirklich geht.
- **1.33.8_FC:** Luftbild-Karte: Bestand mit nur einem GPS-Punkt landete weit daneben (Maßstab „1 m“, graue Fläche) – Startansicht jetzt richtig auf Zoom 17. Ohne Standort-Erlaubnis Hinweis, wie man sie gibt.
- **1.33.7_FC:** Punktliste neu: je Bestand eine Karte mit Fortschritt, G ± Fehler und Knöpfen (Hin zum nächsten offenen Punkt, Auswertung, Bearbeiten); Status je Punkt (fertig, unfertig mit Grund, Nullaufnahme, geplante Rasterpunkte); Suche, Filter, Nach Nähe; Bearbeiten/Löschen per langem Druck. Neuer Schalter „Als Nullaufnahme markieren“ (Feld nullaufnahme, nur Anzeige, bleibt in der Sicherung).
- **1.33.6_FC:** Karte mit Luftbild leichter zu finden („Karte · Raster“ in der Punktliste und auf der Startseite, „Luftbild · Fläche und Raster …“ in der Auswertung). Kacheln ohne CORS-Anforderung geladen; ohne Daten springt die Karte zum eigenen GPS-Standort.
- **1.33.5_FC:** QField-Paket wie forestcheck-auswertung PR #3: Grenzkreis für jeden Baum mit Richtung, ohne Abstand als x auf dem Kreis (Felder gemessen, innen NULL); Punkte mit „gezählt“ und „eingemessen“, Beschriftung ab 1:5 000.
- **1.33.4_FC:** QField-Paket: In jedem WZP-Grenzkreis steht der Baum als Punkt (gefüllt = innerhalb, zählt; weiß = außerhalb); Felder innen, baum_x, baum_y wie im QGIS-Skript.
- **1.33.3_FC:** QField-Paket: WZP-Grenzkreise nur noch für Bäume mit gemessenem Abstand und Richtung; der Baum steht als Punkt im Kreis (drin = zählt).
- **1.33.2_FC:** Feldtest 11.12.: 1,3-m-Linie mit Handy am Stamm (Ausweich: Fuß über Bodenfläche) und Kontrolle über die erkannte Bodenfläche; Nah-Nachtragen lässt den Abstand zur Mitte; Fläche und Raster in der App (Karte mit Luftbild, Umranden, Raster wie das QGIS-Skript, Austausch in beide Richtungen, „Hin“ und „Hier Punkt anlegen“); Einstellung Touch-Handschuhe; Strom sparen (Kamera ruht nach 60 s, GPS beim Zählen hört früher auf); Strukturstichprobe entfernt; „Nur Daten“ nur für QGIS; QField-Paket mit Luftbild (Esri), WZP-Grenzkreisen und Raster.
- **1.33.1_FC:** 7-m-Auswahl mit frei wählbarer BHD-Schwelle (Standard 30 cm, im Blatt „7 m“ einstellbar); im Baumplot zeigt Antippen erst eine Kurzinfo (Nr., Art, BHD, Entfernung, Höhe, fm), der Stift öffnet die Bearbeitung.
- **1.33.0_FC:** Feldansicht, interaktiver Baumplot, Mehrbildmessung, 7-m-Auswahl, Beispielwald; Seitgang und Bosch-Laser experimentell.
- **1.32.2_FC** zeigt das ForestCheck-Logo mit einem Nadelbaum und orangefarbenem Haken in der App und auf dem Startbildschirm. Die Messverfahren sind unverändert.
- **1.32.0:** „Hin zu Punkt“ listet die Bäume im Uhrzeigersinn ab Nord (Art, BHD, Richtung, Abstand; nicht gemessene Abstände und Warnungen markiert), ein Baum lässt sich wählen und im Kamerabild suchen („… nach links drehen“, „vor dir“); im Kamerabild stehen zu einem gezählten Baum auch BHD und Abstand; „Nächster Punkt“ mit „Hin zu“ schon ab dem ersten Punkt (bis zum zweiten im 50-m-Raster).
- **1.31.0:** BHD nachtragen auch als Umfang (Maßband, BHD = Umfang : π, `bhd_quelle` = `umfang`); ARCore-Kreuzkluppung prüft den Abstand gegen die 1,3-m-Linie (dünne Stämme: Kreuz traf oft den Hintergrund) und mittelt zwei Messungen nur, wenn sie höchstens 25 % auseinanderliegen; Rückfrage bei unplausiblem BHD vor dem Übernehmen.
- **1.30.2:** „Hin zu Punkt“: der Baumplot des Zielpunkts mit deinem Standort, großer Pfeil zur Mitte, kleiner zu Baum 1; Nachtragen direkt im Kamera-Relaskop (auf den Baum zeigen oder seine Nummer antippen); nach dem Löschen eines Baums rücken die Nummern nach (1, 2, 3 … ohne Lücke).
- **1.30.1:** „Hin zu Punkt“ zeigt den Baumplot des Zielpunkts.
- **1.30.0:** Hin zu einem vorhandenen Punkt: am Punkt „Hin“ bzw. in der Karte „Hin zu P…“ zeigt Meter, Himmelsrichtung und einen Pfeil (mit Kompass in Blickrichtung, sonst Norden oben), offline per GPS.
- **1.29.0:** QField: „Nur Daten (ZIP ohne Projektdatei)“ zum Aktualisieren eines Projekts mit eigenen Karten (die Projektdatei bleibt); im Paket zeigen Baumarten-Farben „andere Baumarten“ und die G-Stufen offene Ränder, damit neue Werte nach dem Austausch der Daten sichtbar bleiben.
- **1.28.0:** QField-Paket: liegen Punkte in Mecklenburg-Vorpommern, ist das Luftbild MV (DOP 20 cm, WMS des LAiV M-V, © GeoBasis-DE/M-V, CC BY 4.0) als Hintergrund eingeschaltet und OpenStreetMap aus; das Luftbild braucht Internet.
- **1.27.0:** Bestand nachträglich bearbeiten (Stift am Bestand in der Punktliste oder Auswertung → „Bestand bearbeiten …“): Name, Forstamt, Revier, Abteilung, Fläche und Mittelhöhe für alle Punkte auf einmal, Umbenennen und Zusammenlegen.
- **1.26.1:** ZIP-Dateien (Alles als ZIP, QField-Paket) enthalten die Ordner als eigene Einträge, damit sie beim Projekt-Import am Handy vollständig entpackt werden.
- **1.26.0:** Auswertung: „Alle Bestände als ein Heft“ (Gesamtbericht mit Überblick über alle Bestände und Summen auf der Fläche, danach die Hefte der Bestände).
- **1.25.1:** Kamera bei n Bäumen und Probekreis ohne den WZP-Hinweis „keine klare Stammkante“.
- **1.25.0:** Handbuch als eigene Seite (`handbuch.html`: Inhalt links, Literaturverzeichnis, druckbar; der Hilfe-Knopf öffnet das Kapitel zum gerade gezeigten Bildschirm); n Bäume und Probekreis auch in der Kamera (Kreuz statt Spalt, Abstand und BHD tippen oder mit ARCore messen, Richtung vom Kompass, die App sagt gleich, ob der Baum zählt); Strukturstichprobe: Bezugsbaum und Nachbarn aus der Aufnahme übernehmen, Nachbarn einzeln antippen und ändern, BHD/Abstand auch mit ARCore vom Bezugsbaum aus, Richtung per Kompass; Merkmal-Karte orange umrandet; Totholz-Knopf direkt unter den Eingaben.
- **1.24.0:** fm je Baum aus BDAT: Formzahl und Rindenfaktor je Baumart, BHD und Höhe als Tabelle aus rBDAT (mittlere Schaftform der BWI), statt Formhöhen-Tarif und Rindenabzug nach RVR am BHD; Startformzahlen = mittlere BDAT-Formzahl der Art; eigene Formzahl unter Einstellungen gilt weiter vor. Im Export steht in fm_quelle jetzt bdat oder formzahl.
- **1.23.0:** weitere Verfahren je Punkt: n-Baum-Stichprobe (6 Bäume nach Prodan, n wählbar) und Probekreise (auch mehrere Kreise mit BHD-Schwelle); zusätzlich am Punkt Strukturstichprobe (M, T, W), Verjüngung (BWI 2022) und Totholz (Kreis BWI 3 oder Linien nach Van Wagner); je Baum Schäden, Habitatbaum-Merkmale, Güte und Auszeichnung mit Auszeigeliste; Oberhöhe H100; Genauigkeit von G live im Zählbild. Auswertung, Bestandsheft (Seite „Weitere Aufnahmen“), Export, Sicherung, Import und QField-Paket kennen alles.
- **1.22.0:** QField-Paket unter Daten: eine ZIP mit Projektdatei wzp_auswertung.qgs (Ebenen, Farben nach Baumart, Beschriftung, Formulare mit Baumplot und Bestandsheft, Verknüpfungen, Hintergrund OpenStreetMap), Daten als GeoJSON (auch die Tabellen), Baumplots (PNG) und Bestandshefte (HTML); in QField als Projekt aus ZIP importieren, in QGIS entpackt öffnen.
- **1.21.0:** Kalibrieren auch mit Zollstock oder am Baum (gekluppter BHD, Abstand bis zur Rinde), Abstand per Knopf 1/2/3/5/10 m; ohne Kalibrierung Hinweis am Punkt und im Zählbild der Knopf „Jetzt kalibrieren“, danach geht es gleich weiter mit dem Zählen.
- **1.20.0:** „Alles als ZIP“ enthält die Baumplots je Punkt als PNG (Ordner baumplots/, Name baumplot_<bestand>_<punkt>.png), wzp_punkte.csv hat am Ende die Spalte baumplot_png mit dem Pfad (nur in der ZIP gefüllt).
- **1.19.1:** Fehler behoben: Umschalter Hell/Dunkel/Wie Gerät verschob die Seite (Bildschirm leer); „Wie Handy“ heißt jetzt „Wie Gerät“.
- **1.19.0:** „Alles als ZIP“ unter Daten: Punkte, Bäume, Ergebnisse, Rindenmuster, Gerät (CSV), drei GeoJSON und eine Sicherung in einer Datei, offline.
- **1.18.0:** Rindenmuster auch unter Daten exportieren (wzp_rinde.csv, am Ende neu: nr, quelle), bestätigte Warnungen je Baum in Spalte warnung (Baum-CSV, GeoJSON, Sicherung).
- **1.17.0:** Rindenmuster ohne Laser sammeln (beim BHD im Höhen-Standbild, Maßstab aus der Marke), mehrere Lernsätze auf einmal importieren, Hinweis „Rinde ähnelt …“ im Standbild, sobald der Lernsatz beim Prüfen klar besser ist als Raten.
- **1.16.0:** fm je Baum auch ohne Rinde (Rindenabzug nach RVR 2023, Anlage VII, am BHD, Näherung) und im Export (Baum-CSV und GeoJSON: Spalten fm_mR, fm_oR, fm_quelle, fm_hoehe am Ende); Warnung beim Eintragen bei unplausibler Höhe oder BHD, Aufnahme nach Bestätigung trotzdem möglich.
- **1.15.0:** fm je Baum in der Baumliste: v = π/4 · d² · h · f, f aus dem Formhöhen-Tarif, sonst Formzahl aus den Einstellungen (Startwerte ohne Quelle, so gekennzeichnet).
- **1.14.0:** Tablet und Handy: Punkte-Liste und Hilfe schieben sich ein (Tablet: Liste beim Start offen, sonst über ☰), Tablet quer mit Aufnahme links und Baumplot live rechts, Handy mit Baumplot als Blatt unten zum Hochwischen; Sicherung lesbar umgebrochen (je Punkt und Baum eine Zeile).
- **1.13.0:** Weitere Punkte: Hinweis am Punkt mit Genauigkeit von G (95 %) und nötiger Punktzahl für ± 10/15/20 %; antippen zeigt vorgeschlagene Punkte im Raster und führt per GPS hin (nur Vorschlag).
- **1.12.1:** Bestandsheft: Lage der Punkte mit Kreisplots (Bäume mit gemessenem Abstand am echten Ort, übrige blass am Grenzkreis), Stämme je ha mit 95-%-Fehlerbalken je Stufe.
- **1.12.0:** neue Farben: Tannen-Petrol mit Orange als Signalfarbe (Hauptknöpfe orange), hell und dunkel; Umschalter Hell / Dunkel / Wie Gerät unter Einstellungen.
- **1.11.0:** BHD nachtragen mit ARCore als Kreuzkluppung: Stammfuß antippen, die App zeichnet 1,3 m darüber eine feste Linie an den Stamm; zwei Messungen etwa 90° auseinander (Blick N/S und O/W), BHD = Mittel; die Richtungen stehen in `bhd_blick_grad` und als Striche im Baumplot.
- **1.10.0:** Bestandsheft je Bestand (Auswertung → „Bestandsheft (Drucken / PDF)“): vier A4-Seiten mit Kennwerten und Streuung, Baumarten, Durchmesserverteilung und Höhenkurven, Lage der Punkte und Baumplots aller Punkte; über das Druckfenster des Browsers als PDF, auch offline.
- **1.9.2:** BHD im selben Standbild wie die Höhe (blaue Kanten bei 1,3 m), Höhe startet im Standbild mit Hilfslinien, BHD mit ARCore für einen schon gezählten Baum nachtragen (ändert den Baum, legt keinen neuen an), Baumplot mit Kreisen nach BHD und Farben nach Baumartengruppe, Baumplot und Karte als Bild (PNG) speichern.
- **1.9.1:** Untergrenze des Vertrauensbereichs nicht unter 0, Hinweis bei unplausiblem Verhältnis Höhe zu BHD, Maßstab der Karte unten rechts.
- **1.9.0:** GPS je Punkt (beim Zählen gemittelt, mit Genauigkeit), Karte der Punkte in der Auswertung (ohne Hintergrund, offline; Fläche zwischen den Punkten, Punktabstand), Baumplot je Punkt (Draufsicht aus Kompassrichtung und gemessenem Abstand), Export als GeoJSON für QGIS und QField.
- **1.8.x:** Baumarten-Auswahl ohne Sträucher, mit 23 fremdländischen Gehölzen und Blatt-und-Frucht-Bildern.
- **1.8.0:** Ablage nach Forstamt, Revier und Abteilung, Baumarten-Auswahl mit Suche, groben Filtern und Blattbildern, Höhe wie mit den Kerben am Flaschenöffner (Standbild mit Linien an Fuß, Spitze und Marke; Meter-Skala beim Peilen).
- **Davor:** Erfassen, Auswerten, Kamera-Relaskop (Stufe 3), Laser am Handy (Stufe 4), Rindenmuster als Versuch (Stufe 6), neue Oberfläche, Teilen per QR-Code und Datei, Kalibrieren mit DIN-A4-Blatt (ohne Maßband mit ARCore), ARCore am Baum (Abstand, BHD, Höhe), Richtungsleiste, Zählfaktor-Vorschlag, Hilfe als rechte Leiste mit Versionsanzeige, Spalt prüfen mit Zollstock, Schnellknöpfe für Baumarten, ARCore mit Prüfungen und Spalt-Probe, Höhe mit dem Neigungssensor, Vorrat nach Formhöhen-Tarif, Kompass geglättet mit Hinweis „schon gezählt“, Bild hell oder invers, Stammkanten im Spalt erkennen (Versuch).
