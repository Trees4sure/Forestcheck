# Formhoehen-Tarif (FH) fuer die WZP-App: V/ha = G/ha * FH(hm)
#
# Liest:    daten/fh_laer_speidel.csv  (abgelesen, v. Laer & Speidel; Ei/Bu/Fi/Ki gleich Rueckseite Goettinger Dendrometer)
#           daten/fh_arten.csv         (Baumartencode der App -> Tarifart)
# Rechnet:  FH = V / G aus den NW-FVA-Ertragstafeln 2021 (R-Paket et.nwfva), wo nicht abgelesen werden kann
# Schreibt: daten/fh_tarif.csv         (Tarifart, hm, FH, Quelle) -> geht in die App
#           daten/fh_vergleich.csv     (abgelesen gegen gerechnet, nur zur Pruefung)
#
# Aufruf im Ordner des Repos:  Rscript tools/fh_tarif.R

# 1  EINSTELLUNGEN ----

hm_stufen  <- seq(14, 40, by = 2)        # Mittelhoehen wie im Tarif v. Laer & Speidel
quelle_ls  <- "v. Laer & Speidel (Formh\u00f6hentarif), abgelesen"
quelle_et  <- "gerechnet: V/G aus NW-FVA-Ertragstafel 2021 (et.nwfva), Mittel \u00fcber alle Ertragsklassen"
# Tarifarten, die aus Ertragstafeln gerechnet werden (nur wo keine abgelesenen Werte vorliegen)
et_arten   <- c(Douglasie = "Douglasie")
# Zum Vergleich gerechnet, aber nicht in den Tarif uebernommen (abgelesen hat Vorrang)
vergleich  <- c(Eiche = "Eiche", Buche = "Buche", Fichte = "Fichte", Kiefer = "Kiefer")

# 2  FH AUS EINER ERTRAGSTAFEL ----

## 2a  je Ertragsklasse FH = V/G ueber Hg linear interpolieren, dann mitteln ----
fh_aus_tafel <- function(tafel, hm) {
  tafel <- tafel[tafel$G > 0 & !is.na(tafel$V), ]
  sapply(hm, function(h) {
    werte <- unlist(lapply(split(tafel, tafel$Ekl), function(t) {
      t <- t[order(t$Hg), ]
      if (h < min(t$Hg) || h > max(t$Hg)) return(NULL)   # nicht extrapolieren
      approx(t$Hg, t$V / t$G, xout = h, ties = mean)$y
    }))
    if (length(werte) == 0) NA_real_ else round(mean(werte), 1)
  })
}

## 2b  Tafel holen (Paket et.nwfva von CRAN) ----
hole_tafel <- function(art) {
  if (!requireNamespace("et.nwfva", quietly = TRUE))
    stop("Paket et.nwfva fehlt: install.packages(\"et.nwfva\")")
  et.nwfva::et_tafel(art)
}

## 2c  CSV mit Semikolon und Dezimalkomma, immer UTF-8 (unabhaengig von der Locale) ----
schreibe_csv2 <- function(df, pfad) {
  zellen <- lapply(df, function(x) {
    if (is.numeric(x)) ifelse(is.na(x), "", sub(".", ",", format(x, trim = TRUE, drop0trailing = TRUE), fixed = TRUE))
    else ifelse(is.na(x), "", enc2utf8(as.character(x)))
  })
  zeilen <- c(paste(names(df), collapse = ";"), do.call(paste, c(zellen, sep = ";")))
  con <- file(pfad, open = "wb"); writeLines(zeilen, con, useBytes = TRUE); close(con)
}

# 3  TARIF ZUSAMMENSETZEN ----

ls_tab <- read.csv2("daten/fh_laer_speidel.csv", encoding = "UTF-8")
names(ls_tab) <- c("tarif_art", "hm_m", "fh_m")
ls_tab$quelle <- quelle_ls

et_tab <- do.call(rbind, lapply(names(et_arten), function(a) {
  fh <- fh_aus_tafel(hole_tafel(et_arten[[a]]), hm_stufen)
  data.frame(tarif_art = a, hm_m = hm_stufen, fh_m = fh, quelle = quelle_et)
}))
et_tab <- et_tab[!is.na(et_tab$fh_m), ]

tarif <- rbind(ls_tab, et_tab)
tarif <- tarif[order(tarif$tarif_art, tarif$hm_m), ]
schreibe_csv2(tarif, "daten/fh_tarif.csv")

# 4  VERGLEICH ABGELESEN GEGEN GERECHNET ----

vgl <- do.call(rbind, lapply(names(vergleich), function(a) {
  fh <- fh_aus_tafel(hole_tafel(vergleich[[a]]), hm_stufen)
  abgelesen <- ls_tab$fh_m[match(paste(a, hm_stufen), paste(ls_tab$tarif_art, ls_tab$hm_m))]
  data.frame(tarif_art = a, hm_m = hm_stufen, fh_abgelesen = abgelesen, fh_ertragstafel = fh,
             abweichung_prozent = round(100 * (fh / abgelesen - 1), 1))
}))
schreibe_csv2(vgl, "daten/fh_vergleich.csv")

message("fh_tarif.csv: ", nrow(tarif), " Zeilen; fh_vergleich.csv: ", nrow(vgl), " Zeilen")

# 5  TARIF IN DIE APP SCHREIBEN (wzp.html zwischen den Marken) ----

zahl_js <- function(x) sub("\\.?0+$", "", formatC(x, format = "f", digits = 1))
arten_map <- read.csv2("daten/fh_arten.csv", encoding = "UTF-8")
tarif_js <- paste0("  const FH_TARIF = {\n", paste0(sapply(split(tarif, tarif$tarif_art), function(t) {
  paste0("    \"", t$tarif_art[1], "\": [", paste0("[", t$hm_m, ", ", zahl_js(t$fh_m), "]", collapse = ", "), "]")
}), collapse = ",\n"), "\n  };")
quellen_js <- paste0("  const FH_QUELLE = {\n", paste0(sapply(split(tarif, tarif$tarif_art), function(t) {
  paste0("    \"", t$tarif_art[1], "\": \"", t$quelle[1], "\"")
}), collapse = ",\n"), "\n  };")
arten_js <- paste0("  const FH_ARTEN = { ", paste0("\"", arten_map$code, "\": \"", arten_map$tarif_art, "\"", collapse = ", "), " };")

html <- readLines("wzp.html", encoding = "UTF-8", warn = FALSE)
anfang <- grep("/* fh-tarif:anfang", html, fixed = TRUE)
ende   <- grep("/* fh-tarif:ende", html, fixed = TRUE)
if (length(anfang) != 1 || length(ende) != 1 || ende <= anfang) stop("Marken fh-tarif in wzp.html nicht gefunden.")
html <- c(html[1:anfang], tarif_js, quellen_js, arten_js, html[ende:length(html)])
con <- file("wzp.html", open = "wb"); writeLines(enc2utf8(html), con, useBytes = TRUE); close(con)
message("wzp.html: FH-Tarif eingetragen (", length(unique(tarif$tarif_art)), " Tarifarten, ", nrow(arten_map), " Baumartencodes)")
