# Sprachen der App

Deutsch ist der Ausgangstext und steht weiter im Code von `wzp.html`. Jede weitere Sprache ist eine Datei hier, zuerst `en.js` (English).

## So funktioniert es

- Einstellungen → Anzeige → Sprache. Die Wahl gilt nur für dieses Gerät (`geraet.sprache`) und lädt die Seite neu. Messdaten bleiben unberührt.
- Feste Texte der Seite tauscht die App beim Start aus (Textstellen, `title`, `placeholder`, `aria-label`, `alt`). Absätze mit `<strong>` usw. stehen als ganzer Absatz in der Liste.
- Texte aus dem Script laufen über `TX("Deutscher Text")`, mit Platzhaltern `TX("Punkt {n} gespeichert", { n })`.
- Fehlt eine Übersetzung, erscheint der deutsche Text. Nichts geht kaputt.
- Unverändert in jeder Sprache: CSV-Spalten, JSON-Sicherung `wzp-sicherung-1`, Speicherschlüssel, Baumart-Codes, Rechenkern.

## Bei jedem neuen Text

1. Neuer Text in `wzp.html` → Eintrag in `en.js` (`"Deutsch": "English"`), Platzhalter gleich lassen.
2. Neues Fachwort → Zeile in `fachwoerter.csv` (`de;en;beleg;vorschlag;hinweis`). Ohne Beleg bleibt `en` leer, der Vorschlag steht in `vorschlag`.
3. `node --test tests/sprachen.test.js` prüft: Platzhalter, Fachwörter (enthält ein deutscher Text „Grenzbaum“, muss der englische „borderline tree“ enthalten) und dass die fertigen Bereiche vollständig übersetzt sind.

## Fertig übersetzte Bereiche

| Schritt | Bereich | Version |
| --- | --- | --- |
| 1 | Startsperre, Kopfzeile, Navigation unten, Kopf der Punktliste, Einstellungen | 1.35.0 |

## Belege der Fachwörter

- **BW**: Brack & Wood (1998): Forest Mensuration. ANU, Fenner School (Online-Fassung). Index: https://fennerschool-associated.anu.edu.au/mensuration/index.htm
- **IIASA**: IIASA Forestry Program, Glossary: https://previous.iiasa.ac.at/Research/FOR/forest_cdrom/english/gloss_en.html

Ein englischer Begriff ohne Beleg wird in der App nicht als Fachwort festgelegt.
