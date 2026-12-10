# Formzahl und Rindenfaktor je Baumart aus BDAT fuer die WZP-App (fm je Baum)
#
# Rechnet:  mit BDAT (R-Paket rBDAT, FVA Baden-Wuerttemberg) je BDAT-Baumart auf einem Raster BHD x Hoehe
#           - Derbholzformzahl f = V_Derbholz_mR / (pi/4 * d^2 * h)   (mittlere Schaftform der BWI)
#           - Rindenfaktor k = V_Derbholz_oR / V_Derbholz_mR
#           - Startformzahl = Median von f bei BHD 14-80 cm und h/d 50-120
# Schreibt: daten/fm_bdat_formzahl.csv  (modell, d_cm, h_m, f)
#           daten/fm_bdat_rinde.csv     (bdat_art, d_cm, h_m, k)
#           daten/fm_bdat_arten.csv     (bdat_art, name, modell, fz_start)
#           den Block zwischen /* fm-bdat:anfang */ und /* fm-bdat:ende */ in wzp.html
# Gleiche Formzahl-Flaechen (BDAT rechnet manche Arten mit derselben Schaftform) stehen nur einmal drin.
#
# Aufruf im Ordner des Repos:  Rscript tools/fm_bdat.R   (braucht install.packages("rBDAT"))

# 1  EINSTELLUNGEN ----

d_f <- c(7, 8, 9, 10, 12, 14, 16, 18, 20, 23, 26, 30, 35, 40, 45, 50, 60, 70, 80, 100)   # Raster Formzahl
h_f <- seq(4, 50, by = 2)
d_k <- c(7, 10, 15, 20, 30, 40, 50, 60, 80, 100)                                           # Raster Rinde
h_k <- c(4, 8, 14, 20, 28, 36, 50)

suppressMessages(library(rBDAT))
arten <- getSpeciesCode()[, c("ID", "lang")]
arten$lang <- c("Fichte", "Sitka-Fichte", "Tanne", "K\u00fcstentanne", "Kiefer", "Schwarzkiefer", "Weymouthskiefer",
                "Douglasie", "L\u00e4rche", "Europ. L\u00e4rche", "Jap. L\u00e4rche", "Thuja", "Tsuga", "sonst. Nadelb\u00e4ume",
                "Buche", "Hainbuche", "Eiche", "Roteiche", "Pappel", "Balsampappel", "Esche", "Ahorn", "Bergahorn",
                "Spitzahorn", "Feldahorn", "Birke", "Linde", "Erle", "Kirsche", "Ulme", "Robinie", "Elsbeere",
                "Kastanie", "Weide", "sonst. Laubb\u00e4ume", "Vogelbeere")[arten$ID]

# 2  BDAT RECHNEN ----

vol <- function(spp, d, h, rinde) getVolume(data.frame(spp = spp, D1 = d, H = h), bark = rinde)

## 2a  Formzahl je Art auf dem Raster ----
rf <- expand.grid(d = d_f, h = h_f)
f_art <- sapply(arten$ID, function(s) round(vol(s, rf$d, rf$h, TRUE) / (pi / 4 * (rf$d / 100)^2 * rf$h), 3))

## 2b  gleiche Flaechen zusammenfassen ----
schluessel <- apply(f_art, 2, paste, collapse = ",")
modell <- match(schluessel, unique(schluessel))
f_mod <- f_art[, !duplicated(schluessel), drop = FALSE]

## 2c  Rindenfaktor je Art ----
rk <- expand.grid(d = d_k, h = h_k)
k_art <- sapply(arten$ID, function(s) {
  mr <- vol(s, rk$d, rk$h, TRUE); or <- vol(s, rk$d, rk$h, FALSE)
  round(ifelse(mr > 0, or / mr, NA), 3)
})
for (j in seq_len(ncol(k_art))) {                     # Luecken (V = 0) mit dem naechsten Wert gleicher Hoehe fuellen
  m <- matrix(k_art[, j], length(d_k))
  for (i in seq_len(ncol(m))) if (anyNA(m[, i])) m[, i] <- approx(d_k, m[, i], d_k, rule = 2)$y
  k_art[, j] <- round(as.vector(m), 3)
}

## 2d  Startformzahl: Median bei BHD 14-80 cm, h/d 50-120 ----
fein <- expand.grid(d = seq(14, 80, 2), h = seq(8, 44, 1))
fein <- fein[fein$h / (fein$d / 100) >= 50 & fein$h / (fein$d / 100) <= 120, ]
fz_start <- sapply(arten$ID, function(s) round(median(vol(s, fein$d, fein$h, TRUE) / (pi / 4 * (fein$d / 100)^2 * fein$h)), 2))

# 3  CSV SCHREIBEN ----

schreibe_csv2 <- function(df, pfad) {
  zellen <- lapply(df, function(x) {
    if (is.numeric(x)) ifelse(is.na(x), "", sub(".", ",", format(x, trim = TRUE, drop0trailing = TRUE), fixed = TRUE))
    else ifelse(is.na(x), "", enc2utf8(as.character(x)))
  })
  zeilen <- c(paste(names(df), collapse = ";"), do.call(paste, c(zellen, sep = ";")))
  con <- file(pfad, open = "wb"); writeLines(zeilen, con, useBytes = TRUE); close(con)
}
schreibe_csv2(do.call(rbind, lapply(seq_len(ncol(f_mod)), function(j) data.frame(modell = j, d_cm = rf$d, h_m = rf$h, f = f_mod[, j]))),
              "daten/fm_bdat_formzahl.csv")
schreibe_csv2(do.call(rbind, lapply(seq_along(arten$ID), function(j) data.frame(bdat_art = arten$ID[j], d_cm = rk$d, h_m = rk$h, k = k_art[, j]))),
              "daten/fm_bdat_rinde.csv")
schreibe_csv2(data.frame(bdat_art = arten$ID, name = arten$lang, modell = modell, fz_start = fz_start), "daten/fm_bdat_arten.csv")

# 4  BLOCK IN WZP.HTML ----

promille <- function(x) paste(round(1000 * x), collapse = ",")
zeilen <- c(
  "  /* fm-bdat:anfang */",
  paste0("  /* Erzeugt von tools/fm_bdat.R mit rBDAT ", packageVersion("rBDAT"), " - nicht von Hand \u00e4ndern. Werte in Promille. */"),
  "  const BDAT_FM = {",
  paste0("    d: [", paste(d_f, collapse = ", "), "], h: [", paste(h_f, collapse = ", "), "],"),
  paste0("    dk: [", paste(d_k, collapse = ", "), "], hk: [", paste(h_k, collapse = ", "), "],"),
  "    f: [   // je Formzahl-Modell: BHD-Stufen nacheinander, je Stufe alle H\u00f6hen",
  paste0("      [", apply(f_mod, 2, function(x) promille(matrix(x, length(d_f)) |> t() |> as.vector())), "],"),
  "    ],",
  "    art: {   // BDAT-Nr.: [Name, Formzahl-Modell (ab 0), Startformzahl, Rindenfaktor wie f]",
  paste0("      ", arten$ID, ": [\"", arten$lang, "\", ", modell - 1, ", ", fz_start, ", [",
         apply(k_art, 2, function(x) promille(matrix(x, length(d_k)) |> t() |> as.vector())), "]],"),
  "    },",
  "  };",
  "  /* fm-bdat:ende */")
html <- readLines("wzp.html", encoding = "UTF-8", warn = FALSE)
a <- grep("/* fm-bdat:anfang */", html, fixed = TRUE); e <- grep("/* fm-bdat:ende */", html, fixed = TRUE)
if (length(a) != 1 || length(e) != 1) stop("Marken fm-bdat in wzp.html nicht gefunden")
html <- c(html[seq_len(a - 1)], zeilen, html[(e + 1):length(html)])
con <- file("wzp.html", open = "wb"); writeLines(enc2utf8(html), con, useBytes = TRUE); close(con)

message("Formzahl-Modelle: ", ncol(f_mod), " fuer ", nrow(arten), " BDAT-Arten; Block in wzp.html geschrieben")
