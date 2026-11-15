# Pipeline galerii astrofotografii

Lokalne przygotowanie danych dla `portfolio/astro/`. FITS i oryginalne JPG **nigdy** nie trafiają do repozytorium
ani na GitHub Pages — publikowane są tylko WebP, `gallery.js` i kod galerii. Katalogi astronomiczne leżą lokalnie
w `tools/astro/cache/catalogs/` (poza repozytorium, `.gitignore`).

## Dodanie zdjęcia
1. Dopisz wpis do `photos.json` (`id`, `fits`, `jpg`, `type`, tytuł/opis PL+EN). Ścieżki plików są względem `source_dir`.
   Obiekty znajdują się **automatycznie** — nie ma listy obiektów do uzupełniania.
2. Jednorazowo: `python tools/astro/fetch_catalogs.py` (HYG, Sharpless, LDN, Barnard do cache; OpenNGC to plik `NGC.csv`).
3. `python tools/astro/build_gallery.py [--gaia] [--only ID] [--star-mag 6.0]`
4. Obejrzyj `tools/astro/report/<id>/` (`validation.json`, `objects.json`, `overlay.jpg`, kadr kontrolny), potem commit
   `portfolio/astro/data/gallery.js` i `portfolio/astro/img/<id>/`.

Wymagane: Python 3, `numpy scipy astropy opencv-python` (`requests` tylko dla `--gaia`).

## Obiekty i katalogi (S3)
Grupy: `ngc` (NGC + Messier), `ic`, `sh2`, `ldn` (LDN + Barnard), `star` (jasne gwiazdy, domyślnie V ≤ 6,0).
Wyszukiwanie: WCS (TAN, PC/CD, SIP) -> piksele FITS -> zweryfikowana transformacja do JPG -> odrzucenie poza kadrem.

Konfiguracja w `photos.json` (wszystko opcjonalne, na poziomie głównym lub w zdjęciu):
- `"catalogs": {"ngc": "required", "ic": "required", "star": "optional", "sh2": "optional", "ldn": "optional"}`
  (wartości: `required` — brak katalogu zatrzymuje generowanie; `optional` — ostrzeżenie w logu, raporcie i
  `validation.json`; `false` — wyłączony)
- `"star_mag_limit": 6.0` (albo `--star-mag`)
- `"exclude": ["IC 1340", "NGC 6974"]` — pomija obiekty (po id, etykiecie lub nazwie alternatywnej)
- `"extra_objects": [{"label": "...", "ra": 0.0, "dec": 0.0, "group": "ngc", "type": "...", "size_arcmin": [..], "mag": ..}]`
- `"control": {"label", "ra", "dec", "source"}` — obiekt kontrolny z niezależnymi współrzędnymi (np. 52 Cygni z Gaia):
  musi zostać znaleziony w katalogu gwiazd w promieniu 3″, inaczej ostrzeżenie.
- Dawne pola `objects` i `stars` są ignorowane (z ostrzeżeniem).

Deduplikacja: wiersze `Dup`/`NonEx` OpenNGC są pomijane; Messier to jeden znacznik z nazwą alternatywną
(`M 31 · NGC 224`); wpisy NGC/IC typu `*`/`**` pokrywające się z gwiazdą HYG (≤ 20″) są odrzucane. Sh2-103 (cały kompleks
Cygnus Loop) pozostaje osobnym obiektem. Oznaczenia pokazują pozycję katalogową, nie kontury obiektów rozległych.

## Źródła i licencje
| Grupa | Źródło | Licencja | Publikowane |
|---|---|---|---|
| ngc, ic | OpenNGC (`NGC.csv`) | CC BY-SA 4.0 | tak |
| star | HYG Database v4.1 (astronexus) | CC BY-SA 4.0 | tak |
| sh2 | VizieR VII/20, Sharpless 1959 | **niepotwierdzona** | **nie** |
| ldn | VizieR VII/7A (Lynds 1962) + VII/220A (Barnard 1927) | **niepotwierdzona** | **nie** |

Katalogi z CDS/VizieR są obsługiwane (wyszukiwanie, raport, `objects.json`), ale `META[...]["publishable"] = False`
w `catalogs.py` wyklucza je z `gallery.js`, dopóki nie zostaną potwierdzone zasady redystrybucji (strona zasad CDS była
niedostępna; ogólne zasady VizieR mówią o użyciu naukowym i obowiązku cytowania autorów oryginału). Po potwierdzeniu
wystarczy zmienić tę flagę. Dane CC BY-SA 4.0 (OpenNGC, HYG): atrybucja jest w panelu Info (pole `credits`), a opublikowany
podzbiór jest dziełem zależnym na tej samej licencji.

## Walidacja
- WCS z nagłówka FITS (astropy; TAN, PC/CD, SIP) — oceniany po parametrach, nie po fladze `PLTSOLVD`. Gdy WCS został
  usunięty przez obróbkę, `"wcs_reference": "plik.fit"` przenosi go z rozwiązanego obrazu referencyjnego (dopasowanie gwiazd).
- Gwiazdy wykrywane osobno na FITS i na JPG; dopasowanie w 4 orientacjach i dopasowana transformacja afiniczna.
  Progi: ≥300 dopasowań, ≥30% gwiazd, rms ≤1,5 px, p95 ≤3 px.
- `--gaia`: dodatkowa kontrola względem Gaia DR3 (G<10.5), wynik w cache. Brak sieci = „skipped”.
- Walidacja nieudana (lub brak WCS) -> zdjęcie jest w galerii, ale z `"markers": null` (bez oznaczeń).
