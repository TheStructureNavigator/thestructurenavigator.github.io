#!/usr/bin/env python
"""Lokalny pipeline galerii astrofotografii (nic z tego nie trafia do przeglądarki).

FITS (nagłówek WCS + gwiazdy) + JPG + katalog OpenNGC
  -> walidacja zgodności FITS/JPG na gwiazdach
  -> RA/Dec obiektów -> piksele JPG -> ułamki szerokości/wysokości
  -> site/astro/data/gallery.js + zoptymalizowane WebP
  -> tools/astro/report/<id>/ (validation.json, overlay, kadry kontrolne)

Obiekty są wyszukiwane automatycznie w katalogach lokalnych (tools/astro/catalogs.py): NGC/Messier, IC,
Sharpless, LDN/Barnard i jasne gwiazdy. Do gallery.js trafiają tylko obiekty z kadru i tylko z katalogów,
których licencja pozwala na publikację (META[...]["publishable"]).

Użycie:  python tools/astro/build_gallery.py [--gaia] [--only ID] [--star-mag 6.0]
  --gaia      dodatkowa, opcjonalna kontrola WCS względem Gaia DR3 (wymaga sieci; wynik w cache)
  --star-mag  limit jasności gwiazd V (domyślnie 6.0; także "star_mag_limit" w photos.json)
Wymagane: numpy, scipy, astropy, opencv-python.  Opcjonalnie: requests (tylko z --gaia).
"""
import argparse, csv, io, json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))  # także pod python -I
import cv2
import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from astropy.wcs.utils import proj_plane_pixel_scales
from scipy.ndimage import maximum_filter
from scipy.spatial import cKDTree

import catalogs as catmod
import composition
import jpeg_meta
from catalogs import CatalogError, META, norm

ROOT = Path(__file__).resolve().parents[2]
TOOLS = Path(__file__).resolve().parent
OUT = ROOT / "site" / "astro"
REPORT = TOOLS / "report"
CACHE = TOOLS / "cache"

# Progi akceptacji (w pikselach pełnej rozdzielczości JPG)
MIN_MATCHED = 300
MIN_MATCH_FRACTION = 0.30
MAX_RMS_PX = 1.5
MAX_P95_PX = 3.0
GAIA_MIN_FRACTION = 0.60
GAIA_MAX_MEDIAN_PX = 2.0

WEBP = {"thumb": (1100, 80), "view": (2200, 82), "zoom": (4400, 80)}  # (dłuższy bok, jakość)
PART_WEBP = {"thumb": (640, 80), "view": (1300, 85)}  # osobne zdjęcia zestawu (kadr natywny, bez powiększania)


DEFAULT_CATALOGS = {"ngc": "required", "ic": "required", "star": "optional", "sh2": "optional", "ldn": "optional"}
WARNINGS = []


def warn(msg):
    print("  UWAGA:", msg)
    WARNINGS.append(msg)


# ---------------------------------------------------------------- gwiazdy
def detect_stars(img, n=4000, k=8.0):
    """Wysokoprzepustowy filtr + maksima lokalne + centroid. Zwraca (N,2) x,y (0-based)."""
    img = img.astype(np.float32)
    b = cv2.GaussianBlur(img, (0, 0), 2.0) - cv2.GaussianBlur(img, (0, 0), 12.0)
    sig = 1.4826 * np.median(np.abs(b - np.median(b)))
    pk = (b == maximum_filter(b, size=13)) & (b > k * sig)
    ys, xs = np.nonzero(pk)
    h, w = img.shape
    keep = (xs > 4) & (xs < w - 5) & (ys > 4) & (ys < h - 5)
    xs, ys = xs[keep], ys[keep]
    order = np.argsort(b[ys, xs])[::-1][:n]
    xs, ys = xs[order], ys[order]
    out = []
    for x, y in zip(xs, ys):
        win = np.clip(b[y - 2:y + 3, x - 2:x + 3], 0, None)
        s = win.sum()
        if s <= 0:
            continue
        gx, gy = np.meshgrid(np.arange(-2, 3), np.arange(-2, 3))
        out.append((x + (win * gx).sum() / s, y + (win * gy).sum() / s))
    return np.array(out)


def match(a, b, tol):
    """Wzajemni najbliżsi sąsiedzi a->b w promieniu tol. Zwraca indeksy (ia, ib)."""
    ta, tb = cKDTree(a), cKDTree(b)
    d, j = tb.query(a, distance_upper_bound=tol)
    ok = np.isfinite(d)
    ia = np.nonzero(ok)[0]
    ib = j[ok]
    back = ta.query(b[ib])[1]
    m = back == ia
    return ia[m], ib[m]


def fit_affine(src, dst):
    A = np.c_[src, np.ones(len(src))]
    M, *_ = np.linalg.lstsq(A, dst, rcond=None)
    return M  # (3,2): dst = [x y 1] @ M


def apply_affine(M, p):
    p = np.atleast_2d(p)
    return np.c_[p, np.ones(len(p))] @ M


def validate_fits_vs_jpg(fits_stars, jpg_stars, fits_shape, jpg_shape):
    """Dopasowanie gwiazd FITS->JPG. Testuje 4 orientacje (id, flipY, flipX, rot180) z ewentualną
    jednorodną zmianą skali; wynik to dopasowana transformacja afiniczna FITS->JPG i jej reszty."""
    fh, fw = fits_shape
    jh, jw = jpg_shape
    scale = jw / fw
    if abs(jh / fh - scale) > 0.01:
        return {"status": "failed", "reason": f"proporcje JPG {jw}x{jh} nie pasują do FITS {fw}x{fh} "
                                              "(kadrowanie/obrót nieobsługiwane)"}, None
    cands = {}
    for name, (sx, sy) in {"identity": (1, 1), "flip_y": (1, -1), "flip_x": (-1, 1), "rot180": (-1, -1)}.items():
        p = fits_stars.copy()
        if sx < 0:
            p[:, 0] = fw - 1 - p[:, 0]
        if sy < 0:
            p[:, 1] = fh - 1 - p[:, 1]
        p *= scale
        ia, ib = match(p, jpg_stars, tol=6.0)
        cands[name] = (len(ia), p, ia, ib)
    best = max(cands, key=lambda k: cands[k][0])
    n0, p, ia, ib = cands[best]
    info = {"candidates_matched": {k: v[0] for k, v in cands.items()}, "orientation": best}
    if n0 < 20:
        info.update(status="failed", reason="brak spójnego dopasowania gwiazd w żadnej orientacji")
        return info, None
    M = None
    for tol in (6.0, 3.0, 2.0):
        M = fit_affine(p[ia], jpg_stars[ib])
        ia, ib = match(apply_affine(M, p), jpg_stars, tol=tol)
    M = fit_affine(p[ia], jpg_stars[ib])
    res = np.linalg.norm(apply_affine(M, p[ia]) - jpg_stars[ib], axis=1)
    n_ref = min(len(fits_stars), len(jpg_stars))
    frac = len(ia) / max(n_ref, 1)
    info.update(
        stars_fits=len(fits_stars), stars_jpg=len(jpg_stars), matched=int(len(ia)),
        match_fraction=round(float(frac), 3), rms_px=round(float(np.sqrt((res ** 2).mean())), 3),
        median_px=round(float(np.median(res)), 3), p95_px=round(float(np.percentile(res, 95)), 3),
        affine_linear=[[round(float(M[0, 0]), 6), round(float(M[1, 0]), 6)],
                       [round(float(M[0, 1]), 6), round(float(M[1, 1]), 6)]],
        affine_shift_px=[round(float(M[2, 0]), 2), round(float(M[2, 1]), 2)],
        scale_fits_to_jpg=round(float(scale), 6),
    )
    reasons = []
    if len(ia) < MIN_MATCHED:
        reasons.append(f"za mało dopasowań ({len(ia)} < {MIN_MATCHED})")
    if frac < MIN_MATCH_FRACTION:
        reasons.append(f"niski udział dopasowań ({frac:.2f} < {MIN_MATCH_FRACTION})")
    if info["rms_px"] > MAX_RMS_PX or info["p95_px"] > MAX_P95_PX:
        reasons.append(f"zbyt duże reszty (rms {info['rms_px']} px, p95 {info['p95_px']} px)")
    info["status"] = "ok" if not reasons else "failed"
    if reasons:
        info["reason"] = "; ".join(reasons)

    def to_jpg(xy_fits):  # FITS 0-based (x,y) -> JPG 0-based
        q = np.atleast_2d(np.asarray(xy_fits, float)).copy()
        if best in ("flip_x", "rot180"):
            q[:, 0] = fw - 1 - q[:, 0]
        if best in ("flip_y", "rot180"):
            q[:, 1] = fh - 1 - q[:, 1]
        return apply_affine(M, q * scale)

    return info, to_jpg


class Astrometry:
    """Odwzorowanie niebo <-> piksele (0-based) FITS. Albo wprost z WCS nagłówka, albo przez
    dopasowanie gwiazd do rozwiązanego obrazu referencyjnego (gdy obróbka usunęła WCS)."""

    def __init__(self, world2pix, pix2world, scale_as, source, info=None):
        self.world2pix, self.pix2world, self.scale_as, self.source, self.info = world2pix, pix2world, scale_as, source, info or {}

    @classmethod
    def from_wcs(cls, w, scale_as):
        return cls(lambda ra, de: np.array(w.all_world2pix(ra, de, 0), float).reshape(2, -1),
                   lambda x, y: np.array(w.all_pix2world(x, y, 0), float).reshape(2, -1), scale_as, "header")

    @classmethod
    def from_reference(cls, ref_w, ref_scale_as, M_new2ref, M_ref2new, scale_ratio, source, info):
        def w2p(ra, de):
            rx, ry = ref_w.all_world2pix(ra, de, 0)
            return apply_affine(M_ref2new, np.c_[np.atleast_1d(rx), np.atleast_1d(ry)]).T

        def p2w(x, y):
            r = apply_affine(M_new2ref, np.c_[np.atleast_1d(x), np.atleast_1d(y)])
            return np.array(ref_w.all_pix2world(r[:, 0], r[:, 1], 0), float)
        return cls(w2p, p2w, ref_scale_as * scale_ratio, source, info)


def _hp_small(a, f=4):
    a = cv2.resize(a, (a.shape[1] // f, a.shape[0] // f), interpolation=cv2.INTER_AREA)
    return (a - cv2.GaussianBlur(a, (0, 0), 6)).astype(np.float32)


def register_to_reference(new_lum, ref_lum, new_stars, ref_stars):
    """Szuka położenia obrazu new w obrazie ref (4 orientacje, skala ~1, przesunięcie), potem dopasowuje
    transformację afiniczną na gwiazdach. Zwraca (M_new2ref, M_ref2new, scale, info); przy porażce M=None."""
    f = 4
    O = _hp_small(ref_lum, f)
    nh, nw = new_lum.shape
    best = None
    for name, (sx, sy) in {"identity": (1, 1), "flip_y": (1, -1), "flip_x": (-1, 1), "rot180": (-1, -1)}.items():
        t = _hp_small(new_lum[::sy, ::sx], f)
        if t.shape[0] > O.shape[0] or t.shape[1] > O.shape[1]:
            continue
        _, mx, _, loc = cv2.minMaxLoc(cv2.matchTemplate(O, np.ascontiguousarray(t), cv2.TM_CCOEFF_NORMED))
        if best is None or mx > best[0]:
            best = (mx, name, sx, sy, loc[0] * f, loc[1] * f)
    info = {"template_corr": round(float(best[0]), 3) if best else None, "orientation": best[1] if best else None}
    if not best or best[0] < 0.15:
        info.update(status="failed", reason="nie znaleziono obrazu w referencji (zbyt słaba korelacja)")
        return None, None, None, info
    _, name, sx, sy, ox, oy = best
    p = new_stars.copy()
    if sx < 0:
        p[:, 0] = nw - 1 - p[:, 0]
    if sy < 0:
        p[:, 1] = nh - 1 - p[:, 1]
    p = p + [ox, oy]
    ia, ib = match(p, ref_stars, tol=10.0)
    if len(ia) < 20:
        info.update(status="failed", reason="brak spójnego dopasowania gwiazd do referencji")
        return None, None, None, info
    M = fit_affine(new_stars[ia], ref_stars[ib])
    for tol in (6.0, 3.0, 2.0):
        ia, ib = match(apply_affine(M, new_stars), ref_stars, tol=tol)
        M = fit_affine(new_stars[ia], ref_stars[ib])
    res = np.linalg.norm(apply_affine(M, new_stars[ia]) - ref_stars[ib], axis=1)
    L = M[:2, :].T  # część liniowa: ref = L @ new + t
    scale = float(np.sqrt(abs(np.linalg.det(L))))
    q = apply_affine(M, new_stars)
    rh, rw = ref_lum.shape
    n_in = int(((q[:, 0] > 0) & (q[:, 0] < rw) & (q[:, 1] > 0) & (q[:, 1] < rh)).sum())
    frac = len(ia) / max(n_in, 1)
    info.update(matched=int(len(ia)), stars_in_overlap=n_in, match_fraction=round(frac, 3),
                rms_px=round(float(np.sqrt((res ** 2).mean())), 3), p95_px=round(float(np.percentile(res, 95)), 3),
                scale_ref_px_per_px=round(scale, 5), offset_px=[round(float(M[2, 0]), 1), round(float(M[2, 1]), 1)])
    reasons = []
    if len(ia) < MIN_MATCHED:
        reasons.append(f"za mało dopasowań ({len(ia)} < {MIN_MATCHED})")
    if frac < MIN_MATCH_FRACTION:
        reasons.append(f"niski udział dopasowań ({frac:.2f})")
    if info["rms_px"] > MAX_RMS_PX or info["p95_px"] > MAX_P95_PX:
        reasons.append(f"zbyt duże reszty (rms {info['rms_px']} px, p95 {info['p95_px']} px)")
    info["status"] = "ok" if not reasons else "failed"
    if reasons:
        info["reason"] = "; ".join(reasons)
        return None, None, None, info
    M_back = fit_affine(ref_stars[ib], new_stars[ia])
    return M, M_back, scale, info


def register_stars_to_reference(new_stars, ref_stars, ref_shape, n_new=700, n_ref=500):
    """Rejestracja samych list gwiazd (obrót dowolny, opcjonalne odbicie, skala ~1, przesunięcie) metodą Hougha,
    potem dopasowanie afiniczne. Używane, gdy obraz jest kadrem/obróconą wersją referencji (bez WCS i bez
    tej samej siatki pikseli). Zwraca (M_new2ref, M_ref2new, scale, info)."""
    R, W = ref_stars[:n_ref], new_stars[:n_new]
    best = None
    for flip in (1, -1):
        for th in np.arange(0, 360, 0.5):
            c, s = np.cos(np.radians(th)), np.sin(np.radians(th))
            x, y = W[:, 0], flip * W[:, 1]
            P = np.c_[c * x - s * y, s * x + c * y]
            off = (R[:, None, :] - P[None, :, :]).reshape(-1, 2)
            q = np.round(off / 6).astype(np.int64)
            u, cnt = np.unique(q[:, 0] * 400000 + q[:, 1], return_counts=True)
            i = cnt.argmax()
            if best is None or cnt[i] > best[0]:
                k = int(u[i]); ox = (k + 200000) // 400000; oy = k - ox * 400000
                best = (int(cnt[i]), flip, float(th), np.array([ox * 6.0, oy * 6.0]))
    info = {"hough_votes": best[0], "flip": best[1], "angle_deg": best[2], "method": "star Hough registration"}
    _, flip, th, off = best
    c, s = np.cos(np.radians(th)), np.sin(np.radians(th))
    Q = new_stars.copy(); Q[:, 1] *= flip
    p = np.c_[c * Q[:, 0] - s * Q[:, 1], s * Q[:, 0] + c * Q[:, 1]] + off
    ia, ib = match(p, ref_stars, tol=12.0)
    if len(ia) < 20:
        info.update(status="failed", reason="brak spójnego dopasowania gwiazd do referencji")
        return None, None, None, info
    M = fit_affine(new_stars[ia], ref_stars[ib])
    for tol in (10.0, 6.0, 3.0, 2.0):
        ia, ib = match(apply_affine(M, new_stars), ref_stars, tol=tol)
        M = fit_affine(new_stars[ia], ref_stars[ib])
    res = np.linalg.norm(apply_affine(M, new_stars[ia]) - ref_stars[ib], axis=1)
    scale = float(np.sqrt(abs(np.linalg.det(M[:2, :].T))))
    q = apply_affine(M, new_stars)
    rh, rw = ref_shape
    n_in = int(((q[:, 0] > 0) & (q[:, 0] < rw) & (q[:, 1] > 0) & (q[:, 1] < rh)).sum())
    frac = len(ia) / max(n_in, 1)
    info.update(matched=int(len(ia)), stars_in_overlap=n_in, match_fraction=round(frac, 3),
                rms_px=round(float(np.sqrt((res ** 2).mean())), 3), p95_px=round(float(np.percentile(res, 95)), 3),
                scale_ref_px_per_px=round(scale, 5))
    reasons = []
    if len(ia) < MIN_MATCHED:
        reasons.append(f"za mało dopasowań ({len(ia)} < {MIN_MATCHED})")
    if frac < MIN_MATCH_FRACTION:
        reasons.append(f"niski udział dopasowań ({frac:.2f})")
    if info["rms_px"] > MAX_RMS_PX or info["p95_px"] > MAX_P95_PX:
        reasons.append(f"zbyt duże reszty (rms {info['rms_px']} px, p95 {info['p95_px']} px)")
    info["status"] = "ok" if not reasons else "failed"
    if reasons:
        info["reason"] = "; ".join(reasons)
        return None, None, None, info
    return M, fit_affine(ref_stars[ib], new_stars[ia]), scale, info


def lum_of(path):
    try:
        with fits.open(path, memmap=True) as hl:
            d = np.asarray(hl[0].data, dtype=np.float32)
            h = hl[0].header
    except ValueError:  # BITPIX 16 ze skalowaniem BZERO/BSCALE (stacki z aplikacji Seestar): bez memmap
        with fits.open(path, memmap=False) as hl:
            d = np.asarray(hl[0].data, dtype=np.float32)
            h = hl[0].header
    return (d.mean(axis=0) if d.ndim == 3 else d), h


def wcs_sanity(hdr, w):
    problems = []
    ct = [hdr.get("CTYPE1", ""), hdr.get("CTYPE2", "")]
    if not (ct[0].startswith("RA---TAN") and ct[1].startswith("DEC--TAN")):
        problems.append(f"nieobsługiwana projekcja {ct}")
    if not w.wcs.has_cd() and not w.wcs.has_pc():
        problems.append("brak macierzy PC/CD")
    sc = proj_plane_pixel_scales(w) * 3600
    if not (0.05 < sc.mean() < 60):
        problems.append(f"nierealna skala {sc.mean():.3f}\"/px")
    if abs(sc[0] / sc[1] - 1) > 0.05:
        problems.append("skala X/Y różni się >5%")
    if not (0 <= w.wcs.crval[0] <= 360 and -90 <= w.wcs.crval[1] <= 90):
        problems.append("CRVAL poza zakresem")
    return problems, sc


def gaia_check(astro, to_jpg, jpg_stars, fits_shape, jpg_shape, epoch, cache_file):
    """Opcjonalna niezależna kontrola astrometrii na gwiazdach Gaia DR3 (G<10.5)."""
    fh, fw = fits_shape
    rows = None
    if cache_file.exists():
        rows = list(csv.DictReader(open(cache_file, encoding="utf-8")))
    else:
        try:
            import requests
            c = astro.pix2world(fw / 2, fh / 2)
            rad = float(np.hypot(fw, fh) / 2 * float(np.mean(astro.scale_as)) / 3600 * 1.05)
            q = ("SELECT source_id,ra,dec,pmra,pmdec,phot_g_mean_mag FROM gaiadr3.gaia_source WHERE "
                 f"1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',{float(c[0][0])},{float(c[1][0])},{rad})) AND phot_g_mean_mag<10.5")
            r = requests.post("https://gea.esac.esa.int/tap-server/tap/sync", timeout=120,
                              data={"REQUEST": "doQuery", "LANG": "ADQL", "FORMAT": "csv", "QUERY": q})
            r.raise_for_status()
            CACHE.mkdir(exist_ok=True)
            cache_file.write_text(r.text, encoding="utf-8")
            rows = list(csv.DictReader(io.StringIO(r.text)))
        except Exception as e:  # sieć jest opcjonalna
            return {"status": "skipped", "reason": f"Gaia niedostępna: {type(e).__name__}"}
    ra = np.array([float(r["ra"]) for r in rows])
    de = np.array([float(r["dec"]) for r in rows])
    dt = epoch - 2016.0
    pmra = np.array([float(r["pmra"] or 0) for r in rows])
    pmde = np.array([float(r["pmdec"] or 0) for r in rows])
    ra = ra + pmra / np.cos(np.radians(de)) * dt / 3.6e6
    de = de + pmde * dt / 3.6e6
    fx, fy = astro.world2pix(ra, de)
    p = to_jpg(np.c_[fx, fy])
    jh, jw = jpg_shape
    inside = (p[:, 0] > 20) & (p[:, 0] < jw - 20) & (p[:, 1] > 20) & (p[:, 1] < jh - 20)
    d, _ = cKDTree(jpg_stars).query(p[inside])
    frac, med = float(np.mean(d < 3)), float(np.median(d))
    ok = frac >= GAIA_MIN_FRACTION and med <= GAIA_MAX_MEDIAN_PX
    out = {"status": "ok" if ok else "failed", "stars_in_field": int(inside.sum()),
           "fraction_within_3px": round(frac, 3), "median_px": round(med, 3)}
    if not ok:
        out["reason"] = "astrometria niezgodna z gwiazdami Gaia"
    return out


# ---------------------------------------------------------------- obrazy
def publish_original(src, dest):
    """Kopia oryginalnego JPG leży obok plików WebP (galeria jej nie pokazuje). Dane o położeniu (GPS, lon_lat) są
    usuwane bezstratnie: piksele i długość pliku bez zmian. FITS nigdy nie są kopiowane."""
    clean = jpeg_meta.strip_location(Path(src).read_bytes())
    if jpeg_meta.has_location(clean):
        raise SystemExit(f"BŁĄD: nie udało się usunąć danych o położeniu z {src}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(clean)
    return round(len(clean) / 1024)


def copy_originals(photo, cfg):
    """Tryb --originals-only: tylko kopie oryginalnych JPG (bez przetwarzania obrazów). Zwraca liczbę brakujących plików."""
    pid, missing = photo["id"], 0
    if photo.get("composition"):
        comp = photo["composition"]
        pairs = [(Path(comp["source_dir"]) / it["file"], OUT / "img" / pid / Path(it["file"]).stem / "original.jpg")
                 for it in comp["items"]]
    else:
        pairs = [(Path(photo.get("source_dir", cfg["source_dir"])) / photo["jpg"], OUT / "img" / pid / "original.jpg")]
    for src, dest in pairs:
        if not src.exists():
            warn(f"brak pliku źródłowego {src} - oryginał nie skopiowany")
            missing += 1
            continue
        print(f"  {dest.relative_to(OUT).as_posix()}: {publish_original(src, dest)} KB")
    return missing


def save_webp(img, long_side, quality, path):
    h, w = img.shape[:2]
    s = long_side / max(h, w)
    if s < 1:
        img = cv2.resize(img, (round(w * s), round(h * s)), interpolation=cv2.INTER_AREA)
    path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(path), img, [cv2.IMWRITE_WEBP_QUALITY, quality])
    return {"src": path.relative_to(OUT).as_posix(), "w": img.shape[1], "h": img.shape[0],
            "kb": round(path.stat().st_size / 1024)}


def draw_report(jpg, pts, path):
    """pts: (label, (x, y), published). Opublikowane na niebiesko, wstrzymane (licencja) na pomarańczowo."""
    s_ = 1100 / jpg.shape[0]
    im = cv2.resize(jpg, None, fx=s_, fy=s_, interpolation=cv2.INTER_AREA)
    for label, (x, y), pub in pts:
        c = (int(x * s_), int(y * s_))
        col = (255, 220, 120) if pub else (80, 170, 255)
        cv2.circle(im, c, 9 if pub else 12, col, 1, cv2.LINE_AA)
        cv2.putText(im, label, (c[0] + 12, c[1] + 4), cv2.FONT_HERSHEY_SIMPLEX, 0.4, col, 1, cv2.LINE_AA)
    path.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(path), im, [cv2.IMWRITE_JPEG_QUALITY, 88])


def crop_report(jpg, label, x, y, path, half=150):
    x, y = int(round(x)), int(round(y))
    h, w = jpg.shape[:2]
    c = jpg[max(y - half, 0):min(y + half, h), max(x - half, 0):min(x + half, w)]
    c = cv2.resize(c, None, fx=3, fy=3, interpolation=cv2.INTER_NEAREST)
    cy, cx = (y - max(y - half, 0)) * 3, (x - max(x - half, 0)) * 3
    cv2.drawMarker(c, (cx, cy), (0, 255, 255), cv2.MARKER_CROSS, 40, 1)
    cv2.putText(c, label, (8, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 1, cv2.LINE_AA)
    cv2.imwrite(str(path), c, [cv2.IMWRITE_JPEG_QUALITY, 90])


# ---------------------------------------------------------------- obiekty z katalogów
def _unit(ra, de):
    ra, de = np.radians(ra), np.radians(de)
    return np.c_[np.cos(de) * np.cos(ra), np.cos(de) * np.sin(ra), np.sin(de)]


def _excluded(o, ex):
    keys = {norm(o["id"]), norm(o["label"])} | {norm(p) for p in o["label"].split("·")} | {norm(n) for n in o.get("names", [])}
    return bool(keys & ex)


def find_objects(photo, cfg, catalog_path, astro, to_jpg, fits_shape, jpg_shape, star_limit):
    """Zwraca ({grupa: [obiekty z polami _x,_y (piksele JPG)]}, raport). Wszystkie obiekty w kadrze, także z katalogów
    wstrzymanych do publikacji (te są tylko w raporcie)."""
    fh, fw = fits_shape
    jh, jw = jpg_shape
    modes = {**DEFAULT_CATALOGS, **cfg.get("catalogs", {}), **photo.get("catalogs", {})}
    for g, m in modes.items():
        if g not in DEFAULT_CATALOGS or m not in ("required", "optional", False, "off"):
            sys.exit(f"photos.json: nieprawidłowe ustawienie catalogs.{g} = {m!r} (dozwolone: required, optional, false)")
    on = {g for g, m in modes.items() if m in ("required", "optional")}
    for legacy in ("objects", "stars"):
        if photo.get(legacy):
            warn(f'photos.json: pole "{legacy}" jest ignorowane (wyszukiwanie jest automatyczne; użyj extra_objects/exclude)')

    cache = catmod.CACHE_DIR
    loaded, errors = {}, {}

    def attempt(groups, fn):
        try:
            res = fn()
        except CatalogError as e:
            for g in groups:
                if g in on:
                    if modes[g] == "required":
                        sys.exit(f"BŁĄD: wymagany katalog '{g}' niedostępny: {e}")
                    warn(f"katalog opcjonalny '{g}' pominięty: {e}")
                    errors[g] = str(e)
            return None
        return res

    if on & {"ngc", "ic"}:
        r = attempt(["ngc", "ic"], lambda: catmod.load_openngc(catalog_path))
        if r:
            loaded.update(r)
    stars_all = []
    if "star" in on:
        stars_all = attempt(["star"], lambda: catmod.load_stars(cache / "hyg_slim.csv", max(star_limit, 9.0))) or []
        loaded["star"] = [o for o in stars_all if o["mag"] <= star_limit]
    if "sh2" in on:
        r = attempt(["sh2"], lambda: catmod.load_sh2(cache / "sh2.tsv"))
        if r is not None:
            loaded["sh2"] = r
    if "ldn" in on:
        r = attempt(["ldn"], lambda: catmod.load_ldn_barnard(cache / "ldn.tsv", cache / "barnard.tsv"))
        if r is not None:
            loaded["ldn"] = r
    dedupe = {}
    for g in ("ngc", "ic"):
        if g in loaded and stars_all:
            loaded[g], dedupe[g] = catmod.drop_stars_listed_as_dso(loaded[g], stars_all)

    # ręczne uzupełnienia
    for e in photo.get("extra_objects", []):
        g = e.get("group", "ngc")
        loaded.setdefault(g, []).append({
            "id": e["label"], "label": e["label"], "kind": "star" if g == "star" else "dso", "type": e.get("type", "*" if g == "star" else "Other"),
            "ra": e["ra"], "dec": e["dec"], "size_arcmin": e.get("size_arcmin"), "mag": e.get("mag"),
            "names": e.get("names", []), "note": e.get("note"), "_extra": True})
    ex = {norm(x) for x in photo.get("exclude", [])}

    c = astro.pix2world(fw / 2, fh / 2)
    radius = float(np.hypot(fw, fh) / 2 * float(np.mean(astro.scale_as)) / 3600 * 1.15)
    cosr = np.cos(np.radians(radius))
    cvec = _unit(float(c[0][0]), float(c[1][0]))[0]
    found, n_found, n_pub, skipped_ex, noconv = {}, {}, {}, 0, 0
    for g, objs in loaded.items():
        objs = [o for o in objs if not _excluded(o, ex)] if ex else objs
        if not objs:
            found[g] = []
            continue
        cand = [o for o, d in zip(objs, _unit(np.array([o["ra"] for o in objs]), np.array([o["dec"] for o in objs])) @ cvec) if d >= cosr]
        out = []
        if cand:
            try:
                fx, fy = astro.world2pix(np.array([o["ra"] for o in cand]), np.array([o["dec"] for o in cand]))
                xy = to_jpg(np.c_[fx, fy])
            except Exception as e:  # np. brak zbieżności SIP daleko od kadru
                warn(f"{g}: błąd rzutowania WCS ({type(e).__name__}); obiekty tej grupy pominięte")
                xy = np.empty((0, 2))
                cand = []
            for o, (x, y) in zip(cand, xy):
                if 0 <= x < jw and 0 <= y < jh:
                    out.append({**o, "g": g, "_x": float(x), "_y": float(y)})
        found[g] = out
        n_found[g] = len(out)
        n_pub[g] = len(out) if (META[g]["publishable"] or any(o.get("_extra") for o in out)) else 0
    for g in ("ngc", "ic", "sh2", "ldn", "star"):
        if g in on and g not in found:
            found[g] = []
            n_found[g] = 0
    rep_ = {"found": n_found, "published": n_pub, "modes": {g: modes[g] for g in DEFAULT_CATALOGS},
            "unavailable": errors, "skipped_rows": {g: catmod.LAST_SKIPPED.get(g, 0) for g in loaded},
            "dedupe_weak_dso_vs_star": dedupe, "star_mag_limit": star_limit,
            "withheld": {g: META[g]["license"] for g in found if not META[g]["publishable"]}}
    # unikalność identyfikatorów w grupie
    for g, objs in found.items():
        seen, uniq = set(), []
        for o in objs:
            if o["id"] in seen:
                continue
            seen.add(o["id"])
            uniq.append(o)
        found[g] = uniq
    return found, rep_


def acquisition(hdr, override):
    """Dane ekspozycji z nagłówka FITS (STACKCNT, EXPTIME, LIVETIME, GAIN, FILTER); photos.json["acquisition"] je nadpisuje
    (np. filtr i noce, gdy nagłówek zbiorczy ich nie ma albo jest niejednoznaczny). Brakujące pola są pomijane."""
    a = {}
    if hdr.get("STACKCNT") or hdr.get("NCOMBINE"):  # Siril: STACKCNT, StackingWizard: NCOMBINE
        a["frames"] = int(hdr.get("STACKCNT") or hdr["NCOMBINE"])
    if hdr.get("EXPTIME"):
        a["exposure_s"] = float(hdr["EXPTIME"]) if float(hdr["EXPTIME"]) % 1 else int(hdr["EXPTIME"])
    if hdr.get("LIVETIME"):
        a["total_s"] = int(round(float(hdr["LIVETIME"])))
    elif a.get("frames") and a.get("exposure_s"):
        a["total_s"] = int(round(a["frames"] * a["exposure_s"]))
    if hdr.get("GAIN") is not None:
        a["gain"] = int(hdr["GAIN"]) if float(hdr["GAIN"]) % 1 == 0 else float(hdr["GAIN"])
    a.update(override or {})
    return a or None


def build_markers(found, jw, jh):
    """Tylko obiekty z katalogów publikowalnych (lub dodane ręcznie), posortowane wg ważności (dla etykiet)."""
    items = []
    for g, objs in found.items():
        for o in objs:
            if not (META[g]["publishable"] or o.get("_extra")):
                continue
            size = (o["size_arcmin"] or [0])[0] or 0
            if o["kind"] == "dso":
                pri = (0 if size >= 10 else 2, -size)
            else:
                pri = (1 if (o["mag"] is not None and o["mag"] < 3.5) else 3, o["mag"] if o["mag"] is not None else 99)
            m = {"id": o["id"], "label": o["label"], "kind": o["kind"], "g": g, "type": o["type"]}
            if o.get("size_arcmin"):
                m["size_arcmin"] = o["size_arcmin"]
            if o.get("mag") is not None:
                m["mag"] = o["mag"]
            if o.get("names"):
                m["names"] = o["names"]
            if o.get("note"):
                m["note"] = o["note"]
            m.update(ra=round(o["ra"], 5), dec=round(o["dec"], 5),
                     x=round((o["_x"] + 0.5) / jw, 5), y=round((o["_y"] + 0.5) / jh, 5))
            items.append((pri, m))
    items.sort(key=lambda t: t[0])
    return [m for _, m in items]


def groups_summary(found):
    return {g: sum(1 for o in objs if META[g]["publishable"] or o.get("_extra"))
            for g, objs in found.items() if META[g]["publishable"]}


def credits_for(found):
    cr = []
    for g, objs in found.items():
        if objs and META[g]["publishable"] and META[g]["credit"] not in cr:
            cr.append(META[g]["credit"])
    return cr


def check_control(photo, found):
    """Obiekt kontrolny (np. 52 Cygni) z niezależnymi współrzędnymi (Gaia) musi być znaleziony w katalogu gwiazd."""
    c = photo.get("control")
    if not c:
        return None
    best = None
    for o in found.get("star", []):
        d = np.hypot((o["ra"] - c["ra"]) * np.cos(np.radians(c["dec"])), o["dec"] - c["dec"]) * 3600
        if best is None or d < best[0]:
            best = (d, o)
    if best is None or best[0] > 5:
        return {"label": c["label"], "found": False, "pass": False, "nearest_arcsec": round(float(best[0]), 1) if best else None}
    return {"label": c["label"], "found": True, "as": best[1]["label"], "offset_arcsec": round(float(best[0]), 2),
            "pass": bool(best[0] <= 3.0), "crop_xy": [float(best[1]["_x"]), float(best[1]["_y"])], "source": c.get("source")}


# ---------------------------------------------------------------- kompozycje (bez astrometrii)
def process_composition(photo):
    """Zdjęcie złożone z kilku kadrów (np. fazy Księżyca): jeden obraz + opisy kafelków; bez WCS i bez znaczników."""
    pid = photo["id"]
    rep = REPORT / pid
    rep.mkdir(parents=True, exist_ok=True)
    comp = photo["composition"]
    print(f"[{pid}] kompozycja: {len(comp['items'])} zdjęć")
    canvas, tiles, meta = composition.build(comp, warn)
    for t in tiles:
        print(f"  {t['file']}: {t.get('date')}  oświetlenie {t.get('illumination')}%")
    cv2.imwrite(str(rep / "composition.jpg"), canvas, [cv2.IMWRITE_JPEG_QUALITY, 92])  # tylko podgląd do raportu
    out_tiles = []
    for t in tiles:  # każde zdjęcie jest osobnym, opublikowanym plikiem
        slug = Path(t["file"]).stem
        t["images"] = {k: save_webp(t["_crop"], ls, q, OUT / "img" / pid / slug / f"{k}.webp") for k, (ls, q) in PART_WEBP.items()}
        for k, v in t["images"].items():
            print(f"  {slug}/{k}: {v['w']}x{v['h']}  {v['kb']} KB")
        print(f"  {slug}/original.jpg: {publish_original(Path(comp['source_dir']) / t['file'], OUT / 'img' / pid / slug / 'original.jpg')} KB (bez danych o położeniu)")
        out_tiles.append({k: v for k, v in t.items() if k not in ("file", "_crop")})  # bez lokalnych nazw plików i danych obrazu
    for k in WEBP:  # sprzątanie po dawnym układzie (jeden sklejony obraz)
        (OUT / "img" / pid / f"{k}.webp").unlink(missing_ok=True)
    (rep / "validation.json").write_text(json.dumps({"status": "n/a", "reason": "kompozycja (bez astrometrii)",
                                                     "tiles": [{k: v for k, v in t.items() if k != "images" and k != "_crop"} for t in tiles],
                                                     "warnings": list(WARNINGS)}, indent=2, ensure_ascii=False), encoding="utf-8")
    return {
        "id": pid, "type": photo.get("type"), "title": photo["title"], "alt_title": photo.get("alt_title"),
        "description": photo["description"], "equipment": photo.get("equipment"), "acq": photo.get("acquisition"),
        "width": meta["width"], "height": meta["height"], "scale_arcsec_px": None, "fov_deg": None,
        "focal_length_mm": meta["focal_mm"], "images": None,
        "validation": {"status": "n/a", "reason": "composition"}, "markers": None, "groups": None, "credits": None,
        "tiles": out_tiles,
    }


# ---------------------------------------------------------------- główny przebieg
def process(photo, source_dir, catalog_path, use_gaia, cfg, star_mag_cli=None):
    pid = photo["id"]
    rep = REPORT / pid
    rep.mkdir(parents=True, exist_ok=True)
    fits_path, jpg_path = source_dir / photo["fits"], source_dir / photo["jpg"]
    print(f"[{pid}] FITS {fits_path.name}, JPG {jpg_path.name}")

    jpg = cv2.imread(str(jpg_path), cv2.IMREAD_COLOR)
    if jpg is None:
        sys.exit(f"Nie można odczytać {jpg_path}")
    jh, jw = jpg.shape[:2]

    lum, hdr = lum_of(fits_path)
    fh, fw = lum.shape

    w = WCS(hdr, naxis=2)
    problems, scale_as = wcs_sanity(hdr, w)
    val = {"wcs_problems": problems, "plate_solved_flag": hdr.get("PLTSOLVD"),
           "ctype": [hdr.get("CTYPE1"), hdr.get("CTYPE2")], "sip": "SIP" in str(hdr.get("CTYPE1", ""))}

    markers, to_jpg, astro = None, None, None
    same_grid = False
    print("  wykrywanie gwiazd...")
    fs = detect_stars(lum)
    if not problems:
        astro = Astrometry.from_wcs(w, scale_as)
        val["wcs_source"] = "header"
    elif photo.get("wcs_reference"):
        # WCS z nagłówka niedostępny (usunięty przez obróbkę) -> przenieś z rozwiązanego obrazu referencyjnego
        ref_path = source_dir / photo["wcs_reference"]
        ref_lum, ref_hdr = lum_of(ref_path)
        ref_w = WCS(ref_hdr, naxis=2)
        ref_problems, ref_scale = wcs_sanity(ref_hdr, ref_w)
        val["wcs_source"] = f"reference registration: {ref_path.name}"
        if ref_problems:
            val.update(status="failed", reason="WCS referencji: " + "; ".join(ref_problems))
        else:
            rs = detect_stars(ref_lum)
            if photo.get("wcs_from_jpg"):
                # obraz FITS bez WCS i o innej siatce niż JPG: rejestruj gwiazdy JPG wprost do referencji,
                # a dalej pracuj w układzie pikseli JPG (FITS<->JPG = tożsamość)
                js0 = detect_stars(cv2.cvtColor(jpg, cv2.COLOR_BGR2GRAY))
                M, Mb, sc, reg = register_stars_to_reference(js0, rs, ref_lum.shape)
                fs, (fh, fw) = js0, (jh, jw)
                same_grid = True
            else:
                M, Mb, sc, reg = register_to_reference(lum, ref_lum, fs, rs)
            val["registration"] = reg
            print(f"  rejestracja do referencji ({ref_path.name}): {reg.get('status')} matched={reg.get('matched')} "
                  f"rms={reg.get('rms_px')} p95={reg.get('p95_px')} orient={reg.get('orientation')}")
            if M is None:
                val.update(status="failed", reason="rejestracja do referencji: " + reg.get("reason", "?"))
            else:
                astro = Astrometry.from_reference(ref_w, ref_scale, M, Mb, sc, ref_path.name, reg)
        del ref_lum
    else:
        val.update(status="failed", reason="WCS: " + "; ".join(problems))
    del lum

    if astro is not None:
        scale_as = astro.scale_as
        val["pixel_scale_arcsec"] = [round(float(x), 4) for x in scale_as]
        if same_grid:
            js = fs
            match_info, to_jpg = {"status": "ok", "orientation": "n/a (gwiazdy JPG rejestrowane wprost do referencji)"}, \
                (lambda xy: np.atleast_2d(np.asarray(xy, float)).copy())
        else:
            js = detect_stars(cv2.cvtColor(jpg, cv2.COLOR_BGR2GRAY))
            match_info, to_jpg = validate_fits_vs_jpg(fs, js, (fh, fw), (jh, jw))
        val.update(match_info)
        print(f"  dopasowanie FITS<->JPG: {match_info.get('status')} "
              f"matched={match_info.get('matched')} rms={match_info.get('rms_px')} p95={match_info.get('p95_px')}")
        if val["status"] == "ok" and use_gaia:
            epoch = float(str(hdr.get("DATE-OBS", "2016"))[:4]) + 0.5
            g = gaia_check(astro, to_jpg, js, (fh, fw), (jh, jw), epoch, CACHE / f"{pid}_gaia.csv")
            val["gaia_check"] = g
            print(f"  kontrola Gaia: {g}")
            if g["status"] == "failed":
                val.update(status="failed", reason=g["reason"])

    # --- obiekty: automatyczne wyszukiwanie w katalogach lokalnych
    found, markers, cat_report = {}, None, {}
    if val["status"] == "ok":
        star_limit = star_mag_cli if star_mag_cli is not None else photo.get("star_mag_limit", cfg.get("star_mag_limit", 6.0))
        found, cat_report = find_objects(photo, cfg, catalog_path, astro, to_jpg, (fh, fw), (jh, jw), star_limit)
        markers = build_markers(found, jw, jh)
        for g, n in cat_report["found"].items():
            pub = cat_report["published"].get(g, 0)
            print(f"  {g:5s} w kadrze: {n:3d}  opublikowane: {pub:3d}" + ("" if META[g]["publishable"] or g not in META else "  (WSTRZYMANE: licencja niepotwierdzona)"))
        pts = [(o["label"], (o["_x"], o["_y"]), META.get(o["g"], {}).get("publishable", True)) for g in found for o in found[g]]
        draw_report(jpg, pts, rep / "overlay.jpg")
        ctl = check_control(photo, found)
        if ctl:
            val["control"] = ctl
            print(f"  kontrola {ctl['label']}: {ctl}")
            if ctl.get("found") and ctl.get("crop_xy"):
                crop_report(jpg, ctl["label"], ctl["crop_xy"][0], ctl["crop_xy"][1], rep / f"crop_{norm(ctl['label'])}.jpg")
            if not ctl.get("pass"):
                warn(f"obiekt kontrolny {ctl['label']} nie przeszedł weryfikacji: {ctl}")
        val["catalogs"] = cat_report
        (rep / "objects.json").write_text(json.dumps(
            {g: [{k: v for k, v in o.items() if not k.startswith("_")} | {"px": [round(o["_x"], 1), round(o["_y"], 1)]} for o in objs]
             for g, objs in found.items()}, indent=1, ensure_ascii=False), encoding="utf-8")
    val["warnings"] = list(WARNINGS)
    (rep / "validation.json").write_text(json.dumps(val, indent=2, ensure_ascii=False), encoding="utf-8")

    # --- obrazy WebP
    imgs = {k: save_webp(jpg, ls, q, OUT / "img" / pid / f"{k}.webp") for k, (ls, q) in WEBP.items()}
    for k, v in imgs.items():
        print(f"  {k}: {v['w']}x{v['h']}  {v['kb']} KB")
    print(f"  original.jpg: {publish_original(jpg_path, OUT / 'img' / pid / 'original.jpg')} KB (bez danych o położeniu)")

    # skala i pole widzenia tylko z rozwiązanej astrometrii (bez niej nie wymyślamy wartości)
    fov = [round(float(fw * scale_as[0] / 3600), 2), round(float(fh * scale_as[1] / 3600), 2)] if astro is not None else None
    return {
        "id": pid, "type": photo.get("type"), "title": photo["title"], "alt_title": photo.get("alt_title"), "description": photo["description"],
        "equipment": photo.get("equipment"), "acq": acquisition(hdr, photo.get("acquisition")), "width": jw, "height": jh,
        "scale_arcsec_px": round(float(scale_as.mean()), 2) if astro is not None else None, "fov_deg": fov,
        "focal_length_mm": hdr.get("FOCALLEN"),
        "images": imgs,
        "validation": {k: val.get(k) for k in ("status", "reason", "matched", "rms_px") if val.get(k) is not None},
        "markers": markers,
        "groups": groups_summary(found) if markers is not None else None,
        "credits": credits_for(found) if markers is not None else None,
    }


def variant_configs(photo):
    # Wspólny tytuł i typ, osobne dane akwizycji i astrometrii dla każdego ujęcia.
    shared = {k: photo[k] for k in ("title", "type", "equipment", "source_dir") if k in photo}
    return [shared | variant for variant in photo.get("variants", [])]


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--gaia", action="store_true")
    ap.add_argument("--only")
    ap.add_argument("--star-mag", type=float, default=None)
    ap.add_argument("--originals-only", action="store_true", help="tylko skopiuj oryginalne JPG obok WebP")
    a = ap.parse_args()
    cfg = json.loads((TOOLS / "photos.json").read_text(encoding="utf-8"))
    default_src = Path(cfg["source_dir"])
    photos = [p for p in cfg["photos"] if not a.only or p["id"] == a.only]
    # wpisy z "placeholder": true nie mają plików - galeria pokazuje je jako "wkrótce"
    if a.originals_only:
        miss = sum(copy_originals(p, cfg) for photo in photos if not photo.get("placeholder")
                   for p in [photo, *variant_configs(photo)])
        if WARNINGS:
            print("\nOSTRZEŻENIA:", *["\n - " + w for w in WARNINGS])
        else:
            print("gotowe")
        sys.exit(1 if miss else 0)

    def entry(p):
        if p.get("placeholder"):  # wpis bez plików: galeria pokazuje go jako "wkrótce"
            return {"id": p["id"], "placeholder": True, "type": p.get("type"), "title": p.get("title")}
        if p.get("composition"):
            return process_composition(p)
        result = process(p, Path(p.get("source_dir", cfg["source_dir"])), default_src / cfg["catalog"], a.gaia, cfg, a.star_mag)
        variants = variant_configs(p)
        if variants:
            result["variants"] = [entry(variant) for variant in variants]
        return result
    result = [entry(p) for p in photos]
    out = OUT / "data" / "gallery.js"  # zwykły skrypt, bo fetch() nie działa z file://
    if a.only and out.exists():  # --only: podmień tylko wybrany wpis, resztę zostaw
        new = {r["id"]: r for r in result}
        old = {r["id"]: r for r in json.loads(out.read_text(encoding="utf-8").split("=", 1)[1].rstrip().rstrip(";"))["photos"]}
        # kolejność i skład z manifestu: przebudowane wpisy z tego przebiegu, reszta z poprzedniego pliku
        result = [new.get(p["id"]) or old[p["id"]] for p in cfg["photos"] if p["id"] in new or p["id"] in old]
    out.parent.mkdir(parents=True, exist_ok=True)
    payload = json.dumps({"version": 1, "photos": result}, ensure_ascii=False, separators=(",", ":"))
    out.write_text("window.ASTRO_GALLERY=" + payload + ";\n", encoding="utf-8")
    print(f"zapisano {out.relative_to(ROOT)} ({out.stat().st_size} B)")
    if WARNINGS:
        print("\nOSTRZEŻENIA (" + str(len(WARNINGS)) + "):")
        for w in WARNINGS:
            print(" -", w)


if __name__ == "__main__":
    main()
