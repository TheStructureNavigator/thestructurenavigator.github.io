# Pipeline galerii astrofotografii

Lokalne przygotowanie danych dla `portfolio/astro/`. FITS i oryginalne JPG **nigdy** nie trafiają do repozytorium
ani na GitHub Pages — publikowane są tylko WebP, `gallery.json` i kod galerii.

## Dodanie zdjęcia
1. Dopisz wpis do `photos.json` (`id`, `fits`, `jpg`, tytuł/opis PL+EN, `objects` = nazwy z OpenNGC, opcjonalnie `stars`
   z własnymi współrzędnymi i źródłem). Ścieżki plików są względem `source_dir`.
2. `python tools/astro/build_gallery.py [--gaia] [--only ID]`
3. Obejrzyj `tools/astro/report/<id>/` (`validation.json`, `overlay.jpg`, `crop_*.jpg`), potem zacommituj
   `portfolio/astro/data/gallery.json` i `portfolio/astro/img/<id>/`.

Wymagane: Python 3, `numpy scipy astropy opencv-python` (`requests` tylko dla `--gaia`).

## Co robi walidacja
- WCS z nagłówka FITS (astropy; TAN, PC/CD, SIP) — oceniany po parametrach, nie po fladze `PLTSOLVD`.
- Gwiazdy wykrywane osobno na FITS i na JPG; dopasowanie w 4 orientacjach (identity/flip X/flip Y/rot180) i dopasowana
  transformacja afiniczna FITS→JPG. Progi: ≥300 dopasowań, ≥30% gwiazd, rms ≤1,5 px, p95 ≤3 px.
- `--gaia`: dodatkowa kontrola WCS względem Gaia DR3 (G<10.5), wynik w cache. Brak sieci = „skipped”, nie błąd.
- Walidacja nieudana → zdjęcie jest w galerii, ale z `"markers": null` (bez oznaczeń); powód w `validation.json`.
- Nie obsługiwane: JPG kadrowany/obrócony o kąt inny niż 90° względem FITS (walidacja zgłosi niezgodność proporcji).

## Dane
- Obiekty: OpenNGC (CC BY-SA 4.0), plik `NGC.csv`. Rozmiary katalogowe obiektów rozległych są przybliżeniem —
  galeria pokazuje je tylko jako tekst, a oznaczenie to stały pierścień w pozycji katalogowej.
- Gwiazdy spoza OpenNGC: współrzędne wpisane w `photos.json` wraz ze źródłem (np. Gaia DR3).
