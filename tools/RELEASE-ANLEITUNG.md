# ForestCheck – Release-Skript

Voraussetzung: Node.js ab Version 20 und eine lokale Kopie des Branches `testing_version`.
`tools/release.js` in den bestehenden Ordner `tools/` kopieren. Befehle im Hauptverzeichnis des Repositorys ausführen (PowerShell, CMD oder Git Bash).

```powershell
node tools/release.js --check
node tools/release.js 1.32.2 --apply
node tools/release.js 1.32.3
node tools/release.js 1.32.3 --apply --note "Beschreibung der Änderungen"
```

Der zweite Befehl synchronisiert die im geprüften Stand noch auf 1.32.1_FC gesetzten Test-Erwartungen; der dritte zeigt nur die Vorschau. Die vierte Zeile bereitet ein neues Release vor und führt die bestehenden Node-Tests aus. Bei einem Testfehler werden die Änderungen des Skripts zurückgesetzt. Danach `git diff` prüfen, selbst committen und pushen.

Das Skript synchronisiert App, Service Worker, Manifest, Index, Handbuch, aktuelle README-Angabe und vier Versionsreferenzen im Mehrbild-Test. `_FC` wird automatisch ergänzt. Die Versionshistorie, Speicher-IDs und historischen HTML-Dateien bleiben unverändert. Mit `--note` kann ein neuer Historieneintrag ergänzt werden. Es werden weder Icon-Dateien noch Messlogik verändert.

Die Ersetzungsmuster sind bewusst auf die am 13.12.2026 geprüfte Dateistruktur zugeschnitten. Bei einer geänderten Struktur (z.B. entfernten Test-Hinweisen) bricht das Skript bei abweichenden Trefferzahlen ab; die entsprechenden Regeln müssen dann angepasst werden. Die vorgeschlagenen Änderungen an der Kopfzeile allein ändern die Trefferzahlen nicht.

Geprüft mit Node.js 22 anhand einer vereinfachten lokalen Teststruktur; keine Ausführung der vollständigen Original-Testsuite in dieser Umgebung. Das Skript führt diese im lokalen Repository beim Anwenden automatisch aus.
